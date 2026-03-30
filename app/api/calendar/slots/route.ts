import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { getOAuth2Client, getFreeBusy } from "@/lib/google";
import { computeFreeSlots } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const fromParam = searchParams.get("from"); // ISO string
  const toParam = searchParams.get("to");     // ISO string

  if (!fromParam || !toParam) {
    return NextResponse.json({ error: "from and to query params are required" }, { status: 400 });
  }

  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  const calendarId = settings?.calendarId ?? "primary";
  const durationMins = settings?.interviewDurationMins ?? 30;

  const auth = getOAuth2Client(session as Parameters<typeof getOAuth2Client>[0]);

  let busy: { start: string; end: string }[];
  try {
    busy = (await getFreeBusy(auth, calendarId, fromParam, toParam)) as typeof busy;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Calendar error";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const slots = computeFreeSlots(busy, {
    from: new Date(fromParam),
    to: new Date(toParam),
    durationMins,
  });

  return NextResponse.json({ slots: slots.map((s) => s.toISOString()), durationMins });
}
