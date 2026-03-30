import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { getOAuth2Client, fetchSheetRows, parseSpreadsheetId } from "@/lib/google";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { sheetUrl, columnMap } = body as {
    sheetUrl: string;
    columnMap: {
      name: number;
      email: number;
      company?: number;
      role?: number;
      linkedin?: number;
      notes?: number;
    };
  };

  const spreadsheetId = parseSpreadsheetId(sheetUrl);
  if (!spreadsheetId) {
    return NextResponse.json({ error: "Invalid Google Sheets URL" }, { status: 400 });
  }

  const auth = getOAuth2Client(session as Parameters<typeof getOAuth2Client>[0]);
  let rows: string[][];
  try {
    rows = await fetchSheetRows(auth, spreadsheetId);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch sheet";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  if (rows.length < 2) {
    return NextResponse.json({ error: "Sheet appears to be empty" }, { status: 400 });
  }

  // Skip header row (index 0), process data rows
  const dataRows = rows.slice(1);
  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const row of dataRows) {
    const email = row[columnMap.email]?.trim();
    const name = row[columnMap.name]?.trim();
    if (!email || !name) { skipped++; continue; }

    try {
      await prisma.customer.upsert({
        where: { email },
        create: {
          name,
          email,
          company: columnMap.company !== undefined ? row[columnMap.company]?.trim() || null : null,
          role: columnMap.role !== undefined ? row[columnMap.role]?.trim() || null : null,
          linkedin: columnMap.linkedin !== undefined ? row[columnMap.linkedin]?.trim() || null : null,
          notes: columnMap.notes !== undefined ? row[columnMap.notes]?.trim() || null : null,
        },
        update: {
          name,
          company: columnMap.company !== undefined ? row[columnMap.company]?.trim() || null : null,
          role: columnMap.role !== undefined ? row[columnMap.role]?.trim() || null : null,
          linkedin: columnMap.linkedin !== undefined ? row[columnMap.linkedin]?.trim() || null : null,
        },
      });
      imported++;
    } catch {
      errors.push(email);
      skipped++;
    }
  }

  return NextResponse.json({ imported, skipped, errors });
}

/** Preview — returns header row + first 5 data rows without importing */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const sheetUrl = searchParams.get("sheetUrl");
  if (!sheetUrl) return NextResponse.json({ error: "sheetUrl is required" }, { status: 400 });

  const spreadsheetId = parseSpreadsheetId(sheetUrl);
  if (!spreadsheetId) return NextResponse.json({ error: "Invalid URL" }, { status: 400 });

  const auth = getOAuth2Client(session as Parameters<typeof getOAuth2Client>[0]);
  try {
    const rows = await fetchSheetRows(auth, spreadsheetId);
    return NextResponse.json({ headers: rows[0] ?? [], preview: rows.slice(1, 6) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch sheet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
