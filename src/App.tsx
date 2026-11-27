import { useEffect, useState } from 'react';
import { CohortExplorer } from './components/CohortExplorer';
import { CreateCohortModal } from './components/CreateCohortModal';
import { JoinCohortModal } from './components/JoinCohortModal';
import { OverviewPage } from './components/OverviewPage';
import { PacePlanner } from './components/PacePlanner';
import { StudyRoom } from './components/StudyRoom';
import { TopBar } from './components/TopBar';
import {
  getMemberStreakWeeks,
  INITIAL_COHORTS,
  INITIAL_USER_PREFERENCES,
} from './data/initialCohorts';
import {
  googleSignIn,
  initAuth,
  logoutGoogle,
} from './services/googleWorkspace';
import {
  AppView,
  LearnerStatus,
  StudyCohort,
  StudyNote,
  StudyWindow,
  UserPreferences,
} from './types/cohort';

const STORAGE_COHORTS_KEY = 'cadence_cohorts_v1';
const STORAGE_PREFS_KEY = 'cadence_user_prefs_v1';

function loadStoredCohorts(): StudyCohort[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_COHORTS_KEY);
    if (!raw) return INITIAL_COHORTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_COHORTS;
  } catch {
    return INITIAL_COHORTS;
  }
}

function loadStoredPrefs(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return INITIAL_USER_PREFERENCES;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? { ...INITIAL_USER_PREFERENCES, ...parsed }
      : INITIAL_USER_PREFERENCES;
  } catch {
    return INITIAL_USER_PREFERENCES;
  }
}

function computeMemberStatus(hoursLogged: number, targetHours: number): LearnerStatus {
  if (hoursLogged >= targetHours + 0.5) return 'Ahead';
  if (hoursLogged >= targetHours * 0.65) return 'On Track';
  return 'Needs Check-in';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [cohorts, setCohorts] = useState<StudyCohort[]>(loadStoredCohorts);
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(loadStoredPrefs);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [joiningCohortId, setJoiningCohortId] = useState<string | null>(null);

  // Google Workspace Auth state (in-memory access token handled inside googleWorkspace.ts)
  const [isGoogleAuthenticated, setIsGoogleAuthenticated] = useState(false);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setIsGoogleAuthenticated(true);
        setGoogleUserEmail(user.email);
        if (user.email || user.displayName) {
          setUserPrefs((prev) => ({
            ...prev,
            name: prev.name === 'You' && user.displayName ? user.displayName : prev.name,
            email: prev.email || user.email || '',
          }));
        }
      },
      () => {
        setIsGoogleAuthenticated(false);
        setGoogleUserEmail(null);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_COHORTS_KEY, JSON.stringify(cohorts));
    } catch {
      // Ignore storage quota errors
    }
  }, [cohorts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(userPrefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [userPrefs]);

  const handleGoogleSignIn = async () => {
    const res = await googleSignIn();
    if (res) {
      setIsGoogleAuthenticated(true);
      setGoogleUserEmail(res.user.email);
      setUserPrefs((prev) => ({
        ...prev,
        name: prev.name === 'You' && res.user.displayName ? res.user.displayName : prev.name,
        email: prev.email || res.user.email || '',
      }));
    }
  };

  const handleGoogleSignOut = async () => {
    await logoutGoogle();
    setIsGoogleAuthenticated(false);
    setGoogleUserEmail(null);
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdatePrefs = (partial: Partial<UserPreferences>) => {
    setUserPrefs((prev) => ({ ...prev, ...partial }));
  };

  const handleJoinOrOpenCohort = (cohortId: string) => {
    const isAlreadyJoined = userPrefs.joinedCohortIds.includes(cohortId);
    if (isAlreadyJoined) {
      setUserPrefs((prev) => ({
        ...prev,
        activeRoomCohortId: cohortId,
      }));
      handleNavigate('room');
    } else {
      // Open JoinCohortModal to collect learner name & email for Google Meet invites
      setJoiningCohortId(cohortId);
    }
  };

  const handleConfirmJoinCohort = (
    cohortId: string,
    name: string,
    email: string,
    role: string
  ) => {
    const initials =
      name === 'You'
        ? 'YO'
        : name
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        const alreadyMember = cohort.members.some((m) => m.isCurrentUser);
        if (alreadyMember) return cohort;
        const firstIncomplete =
          cohort.syllabus.find((s) => !s.completedByUser) || cohort.syllabus[0];
        const newMember = {
          id: `m-you-${cohort.id}`,
          name,
          initials,
          email,
          role,
          currentModule: firstIncomplete?.title ?? 'Module 1',
          hoursLoggedThisWeek: 0,
          targetHoursPerWeek: cohort.weeklyHours,
          streakDays: 1,
          streakWeeks: 0,
          status: 'On Track' as LearnerStatus,
          isCurrentUser: true,
        };
        return {
          ...cohort,
          members: [newMember, ...cohort.members],
        };
      })
    );

    setUserPrefs((prev) => ({
      ...prev,
      name,
      email,
      joinedCohortIds: [...prev.joinedCohortIds, cohortId],
      activeRoomCohortId: cohortId,
    }));

    setJoiningCohortId(null);
    handleNavigate('room');
  };

  const handleLeaveCohort = (cohortId: string) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        return {
          ...cohort,
          members: cohort.members.filter((m) => !m.isCurrentUser),
        };
      })
    );

    setUserPrefs((prev) => {
      const remaining = prev.joinedCohortIds.filter((id) => id !== cohortId);
      return {
        ...prev,
        joinedCohortIds: remaining,
        activeRoomCohortId:
          prev.activeRoomCohortId === cohortId ? remaining[0] || '' : prev.activeRoomCohortId,
      };
    });
  };

  const handleCreateCohort = (newCohort: StudyCohort) => {
    setCohorts((prev) => [newCohort, ...prev]);
    setUserPrefs((prev) => ({
      ...prev,
      joinedCohortIds: [newCohort.id, ...prev.joinedCohortIds],
      activeRoomCohortId: newCohort.id,
    }));
    handleNavigate('room');
  };

  const handleAddCohortInvitee = (cohortId: string, email: string) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        const existing = cohort.invitedEmails || [];
        if (existing.includes(email)) return cohort;
        return {
          ...cohort,
          invitedEmails: [...existing, email],
        };
      })
    );
  };

  const handleSaveCohortMeeting = (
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
  ) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;

        const mergedInvites = Array.from(
          new Set([...(cohort.invitedEmails || []), ...details.invitedEmails])
        );

        const meetNote: StudyNote = {
          id: `note-meet-${Date.now()}`,
          authorName: userPrefs.name || 'You',
          authorInitials: 'YO',
          authorRole: 'Cohort Member',
          timestamp: 'Just now',
          category: 'Check-in',
          content: `Scheduled Google Meet "${details.title}" for ${details.scheduledTime} and sent calendar invites to ${details.invitedEmails.length} cohort member(s).`,
          helpfulCount: 0,
          likedByUser: false,
          replies: [],
        };

        return {
          ...cohort,
          invitedEmails: mergedInvites,
          upcomingSession: {
            ...cohort.upcomingSession,
            title: details.title,
            scheduledTime: details.scheduledTime,
            fixedDateIso: details.fixedDateIso,
            durationMinutes: details.durationMinutes,
            meetLink: details.meetLink,
            calendarEventLink: details.calendarEventLink,
            invitedEmails: details.invitedEmails,
            createdViaGoogle: true,
            rsvpedByUser: true,
          },
          notes: [meetNote, ...cohort.notes],
        };
      })
    );
  };

  const handleToggleModule = (cohortId: string, moduleId: string) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        const updatedSyllabus = cohort.syllabus.map((mod) => {
          if (mod.id !== moduleId) return mod;
          const nextCompleted = !mod.completedByUser;
          return {
            ...mod,
            completedByUser: nextCompleted,
            peersCompletedCount: Math.max(
              0,
              mod.peersCompletedCount + (nextCompleted ? 1 : -1)
            ),
          };
        });

        const nextFocusModule =
          updatedSyllabus.find((m) => !m.completedByUser) ||
          updatedSyllabus[updatedSyllabus.length - 1];

        const updatedMembers = cohort.members.map((member) => {
          if (!member.isCurrentUser) return member;
          return {
            ...member,
            currentModule: nextFocusModule?.title ?? member.currentModule,
          };
        });

        return {
          ...cohort,
          syllabus: updatedSyllabus,
          members: updatedMembers,
        };
      })
    );
  };

  const handleLogStudyMinutes = (cohortId: string, minutes: number) => {
    const addedHours = Math.round((minutes / 60) * 10) / 10;

    setUserPrefs((prev) => ({
      ...prev,
      focusMinutesToday: prev.focusMinutesToday + minutes,
    }));

    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        const updatedMembers = cohort.members.map((member) => {
          if (!member.isCurrentUser) return member;
          const newHours = Math.round((member.hoursLoggedThisWeek + addedHours) * 10) / 10;
          const justHitWeeklyGoal =
            member.hoursLoggedThisWeek < member.targetHoursPerWeek &&
            newHours >= member.targetHoursPerWeek;
          const currentWeeks = getMemberStreakWeeks(member);
          return {
            ...member,
            hoursLoggedThisWeek: newHours,
            streakWeeks: justHitWeeklyGoal ? currentWeeks + 1 : currentWeeks,
            status: computeMemberStatus(newHours, member.targetHoursPerWeek),
          };
        });

        const logNote: StudyNote = {
          id: `note-log-${Date.now()}`,
          authorName: userPrefs.name || 'You',
          authorInitials: 'YO',
          authorRole: 'Cohort Member',
          timestamp: 'Just now',
          category: 'Check-in',
          content: `Completed a ${minutes}-minute focus session (+${addedHours.toFixed(1)} hrs logged this week).`,
          helpfulCount: 0,
          likedByUser: false,
          replies: [],
        };

        return {
          ...cohort,
          members: updatedMembers,
          notes: [logNote, ...cohort.notes],
        };
      })
    );
  };

  const handleToggleRsvp = (cohortId: string) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        const nextRsvp = !cohort.upcomingSession.rsvpedByUser;
        return {
          ...cohort,
          upcomingSession: {
            ...cohort.upcomingSession,
            rsvpedByUser: nextRsvp,
            attendeeCount: Math.max(
              0,
              cohort.upcomingSession.attendeeCount + (nextRsvp ? 1 : -1)
            ),
          },
        };
      })
    );
  };

  const handleAddNote = (
    cohortId: string,
    category: StudyNote['category'],
    content: string
  ) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        const newNote: StudyNote = {
          id: `note-${Date.now()}`,
          authorName: userPrefs.name || 'You',
          authorInitials: 'YO',
          authorRole: 'Cohort Member',
          timestamp: 'Just now',
          category,
          content,
          helpfulCount: 0,
          likedByUser: false,
          replies: [],
        };
        return {
          ...cohort,
          notes: [newNote, ...cohort.notes],
        };
      })
    );
  };

  const handleToggleHelpful = (cohortId: string, noteId: string) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        return {
          ...cohort,
          notes: cohort.notes.map((note) => {
            if (note.id !== noteId) return note;
            const nextLiked = !note.likedByUser;
            return {
              ...note,
              likedByUser: nextLiked,
              helpfulCount: Math.max(0, note.helpfulCount + (nextLiked ? 1 : -1)),
            };
          }),
        };
      })
    );
  };

  const handleAddReply = (cohortId: string, noteId: string, content: string) => {
    setCohorts((prev) =>
      prev.map((cohort) => {
        if (cohort.id !== cohortId) return cohort;
        return {
          ...cohort,
          notes: cohort.notes.map((note) => {
            if (note.id !== noteId) return note;
            return {
              ...note,
              replies: [
                ...note.replies,
                {
                  id: `rep-${Date.now()}`,
                  authorName: userPrefs.name || 'You',
                  authorInitials: 'YO',
                  timestamp: 'Just now',
                  content,
                },
              ],
            };
          }),
        };
      })
    );
  };

  const handleApplyPaceTarget = (hours: number, window: StudyWindow) => {
    setUserPrefs((prev) => ({
      ...prev,
      weeklyHoursTarget: Math.min(18, Math.max(2, hours)),
      preferredWindow: window,
    }));
  };

  const joiningCohort = cohorts.find((c) => c.id === joiningCohortId) || null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'overview' && (
          <OverviewPage
            cohorts={cohorts}
            userPrefs={userPrefs}
            onNavigate={handleNavigate}
            onJoinOrOpenCohort={handleJoinOrOpenCohort}
          />
        )}

        {activeView === 'explore' && (
          <CohortExplorer
            cohorts={cohorts}
            userPrefs={userPrefs}
            onUpdatePrefs={handleUpdatePrefs}
            onJoinOrOpenCohort={handleJoinOrOpenCohort}
            onLeaveCohort={handleLeaveCohort}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
          />
        )}

        {activeView === 'room' && (
          <StudyRoom
            cohorts={cohorts}
            userPrefs={userPrefs}
            isGoogleAuthenticated={isGoogleAuthenticated}
            googleUserEmail={googleUserEmail}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
            onSelectRoomCohort={(cohortId) => handleUpdatePrefs({ activeRoomCohortId: cohortId })}
            onToggleModule={handleToggleModule}
            onLogStudyMinutes={handleLogStudyMinutes}
            onToggleRsvp={handleToggleRsvp}
            onAddNote={handleAddNote}
            onToggleHelpful={handleToggleHelpful}
            onAddReply={handleAddReply}
            onAddCohortInvitee={handleAddCohortInvitee}
            onSaveCohortMeeting={handleSaveCohortMeeting}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'planner' && (
          <PacePlanner
            cohorts={cohorts}
            userPrefs={userPrefs}
            onApplyPaceTarget={handleApplyPaceTarget}
            onJoinOrOpenCohort={handleJoinOrOpenCohort}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-slate-900">Cadence</span>
            <span aria-hidden="true">·</span>
            <span>Pace-matched study cohorts for learners finishing together.</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('explore')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Find Cohorts
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('room')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Study Room
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('planner')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Pace Planner
            </button>
          </div>
        </div>
      </footer>

      <CreateCohortModal
        isOpen={isCreateModalOpen}
        defaultUserName={userPrefs.name}
        defaultUserEmail={googleUserEmail || userPrefs.email || ''}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateCohort={handleCreateCohort}
      />

      <JoinCohortModal
        cohort={joiningCohort}
        defaultName={userPrefs.name}
        defaultEmail={googleUserEmail || userPrefs.email || ''}
        onClose={() => setJoiningCohortId(null)}
        onConfirmJoin={handleConfirmJoinCohort}
      />
    </div>
  );
}
