"use client";

import { useEffect, useState } from "react";
import type { Stage } from "@prisma/client";
import { StageTag } from "./StageTag";
import { EmailComposer } from "./EmailComposer";
import { InterviewScheduler } from "./InterviewScheduler";

type Customer = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  role: string | null;
  linkedin: string | null;
  notes: string | null;
  stage: Stage;
  createdAt: string;
  updatedAt: string;
  emails: { id: string; subject: string; body: string; sentAt: string }[];
  interviews: { id: string; scheduledAt: string; meetLink: string | null; notes: string | null }[];
};

type Tab = "overview" | "email" | "schedule";

export function CustomerModal({
  customerId,
  onClose,
  onUpdate,
  onDelete,
}: {
  customerId: string;
  onClose: () => void;
  onUpdate: () => void;
  onDelete: () => void;
}) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Customer>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchCustomer = async () => {
    setLoading(true);
    const res = await fetch(`/api/customers/${customerId}`);
    if (res.ok) {
      const data = await res.json();
      setCustomer(data);
      setEditForm(data);
    }
    setLoading(false);
  };

  useEffect(() => { fetchCustomer(); }, [customerId]);

  // Close on backdrop click
  const handleBackdrop = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).id === "modal-backdrop") onClose();
  };

  const saveEdits = async () => {
    if (!customer) return;
    setSaving(true);
    await fetch(`/api/customers/${customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    setSaving(false);
    setEditing(false);
    fetchCustomer();
    onUpdate();
  };

  const handleDelete = async () => {
    if (!customer) return;
    if (!confirm(`Delete ${customer.name}? This cannot be undone.`)) return;
    setDeleting(true);
    await fetch(`/api/customers/${customer.id}`, { method: "DELETE" });
    onDelete();
  };

  const markInterviewed = async () => {
    if (!customer) return;
    await fetch(`/api/customers/${customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "INTERVIEWED" }),
    });
    fetchCustomer();
    onUpdate();
  };

  return (
    <div
      id="modal-backdrop"
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={handleBackdrop}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-400">Loading…</div>
        ) : customer ? (
          <>
            {/* Header */}
            <div className="px-6 pt-5 pb-4 border-b border-slate-100">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {editing ? (
                    <input
                      className="text-xl font-bold text-slate-800 border-b border-sky-400 outline-none w-full"
                      value={editForm.name ?? ""}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    />
                  ) : (
                    <h2 className="text-xl font-bold text-slate-800 truncate">{customer.name}</h2>
                  )}
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <StageTag stage={customer.stage} />
                    {customer.role && <span className="text-sm text-slate-500">{customer.role}</span>}
                    {customer.company && <span className="text-sm text-slate-400">@ {customer.company}</span>}
                  </div>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl shrink-0">✕</button>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 mt-4">
                {(["overview", "email", "schedule"] as Tab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
                      tab === t ? "bg-sky-50 text-sky-700" : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {t === "email" ? "Send Email" : t === "schedule" ? "Schedule" : "Overview"}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {tab === "overview" && (
                <div className="space-y-5">
                  {/* Key info */}
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Email" editing={editing}
                      value={editForm.email ?? ""}
                      displayValue={customer.email}
                      onChange={(v) => setEditForm({ ...editForm, email: v })}
                    />
                    <Field label="Company" editing={editing}
                      value={editForm.company ?? ""}
                      displayValue={customer.company ?? "—"}
                      onChange={(v) => setEditForm({ ...editForm, company: v })}
                    />
                    <Field label="Role" editing={editing}
                      value={editForm.role ?? ""}
                      displayValue={customer.role ?? "—"}
                      onChange={(v) => setEditForm({ ...editForm, role: v })}
                    />
                    <Field label="LinkedIn" editing={editing}
                      value={editForm.linkedin ?? ""}
                      displayValue={customer.linkedin ?? "—"}
                      onChange={(v) => setEditForm({ ...editForm, linkedin: v })}
                      isLink
                    />
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Notes</label>
                    {editing ? (
                      <textarea
                        className="mt-1 w-full border border-slate-200 rounded-lg p-2 text-sm text-slate-700 focus:outline-sky-400 resize-none"
                        rows={3}
                        value={editForm.notes ?? ""}
                        onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      />
                    ) : (
                      <p className="mt-1 text-sm text-slate-600">{customer.notes || <span className="text-slate-300">No notes</span>}</p>
                    )}
                  </div>

                  {/* Email history */}
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Email History ({customer.emails.length})</label>
                    <div className="mt-2 space-y-2">
                      {customer.emails.length === 0 && <p className="text-sm text-slate-300">No emails sent yet.</p>}
                      {customer.emails.map((e) => (
                        <details key={e.id} className="border border-slate-100 rounded-lg">
                          <summary className="flex items-center justify-between px-3 py-2 cursor-pointer text-sm text-slate-600 hover:bg-slate-50 rounded-lg">
                            <span className="font-medium truncate">{e.subject}</span>
                            <span className="text-slate-400 shrink-0 ml-2 text-xs">{new Date(e.sentAt).toLocaleDateString()}</span>
                          </summary>
                          <pre className="px-3 py-2 text-xs text-slate-500 whitespace-pre-wrap font-sans border-t border-slate-100">{e.body}</pre>
                        </details>
                      ))}
                    </div>
                  </div>

                  {/* Interviews */}
                  {customer.interviews.length > 0 && (
                    <div>
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Interviews</label>
                      <div className="mt-2 space-y-2">
                        {customer.interviews.map((i) => (
                          <div key={i.id} className="flex items-center justify-between border border-amber-100 bg-amber-50 rounded-lg px-3 py-2">
                            <div>
                              <p className="text-sm font-medium text-amber-800">
                                {new Date(i.scheduledAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                              </p>
                              {i.notes && <p className="text-xs text-amber-600 mt-0.5">{i.notes}</p>}
                            </div>
                            {i.meetLink && (
                              <a href={i.meetLink} target="_blank" rel="noopener noreferrer"
                                className="text-xs bg-emerald-600 text-white rounded-lg px-2.5 py-1 hover:bg-emerald-700">
                                Join Meet
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                      {customer.stage === "SCHEDULED" && (
                        <button
                          onClick={markInterviewed}
                          className="mt-2 text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                        >
                          ✓ Mark as Interviewed
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {tab === "email" && (
                <EmailComposer
                  customer={customer}
                  onSent={() => { fetchCustomer(); onUpdate(); }}
                />
              )}

              {tab === "schedule" && (
                <InterviewScheduler
                  customer={customer}
                  onScheduled={() => { fetchCustomer(); onUpdate(); setTab("overview"); }}
                />
              )}
            </div>

            {/* Footer */}
            {tab === "overview" && (
              <div className="px-6 py-3 border-t border-slate-100 flex justify-between items-center bg-slate-50/50">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="text-sm text-red-400 hover:text-red-600 transition-colors"
                >
                  {deleting ? "Deleting…" : "Delete customer"}
                </button>
                <div className="flex gap-2">
                  {editing ? (
                    <>
                      <button onClick={() => setEditing(false)} className="px-3 py-1.5 rounded-lg text-sm text-slate-500 hover:bg-slate-100">Cancel</button>
                      <button onClick={saveEdits} disabled={saving} className="px-3 py-1.5 rounded-lg text-sm bg-sky-600 text-white hover:bg-sky-700">
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </>
                  ) : (
                    <button onClick={() => setEditing(true)} className="px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-600 hover:bg-slate-100">
                      Edit
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="p-6 text-slate-400">Customer not found.</div>
        )}
      </div>
    </div>
  );
}

function Field({
  label, editing, value, displayValue, onChange, isLink,
}: {
  label: string; editing: boolean; value: string; displayValue: string;
  onChange: (v: string) => void; isLink?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</label>
      {editing ? (
        <input
          className="mt-1 w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm focus:outline-sky-400"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <p className="mt-1 text-sm text-slate-700 break-all">
          {isLink && value ? (
            <a href={value} target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:underline">{displayValue}</a>
          ) : displayValue}
        </p>
      )}
    </div>
  );
}
