import { ArrowRight, CheckCircle2, Clock, Users } from 'lucide-react';
import { ASSET_IMAGES, computePaceMatchScore, PACE_TIER_LABELS } from '../data/initialCohorts';
import { AppView, StudyCohort, UserPreferences } from '../types/cohort';
import { ResilientImage } from './ResilientImage';
import { WeeklyProgressChart } from './WeeklyProgressChart';

interface OverviewPageProps {
  cohorts: StudyCohort[];
  userPrefs: UserPreferences;
  onNavigate: (view: AppView) => void;
  onJoinOrOpenCohort: (cohortId: string) => void;
}

const OUTCOME_METRICS = [
  {
    value: '84%',
    label: 'Cohort completion rate',
    context: 'Compared to 12% solo self-paced baseline',
  },
  {
    value: '6–8',
    label: 'Learners per study pod',
    context: 'Small enough that every absence is noticed',
  },
  {
    value: '4–15 hrs',
    label: 'Matched weekly pace tiers',
    context: 'Grouped by hours per week, not just topic',
  },
  {
    value: '2x / wk',
    label: 'Live accountability sessions',
    context: 'Synchronized problem drills and milestone reviews',
  },
];

const WORKFLOW_STEPS = [
  {
    number: '01.',
    title: 'Match by course and weekly hours',
    description:
      'Self-paced courses fail when learners commit to mismatched schedules. Select your exact course and realistic weekly study budget—4, 8, or 14 hours—to join peers moving at the same speed.',
  },
  {
    number: '02.',
    title: 'Lock in shared weekly milestones',
    description:
      'Every cohort breaks the syllabus into weekly checkpoints. See which modules your pod has checked off, compare hours logged, and spot right away when someone needs a hand.',
  },
  {
    number: '03.',
    title: 'Stay on track in live study rooms',
    description:
      'Run timed focus blocks together, log your session minutes directly to your cohort matrix, and RSVP to twice-weekly walkthroughs so finishing becomes the default.',
  },
];

export function OverviewPage({
  cohorts,
  userPrefs,
  onNavigate,
  onJoinOrOpenCohort,
}: OverviewPageProps) {
  const featuredCohorts = cohorts.slice(0, 3);

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-700 mb-3">
                Course &amp; pace-matched study groups
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-slate-900 leading-[1.08] max-w-xl">
                Study alongside learners moving at your exact pace
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Online courses leave you studying alone until motivation fades. Cadence pairs you
                with small groups enrolled in the same course with matching weekly hours so everyone
                hits every milestone on schedule.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                >
                  Find Your Pace Cohort
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="px-4 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Calculate Weekly Pace
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>Active tracks: Computer Science · Data &amp; AI · Mathematics · Cloud</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {cohorts.length} open cohorts enrolling this week
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage
                  src={ASSET_IMAGES.heroStudyCohort}
                  alt="Small group of learners studying together around an oak table with laptops and notebooks"
                  fallbackTitle="Peer Study Cohort Session"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-6">
                  <p className="text-xs font-mono text-slate-200 tabular-nums">
                    Cohort Pod · 8 hrs/wk · Week 3 of 10
                  </p>
                  <p className="mt-1 text-sm font-medium text-white max-w-md">
                    Shared weekly deadlines turn self-paced lectures into a dependable group rhythm.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column full-width metrics strip below hero */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {OUTCOME_METRICS.map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-slate-900">{metric.label}</div>
                <p className="text-xs text-slate-500 leading-relaxed">{metric.context}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Weekly Progress Chart (Hours Logged vs Target Hours over Past Month) */}
      <WeeklyProgressChart cohorts={cohorts} userPrefs={userPrefs} />

      {/* How Pace Matching Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-sm font-medium text-blue-700 mb-2">How it works</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Why shared pace beats solo willpower
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-white">
                <ResilientImage
                  src={ASSET_IMAGES.cohortCodingRoom}
                  alt="Two learners reviewing software architecture diagrams together"
                  fallbackTitle="Live Peer Review"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-white">
                <ResilientImage
                  src={ASSET_IMAGES.cohortDesignMath}
                  alt="Study notebooks with calculus graphs and tablet on a clean desk"
                  fallbackTitle="Weekly Syllabus Milestones"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Every cohort caps at 6 to 10 learners so no one gets lost in a noisy mega-channel.
              When everyone commits to the same weekly hour tier, discussions stay on the exact
              module you are studying tonight.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-b border-slate-200 bg-white rounded-xl border border-slate-200">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.number} className="p-6 sm:p-7 flex gap-5 items-start">
                <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums shrink-0 pt-0.5">
                  {step.number}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Active Cohorts Preview */}
      <section className="bg-white border-t border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-sm font-medium text-blue-700 mb-1.5">Active study groups</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Cohorts synchronized by weekly hours
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              Browse all {cohorts.length} cohorts
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredCohorts.map((cohort) => {
              const isJoined = userPrefs.joinedCohortIds.includes(cohort.id);
              const matchScore = computePaceMatchScore(cohort, userPrefs);
              const tierInfo = PACE_TIER_LABELS[cohort.paceTier];

              return (
                <article
                  key={cohort.id}
                  className="flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">
                        {cohort.coursePlatform} · {cohort.subject}
                      </span>
                      <span className="font-mono font-medium text-blue-700 tabular-nums shrink-0">
                        {matchScore}% match
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold text-slate-900 leading-snug">
                      {cohort.courseName}
                    </h3>

                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {cohort.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-200 space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono tabular-nums">
                          {cohort.weeklyHours} hrs/wk
                        </span>
                        <span className="text-slate-400">· {tierInfo.label.split(' ')[0]}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-700 justify-end">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono tabular-nums">
                          {cohort.members.length}/{cohort.maxMembers} seats
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onJoinOrOpenCohort(cohort.id)}
                      className={`w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                        isJoined
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                      }`}
                    >
                      {isJoined ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Open Study Room
                        </>
                      ) : (
                        'Join Cohort & Enter Room'
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Attributable Learner Outcomes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8">
          <p className="text-sm font-medium text-blue-700 mb-1.5">Learner outcomes</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Built for people finishing hard courses together
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <figure className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <blockquote className="text-base text-slate-700 leading-relaxed">
              &ldquo;I abandoned Stanford CS229 twice in Week 3 when work got busy. Joining an
              8-hour evening cohort gave me five peers doing the exact same problem set every
              Thursday—we finished all ten modules on schedule.&rdquo;
            </blockquote>
            <figcaption className="flex items-center gap-4 pt-4 border-t border-slate-200">
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                <ResilientImage
                  src={ASSET_IMAGES.avatarLearner1}
                  alt="Portrait of Hannah Lin"
                  fallbackTitle="HL"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Hannah Lin</div>
                <div className="text-xs text-slate-500">
                  Data Analyst · Completed CS229 in 10 weeks (8 hrs/wk cohort)
                </div>
              </div>
            </figcaption>
          </figure>

          <figure className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
            <blockquote className="text-base text-slate-700 leading-relaxed">
              &ldquo;Most study Discord servers have 4,000 members all on different chapters.
              Matching strictly on 14 hours a week meant my MIT 6.824 pod hit Raft Lab 2B on the
              same weekend and debugged concurrency races together.&rdquo;
            </blockquote>
            <figcaption className="flex items-center gap-4 pt-4 border-t border-slate-200">
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                <ResilientImage
                  src={ASSET_IMAGES.avatarLearner2}
                  alt="Portrait of David Okafor"
                  fallbackTitle="DO"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">David Okafor</div>
                <div className="text-xs text-slate-500">
                  Backend Engineer · Completed MIT 6.824 in 12 weeks (14 hrs/wk cohort)
                </div>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
