import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import type { Stage } from "@prisma/client";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const stage = searchParams.get("stage") as Stage | null;

  const customers = await prisma.customer.findMany({
    where: stage ? { stage } : undefined,
    orderBy: { updatedAt: "desc" },
    include: {
      emails: { orderBy: { sentAt: "desc" }, take: 1 },
      interviews: { orderBy: { scheduledAt: "asc" }, take: 1 },
    },
  });

  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { name, email, company, role, linkedin, notes } = body;

  if (!name || !email) {
    return NextResponse.json({ error: "name and email are required" }, { status: 400 });
  }

  const customer = await prisma.customer.create({
    data: { name, email, company, role, linkedin, notes },
  });

  return NextResponse.json(customer, { status: 201 });
}
