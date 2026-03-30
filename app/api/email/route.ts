import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { getOAuth2Client, sendGmail } from "@/lib/google";
import { canSendEmail } from "@/lib/email-limiter";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { customerId, subject, body } = await req.json();

  if (!customerId || !subject || !body) {
    return NextResponse.json({ error: "customerId, subject, and body are required" }, { status: 400 });
  }

  // Rate limit check
  const { allowed, sent, limit } = await canSendEmail();
  if (!allowed) {
    return NextResponse.json(
      { error: `Daily email limit reached (${sent}/${limit}). Try again tomorrow.` },
      { status: 429 }
    );
  }

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const auth = getOAuth2Client(session as Parameters<typeof getOAuth2Client>[0]);
  let gmailId: string;

  try {
    gmailId = await sendGmail(auth, { to: customer.email, subject, body });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gmail send failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  // Log the email
  const log = await prisma.emailLog.create({
    data: { customerId, subject, body, gmailId },
  });

  // Advance stage to EMAIL_SENT if still NEW
  if (customer.stage === "NEW") {
    await prisma.customer.update({
      where: { id: customerId },
      data: { stage: "EMAIL_SENT" },
    });
  }

  return NextResponse.json({ ok: true, logId: log.id, gmailId });
}

/** GET /api/email?customerId=xxx — email history for a customer */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId");
  if (!customerId) return NextResponse.json({ error: "customerId required" }, { status: 400 });

  const emails = await prisma.emailLog.findMany({
    where: { customerId },
    orderBy: { sentAt: "desc" },
  });

  const { sent, limit } = await canSendEmail();

  return NextResponse.json({ emails, sent, limit });
}
