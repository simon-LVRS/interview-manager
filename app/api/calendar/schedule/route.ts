import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { getOAuth2Client, createCalendarEvent } from "@/lib/google";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { customerId, startIso } = await req.json();
  if (!customerId || !startIso) {
    return NextResponse.json({ error: "customerId and startIso are required" }, { status: 400 });
  }

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  const calendarId = settings?.calendarId ?? "primary";
  const durationMins = settings?.interviewDurationMins ?? 30;

  const start = new Date(startIso);
  const end = new Date(start.getTime() + durationMins * 60 * 1000);

  const auth = getOAuth2Client(session as Parameters<typeof getOAuth2Client>[0]);

  let calEventId: string;
  let meetLink: string;
  try {
    const result = await createCalendarEvent(auth, calendarId, {
      summary: `Customer Interview: ${customer.name}`,
      description: `Interview with ${customer.name} (${customer.company ?? ""})`,
      start: start.toISOString(),
      end: end.toISOString(),
      attendeeEmail: customer.email,
    });
    calEventId = result.id;
    meetLink = result.meetLink;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Calendar error";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const interview = await prisma.interview.create({
    data: {
      customerId,
      scheduledAt: start,
      calEventId,
      meetLink,
    },
  });

  // Advance stage
  await prisma.customer.update({
    where: { id: customerId },
    data: { stage: "SCHEDULED" },
  });

  return NextResponse.json({ interview, meetLink });
}
