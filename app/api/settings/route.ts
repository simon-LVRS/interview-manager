import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton" },
    update: {},
  });

  return NextResponse.json(settings);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { emailsPerDay, sheetUrl, calendarId, emailSignature, emailTemplate, interviewDurationMins } = body;

  const settings = await prisma.settings.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      ...(emailsPerDay !== undefined && { emailsPerDay }),
      ...(sheetUrl !== undefined && { sheetUrl }),
      ...(calendarId !== undefined && { calendarId }),
      ...(emailSignature !== undefined && { emailSignature }),
      ...(emailTemplate !== undefined && { emailTemplate }),
      ...(interviewDurationMins !== undefined && { interviewDurationMins }),
    },
    update: {
      ...(emailsPerDay !== undefined && { emailsPerDay }),
      ...(sheetUrl !== undefined && { sheetUrl }),
      ...(calendarId !== undefined && { calendarId }),
      ...(emailSignature !== undefined && { emailSignature }),
      ...(emailTemplate !== undefined && { emailTemplate }),
      ...(interviewDurationMins !== undefined && { interviewDurationMins }),
    },
  });

  return NextResponse.json(settings);
}
