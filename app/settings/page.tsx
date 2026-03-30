"use client";

import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";

type Settings = {
  emailsPerDay: number;
  sheetUrl: string | null;
  calendarId: string | null;
  emailSignature: string | null;
  emailTemplate: string | null;
  interviewDurationMins: number;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<Partial<Settings>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => { setSettings(d); setForm(d); });
  }, []);

  const save = async () => {
    setSaving(true);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  if (!settings) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="max-w-2xl mx-auto px-4 py-10 text-slate-400">Loading settings…</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Settings</h1>

        <div className="space-y-4">
          {/* Email limits */}
          <Section title="Email limits">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Max emails per day</label>
              <input
                type="number"
                min={1}
                max={200}
                value={form.emailsPerDay ?? 10}
                onChange={(e) => setForm({ ...form, emailsPerDay: Number(e.target.value) })}
                className="mt-1 w-32 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400"
              />
              <p className="text-xs text-slate-400 mt-1">Hard cap on outgoing emails per calendar day (UTC).</p>
            </div>
          </Section>

          {/* Google Calendar */}
          <Section title="Google Calendar">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Calendar ID</label>
              <input
                type="text"
                placeholder="primary (or e.g. you@gmail.com)"
                value={form.calendarId ?? ""}
                onChange={(e) => setForm({ ...form, calendarId: e.target.value || null })}
                className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400"
              />
              <p className="text-xs text-slate-400 mt-1">
                Use &quot;primary&quot; for your main calendar, or paste the calendar ID from Google Calendar settings.
              </p>
            </div>
            <div className="mt-3">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Interview duration (minutes)</label>
              <input
                type="number"
                min={15}
                max={120}
                step={15}
                value={form.interviewDurationMins ?? 30}
                onChange={(e) => setForm({ ...form, interviewDurationMins: Number(e.target.value) })}
                className="mt-1 w-32 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400"
              />
            </div>
          </Section>

          {/* Email template */}
          <Section title="Email template">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Default email body</label>
              <p className="text-xs text-slate-400 mb-1">Use <code className="bg-slate-100 px-1 rounded">{"{{name}}"}</code> for the customer&apos;s name.</p>
              <textarea
                rows={6}
                placeholder={"Hi {{name}},\n\nI'd love to chat..."}
                value={form.emailTemplate ?? ""}
                onChange={(e) => setForm({ ...form, emailTemplate: e.target.value || null })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400 resize-none font-mono"
              />
            </div>
            <div className="mt-3">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Email signature</label>
              <textarea
                rows={3}
                placeholder="Best,\nSimon"
                value={form.emailSignature ?? ""}
                onChange={(e) => setForm({ ...form, emailSignature: e.target.value || null })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400 resize-none"
              />
            </div>
          </Section>
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={save}
            disabled={saving}
            className="px-6 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save settings"}
          </button>
          {saved && <span className="text-sm text-emerald-600 font-medium">✓ Saved</span>}
        </div>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <h2 className="font-semibold text-slate-700 mb-4">{title}</h2>
      {children}
    </div>
  );
}
