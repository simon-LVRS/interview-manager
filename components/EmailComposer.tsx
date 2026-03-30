"use client";

import { useEffect, useState } from "react";

type Props = {
  customer: { id: string; name: string; email: string };
  onSent: () => void;
};

export function EmailComposer({ customer, onSent }: Props) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [rateInfo, setRateInfo] = useState<{ sent: number; limit: number } | null>(null);

  useEffect(() => {
    fetch(`/api/email?customerId=${customer.id}`)
      .then((r) => r.json())
      .then((d) => setRateInfo({ sent: d.sent, limit: d.limit }));

    // Load template from settings
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => {
        if (s.emailTemplate) setBody(s.emailTemplate.replace("{{name}}", customer.name));
      });
  }, [customer.id, customer.name]);

  const send = async () => {
    if (!subject.trim() || !body.trim()) {
      setError("Subject and body are required.");
      return;
    }
    setSending(true);
    setError("");
    const res = await fetch("/api/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId: customer.id, subject, body }),
    });
    setSending(false);
    if (res.ok) {
      setSuccess(true);
      onSent();
      if (rateInfo) setRateInfo({ ...rateInfo, sent: rateInfo.sent + 1 });
    } else {
      const d = await res.json();
      setError(d.error ?? "Failed to send email.");
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-40 gap-3 text-emerald-600">
        <span className="text-4xl">✓</span>
        <p className="font-medium">Email sent to {customer.email}</p>
        <button onClick={() => { setSuccess(false); setSubject(""); setBody(""); }} className="text-sm text-slate-400 hover:text-slate-600">
          Send another
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Rate limit bar */}
      {rateInfo && (
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                rateInfo.sent >= rateInfo.limit ? "bg-red-400" : "bg-sky-400"
              }`}
              style={{ width: `${Math.min(100, (rateInfo.sent / rateInfo.limit) * 100)}%` }}
            />
          </div>
          <span className="text-xs text-slate-400 shrink-0">
            {rateInfo.sent}/{rateInfo.limit} emails today
          </span>
        </div>
      )}

      <div>
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">To</label>
        <p className="text-sm text-slate-600 mt-1">{customer.name} &lt;{customer.email}&gt;</p>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Subject</label>
        <input
          className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400"
          placeholder="Subject line…"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Body</label>
        <textarea
          className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400 resize-none"
          rows={8}
          placeholder="Write your message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 text-sm">
          {error}
        </div>
      )}

      <button
        onClick={send}
        disabled={sending || (rateInfo ? rateInfo.sent >= rateInfo.limit : false)}
        className="w-full bg-sky-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {sending ? "Sending…" : "Send Email"}
      </button>
    </div>
  );
}
