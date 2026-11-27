import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/meetings.space.created',
];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'consent' });

// Keep access token strictly in memory (never in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedUser: User | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    cachedUser = user;
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) {
        cachedAccessToken = null;
      }
      onAuthFailure?.(user);
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Calendar & Meet access token.');
    }
    cachedAccessToken = credential.accessToken;
    cachedUser = result.user;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getCurrentGoogleUser = (): User | null => {
  return cachedUser;
};

export const logoutGoogle = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
  cachedUser = null;
};

export interface CreateMeetEventInput {
  title: string;
  courseName: string;
  startIso: string;
  endIso: string;
  attendeeEmails: string[];
  notes?: string;
}

export interface CreatedMeetEventResult {
  meetLink: string;
  calendarEventLink?: string;
  eventId?: string;
  attendeeEmails: string[];
}

export async function createCohortGoogleMeetEvent(
  input: CreateMeetEventInput
): Promise<CreatedMeetEventResult> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const cleanEmails = Array.from(
    new Set(
      input.attendeeEmails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    )
  );

  const requestId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `cadence-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  const eventPayload = {
    summary: input.title,
    description: [
      `Study Cohort: ${input.courseName}`,
      input.notes ? `Agenda: ${input.notes}` : 'Cohort discussion and milestone check-in via Cadence.',
    ].join('\n\n'),
    start: {
      dateTime: input.startIso,
      timeZone,
    },
    end: {
      dateTime: endIsoSafe(input.startIso, input.endIso),
      timeZone,
    },
    attendees: cleanEmails.map((email) => ({ email })),
    conferenceData: {
      createRequest: {
        requestId,
        conferenceSolutionKey: {
          type: 'hangoutsMeet',
        },
      },
    },
  };

  const calendarRes = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventPayload),
    }
  );

  if (calendarRes.status === 401) {
    cachedAccessToken = null;
    throw new Error('AUTH_REQUIRED');
  }

  if (!calendarRes.ok) {
    const errBody = await calendarRes.json().catch(() => ({}));
    const message = errBody?.error?.message || `Calendar API returned ${calendarRes.status}`;
    throw new Error(message);
  }

  const eventData = await calendarRes.json();
  let meetLink: string | undefined =
    eventData?.hangoutLink ||
    eventData?.conferenceData?.entryPoints?.find(
      (ep: { entryPointType?: string; uri?: string }) => ep.entryPointType === 'video'
    )?.uri;

  // Fallback to Google Meet Spaces API if Calendar conferenceData did not populate immediately
  if (!meetLink) {
    const meetRes = await fetch('https://meet.googleapis.com/v2/spaces', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    if (meetRes.ok) {
      const meetData = await meetRes.json();
      meetLink = meetData?.meetingUri;
    }
  }

  if (!meetLink) {
    throw new Error('Calendar event was created, but no Google Meet link was returned.');
  }

  return {
    meetLink,
    calendarEventLink: eventData?.htmlLink,
    eventId: eventData?.id,
    attendeeEmails: cleanEmails,
  };
}

function endIsoSafe(startIso: string, endIso: string): string {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  if (!Number.isFinite(endMs) || endMs <= startMs) {
    return new Date(startMs + 60 * 60 * 1000).toISOString();
  }
  return endIso;
}
