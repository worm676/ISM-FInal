import { useEffect, useState } from "react";

export const STATUS = {
  new: { label: "New", cls: "bg-blue-50 text-blue-700 ring-blue-200" },
  ready: { label: "Estimate Ready", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  sent: { label: "Sent", cls: "bg-green-50 text-green-700 ring-green-200" },
};

export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.new;
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.cls}`}>{s.label}</span>;
}

export function timeAgo(iso, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

/** Re-render periodically so relative times stay fresh. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export const cap = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);

/** "2m 41s", "1h 05m", "45s" */
export function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${String(m % 60).padStart(2, "0")}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

export const timeToQuote = (lead) =>
  lead.sentAt ? new Date(lead.sentAt).getTime() - new Date(lead.createdAt).getTime() : null;

/** Customer-facing text bubble for a delivered quote, with a PDF attachment chip. */
export function QuoteBubble({ message, onOpen, compact = false }) {
  return (
    <div className={`max-w-[85%] overflow-hidden rounded-2xl rounded-bl-md bg-slate-200 text-slate-900 ${compact ? "text-sm" : "text-[15px]"}`}>
      <button
        type="button"
        onClick={onOpen}
        disabled={!onOpen}
        className="flex w-full items-center gap-3 border-b border-slate-300 bg-white px-3 py-2.5 text-left enabled:hover:bg-slate-50"
      >
        <span className="grid h-9 w-8 shrink-0 place-items-center rounded bg-accent-600 text-[10px] font-bold text-white">PDF</span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">Summit Roofing Estimate</span>
          <span className="block text-xs text-slate-500">{(Number(message.total) || 0).toLocaleString("en-US", { style: "currency", currency: "USD" })} · itemized quote</span>
        </span>
      </button>
      <div className="px-3.5 py-2 leading-snug">{message.text}</div>
    </div>
  );
}
