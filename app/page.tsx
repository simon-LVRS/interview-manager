import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { KanbanBoard } from "@/components/KanbanBoard";
import { Navbar } from "@/components/Navbar";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const customers = await prisma.customer.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      emails: { orderBy: { sentAt: "desc" }, take: 1, select: { sentAt: true, subject: true } },
      interviews: { orderBy: { scheduledAt: "asc" }, take: 1, select: { scheduledAt: true, meetLink: true } },
    },
  });

  // Stats
  const total = customers.length;
  type C = typeof customers[0];
  const byStage = {
    NEW: customers.filter((c: C) => c.stage === "NEW").length,
    EMAIL_SENT: customers.filter((c: C) => c.stage === "EMAIL_SENT").length,
    REPLIED: customers.filter((c: C) => c.stage === "REPLIED").length,
    SCHEDULED: customers.filter((c: C) => c.stage === "SCHEDULED").length,
    INTERVIEWED: customers.filter((c: C) => c.stage === "INTERVIEWED").length,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-screen-xl mx-auto px-4 py-6">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Customer Pipeline</h1>
            <p className="text-sm text-slate-400 mt-0.5">{total} customer{total !== 1 ? "s" : ""} total</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/import"
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-white hover:shadow-sm transition-all"
            >
              ↑ Import from Sheet
            </Link>
            <AddCustomerButton />
          </div>
        </div>

        {/* Summary chips */}
        <div className="flex flex-wrap gap-2 mb-6">
          {(Object.entries(byStage) as [string, number][]).map(([stage, count]) => (
            <div key={stage} className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2 text-sm">
              <span className="font-semibold text-slate-700">{count}</span>
              <span className="text-slate-400">{stageLabel(stage)}</span>
            </div>
          ))}
        </div>

        {/* Board */}
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 text-center gap-4">
            <p className="text-5xl">📋</p>
            <div>
              <p className="text-lg font-semibold text-slate-600">No customers yet</p>
              <p className="text-slate-400 mt-1">Import from a Google Sheet or add one manually</p>
            </div>
            <Link href="/import" className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700">
              Import customers
            </Link>
          </div>
        ) : (
          <KanbanBoard initialCustomers={customers as Parameters<typeof KanbanBoard>[0]["initialCustomers"]} />
        )}
      </main>
    </div>
  );
}

function stageLabel(stage: string) {
  const map: Record<string, string> = {
    NEW: "New", EMAIL_SENT: "Email Sent", REPLIED: "Replied",
    SCHEDULED: "Scheduled", INTERVIEWED: "Interviewed",
  };
  return map[stage] ?? stage;
}

function AddCustomerButton() {
  return (
    <Link
      href="/new"
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors"
    >
      + Add customer
    </Link>
  );
}
