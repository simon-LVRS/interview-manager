import { google } from "googleapis";
import { Session } from "next-auth";

/**
 * Build an authenticated OAuth2 client from a NextAuth session.
 * The session must include accessToken (and optionally refreshToken).
 */
export function getOAuth2Client(session: Session & { accessToken?: string; refreshToken?: string }) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXTAUTH_URL}/api/auth/callback/google`
  );

  oauth2Client.setCredentials({
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
  });

  return oauth2Client;
}

/** Fetch rows from a Google Sheet. Returns header row + data rows. */
export async function fetchSheetRows(
  auth: ReturnType<typeof getOAuth2Client>,
  spreadsheetId: string,
  range = "Sheet1"
): Promise<string[][]> {
  const sheets = google.sheets({ version: "v4", auth });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range,
  });
  return (res.data.values as string[][]) ?? [];
}

/** Send an email via Gmail on behalf of the authenticated user. */
export async function sendGmail(
  auth: ReturnType<typeof getOAuth2Client>,
  opts: { to: string; subject: string; body: string }
): Promise<string> {
  const gmail = google.gmail({ version: "v1", auth });

  const messageParts = [
    `To: ${opts.to}`,
    "Content-Type: text/plain; charset=utf-8",
    "MIME-Version: 1.0",
    `Subject: ${opts.subject}`,
    "",
    opts.body,
  ];

  const message = messageParts.join("\n");
  const encodedMessage = Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw: encodedMessage },
  });

  return res.data.id ?? "";
}

/** Get free/busy blocks from the user's calendar for a date range. */
export async function getFreeBusy(
  auth: ReturnType<typeof getOAuth2Client>,
  calendarId: string,
  timeMin: string,
  timeMax: string
) {
  const calendar = google.calendar({ version: "v3", auth });
  const res = await calendar.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      items: [{ id: calendarId }],
    },
  });
  return res.data.calendars?.[calendarId]?.busy ?? [];
}

/** Create a calendar event (interview). */
export async function createCalendarEvent(
  auth: ReturnType<typeof getOAuth2Client>,
  calendarId: string,
  opts: {
    summary: string;
    description?: string;
    start: string;
    end: string;
    attendeeEmail: string;
  }
) {
  const calendar = google.calendar({ version: "v3", auth });
  const res = await calendar.events.insert({
    calendarId,
    requestBody: {
      summary: opts.summary,
      description: opts.description,
      start: { dateTime: opts.start },
      end: { dateTime: opts.end },
      attendees: [{ email: opts.attendeeEmail }],
      conferenceData: {
        createRequest: { requestId: `interview-${Date.now()}` },
      },
    },
    conferenceDataVersion: 1,
  });
  return {
    id: res.data.id ?? "",
    meetLink: res.data.hangoutLink ?? "",
  };
}

/** Parse a Google Sheets URL to extract the spreadsheet ID. */
export function parseSpreadsheetId(url: string): string | null {
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match?.[1] ?? null;
}
