"use client";

import { useState } from "react";
import type { Tables } from "@/types/database";

type Template = Tables<"email_templates">;

const emptyForm = {
  name: "",
  subject: "",
  body: "",
  includePermissionButtons: false,
  otherSender: false,
  senderName: "",
  signOff: "",
  footerReason: "",
  replyTo: "",
};

// Null means the usual Akani email.
function senderOf(form: typeof emptyForm) {
  if (!form.otherSender) return null;
  return { name: form.senderName, signOff: form.signOff, footerReason: form.footerReason, replyTo: form.replyTo };
}

export function TemplateManager({ initialTemplates }: { initialTemplates: Template[] }) {
  const [templates, setTemplates] = useState(initialTemplates);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, sender: senderOf(form) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create template");
        return;
      }
      setTemplates((prev) => [data.template, ...prev]);
      setForm(emptyForm);
      setPreview(null);
      setCreating(false);
    } finally {
      setPending(false);
    }
  }

  async function handlePreview() {
    setPreviewing(true);
    setError(null);
    try {
      const res = await fetch("/api/email-templates/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: form.subject,
          body: form.body,
          includePermission: form.includePermissionButtons,
          sender: senderOf(form),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't build the preview");
        return;
      }
      setPreview(data);
    } finally {
      setPreviewing(false);
    }
  }

  async function handleDelete(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/email-templates/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTemplates((prev) => prev.filter((t) => t.id !== id));
      }
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-6">
      {creating ? (
        <form onSubmit={handleCreate} className="space-y-4 rounded-xl border border-akani-card-border bg-white p-6 shadow-sm">
          {error && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <label className="block">
            <span className="text-sm font-medium text-akani-text-primary">Template name</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="input mt-1"
              placeholder="e.g. Initial outreach"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-akani-text-primary">Subject</span>
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
              className="input mt-1"
              placeholder="e.g. Helping {{companyName}} with B-BBEE compliance"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-akani-text-primary">Body</span>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              required
              rows={6}
              className="input mt-1"
              placeholder={"Hi {{firstName}},\n\n..."}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-akani-text-primary">Send as</span>
            <select
              value={form.otherSender ? "other" : "akani"}
              onChange={(e) => {
                const otherSender = e.target.value === "other";
                setForm({
                  ...form,
                  otherSender,
                  includePermissionButtons: otherSender ? false : form.includePermissionButtons,
                });
                setPreview(null);
              }}
              className="input mt-1"
            >
              <option value="akani">Akani BEE Ratings (B-BBEE outreach)</option>
              <option value="other">Another business (not about B-BBEE)</option>
            </select>
          </label>

          {form.otherSender ? (
            <div className="space-y-4 rounded-md bg-akani-page-bg p-3">
              <p className="text-sm text-akani-text-secondary">
                No Akani logo or B-BBEE wording is added. The email is still sent from the same email address.
              </p>
              <label className="block">
                <span className="text-sm font-medium text-akani-text-primary">Sender name</span>
                <input
                  value={form.senderName}
                  onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                  required
                  className="input mt-1"
                  placeholder="Your business name"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-akani-text-primary">Sign-off</span>
                <textarea
                  value={form.signOff}
                  onChange={(e) => setForm({ ...form, signOff: e.target.value })}
                  required
                  rows={2}
                  className="input mt-1"
                  placeholder={"Kind regards,\nYour name"}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-akani-text-primary">
                  Why they are receiving this (shown in the footer)
                </span>
                <input
                  value={form.footerReason}
                  onChange={(e) => setForm({ ...form, footerReason: e.target.value })}
                  required
                  className="input mt-1"
                  placeholder="e.g. You're receiving this because we've been in contact with {{companyName}} before."
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-akani-text-primary">Reply-to email (optional)</span>
                <input
                  type="email"
                  value={form.replyTo}
                  onChange={(e) => setForm({ ...form, replyTo: e.target.value })}
                  className="input mt-1"
                  placeholder="Where replies should go"
                />
              </label>
            </div>
          ) : (
            <label className="flex items-start gap-3 rounded-md bg-akani-page-bg p-3">
              <input
                type="checkbox"
                checked={form.includePermissionButtons}
                onChange={(e) => setForm({ ...form, includePermissionButtons: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-akani-gold"
              />
              <span>
                <span className="block text-sm font-medium text-akani-text-primary">
                  Ask permission to keep in touch
                </span>
                <span className="block text-sm text-akani-text-secondary">
                  Adds &ldquo;Yes, keep in touch&rdquo; and &ldquo;No, thanks&rdquo; buttons. A no is added to the
                  suppression list automatically.
                </span>
              </span>
            </label>
          )}

          {preview && (
            <div className="space-y-2">
              <p className="text-sm text-akani-text-secondary">
                Subject: <span className="font-medium text-akani-text-primary">{preview.subject}</span>
              </p>
              <iframe
                title="Email preview"
                sandbox=""
                srcDoc={preview.html}
                className="h-[640px] w-full rounded-lg border border-akani-card-border bg-white"
              />
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePreview}
              disabled={previewing || !form.subject.trim() || !form.body.trim()}
              className="rounded-md border border-akani-card-border px-4 py-2 text-sm font-medium text-akani-text-primary hover:bg-akani-page-bg disabled:opacity-50"
            >
              {previewing ? "Building…" : "Preview email"}
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-akani-gold px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-akani-gold-bright disabled:opacity-60"
            >
              {pending ? "Saving…" : "Save template"}
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-md border border-akani-card-border px-4 py-2 text-sm font-medium text-akani-text-primary hover:bg-akani-page-bg"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          data-tour="new-template"
          onClick={() => setCreating(true)}
          className="rounded-md bg-akani-gold px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-akani-gold-bright"
        >
          New template
        </button>
      )}

      <div className="space-y-3">
        {templates.map((t) => (
          <div key={t.id} className="rounded-xl border border-akani-card-border bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-akani-text-primary">
                  {t.name}
                  {t.sender_name && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-akani-text-secondary">
                      Sends as {t.sender_name}
                    </span>
                  )}
                  {t.include_permission_buttons && (
                    <span className="rounded-full bg-akani-warning-bg px-2 py-0.5 text-xs font-medium text-akani-warning">
                      Asks permission
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-sm text-akani-text-secondary">{t.subject}</p>
              </div>
              <button
                onClick={() => handleDelete(t.id)}
                disabled={deleting === t.id}
                className="text-xs font-medium text-akani-error hover:opacity-80 disabled:opacity-60"
              >
                {deleting === t.id ? "Deleting…" : "Delete"}
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-akani-text-secondary">{t.body}</p>
          </div>
        ))}
        {templates.length === 0 && (
          <p className="py-8 text-center text-sm text-akani-text-muted">No templates yet.</p>
        )}
      </div>
    </div>
  );
}
