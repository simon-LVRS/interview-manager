"use client";

import type { CustomerSummary } from "./KanbanBoard";

function formatRelative(dateStr: string) {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function CustomerCard({
  customer,
  isDragging,
  onClick,
}: {
  customer: CustomerSummary;
  isDragging: boolean;
  onClick: () => void;
}) {
  const lastEmail = customer.emails[0];
  const nextInterview = customer.interviews[0];

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-lg p-3 cursor-pointer border transition-all select-none ${
        isDragging
          ? "shadow-xl border-sky-300 rotate-1"
          : "shadow-sm border-slate-200 hover:border-sky-200 hover:shadow-md"
      }`}
    >
      {/* Name + company */}
      <div className="mb-2">
        <p className="font-semibold text-slate-800 text-sm leading-snug">{customer.name}</p>
        {(customer.company || customer.role) && (
          <p className="text-xs text-slate-400 mt-0.5">
            {[customer.role, customer.company].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>

      {/* Email */}
      <p className="text-xs text-slate-500 truncate mb-3">{customer.email}</p>

      {/* Footer */}
      <div className="flex items-center justify-between">
        {lastEmail ? (
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <span className="text-slate-300">✉</span>
            {formatRelative(lastEmail.sentAt)}
          </span>
        ) : (
          <span className="text-xs text-slate-300">No emails yet</span>
        )}
        {nextInterview && (
          <span className="text-xs bg-amber-50 text-amber-600 rounded px-1.5 py-0.5 font-medium">
            📅 {new Date(nextInterview.scheduledAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
          </span>
        )}
      </div>
    </div>
  );
}
