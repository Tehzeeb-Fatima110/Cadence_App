import { Calendar, CheckCircle2, Clock, Plus, Search, SlidersHorizontal, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  computePaceMatchScore,
  getMemberStreakWeeks,
  PACE_TIER_LABELS,
} from '../data/initialCohorts';
import { PaceTier, StudyCohort, StudyWindow, SubjectArea, UserPreferences } from '../types/cohort';
import { StreakBadge } from './StreakBadge';

interface CohortExplorerProps {
  cohorts: StudyCohort[];
  userPrefs: UserPreferences;
  onUpdatePrefs: (partial: Partial<UserPreferences>) => void;
  onJoinOrOpenCohort: (cohortId: string) => void;
  onLeaveCohort: (cohortId: string) => void;
  onOpenCreateModal: () => void;
}

const SUBJECT_FILTERS: ('All' | SubjectArea)[] = [
  'All',
  'Computer Science',
  'Data & AI',
  'Mathematics',
  'Cloud & DevOps',
  'Design Systems',
];

const PACE_FILTERS: ('all' | PaceTier)[] = ['all', 'light', 'steady', 'intensive'];

const WINDOW_OPTIONS: StudyWindow[] = ['Morning', 'Evening', 'Weekend', 'Flexible'];

export function CohortExplorer({
  cohorts,
  userPrefs,
  onUpdatePrefs,
  onJoinOrOpenCohort,
  onLeaveCohort,
  onOpenCreateModal,
}: CohortExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<'All' | SubjectArea>('All');
  const [selectedPace, setSelectedPace] = useState<'all' | PaceTier>('all');
  const [sortBy, setSortBy] = useState<'match' | 'hours' | 'seats'>('match');

  const filteredCohorts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cohorts
      .filter((cohort) => {
        const matchesQuery =
          !q ||
          cohort.courseName.toLowerCase().includes(q) ||
          cohort.coursePlatform.toLowerCase().includes(q) ||
          cohort.subject.toLowerCase().includes(q) ||
          cohort.description.toLowerCase().includes(q);
        const matchesSubject = selectedSubject === 'All' || cohort.subject === selectedSubject;
        const matchesPace = selectedPace === 'all' || cohort.paceTier === selectedPace;
        return matchesQuery && matchesSubject && matchesPace;
      })
      .map((cohort) => ({
        cohort,
        matchScore: computePaceMatchScore(cohort, userPrefs),
      }))
      .sort((a, b) => {
        if (sortBy === 'match') return b.matchScore - a.matchScore;
        if (sortBy === 'hours') return a.cohort.weeklyHours - b.cohort.weeklyHours;
        return (
          b.cohort.maxMembers -
          b.cohort.members.length -
          (a.cohort.maxMembers - a.cohort.members.length)
        );
      });
  }, [cohorts, searchQuery, selectedSubject, selectedPace, sortBy, userPrefs]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSubject('All');
    setSelectedPace('all');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700 mb-1.5">Pace &amp; course directory</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Find your pace-matched study cohort
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl">
            Set your weekly hour budget and preferred study window below. Each cohort is scored in
            real time by how closely its schedule fits yours.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Start New Cohort
        </button>
      </div>

      {/* Personal Pace Calibration Panel */}
      <section
        aria-label="Your pace preferences"
        className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="pace-target-slider"
              className="text-sm font-semibold text-slate-900 flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-700" />
              Your weekly study commitment
            </label>
            <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
              {userPrefs.weeklyHoursTarget} hrs / week
            </span>
          </div>
          <input
            id="pace-target-slider"
            type="range"
            min={2}
            max={18}
            step={1}
            value={userPrefs.weeklyHoursTarget}
            onChange={(e) => onUpdatePrefs({ weeklyHoursTarget: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500 font-mono tabular-nums">
            <span>2 hrs (Light)</span>
            <span>8 hrs (Steady)</span>
            <span>18 hrs (Intensive)</span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-2">
          <span className="block text-sm font-semibold text-slate-900">
            Preferred study window
          </span>
          <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-lg">
            {WINDOW_OPTIONS.map((windowName) => {
              const active = userPrefs.preferredWindow === windowName;
              return (
                <button
                  key={windowName}
                  type="button"
                  onClick={() => onUpdatePrefs({ preferredWindow: windowName })}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {windowName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3 lg:border-l lg:border-slate-200 lg:pl-6 space-y-1">
          <div className="text-xs text-slate-500">Your active cohorts</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {userPrefs.joinedCohortIds.length} joined
          </div>
          <p className="text-xs text-slate-600">
            Matching against {cohorts.length} live study groups
          </p>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses (e.g. CS229, MIT, AWS, Linear Algebra)"
              aria-label="Search courses and cohorts"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Pace Tier Segmented Control */}
            <div
              role="group"
              aria-label="Filter by pace tier"
              className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            >
              {PACE_FILTERS.map((tier) => {
                const active = selectedPace === tier;
                const label =
                  tier === 'all' ? 'All Paces' : PACE_TIER_LABELS[tier].label.replace(' Pace', '');
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelectedPace(tier)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Sort cohorts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'match' | 'hours' | 'seats')}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
            >
              <option value="match">Sort: Best Pace Match</option>
              <option value="hours">Sort: Lowest Weekly Hours</option>
              <option value="seats">Sort: Most Open Seats</option>
            </select>
          </div>
        </div>

        {/* Subject Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SUBJECT_FILTERS.map((subject) => {
            const active = selectedSubject === subject;
            return (
              <button
                key={subject}
                type="button"
                onClick={() => setSelectedSubject(subject)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {subject}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cohort Grid */}
      {filteredCohorts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            No cohorts match those exact filters
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try clearing your subject or pace filter, or start a new study cohort for your course so
            learners with your schedule can join you.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Create This Cohort
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCohorts.map(({ cohort, matchScore }) => {
            const isJoined = userPrefs.joinedCohortIds.includes(cohort.id);
            const isFull = !isJoined && cohort.members.length >= cohort.maxMembers;
            const seatsRemaining = Math.max(0, cohort.maxMembers - cohort.members.length);
            const progressPercent = Math.round((cohort.currentWeek / cohort.targetWeeks) * 100);

            return (
              <article
                key={cohort.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  {/* Quiet 1-line text kicker, zero pills */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">
                      {cohort.coursePlatform} · {cohort.subject}
                    </span>
                    <span className="font-mono font-semibold text-blue-700 tabular-nums shrink-0">
                      {matchScore}% match
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900 leading-snug">
                    {cohort.courseName}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {cohort.description}
                  </p>

                  {/* Unboxed schedule & pace specs */}
                  <dl className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <dd className="font-mono tabular-nums font-medium">
                        {cohort.weeklyHours} hrs/wk
                      </dd>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <dd className="font-mono tabular-nums">
                        {cohort.members.length}/{cohort.maxMembers} · {seatsRemaining} open
                      </dd>
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5 text-slate-600">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <dd className="truncate">
                        {cohort.studyWindow} · {cohort.scheduleSummary}
                      </dd>
                    </div>
                  </dl>

                  {/* Cohort Learners & Consecutive Goal Streaks */}
                  <div className="mt-4 pt-3.5 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Cohort learners</span>
                      <span>Goal streak</span>
                    </div>
                    <ul className="space-y-1.5">
                      {cohort.members.slice(0, 3).map((member) => {
                        const weeks = getMemberStreakWeeks(member);
                        return (
                          <li
                            key={member.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-medium text-slate-800 truncate">
                              {member.name}
                            </span>
                            <StreakBadge weeks={weeks} />
                          </li>
                        );
                      })}
                    </ul>
                    {cohort.members.length > 3 && (
                      <p className="text-[11px] text-slate-500">
                        +{cohort.members.length - 3} more learner
                        {cohort.members.length - 3 === 1 ? '' : 's'} in cohort
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200 space-y-4">
                  {/* Week Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Week {cohort.currentWeek} of {cohort.targetWeeks}
                      </span>
                      <span className="font-mono text-slate-700 tabular-nums">
                        {progressPercent}% elapsed
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full transition-all duration-200"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => onJoinOrOpenCohort(cohort.id)}
                      className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap ${
                        isJoined
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : isFull
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-blue-700 text-white hover:bg-blue-800'
                      }`}
                    >
                      {isJoined ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Open Study Room
                        </>
                      ) : isFull ? (
                        'Cohort Full'
                      ) : (
                        'Join Cohort'
                      )}
                    </button>

                    {isJoined && (
                      <button
                        type="button"
                        onClick={() => onLeaveCohort(cohort.id)}
                        className="px-3 py-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Leave
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
