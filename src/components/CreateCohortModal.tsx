import { Mail, Plus, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getPaceTierForHours } from '../data/initialCohorts';
import { StudyCohort, StudyWindow, SubjectArea } from '../types/cohort';

interface CreateCohortModalProps {
  isOpen: boolean;
  defaultUserName: string;
  defaultUserEmail: string;
  onClose: () => void;
  onCreateCohort: (cohort: StudyCohort) => void;
}

const SUBJECT_OPTIONS: SubjectArea[] = [
  'Computer Science',
  'Data & AI',
  'Mathematics',
  'Cloud & DevOps',
  'Design Systems',
];

const WINDOW_OPTIONS: StudyWindow[] = ['Morning', 'Evening', 'Weekend', 'Flexible'];

export function CreateCohortModal({
  isOpen,
  defaultUserName,
  defaultUserEmail,
  onClose,
  onCreateCohort,
}: CreateCohortModalProps) {
  const [courseName, setCourseName] = useState('');
  const [coursePlatform, setCoursePlatform] = useState('');
  const [subject, setSubject] = useState<SubjectArea>('Computer Science');
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [targetWeeks, setTargetWeeks] = useState(8);
  const [studyWindow, setStudyWindow] = useState<StudyWindow>('Evening');
  const [scheduleSummary, setScheduleSummary] = useState('Tue & Thu · 19:00 UTC');
  const [maxMembers, setMaxMembers] = useState(8);
  const [firstMilestone, setFirstMilestone] = useState('Week 1: Core Concepts & Environment Setup');
  const [creatorEmail, setCreatorEmail] = useState(defaultUserEmail);
  const [inviteEmailInput, setInviteEmailInput] = useState('');
  const [invitedEmails, setInvitedEmails] = useState<string[]>([]);
  const [fixedMeetingDate, setFixedMeetingDate] = useState('2026-11-29');
  const [fixedMeetingTime, setFixedMeetingTime] = useState('19:00');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (defaultUserEmail && !creatorEmail) {
      setCreatorEmail(defaultUserEmail);
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, defaultUserEmail, creatorEmail]);

  if (!isOpen) return null;

  const handleAddInvite = () => {
    const rawParts = inviteEmailInput
      .split(/[\s,;]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

    if (rawParts.length === 0) return;

    const invalid = rawParts.find((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    if (invalid) {
      setError(`"${invalid}" is not a valid email address.`);
      return;
    }

    setInvitedEmails((prev) => Array.from(new Set([...prev, ...rawParts])));
    setInviteEmailInput('');
    setError('');
  };

  const handleRemoveInvite = (emailToRemove: string) => {
    setInvitedEmails((prev) => prev.filter((email) => email !== emailToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim() || !coursePlatform.trim()) {
      setError('Please enter both a course title and learning platform.');
      return;
    }

    const cleanCreatorEmail = creatorEmail.trim().toLowerCase();
    if (cleanCreatorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCreatorEmail)) {
      setError('Please enter a valid email address for yourself.');
      return;
    }

    const cleanCourse = courseName.trim();
    const cleanPlatform = coursePlatform.trim();
    const newId = `cohort-${Date.now()}`;
    const paceTier = getPaceTierForHours(weeklyHours);

    const parsedDate = new Date(`${fixedMeetingDate}T${fixedMeetingTime}:00`);
    const fixedDateIso = Number.isNaN(parsedDate.getTime())
      ? undefined
      : parsedDate.toISOString();
    const formattedMeeting = Number.isNaN(parsedDate.getTime())
      ? scheduleSummary.trim() || 'Sat · 18:00'
      : parsedDate.toLocaleString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });

    const syllabusModules = Array.from({ length: Math.min(targetWeeks, 6) }, (_, idx) => ({
      id: `${newId}-syl-${idx + 1}`,
      weekNumber: idx + 1,
      title:
        idx === 0
          ? firstMilestone.trim() || `Week 1: ${cleanCourse} Foundations`
          : `Week ${idx + 1}: Core Module ${idx + 1} & Practice`,
      estimatedHours: weeklyHours,
      completedByUser: false,
      peersCompletedCount: 0,
    }));

    const organizerName = defaultUserName && defaultUserName !== 'You' ? defaultUserName : 'You';
    const organizerInitials =
      organizerName === 'You'
        ? 'YO'
        : organizerName
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

    const newCohort: StudyCohort = {
      id: newId,
      courseName: cleanCourse,
      coursePlatform: cleanPlatform,
      subject,
      paceTier,
      weeklyHours,
      targetWeeks,
      currentWeek: 1,
      studyWindow,
      scheduleSummary: scheduleSummary.trim() || `${studyWindow} Check-ins`,
      timezoneLabel: 'Global (UTC)',
      startDate: 'Nov 27, 2026',
      maxMembers,
      description: `Learner-led study group completing ${cleanCourse} on ${cleanPlatform} at ${weeklyHours} hours per week over ${targetWeeks} weeks.`,
      invitedEmails,
      upcomingSession: {
        id: `${newId}-sess-1`,
        title: `Kickoff Discussion: ${cleanCourse} Week 1 Alignment`,
        scheduledTime: formattedMeeting,
        fixedDateIso,
        durationMinutes: 60,
        hostName: organizerName,
        attendeeCount: 1,
        rsvpedByUser: true,
        invitedEmails,
      },
      members: [
        {
          id: `${newId}-you`,
          name: organizerName,
          initials: organizerInitials,
          email: cleanCreatorEmail || undefined,
          role: 'Cohort Founder',
          currentModule: syllabusModules[0].title,
          hoursLoggedThisWeek: 0,
          targetHoursPerWeek: weeklyHours,
          streakDays: 1,
          streakWeeks: 0,
          status: 'On Track',
          isCurrentUser: true,
        },
      ],
      syllabus: syllabusModules,
      notes: [
        {
          id: `${newId}-note-1`,
          authorName: organizerName,
          authorInitials: organizerInitials,
          authorRole: 'Cohort Founder',
          timestamp: 'Just now',
          category: 'Check-in',
          content:
            invitedEmails.length > 0
              ? `Opened this ${weeklyHours} hrs/wk study cohort for ${cleanCourse} and added ${invitedEmails.length} invitee email(s). Open "Create Google Meet" to send calendar links.`
              : `Opened this ${weeklyHours} hrs/wk study cohort for ${cleanCourse}. Looking forward to staying on schedule together.`,
          helpfulCount: 0,
          likedByUser: false,
          replies: [],
        },
      ],
    };

    onCreateCohort(newCohort);
    setCourseName('');
    setCoursePlatform('');
    setInvitedEmails([]);
    setInviteEmailInput('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-cohort-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="create-cohort-title" className="font-display text-xl font-bold text-slate-900">
              Start a Pace-Matched Cohort
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Set the course, weekly study commitment, fixed meeting date, and member invites.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="course-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                Course Title
              </label>
              <input
                id="course-name"
                type="text"
                value={courseName}
                onChange={(e) => {
                  setCourseName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Fast.ai Practical Deep Learning"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="course-platform" className="block text-sm font-medium text-slate-800 mb-1.5">
                Platform or Institution
              </label>
              <input
                id="course-platform"
                type="text"
                value={coursePlatform}
                onChange={(e) => {
                  setCoursePlatform(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Coursera, MIT OCW, Udemy"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="subject-area" className="block text-sm font-medium text-slate-800 mb-1.5">
                Subject Area
              </label>
              <select
                id="subject-area"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectArea)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="study-window" className="block text-sm font-medium text-slate-800 mb-1.5">
                Preferred Study Window
              </label>
              <select
                id="study-window"
                value={studyWindow}
                onChange={(e) => setStudyWindow(e.target.value as StudyWindow)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              >
                {WINDOW_OPTIONS.map((win) => (
                  <option key={win} value={win}>
                    {win}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="weekly-hours" className="text-sm font-medium text-slate-800">
                  Weekly Pace
                </label>
                <span className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                  {weeklyHours} hrs/wk
                </span>
              </div>
              <input
                id="weekly-hours"
                type="range"
                min={2}
                max={20}
                step={1}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="target-weeks" className="text-sm font-medium text-slate-800">
                  Duration
                </label>
                <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                  {targetWeeks} wks
                </span>
              </div>
              <input
                id="target-weeks"
                type="range"
                min={3}
                max={16}
                step={1}
                value={targetWeeks}
                onChange={(e) => setTargetWeeks(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="max-members" className="text-sm font-medium text-slate-800">
                  Pod Cap
                </label>
                <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                  {maxMembers} learners
                </span>
              </div>
              <input
                id="max-members"
                type="range"
                min={4}
                max={12}
                step={1}
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Fixed Discussion Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div>
              <label htmlFor="fixed-meet-date" className="block text-sm font-medium text-slate-800 mb-1.5">
                First Discussion Date
              </label>
              <input
                id="fixed-meet-date"
                type="date"
                value={fixedMeetingDate}
                onChange={(e) => setFixedMeetingDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="fixed-meet-time" className="block text-sm font-medium text-slate-800 mb-1.5">
                Discussion Start Time
              </label>
              <input
                id="fixed-meet-time"
                type="time"
                value={fixedMeetingTime}
                onChange={(e) => setFixedMeetingTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="schedule-summary" className="block text-sm font-medium text-slate-800 mb-1.5">
                Weekly Rhythm Label
              </label>
              <input
                id="schedule-summary"
                type="text"
                value={scheduleSummary}
                onChange={(e) => setScheduleSummary(e.target.value)}
                placeholder="e.g. Tue & Thu · 19:00 EST"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="first-milestone" className="block text-sm font-medium text-slate-800 mb-1.5">
                Week 1 Milestone
              </label>
              <input
                id="first-milestone"
                type="text"
                value={firstMilestone}
                onChange={(e) => setFirstMilestone(e.target.value)}
                placeholder="Week 1 syllabus goal"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>
          </div>

          {/* Creator Email & Invite Learners by Email */}
          <div className="space-y-3 pt-3 border-t border-slate-200">
            <div>
              <label htmlFor="creator-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                Your Email Address (for cohort roster)
              </label>
              <input
                id="creator-email"
                type="email"
                value={creatorEmail}
                onChange={(e) => setCreatorEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="invite-emails" className="block text-sm font-medium text-slate-800 mb-1.5">
                Invite Peers by Email (optional)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="invite-emails"
                    type="text"
                    value={inviteEmailInput}
                    onChange={(e) => setInviteEmailInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInvite();
                      }
                    }}
                    placeholder="peer1@example.com, peer2@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddInvite}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Invite
                </button>
              </div>

              {invitedEmails.length > 0 && (
                <div className="mt-2.5 divide-y divide-slate-200 border border-slate-200 rounded-lg">
                  {invitedEmails.map((email) => (
                    <div
                      key={email}
                      className="flex items-center justify-between px-3 py-2 text-xs text-slate-700"
                    >
                      <span className="font-mono">{email}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveInvite(email)}
                        className="text-slate-400 hover:text-slate-900 cursor-pointer"
                        aria-label={`Remove ${email}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Launch Study Cohort
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
