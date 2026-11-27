import { Calendar, CheckCircle2, Clock, Mail, Plus, Video, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  createCohortGoogleMeetEvent,
  CreatedMeetEventResult,
} from '../services/googleWorkspace';
import { StudyCohort } from '../types/cohort';
import { GoogleSignInButton } from './GoogleSignInButton';

interface CreateMeetModalProps {
  isOpen: boolean;
  cohort: StudyCohort;
  isGoogleAuthenticated: boolean;
  googleUserEmail?: string | null;
  onGoogleSignIn: () => Promise<void>;
  onClose: () => void;
  onMeetingCreated: (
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
}

export function CreateMeetModal({
  isOpen,
  cohort,
  isGoogleAuthenticated,
  googleUserEmail,
  onGoogleSignIn,
  onClose,
  onMeetingCreated,
}: CreateMeetModalProps) {
  const defaultDate = '2026-11-28';
  const defaultTime = '19:00';

  const [title, setTitle] = useState(
    cohort.upcomingSession.title || `${cohort.courseName} Group Discussion`
  );
  const [dateStr, setDateStr] = useState(defaultDate);
  const [timeStr, setTimeStr] = useState(defaultTime);
  const [durationMinutes, setDurationMinutes] = useState(
    cohort.upcomingSession.durationMinutes || 60
  );
  const [agendaNotes, setAgendaNotes] = useState(
    `Week ${cohort.currentWeek} study group check-in and concept walkthrough.`
  );
  const [extraEmailInput, setExtraEmailInput] = useState('');
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [customEmails, setCustomEmails] = useState<string[]>([]);
  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState('');

  const memberEmails = useMemo(() => {
    const fromMembers = cohort.members
      .map((m) => m.email?.trim().toLowerCase())
      .filter((e): e is string => Boolean(e));
    const fromInvites = (cohort.invitedEmails || []).map((e) => e.trim().toLowerCase());
    return Array.from(new Set([...fromMembers, ...fromInvites]));
  }, [cohort]);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(cohort.upcomingSession.title || `${cohort.courseName} Group Discussion`);
    setDurationMinutes(cohort.upcomingSession.durationMinutes || 60);
    setSelectedEmails(memberEmails);
    setCustomEmails([]);
    setStep('form');
    setError('');
  }, [isOpen, cohort, memberEmails]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const allInvitedEmails = Array.from(new Set([...selectedEmails, ...customEmails]));

  const toggleEmail = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const handleAddExtraEmail = () => {
    const clean = extraEmailInput.trim().toLowerCase();
    if (!clean) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Enter a valid email address before adding.');
      return;
    }
    if (!allInvitedEmails.includes(clean)) {
      setCustomEmails((prev) => [...prev, clean]);
    }
    setExtraEmailInput('');
    setError('');
  };

  const buildStartAndEnd = () => {
    const localStart = new Date(`${dateStr}T${timeStr}:00`);
    const safeStart = Number.isNaN(localStart.getTime()) ? new Date() : localStart;
    const safeEnd = new Date(safeStart.getTime() + durationMinutes * 60 * 1000);
    const formatted = safeStart.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    return {
      startIso: safeStart.toISOString(),
      endIso: safeEnd.toISOString(),
      formatted,
    };
  };

  const { startIso, endIso, formatted: formattedSchedule } = buildStartAndEnd();

  const handleGoogleConnect = async () => {
    setIsSigningIn(true);
    setError('');
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a meeting title.');
      return;
    }
    if (!dateStr || !timeStr) {
      setError('Please choose a fixed meeting date and time.');
      return;
    }
    setError('');
    setStep('confirm');
  };

  const handleConfirmCreateMeet = async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const result: CreatedMeetEventResult = await createCohortGoogleMeetEvent({
        title: title.trim(),
        courseName: cohort.courseName,
        startIso,
        endIso,
        attendeeEmails: allInvitedEmails,
        notes: agendaNotes.trim(),
      });

      onMeetingCreated(cohort.id, {
        title: title.trim(),
        scheduledTime: formattedSchedule,
        fixedDateIso: startIso,
        durationMinutes,
        meetLink: result.meetLink,
        calendarEventLink: result.calendarEventLink,
        invitedEmails: result.attendeeEmails,
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create Google Meet event.';
      if (msg === 'AUTH_REQUIRED') {
        setError('Please sign in with Google again to authorize Calendar & Meet.');
      } else {
        setError(msg);
      }
      setStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-meet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700">{cohort.courseName}</p>
            <h2 id="create-meet-title" className="font-display text-xl font-bold text-slate-900">
              {step === 'confirm'
                ? 'Confirm Google Meet & Calendar Invites'
                : 'Create a Google Meet Session'}
            </h2>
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

        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {error}
            </div>
          )}

          {!isGoogleAuthenticated ? (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-start gap-3">
                <Video className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Connect Google Calendar &amp; Google Meet
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Sign in with Google to schedule this meeting on your calendar, generate a real
                    Google Meet link, and send invites to cohort members.
                  </p>
                </div>
              </div>

              <GoogleSignInButton
                onClick={handleGoogleConnect}
                disabled={isSigningIn}
                label={isSigningIn ? 'Connecting to Google...' : 'Sign in with Google'}
              />
            </div>
          ) : (
            <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-900">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                Connected to Google Calendar &amp; Meet
                {googleUserEmail ? ` (${googleUserEmail})` : ''}
              </span>
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handleProceedToConfirm} className="space-y-5">
              <div>
                <label htmlFor="meet-title" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Discussion Topic
                </label>
                <input
                  id="meet-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Week 3 Problem Set Walkthrough"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="meet-date" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Fixed Date
                  </label>
                  <input
                    id="meet-date"
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div>
                  <label htmlFor="meet-time" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Start Time
                  </label>
                  <input
                    id="meet-time"
                    type="time"
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div>
                  <label htmlFor="meet-duration" className="block text-sm font-medium text-slate-800 mb-1.5">
                    Duration
                  </label>
                  <select
                    id="meet-duration"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="meet-agenda" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Discussion Agenda
                </label>
                <textarea
                  id="meet-agenda"
                  rows={2}
                  value={agendaNotes}
                  onChange={(e) => setAgendaNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              {/* Cohort Members with Email Selection */}
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    Cohort Members to Invite ({allInvitedEmails.length})
                  </span>
                  <span className="text-xs text-slate-500">Calendar invites sent automatically</span>
                </div>

                {memberEmails.length > 0 ? (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg max-h-40 overflow-y-auto">
                    {memberEmails.map((email) => {
                      const member = cohort.members.find(
                        (m) => m.email?.toLowerCase() === email
                      );
                      const checked = selectedEmails.includes(email);
                      return (
                        <label
                          key={email}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-slate-50 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEmail(email)}
                              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                            />
                            <span className="font-medium text-slate-900 truncate">
                              {member ? member.name : 'Invited Peer'}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono text-slate-600 truncate">{email}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No member emails saved yet. Add learner emails below to send Google Meet
                    invites.
                  </p>
                )}

                {customEmails.length > 0 && (
                  <div className="text-xs text-slate-700 space-y-1">
                    <span className="font-medium">Additional invitees:</span>{' '}
                    <span className="font-mono text-slate-600">{customEmails.join(' · ')}</span>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={extraEmailInput}
                      onChange={(e) => setExtraEmailInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddExtraEmail();
                        }
                      }}
                      placeholder="Add another learner email..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddExtraEmail}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Email
                  </button>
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
                  disabled={!isGoogleAuthenticated}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Review &amp; Confirm Invite
                </button>
              </div>
            </form>
          ) : (
            /* Mandatory Explicit Confirmation Dialog Step */
            <div className="space-y-5">
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  Please confirm creating this Google Calendar event and sending Google Meet
                  invitations:
                </p>

                <dl className="space-y-2 text-xs text-slate-700 pt-2 border-t border-slate-200">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-blue-700 shrink-0" />
                    <dt className="font-semibold">Meeting:</dt>
                    <dd>{title}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-700 shrink-0" />
                    <dt className="font-semibold">Fixed Date &amp; Time:</dt>
                    <dd className="font-mono tabular-nums">{formattedSchedule}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-700 shrink-0" />
                    <dt className="font-semibold">Duration:</dt>
                    <dd className="font-mono tabular-nums">{durationMinutes} minutes</dd>
                  </div>
                </dl>

                <div className="pt-2 border-t border-slate-200 text-xs">
                  <div className="font-semibold text-slate-900 mb-1">
                    Email invitations will be sent to ({allInvitedEmails.length}):
                  </div>
                  {allInvitedEmails.length > 0 ? (
                    <p className="font-mono text-slate-600 leading-relaxed break-all">
                      {allInvitedEmails.join(' · ')}
                    </p>
                  ) : (
                    <p className="text-slate-500">
                      Only your Google Calendar (no external attendee emails selected).
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setStep('form')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmCreateMeet}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? 'Creating Google Meet...' : 'Confirm & Create Google Meet'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
