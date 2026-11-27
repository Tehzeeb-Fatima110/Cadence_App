import {
  AlertCircle,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  ThumbsUp,
  TrendingUp,
  Video,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getMemberStreakWeeks } from '../data/initialCohorts';
import { AppView, LearnerStatus, StudyCohort, StudyNote, UserPreferences } from '../types/cohort';
import { CreateMeetModal } from './CreateMeetModal';
import { GoogleSignInButton } from './GoogleSignInButton';
import { ResilientImage } from './ResilientImage';
import { StreakBadge } from './StreakBadge';

interface StudyRoomProps {
  cohorts: StudyCohort[];
  userPrefs: UserPreferences;
  isGoogleAuthenticated: boolean;
  googleUserEmail?: string | null;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onSelectRoomCohort: (cohortId: string) => void;
  onToggleModule: (cohortId: string, moduleId: string) => void;
  onLogStudyMinutes: (cohortId: string, minutes: number) => void;
  onToggleRsvp: (cohortId: string) => void;
  onAddNote: (cohortId: string, category: StudyNote['category'], content: string) => void;
  onToggleHelpful: (cohortId: string, noteId: string) => void;
  onAddReply: (cohortId: string, noteId: string, content: string) => void;
  onAddCohortInvitee: (cohortId: string, email: string) => void;
  onSaveCohortMeeting: (
    cohortId: string,
    details: {
      title: string;
      scheduledTime: string;
      fixedDateIso: string;
      durationMinutes: number;
      meetLink: string;
      calendarEventLink?: string;
      invitedEmails: string[];
    }
  ) => void;
  onNavigate: (view: AppView) => void;
}

function StatusLabel({ status }: { status: LearnerStatus }) {
  if (status === 'Ahead') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 whitespace-nowrap">
        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
        Ahead
      </span>
    );
  }
  if (status === 'Needs Check-in') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        Needs Check-in
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      On Track
    </span>
  );
}

export function StudyRoom({
  cohorts,
  userPrefs,
  isGoogleAuthenticated,
  googleUserEmail,
  onGoogleSignIn,
  onGoogleSignOut,
  onSelectRoomCohort,
  onToggleModule,
  onLogStudyMinutes,
  onToggleRsvp,
  onAddNote,
  onToggleHelpful,
  onAddReply,
  onAddCohortInvitee,
  onSaveCohortMeeting,
  onNavigate,
}: StudyRoomProps) {
  const joinedCohorts = cohorts.filter((c) => userPrefs.joinedCohortIds.includes(c.id));
  const activeCohort =
    joinedCohorts.find((c) => c.id === userPrefs.activeRoomCohortId) || joinedCohorts[0];

  // Focus timer state
  const [presetMinutes, setPresetMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [sessionLoggedBanner, setSessionLoggedBanner] = useState<string>('');

  // Feed state
  const [noteFilter, setNoteFilter] = useState<'All' | StudyNote['category']>('All');
  const [noteCategory, setNoteCategory] = useState<StudyNote['category']>('Milestone');
  const [noteText, setNoteText] = useState('');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Meet & Invites state
  const [isCreateMeetOpen, setIsCreateMeetOpen] = useState(false);
  const [copiedMeetLink, setCopiedMeetLink] = useState(false);
  const [inviteEmailDraft, setInviteEmailDraft] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (activeCohort) {
            onLogStudyMinutes(activeCohort.id, presetMinutes);
            setSessionLoggedBanner(
              `Completed ${presetMinutes}-minute focus block and logged to your cohort.`
            );
          }
          return presetMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, activeCohort, presetMinutes, onLogStudyMinutes]);

  const handleSelectPreset = (mins: number) => {
    setIsRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleManualLogBlock = () => {
    if (!activeCohort) return;
    const elapsedSeconds = presetMinutes * 60 - secondsLeft;
    const minsToLog = elapsedSeconds >= 60 ? Math.round(elapsedSeconds / 60) : presetMinutes;
    onLogStudyMinutes(activeCohort.id, minsToLog);
    setIsRunning(false);
    setSecondsLeft(presetMinutes * 60);
    setSessionLoggedBanner(`Logged ${minsToLog} minutes to ${activeCohort.courseName}.`);
    window.setTimeout(() => setSessionLoggedBanner(''), 4000);
  };

  const handleCopyMeetLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedMeetLink(true);
      window.setTimeout(() => setCopiedMeetLink(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleAddInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCohort) return;
    const clean = inviteEmailDraft.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setInviteError('Please enter a valid email address.');
      return;
    }
    onAddCohortInvitee(activeCohort.id, clean);
    setInviteEmailDraft('');
    setInviteError('');
  };

  const handleHeaderGoogleLogin = async () => {
    setAuthError('');
    try {
      await onGoogleSignIn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  if (!activeCohort) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-slate-900">
          You have not joined a study cohort yet
        </h1>
        <p className="text-base text-slate-600 max-w-lg mx-auto">
          Join a cohort matched to your course and weekly hours to unlock shared syllabus
          checklists, live group focus timers, and scheduled Google Meet discussions.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            Browse Open Cohorts
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            Calculate My Pace
          </button>
        </div>
      </div>
    );
  }

  const completedModulesCount = activeCohort.syllabus.filter((m) => m.completedByUser).length;
  const userCompletionPct = Math.round(
    (completedModulesCount / Math.max(1, activeCohort.syllabus.length)) * 100
  );

  const avgGroupHours =
    activeCohort.members.reduce((sum, m) => sum + m.hoursLoggedThisWeek, 0) /
    Math.max(1, activeCohort.members.length);
  const currentUserMember = activeCohort.members.find((m) => m.isCurrentUser);
  const userWeeklyHours = currentUserMember?.hoursLoggedThisWeek ?? 0;

  const formattedMins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const formattedSecs = String(secondsLeft % 60).padStart(2, '0');

  const visibleNotes = activeCohort.notes.filter(
    (n) => noteFilter === 'All' || n.category === noteFilter
  );

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onAddNote(activeCohort.id, noteCategory, noteText.trim());
    setNoteText('');
  };

  const handleSubmitReply = (noteId: string) => {
    const text = (replyDrafts[noteId] || '').trim();
    if (!text) return;
    onAddReply(activeCohort.id, noteId, text);
    setReplyDrafts((prev) => ({ ...prev, [noteId]: '' }));
    setReplyOpenId(null);
  };

  const pendingInvitedEmails = (activeCohort.invitedEmails || []).filter(
    (email) => !activeCohort.members.some((m) => m.email?.toLowerCase() === email.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Cohort Switcher & Google Calendar Connection Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500">
            {activeCohort.coursePlatform} · {activeCohort.subject} · Week {activeCohort.currentWeek}{' '}
            of {activeCohort.targetWeeks}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {activeCohort.courseName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {joinedCohorts.length > 1 && (
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
              {joinedCohorts.map((cohort) => {
                const active = cohort.id === activeCohort.id;
                return (
                  <button
                    key={cohort.id}
                    type="button"
                    onClick={() => onSelectRoomCohort(cohort.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 max-w-[180px] truncate ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cohort.courseName}
                  </button>
                );
              })}
            </div>
          )}

          {isGoogleAuthenticated ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate max-w-[180px]">{googleUserEmail || 'Google Connected'}</span>
              <button
                type="button"
                onClick={onGoogleSignOut}
                className="text-slate-500 hover:text-slate-900 underline ml-1 cursor-pointer whitespace-nowrap"
              >
                Sign out
              </button>
            </div>
          ) : (
            <GoogleSignInButton onClick={handleHeaderGoogleLogin} label="Sign in with Google" />
          )}
        </div>
      </div>

      {authError && (
        <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {authError}
        </div>
      )}

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Primary Column (65%) */}
        <div className="lg:col-span-8 space-y-8">
          {/* Shared Syllabus Milestones */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Shared Weekly Milestones
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Check off modules as you finish them to keep your pace status aligned with peers.
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                  {completedModulesCount}/{activeCohort.syllabus.length} completed ({userCompletionPct}%)
                </span>
              </div>
            </div>

            <ul className="divide-y divide-slate-200">
              {activeCohort.syllabus.map((mod) => {
                const isCurrentWeek = mod.weekNumber === activeCohort.currentWeek;
                return (
                  <li key={mod.id}>
                    <label className="flex items-start sm:items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50/80 transition-colors cursor-pointer">
                      <div className="flex items-start gap-3.5">
                        <input
                          type="checkbox"
                          checked={mod.completedByUser}
                          onChange={() => onToggleModule(activeCohort.id, mod.id)}
                          className="mt-1 sm:mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                        />
                        <div>
                          <div
                            className={`text-sm font-medium ${
                              mod.completedByUser
                                ? 'text-slate-500 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {mod.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Target Week {mod.weekNumber} ·{' '}
                            <span className="font-mono tabular-nums">
                              {mod.estimatedHours} hrs est.
                            </span>
                            {isCurrentWeek ? ' · Current Cohort Focus' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
                        {mod.peersCompletedCount}/{activeCohort.members.length} peers done
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Peer Pace Matrix & Member Email Invites */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Cohort Pace Matrix &amp; Member Roster
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Target commitment:{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    {activeCohort.weeklyHours} hrs/week
                  </span>{' '}
                  · {activeCohort.scheduleSummary}
                </p>
              </div>
              <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                {activeCohort.members.length} learners
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Learner</th>
                    <th className="py-3 px-4">Current Module</th>
                    <th className="py-3 px-4 text-right">This Week</th>
                    <th className="py-3 px-4 text-right">Streak</th>
                    <th className="py-3 px-6 text-right">Pace Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {activeCohort.members.map((member) => {
                    const streakWeeks = getMemberStreakWeeks(member);
                    return (
                      <tr
                        key={member.id}
                        className={member.isCurrentUser ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-semibold shrink-0">
                              {member.avatarUrl ? (
                                <ResilientImage
                                  src={member.avatarUrl}
                                  alt={member.name}
                                  fallbackTitle={member.initials}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                member.initials
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-slate-900 whitespace-nowrap">
                                  {member.name}
                                  {member.isCurrentUser && ' (Active)'}
                                </span>
                                <StreakBadge weeks={streakWeeks} />
                              </div>
                              <div className="text-xs text-slate-500 truncate max-w-[230px]">
                                {member.role}
                                {member.email ? ` · ${member.email}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[200px] truncate">
                          {member.currentModule}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                          {member.hoursLoggedThisWeek.toFixed(1)} / {member.targetHoursPerWeek} hrs
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {streakWeeks} {streakWeeks === 1 ? 'wk' : 'wks'}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <StatusLabel status={member.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add / Invite Peer Email to Cohort */}
            <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200 space-y-3">
              <form onSubmit={handleAddInviteSubmit} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={inviteEmailDraft}
                    onChange={(e) => {
                      setInviteEmailDraft(e.target.value);
                      if (inviteError) setInviteError('');
                    }}
                    placeholder="Add a peer email to include them in future Google Meet invites..."
                    aria-label="Invite peer email"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Cohort Invites
                </button>
              </form>

              {inviteError && <p className="text-xs text-amber-800">{inviteError}</p>}

              {pendingInvitedEmails.length > 0 && (
                <p className="text-xs text-slate-600">
                  Invited emails awaiting first join:{' '}
                  <span className="font-mono text-slate-800">
                    {pendingInvitedEmails.join(' · ')}
                  </span>
                </p>
              )}
            </div>
          </section>

          {/* Group Study Feed & Check-ins */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Group Check-ins &amp; Study Notes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Share milestone wins, syllabus blockers, or coordinate pair debugging.
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                {(['All', 'Milestone', 'Question', 'Check-in'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setNoteFilter(tab)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      noteFilter === tab
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmitNote} className="p-6 border-b border-slate-200 space-y-3">
              <div className="flex items-center gap-2">
                <label htmlFor="note-category" className="text-xs font-medium text-slate-600">
                  Update type:
                </label>
                <select
                  id="note-category"
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value as StudyNote['category'])}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  <option value="Milestone">Milestone</option>
                  <option value="Question">Question</option>
                  <option value="Check-in">Check-in</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Post what module you finished or ask your cohort a question..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!noteText.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Post to Cohort
                </button>
              </div>
            </form>

            {visibleNotes.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No {noteFilter === 'All' ? '' : noteFilter.toLowerCase()} notes posted in this
                cohort yet. Share your progress above to kick off today&rsquo;s check-in.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {visibleNotes.map((note) => (
                  <article key={note.id} className="p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700">
                          {note.authorInitials}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {note.authorName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {note.authorRole} · {note.category} · {note.timestamp}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{note.content}</p>

                    <div className="flex items-center gap-4 pt-1">
                      <button
                        type="button"
                        onClick={() => onToggleHelpful(activeCohort.id, note.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          note.likedByUser
                            ? 'text-blue-700'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{note.helpfulCount}</span> Helpful
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setReplyOpenId((prev) => (prev === note.id ? null : note.id))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Reply ({note.replies.length})
                      </button>
                    </div>

                    {note.replies.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5 pl-4">
                        {note.replies.map((reply) => (
                          <div key={reply.id} className="text-xs">
                            <span className="font-semibold text-slate-900">{reply.authorName}</span>{' '}
                            <span className="text-slate-400">· {reply.timestamp}</span>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">{reply.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {replyOpenId === note.id && (
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[note.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [note.id]: e.target.value }))
                          }
                          placeholder="Write a concise reply..."
                          className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitReply(note.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Utility Column (35%) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Fixed Discussion Date & Google Meet Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-blue-700">
                Fixed cohort meeting &amp; Google Meet
              </span>
              <CalendarCheck className="w-4 h-4 text-slate-400" />
            </div>

            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                {activeCohort.upcomingSession.title}
              </h2>
              <p className="mt-2 text-xs font-medium text-slate-800">
                Fixed Date:{' '}
                <span className="font-mono tabular-nums">
                  {activeCohort.upcomingSession.scheduledTime}
                </span>{' '}
                ·{' '}
                <span className="font-mono tabular-nums">
                  {activeCohort.upcomingSession.durationMinutes} min
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Hosted by {activeCohort.upcomingSession.hostName} ·{' '}
                <span className="font-mono tabular-nums">
                  {activeCohort.upcomingSession.attendeeCount} attending
                </span>
              </p>
            </div>

            {activeCohort.upcomingSession.meetLink ? (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-blue-700" />
                    Google Meet Link Ready
                  </div>
                  <div className="font-mono text-xs text-blue-700 break-all">
                    {activeCohort.upcomingSession.meetLink}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={activeCohort.upcomingSession.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Join Google Meet
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyMeetLink(activeCohort.upcomingSession.meetLink!)}
                    aria-label="Copy Google Meet link"
                    className="px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedMeetLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                {activeCohort.upcomingSession.calendarEventLink && (
                  <a
                    href={activeCohort.upcomingSession.calendarEventLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2"
                  >
                    Open in Google Calendar
                  </a>
                )}

                {activeCohort.upcomingSession.invitedEmails &&
                  activeCohort.upcomingSession.invitedEmails.length > 0 && (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Invited ({activeCohort.upcomingSession.invitedEmails.length}):{' '}
                      <span className="font-mono text-slate-700 break-all">
                        {activeCohort.upcomingSession.invitedEmails.join(' · ')}
                      </span>
                    </p>
                  )}
              </div>
            ) : (
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  No Google Meet link generated yet for this fixed session. Create one now to invite
                  all cohort members by email.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsCreateMeetOpen(true)}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Video className="w-4 h-4" />
                {activeCohort.upcomingSession.meetLink
                  ? 'Schedule New Google Meet'
                  : 'Create Google Meet'}
              </button>

              <button
                type="button"
                onClick={() => onToggleRsvp(activeCohort.id)}
                className={`w-full py-2 px-4 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  activeCohort.upcomingSession.rsvpedByUser
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                }`}
              >
                {activeCohort.upcomingSession.rsvpedByUser ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Attendance Confirmed
                  </>
                ) : (
                  'Confirm Attendance'
                )}
              </button>
            </div>
          </section>

          {/* Live Focus Session Timer */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Focus Session Timer</h2>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[15, 25, 50].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSelectPreset(mins)}
                  className={`flex-1 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer tabular-nums ${
                    presetMinutes === mins
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>

            <div className="py-6 border-t border-b border-slate-200 text-center">
              <div className="font-mono text-5xl font-semibold text-slate-900 tabular-nums tracking-tight">
                {formattedMins}:{formattedSecs}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                {isRunning
                  ? 'Focus block in progress'
                  : 'Log completed blocks directly to your cohort hours'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRunning((prev) => !prev)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Start Focus
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(presetMinutes * 60);
                }}
                aria-label="Reset timer"
                className="p-2.5 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleManualLogBlock}
              className="w-full py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Log {presetMinutes}m Study Block Now
            </button>

            {sessionLoggedBanner && (
              <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {sessionLoggedBanner}
              </div>
            )}
          </section>

          {/* Weekly Pace Alignment Summary */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Weekly Pace Alignment
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Your hours logged</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {userWeeklyHours.toFixed(1)} / {activeCohort.weeklyHours} hrs
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 rounded-full transition-all duration-200"
                    style={{
                      width: `${Math.min(100, (userWeeklyHours / activeCohort.weeklyHours) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600">Cohort peer average</span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    {avgGroupHours.toFixed(1)} / {activeCohort.weeklyHours} hrs
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-700 rounded-full transition-all duration-200"
                    style={{
                      width: `${Math.min(100, (avgGroupHours / activeCohort.weeklyHours) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500 pt-2 border-t border-slate-200 leading-relaxed">
              Today&rsquo;s logged focus:{' '}
              <span className="font-mono font-medium text-slate-800 tabular-nums">
                {userPrefs.focusMinutesToday} min
              </span>
              . Staying within 1.5 hours of the group average keeps your cohort synchronized.
            </p>
          </section>
        </aside>
      </div>

      <CreateMeetModal
        isOpen={isCreateMeetOpen}
        cohort={activeCohort}
        isGoogleAuthenticated={isGoogleAuthenticated}
        googleUserEmail={googleUserEmail}
        onGoogleSignIn={onGoogleSignIn}
        onClose={() => setIsCreateMeetOpen(false)}
        onMeetingCreated={onSaveCohortMeeting}
      />
    </div>
  );
}
