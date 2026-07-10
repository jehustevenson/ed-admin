"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import { REQUEST_TYPES, PRIORITIES, MAX_UPLOADS_PER_REQUEST } from "@/lib/constants";

export default function RequestForm() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    setFiles(list.slice(0, MAX_UPLOADS_PER_REQUEST));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    const form = e.currentTarget;
    const fd = new FormData(form);
    // Replace file inputs with our trimmed list
    fd.delete("attachments");
    for (const f of files) fd.append("attachments", f);

    try {
      const res = await fetch("/api/requests", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Something went wrong.");
      setSuccess(
        `Request submitted! Reference ID: ${data.request.id.slice(0, 8)}. We'll be in touch.`
      );
      form.reset();
      setFiles([]);
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" htmlFor="requesterName">
          <input
            id="requesterName"
            name="requesterName"
            required
            type="text"
            className="input"
            placeholder="Jane Doe"
          />
        </Field>
        <Field label="Your email" htmlFor="requesterEmail">
          <input
            id="requesterEmail"
            name="requesterEmail"
            required
            type="email"
            className="input"
            placeholder="jane@school.edu"
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Request type" htmlFor="requestType">
          <select id="requestType" name="requestType" required defaultValue="" className="input">
            <option value="" disabled>
              Select a category…
            </option>
            {REQUEST_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Priority" htmlFor="priority">
          <select id="priority" name="priority" defaultValue="Medium" className="input">
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Description" htmlFor="description">
        <textarea
          id="description"
          name="description"
          required
          rows={5}
          className="input"
          placeholder="Tell us what you need…"
        />
      </Field>

      <Field label={`Attachments (optional, up to ${MAX_UPLOADS_PER_REQUEST})`} htmlFor="attachments">
        <input
          id="attachments"
          name="attachments"
          type="file"
          multiple
          onChange={onFileChange}
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
        />
        {files.length > 0 && (
          <ul className="mt-2 text-sm text-slate-600 list-disc list-inside">
            {files.map((f) => (
              <li key={f.name}>
                {f.name} <span className="text-slate-400">({Math.round(f.size / 1024)} KB)</span>
              </li>
            ))}
          </ul>
        )}
      </Field>

      {error && (
        <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-200">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-700 border border-green-200">
          {success}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto rounded-md bg-brand-600 px-5 py-2.5 text-white font-medium hover:bg-brand-700 disabled:opacity-60"
      >
        {submitting ? "Submitting…" : "Submit request"}
      </button>

      <style jsx>{`
        :global(.input) {
          width: 100%;
          padding: 0.55rem 0.75rem;
          border-radius: 0.5rem;
          border: 1px solid rgb(203 213 225);
          background: white;
          font-size: 0.95rem;
        }
        :global(.input:focus) {
          outline: none;
          border-color: rgb(59 110 245);
          box-shadow: 0 0 0 3px rgba(59, 110, 245, 0.2);
        }
      `}</style>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
