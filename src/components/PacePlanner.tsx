import { ArrowRight, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getPaceTierForHours, PACE_TIER_LABELS } from '../data/initialCohorts';
import { StudyCohort, StudyWindow, UserPreferences } from '../types/cohort';

interface PacePlannerProps {
  cohorts: StudyCohort[];
  userPrefs: UserPreferences;
  onApplyPaceTarget: (hours: number, window: StudyWindow) => void;
  onJoinOrOpenCohort: (cohortId: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function PacePlanner({
  cohorts,
  userPrefs,
  onApplyPaceTarget,
  onJoinOrOpenCohort,
}: PacePlannerProps) {
  const [courseHours, setCourseHours] = useState<number>(80);
  const [targetWeeks, setTargetWeeks] = useState<number>(10);
  const [studyDaysPerWeek, setStudyDaysPerWeek] = useState<number>(4);
  const [preferredWindow, setPreferredWindow] = useState<StudyWindow>(userPrefs.preferredWindow);
  const [appliedNotice, setAppliedNotice] = useState(false);

  const weeklyHoursNeeded = useMemo(
    () => Math.max(1, Math.round((courseHours / targetWeeks) * 10) / 10),
    [courseHours, targetWeeks]
  );

  const minutesPerSession = useMemo(
    () => Math.round((weeklyHoursNeeded * 60) / studyDaysPerWeek),
    [weeklyHoursNeeded, studyDaysPerWeek]
  );

  const recommendedTier = getPaceTierForHours(weeklyHoursNeeded);
  const tierInfo = PACE_TIER_LABELS[recommendedTier];

  const estimatedFinishDate = useMemo(() => {
    const start = new Date(2026, 10, 26); // Nov 26, 2026
    const finish = new Date(start.getTime() + targetWeeks * 7 * 24 * 60 * 60 * 1000);
    return finish.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [targetWeeks]);

  // Distribute active study days smoothly across the 7-day week
  const daySchedule = useMemo(() => {
    const activeIndices = new Set<number>();
    const step = 7 / studyDaysPerWeek;
    for (let i = 0; i < studyDaysPerWeek; i++) {
      activeIndices.add(Math.floor(i * step) % 7);
    }
    return WEEKDAYS.map((day, idx) => ({
      day,
      active: activeIndices.has(idx),
      hours: activeIndices.has(idx) ? (weeklyHoursNeeded / studyDaysPerWeek).toFixed(1) : '0.0',
    }));
  }, [studyDaysPerWeek, weeklyHoursNeeded]);

  const matchedCohorts = useMemo(() => {
    return [...cohorts]
      .map((cohort) => ({
        cohort,
        hourDelta: Math.abs(cohort.weeklyHours - weeklyHoursNeeded),
      }))
      .sort((a, b) => a.hourDelta - b.hourDelta)
      .slice(0, 3);
  }, [cohorts, weeklyHoursNeeded]);

  const handleSavePaceProfile = () => {
    onApplyPaceTarget(Math.round(weeklyHoursNeeded), preferredWindow);
    setAppliedNotice(true);
    window.setTimeout(() => setAppliedNotice(false), 3500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <p className="text-sm font-medium text-blue-700 mb-1.5">Schedule &amp; pace calibration</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
          Plan a sustainable weekly study cadence
        </h1>
        <p className="mt-2 text-base text-slate-600 max-w-2xl">
          Estimate your required weekly hours from course length and deadline, then match directly
          with active cohorts running at that exact speed.
        </p>
      </div>

      {/* Two-Zone Interactive Planner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls (Left 5 cols) */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="total-course-hours" className="text-sm font-semibold text-slate-900">
                Estimated course workload
              </label>
              <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                {courseHours} hours
              </span>
            </div>
            <input
              id="total-course-hours"
              type="range"
              min={12}
              max={160}
              step={4}
              value={courseHours}
              onChange={(e) => setCourseHours(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 font-mono mt-1 tabular-nums">
              <span>12 hrs (Short)</span>
              <span>80 hrs (University)</span>
              <span>160 hrs (Full Track)</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="target-weeks-slider" className="text-sm font-semibold text-slate-900">
                Target completion timeframe
              </label>
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {targetWeeks} weeks
              </span>
            </div>
            <input
              id="target-weeks-slider"
              type="range"
              min={2}
              max={24}
              step={1}
              value={targetWeeks}
              onChange={(e) => setTargetWeeks(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 font-mono mt-1 tabular-nums">
              <span>2 wks</span>
              <span>12 wks</span>
              <span>24 wks</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="study-days-slider" className="text-sm font-semibold text-slate-900">
                Study days per week
              </label>
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {studyDaysPerWeek} days / wk
              </span>
            </div>
            <input
              id="study-days-slider"
              type="range"
              min={1}
              max={7}
              step={1}
              value={studyDaysPerWeek}
              onChange={(e) => setStudyDaysPerWeek(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-900">
              Preferred time window
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Morning', 'Evening', 'Weekend', 'Flexible'] as StudyWindow[]).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setPreferredWindow(win)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    preferredWindow === win
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {win}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <button
              type="button"
              onClick={handleSavePaceProfile}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Apply {Math.round(weeklyHoursNeeded)} hrs/wk to My Match Profile
            </button>
            {appliedNotice && (
              <p className="text-xs text-emerald-700 font-medium text-center">
                Pace profile updated. Cohort match scores now reflect {Math.round(weeklyHoursNeeded)}{' '}
                hrs/wk.
              </p>
            )}
          </div>
        </section>

        {/* Computed Output & Rhythm Visualizer (Right 7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Required weekly pace</div>
              <div className="font-mono text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                {weeklyHoursNeeded.toFixed(1)} hrs
              </div>
              <div className="text-xs text-blue-700 font-medium mt-1">{tierInfo.label}</div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Average study block</div>
              <div className="font-mono text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                {minutesPerSession} min
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Across {studyDaysPerWeek} days/week
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Projected finish date</div>
              <div className="font-mono text-xl font-bold text-slate-900 mt-2 tabular-nums">
                {estimatedFinishDate}
              </div>
              <div className="text-xs text-slate-500 mt-1">Starting Nov 26, 2026</div>
            </div>
          </div>

          {/* 7-Day Rhythm Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Suggested Weekly Study Rhythm
              </h2>
              <span className="text-xs text-slate-500">{preferredWindow} focus blocks</span>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-3">
              {daySchedule.map((item) => (
                <div
                  key={item.day}
                  className={`rounded-lg border p-3 text-center transition-colors ${
                    item.active
                      ? 'bg-blue-50/70 border-blue-200 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <div className="text-xs font-semibold">{item.day}</div>
                  <div className="font-mono text-sm font-semibold mt-2 tabular-nums">
                    {item.active ? `${item.hours}h` : 'Rest'}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">{tierInfo.summary}</p>
          </div>

          {/* Matched Cohorts at This Pace */}
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Active cohorts closest to {weeklyHoursNeeded.toFixed(1)} hrs/week
            </h2>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {matchedCohorts.map(({ cohort, hourDelta }) => {
                const isJoined = userPrefs.joinedCohortIds.includes(cohort.id);
                return (
                  <div
                    key={cohort.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs text-slate-500">
                        {cohort.coursePlatform} ·{' '}
                        <span className="font-mono tabular-nums text-slate-700">
                          {cohort.weeklyHours} hrs/wk
                        </span>{' '}
                        ({hourDelta === 0 ? 'Exact pace match' : `${hourDelta.toFixed(1)} hr diff`})
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        {cohort.courseName}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {cohort.scheduleSummary}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {cohort.targetWeeks} wks
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onJoinOrOpenCohort(cohort.id)}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isJoined
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-blue-700 text-white hover:bg-blue-800'
                      }`}
                    >
                      {isJoined ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Open Room
                        </>
                      ) : (
                        <>
                          Join Cohort
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
