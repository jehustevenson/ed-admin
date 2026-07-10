"use client";

import { useEffect, useState, useCallback } from "react";
import { REQUEST_TYPES, STATUSES } from "@/lib/constants";
import StatsCards from "./StatsCards";
import { StatusBadge, PriorityBadge } from "./StatusBadge";

type Attachment = {
  id: string;
  filename: string;
  storedName: string;
  mimeType: string;
  size: number;
};

type Request = {
  id: string;
  requesterName: string;
  requesterEmail: string;
  requestType: string;
  description: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
};

type ListResponse = {
  items: Request[];
  total: number;
  page: number;
  pageSize: number;
  stats: { total: number; Pending: number; "In Progress": number; Resolved: number };
};

export default function Dashboard() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [type, setType] = useState<string>("");
  const [q, setQ] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [selected, setSelected] = useState<Request | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    if (q.trim()) params.set("q", q.trim());
    params.set("page", String(page));
    params.set("pageSize", "25");
    try {
      const res = await fetch(`/api/requests?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load");
      const json = (await res.json()) as ListResponse;
      setData(json);
    } catch (err: any) {
      setError(err.message ?? "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [status, type, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [status, type, q]);

  async function updateStatus(id: string, newStatus: string) {
    const res = await fetch(`/api/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      load();
      if (selected?.id === id) {
        const json = await res.json();
        setSelected(json.request);
      }
    }
  }

  return (
    <div>
      <h1 className="text-xl font-semibold mb-4">Requests</h1>

      <StatsCards
        stats={
          data?.stats ?? { total: 0, Pending: 0, "In Progress": 0, Resolved: 0 }
        }
      />

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, description…"
            className="flex-1 min-w-[200px] px-3 py-2 rounded-md border border-slate-300 text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="px-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
          >
            <option value="">All types</option>
            {REQUEST_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <button
            onClick={() => load()}
            className="px-3 py-2 text-sm rounded-md border border-slate-300 hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-left">
              <tr>
                <Th>Requester</Th>
                <Th>Type</Th>
                <Th>Priority</Th>
                <Th>Status</Th>
                <Th>Submitted</Th>
                <Th>Files</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading…
                  </td>
                </tr>
              )}
              {error && !loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-red-600">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && data?.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No requests yet.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                data?.items.map((r) => (
                  <tr
                    key={r.id}
                    className="border-t border-slate-100 hover:bg-slate-50/60"
                  >
                    <Td>
                      <div className="font-medium text-slate-800">{r.requesterName}</div>
                      <div className="text-slate-500 text-xs">{r.requesterEmail}</div>
                    </Td>
                    <Td>{r.requestType}</Td>
                    <Td>
                      <PriorityBadge priority={r.priority} />
                    </Td>
                    <Td>
                      <StatusBadge status={r.status} />
                    </Td>
                    <Td>
                      <span className="text-slate-500">
                        {new Date(r.createdAt).toLocaleString()}
                      </span>
                    </Td>
                    <Td>{r.attachments.length}</Td>
                    <Td>
                      <button
                        onClick={() => setSelected(r)}
                        className="text-brand-600 hover:underline text-sm"
                      >
                        View
                      </button>
                    </Td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {data && data.total > data.pageSize && (
          <div className="p-3 border-t border-slate-200 flex items-center justify-between text-sm">
            <span className="text-slate-500">
              {(data.page - 1) * data.pageSize + 1}–
              {Math.min(data.page * data.pageSize, data.total)} of {data.total}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={data.page <= 1}
                className="px-3 py-1.5 rounded-md border border-slate-300 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={data.page * data.pageSize >= data.total}
                className="px-3 py-1.5 rounded-md border border-slate-300 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <DetailDrawer
          request={selected}
          onClose={() => setSelected(null)}
          onUpdateStatus={(s) => updateStatus(selected.id, s)}
        />
      )}
    </div>
  );
}

function Th({ children }: { children?: React.ReactNode }) {
  return (
    <th className="px-4 py-2 font-medium uppercase text-xs tracking-wide">{children}</th>
  );
}
function Td({ children }: { children?: React.ReactNode }) {
  return <td className="px-4 py-3 align-top">{children}</td>;
}

function DetailDrawer({
  request,
  onClose,
  onUpdateStatus,
}: {
  request: Request;
  onClose: () => void;
  onUpdateStatus: (status: string) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-200 flex items-start justify-between">
          <div>
            <div className="text-xs text-slate-500">Request {request.id.slice(0, 8)}</div>
            <h2 className="text-lg font-semibold mt-0.5">{request.requestType}</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl leading-none">
            ×
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <Row label="Requester">
            <div className="font-medium text-slate-800">{request.requesterName}</div>
            <div className="text-slate-500">{request.requesterEmail}</div>
          </Row>

          <Row label="Submitted">
            {new Date(request.createdAt).toLocaleString()}
          </Row>

          <Row label="Priority">
            <PriorityBadge priority={request.priority} />
          </Row>

          <Row label="Status">
            <div className="flex flex-wrap gap-2 mt-1">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => onUpdateStatus(s)}
                  className={`px-2.5 py-1 rounded-full text-xs border ${
                    request.status === s
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Row>

          <Row label="Description">
            <p className="whitespace-pre-wrap text-slate-700">{request.description}</p>
          </Row>

          <Row label="Attachments">
            {request.attachments.length === 0 ? (
              <span className="text-slate-500">None</span>
            ) : (
              <div className="space-y-3">
                {request.attachments.map((a) => (
                  <AttachmentPreview key={a.id} attachment={a} />
                ))}
              </div>
            )}
          </Row>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">{label}</div>
      <div>{children}</div>
    </div>
  );
}

function AttachmentPreview({ attachment }: { attachment: Attachment }) {
  const url = `/uploads/${attachment.storedName}`;
  const mime = attachment.mimeType || "";
  const isImage = mime.startsWith("image/");
  const isPdf = mime === "application/pdf";
  const isText =
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime === "application/xml";

  const sizeKB = Math.round(attachment.size / 1024);
  const ext = (attachment.filename.split(".").pop() || "").toUpperCase().slice(0, 5);

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-slate-200">
        <div className="min-w-0">
          <div className="truncate font-medium text-slate-800">{attachment.filename}</div>
          <div className="text-xs text-slate-500">
            {ext || "FILE"} · {sizeKB} KB
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="text-xs px-2 py-1 rounded-md border border-slate-300 hover:bg-slate-50"
          >
            Open
          </a>
          <a
            href={url}
            download={attachment.filename}
            className="text-xs px-2 py-1 rounded-md border border-slate-300 hover:bg-slate-50"
          >
            Download
          </a>
        </div>
      </div>

      {isImage && (
        <a href={url} target="_blank" rel="noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={attachment.filename}
            className="block w-full max-h-80 object-contain bg-slate-100"
          />
        </a>
      )}

      {isPdf && (
        <iframe
          src={url}
          title={attachment.filename}
          className="w-full h-80 bg-white"
        />
      )}

      {isText && <TextPreview url={url} />}

      {!isImage && !isPdf && !isText && (
        <div className="px-3 py-6 text-center text-slate-500 text-xs">
          No inline preview available — use Open or Download.
        </div>
      )}
    </div>
  );
}

function TextPreview({ url }: { url: string }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((t) => {
        if (!cancelled) setText(t.slice(0, 4000));
      })
      .catch((e) => {
        if (!cancelled) setError(e.message ?? "Failed to load");
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) {
    return <div className="px-3 py-3 text-xs text-red-600">Failed to load preview.</div>;
  }
  if (text === null) {
    return <div className="px-3 py-3 text-xs text-slate-500">Loading preview…</div>;
  }
  return (
    <pre className="px-3 py-3 text-xs text-slate-700 max-h-72 overflow-auto whitespace-pre-wrap break-words bg-white">
      {text}
    </pre>
  );
}
