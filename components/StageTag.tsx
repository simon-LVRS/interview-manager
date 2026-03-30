import { Stage } from "@prisma/client";

const STAGE_CONFIG: Record<
  Stage,
  { label: string; bg: string; text: string }
> = {
  NEW: { label: "New", bg: "bg-slate-100", text: "text-slate-600" },
  EMAIL_SENT: { label: "Email Sent", bg: "bg-blue-100", text: "text-blue-700" },
  REPLIED: { label: "Replied", bg: "bg-violet-100", text: "text-violet-700" },
  SCHEDULED: { label: "Scheduled", bg: "bg-amber-100", text: "text-amber-700" },
  INTERVIEWED: { label: "Interviewed", bg: "bg-emerald-100", text: "text-emerald-700" },
};

export function StageTag({ stage }: { stage: Stage }) {
  const config = STAGE_CONFIG[stage];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${config.bg} ${config.text}`}
    >
      {config.label}
    </span>
  );
}

export { STAGE_CONFIG };
