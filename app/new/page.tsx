"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";

export default function NewCustomerPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", company: "", role: "", linkedin: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) {
      router.push("/");
    } else {
      const d = await res.json();
      setError(d.error ?? "Failed to create customer.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Add customer</h1>
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          {[
            { label: "Full name *", key: "name", placeholder: "Jane Smith", required: true },
            { label: "Email *", key: "email", placeholder: "jane@example.com", required: true, type: "email" },
            { label: "Company", key: "company", placeholder: "Acme Corp" },
            { label: "Role / Title", key: "role", placeholder: "Head of Product" },
            { label: "LinkedIn URL", key: "linkedin", placeholder: "https://linkedin.com/in/…" },
          ].map(({ label, key, placeholder, required, type }) => (
            <div key={key}>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</label>
              <input
                type={type ?? "text"}
                required={required}
                placeholder={placeholder}
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400"
              />
            </div>
          ))}

          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Notes</label>
            <textarea
              placeholder="Any context about this person…"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-sky-400 resize-none"
              rows={3}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-3 py-2 text-sm">{error}</div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => router.back()}
              className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50">
              {saving ? "Saving…" : "Add customer"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
