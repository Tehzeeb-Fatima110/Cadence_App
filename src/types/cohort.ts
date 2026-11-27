export type AppView = 'overview' | 'explore' | 'room' | 'planner';

export type PaceTier = 'light' | 'steady' | 'intensive';

export type SubjectArea =
  | 'Computer Science'
  | 'Data & AI'
  | 'Mathematics'
  | 'Cloud & DevOps'
  | 'Design Systems';

export type StudyWindow = 'Morning' | 'Evening' | 'Weekend' | 'Flexible';

export type LearnerStatus = 'On Track' | 'Ahead' | 'Needs Check-in';

export interface CohortMember {
  id: string;
  name: string;
  initials: string;
  email?: string;
  role: string;
  avatarUrl?: string;
  currentModule: string;
  hoursLoggedThisWeek: number;
  targetHoursPerWeek: number;
  streakDays: number;
  streakWeeks?: number;
  status: LearnerStatus;
  isCurrentUser?: boolean;
}

export interface SyllabusModule {
  id: string;
  weekNumber: number;
  title: string;
  estimatedHours: number;
  completedByUser: boolean;
  peersCompletedCount: number;
}

export interface NoteReply {
  id: string;
  authorName: string;
  authorInitials: string;
  timestamp: string;
  content: string;
}

export interface StudyNote {
  id: string;
  authorName: string;
  authorInitials: string;
  authorRole: string;
  timestamp: string;
  category: 'Milestone' | 'Question' | 'Check-in';
  content: string;
  helpfulCount: number;
  likedByUser: boolean;
  replies: NoteReply[];
}

export interface StudySession {
  id: string;
  title: string;
  scheduledTime: string;
  fixedDateIso?: string;
  durationMinutes: number;
  hostName: string;
  attendeeCount: number;
  rsvpedByUser: boolean;
  meetLink?: string;
  calendarEventLink?: string;
  invitedEmails?: string[];
  createdViaGoogle?: boolean;
}

export interface StudyCohort {
  id: string;
  courseName: string;
  coursePlatform: string;
  subject: SubjectArea;
  paceTier: PaceTier;
  weeklyHours: number;
  targetWeeks: number;
  currentWeek: number;
  studyWindow: StudyWindow;
  scheduleSummary: string;
  timezoneLabel: string;
  startDate: string;
  maxMembers: number;
  description: string;
  imageUrl?: string;
  invitedEmails?: string[];
  members: CohortMember[];
  syllabus: SyllabusModule[];
  notes: StudyNote[];
  upcomingSession: StudySession;
}

export interface UserPreferences {
  name: string;
  email?: string;
  weeklyHoursTarget: number;
  preferredWindow: StudyWindow;
  joinedCohortIds: string[];
  activeRoomCohortId: string;
  focusMinutesToday: number;
}
