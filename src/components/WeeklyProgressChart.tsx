import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StudyCohort, UserPreferences } from '../types/cohort';

interface WeeklyProgressChartProps {
  cohorts: StudyCohort[];
  userPrefs: UserPreferences;
}

interface WeekPoint {
  weekLabel: string;
  dateRange: string;
  loggedHours: number;
  targetHours: number;
}

const WEEK_LABELS = [
  { weekLabel: 'Week 1', dateRange: 'Nov 2–8' },
  { weekLabel: 'Week 2', dateRange: 'Nov 9–15' },
  { weekLabel: 'Week 3', dateRange: 'Nov 16–22' },
  { weekLabel: 'This Week', dateRange: 'Nov 23–27' },
];

// Deterministic historical ratios for the prior 3 weeks so each cohort renders realistic past-month pacing
const HISTORICAL_RATIOS: Record<string, [number, number, number]> = {
  'cohort-cs229': [0.94, 1.06, 0.88],
  'cohort-ds-tokens': [1.0, 0.88, 1.12],
  'cohort-mit-6824': [0.93, 1.0, 0.96],
  'cohort-strang-la': [0.86, 1.0, 1.07],
  'cohort-aws-saa': [1.0, 0.9, 1.0],
  'cohort-cs50x': [0.89, 1.0, 0.94],
};

function CustomChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: WeekPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const diff = Math.round((point.loggedHours - point.targetHours) * 10) / 10;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm px-4 py-3 text-xs space-y-1.5 min-w-[190px]">
      <div className="font-semibold text-slate-900">
        {point.weekLabel} · <span className="text-slate-500 font-normal">{point.dateRange}</span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
        <span className="text-slate-600">Hours logged</span>
        <span className="font-mono font-semibold text-blue-700 tabular-nums">
          {point.loggedHours.toFixed(1)} hrs
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Target hours</span>
        <span className="font-mono font-semibold text-slate-700 tabular-nums">
          {point.targetHours.toFixed(1)} hrs
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
        <span className="text-slate-500">Pace variance</span>
        <span
          className={`font-mono font-medium tabular-nums ${
            diff >= 0 ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {diff >= 0 ? `+${diff.toFixed(1)} hrs` : `${diff.toFixed(1)} hrs`}
        </span>
      </div>
    </div>
  );
}

export function WeeklyProgressChart({ cohorts, userPrefs }: WeeklyProgressChartProps) {
  const joinedCohorts = useMemo(
    () => cohorts.filter((c) => userPrefs.joinedCohortIds.includes(c.id)),
    [cohorts, userPrefs.joinedCohortIds]
  );

  const [selectedScope, setSelectedScope] = useState<string>('all');

  const activeScopeId =
    selectedScope === 'all' || joinedCohorts.some((c) => c.id === selectedScope)
      ? selectedScope
      : 'all';

  const chartData: WeekPoint[] = useMemo(() => {
    const scopedCohorts =
      activeScopeId === 'all'
        ? joinedCohorts
        : joinedCohorts.filter((c) => c.id === activeScopeId);

    if (scopedCohorts.length === 0) {
      const target = userPrefs.weeklyHoursTarget;
      return WEEK_LABELS.map((label, idx) => ({
        ...label,
        targetHours: target,
        loggedHours:
          idx === 3
            ? Math.round((userPrefs.focusMinutesToday / 60) * 10) / 10
            : Math.round(target * [0.85, 0.95, 1.0][idx] * 10) / 10,
      }));
    }

    return WEEK_LABELS.map((label, weekIdx) => {
      let totalTarget = 0;
      let totalLogged = 0;

      scopedCohorts.forEach((cohort) => {
        totalTarget += cohort.weeklyHours;
        if (weekIdx < 3) {
          const ratios = HISTORICAL_RATIOS[cohort.id] ?? [0.9, 1.0, 0.95];
          totalLogged += cohort.weeklyHours * ratios[weekIdx];
        } else {
          const userMember = cohort.members.find((m) => m.isCurrentUser);
          totalLogged += userMember ? userMember.hoursLoggedThisWeek : 0;
        }
      });

      return {
        ...label,
        targetHours: Math.round(totalTarget * 10) / 10,
        loggedHours: Math.round(totalLogged * 10) / 10,
      };
    });
  }, [joinedCohorts, activeScopeId, userPrefs.weeklyHoursTarget, userPrefs.focusMinutesToday]);

  const summary = useMemo(() => {
    const totalLogged = chartData.reduce((acc, w) => acc + w.loggedHours, 0);
    const totalTarget = chartData.reduce((acc, w) => acc + w.targetHours, 0);
    const adherencePct =
      totalTarget > 0 ? Math.round((totalLogged / totalTarget) * 100) : 0;
    const currentWeek = chartData[chartData.length - 1];
    const currentRatio =
      currentWeek && currentWeek.targetHours > 0
        ? currentWeek.loggedHours / currentWeek.targetHours
        : 0;

    let status: 'Ahead' | 'On Track' | 'In Progress' = 'On Track';
    if (currentRatio >= 1.05) status = 'Ahead';
    else if (currentRatio < 0.7) status = 'In Progress';

    return {
      totalLogged: Math.round(totalLogged * 10) / 10,
      totalTarget: Math.round(totalTarget * 10) / 10,
      adherencePct,
      currentWeekLogged: currentWeek?.loggedHours ?? 0,
      currentWeekTarget: currentWeek?.targetHours ?? 0,
      status,
    };
  }, [chartData]);

  return (
    <section
      aria-label="Weekly study progress over the past month"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {/* Header & Cohort Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1">Past 30 days pacing</p>
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Weekly Hours Logged vs. Target Pace
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Track how consistently your logged study blocks match your cohort commitment over the
              past four weeks.
            </p>
          </div>

          {joinedCohorts.length > 0 && (
            <div
              role="group"
              aria-label="Filter weekly progress by cohort"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto overflow-x-auto max-w-full"
            >
              <button
                type="button"
                onClick={() => setSelectedScope('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeScopeId === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Joined ({joinedCohorts.length})
              </button>
              {joinedCohorts.map((cohort) => (
                <button
                  key={cohort.id}
                  type="button"
                  onClick={() => setSelectedScope(cohort.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 max-w-[180px] truncate ${
                    activeScopeId === cohort.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cohort.courseName}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-slate-500">Logged (past 4 weeks)</div>
            <div className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
              {summary.totalLogged.toFixed(1)} hrs
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">4-week target</div>
            <div className="font-mono text-2xl font-semibold text-slate-700 mt-1 tabular-nums">
              {summary.totalTarget.toFixed(1)} hrs
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Pace adherence</div>
            <div className="font-mono text-2xl font-semibold text-blue-700 mt-1 tabular-nums">
              {summary.adherencePct}%
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Current week status</div>
            <div className="mt-1.5 flex items-center gap-2">
              {summary.status === 'Ahead' ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  Ahead
                </span>
              ) : summary.status === 'In Progress' ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  In Progress
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  On Track
                </span>
              )}
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                ({summary.currentWeekLogged.toFixed(1)}/{summary.currentWeekTarget}h)
              </span>
            </div>
          </div>
        </div>

        {/* Recharts Bar Comparison Chart */}
        <div className="pt-2 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 16, left: -8, bottom: 4 }}
              barGap={8}
              barCategoryGap="26%"
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="weekLabel"
                tickLine={false}
                axisLine={{ stroke: '#CBD5E1' }}
                tick={{ fill: '#475569', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                unit="h"
                tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <Tooltip
                cursor={{ fill: '#F8FAFC' }}
                content={<CustomChartTooltip />}
              />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="square"
                wrapperStyle={{
                  paddingBottom: '12px',
                  fontSize: '12px',
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                }}
              />
              <Bar
                dataKey="loggedHours"
                name="Hours Logged"
                fill="#1D4ED8"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
              />
              <Bar
                dataKey="targetHours"
                name="Target Hours"
                fill="#CBD5E1"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
