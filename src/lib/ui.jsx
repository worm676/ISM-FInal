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
