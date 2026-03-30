"use client";

import { useEffect, useState } from "react";

type Props = {
  customer: { id: string; name: string; email: string };
  onScheduled: () => void;
};

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function InterviewScheduler({ customer, onScheduled }: Props) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [slots, setSlots] = useState<string[]>([]);
  const [durationMins, setDurationMins] = useState(30);
  const [loading, setLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [error, setError] = useState("");

  const fetchSlots = async () => {
    setLoading(true);
    setSlots([]);
    setSelectedSlot(null);
    const from = addDays(new Date(), weekOffset * 7);
    from.setHours(0, 0, 0, 0);
    const to = addDays(from, 7);

    const res = await fetch(
      `/api/calendar/slots?from=${from.toISOString()}&to=${to.toISOString()}`
    );
    if (res.ok) {
      const data = await res.json();
      setSlots(data.slots);
      setDurationMins(data.durationMins);
    } else {
      setError("Could not load calendar slots. Check your calendar settings.");
    }
    setLoading(false);
  };

  useEffect(() => { fetchSlots(); }, [weekOffset]);

  const scheduleInterview = async () => {
    if (!selectedSlot) return;
    setScheduling(true);
    setError("");
    const res = await fetch("/api/calendar/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: customer.id, startIso: selectedSlot }),
    });
    setScheduling(false);
    if (res.ok) {
      onScheduled();
    } else {
      const d = await res.json();
      setError(d.error ?? "Scheduling failed.");
    }
  };

  // Group slots by day
  const byDay: Record<string, string[]> = {};
  for (const slot of slots) {
    const day = new Date(slot).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    if (!byDay[day]) byDay[day] = [];
    byDay[day].push(slot);
  }

  const weekStart = addDays(new Date(), weekOffset * 7);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = addDays(weekStart, 6);
  const weekLabel = `${weekStart.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${weekEnd.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Scheduling a <strong>{durationMins}-minute</strong> interview with <strong>{customer.name}</strong>.
        Slots shown are free on your Google Calendar.
      </p>

      {/* Week nav */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
          disabled={weekOffset === 0}
          className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
        >
          ← Prev week
        </button>
        <span className="text-sm font-medium text-slate-600">{weekLabel}</span>
        <button
          onClick={() => setWeekOffset((w) => w + 1)}
          className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          Next week →
        </button>
      </div>

      {/* Slots */}
      {loading ? (
        <div className="flex items-center justify-center h-32 text-slate-400">Loading slots…</div>
      ) : Object.keys(byDay).length === 0 ? (
        <div className="bg-slate-50 rounded-xl p-6 text-center text-slate-400 text-sm">
          No free slots found this week. Try the next week.
        </div>
      ) : (
        <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
          {Object.entries(byDay).map(([day, daySlots]) => (
            <div key={day}>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{day}</p>
              <div className="flex flex-wrap gap-2">
                {daySlots.map((slot) => {
                  const time = new Date(slot).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
                  return (
                    <button
                      key={slot}
                      onClick={() => setSelectedSlot(slot === selectedSlot ? null : slot)}
                      className={`px-3 py-1.5 rounded-lg text-sm border font-medium transition-colors ${
                        selectedSlot === slot
                          ? "bg-sky-600 text-white border-sky-600"
                          : "border-slate-200 text-slate-600 hover:border-sky-300 hover:bg-sky-50"
                      }`}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 text-sm">{error}</div>
      )}

      <button
        onClick={scheduleInterview}
        disabled={!selectedSlot || scheduling}
        className="w-full bg-sky-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {scheduling
          ? "Scheduling…"
          : selectedSlot
          ? `Schedule for ${new Date(selectedSlot).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`
          : "Select a time slot"}
      </button>
    </div>
  );
}
