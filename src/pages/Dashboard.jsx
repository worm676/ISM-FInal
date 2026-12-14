import { COMPANY, money } from "../lib/company.js";
import { Link, navigate } from "../lib/router.jsx";
import { resetDemo, useLeads } from "../lib/store.js";
import { StatusBadge, cap, formatDuration, timeAgo, timeToQuote, useNow } from "../lib/ui.jsx";

export default function Dashboard() {
  const leads = useLeads();
  const now = useNow();
  const sorted = [...leads].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const sent = leads.filter((l) => l.status === "sent");
  const recovered = sent.reduce((s, l) => s + (Number(l.total) || 0), 0);
  const awaiting = leads.filter((l) => l.status !== "sent").length;
  const speeds = sent.map(timeToQuote).filter((ms) => ms != null && ms >= 0);
  const avgSpeed = speeds.length ? speeds.reduce((a, b) => a + b, 0) / speeds.length : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{COMPANY.name} · {COMPANY.owner}</p>
          <h1 className="text-2xl font-bold text-slate-900">Leads from missed calls</h1>
        </div>
        <Link to="/simulate" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Simulate Missed Call
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-slate-900 p-5 text-white">
          <p className="text-sm text-slate-300">Revenue recovered</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight" data-testid="revenue">{money(recovered)}</p>
          <p className="mt-1 text-xs text-slate-400">Sum of {sent.length} sent estimate{sent.length === 1 ? "" : "s"}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Missed calls captured</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{leads.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Awaiting your approval</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{awaiting}</p>
        </div>
        <div className="rounded-xl border border-brand-100 bg-brand-50 p-5">
          <p className="text-sm text-brand-700">Avg. missed call → quote sent</p>
          <p className="mt-1 text-3xl font-bold text-slate-900" data-testid="avg-speed">{avgSpeed == null ? "—" : formatDuration(avgSpeed)}</p>
          <p className="mt-1 text-xs text-slate-500">Across {speeds.length} sent quote{speeds.length === 1 ? "" : "s"}</p>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Job type</th>
              <th className="hidden px-5 py-3 font-semibold sm:table-cell">Called</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="hidden px-5 py-3 text-right font-semibold sm:table-cell">Estimate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sorted.map((l) => (
              <tr key={l.id} onClick={() => navigate(`/leads/${l.id}`)} className="cursor-pointer hover:bg-slate-50">
                <td className="px-5 py-4">
                  <Link to={`/leads/${l.id}`} className="font-semibold text-slate-900 hover:underline">{l.name}</Link>
                  <div className="text-xs text-slate-500">{l.address}</div>
                </td>
                <td className="px-5 py-4 text-slate-700">{cap(l.jobType)}</td>
                <td className="hidden px-5 py-4 text-slate-500 sm:table-cell">{timeAgo(l.createdAt, now)}</td>
                <td className="px-5 py-4"><StatusBadge status={l.status} /></td>
                <td className="hidden px-5 py-4 text-right font-medium text-slate-900 sm:table-cell">
                  {l.estimate ? money(l.total) : <span className="text-slate-400">Drafting…</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 text-right">
        <button
          onClick={() => confirm("Reset to the two sample leads? Leads you created will be removed.") && resetDemo()}
          className="text-xs text-slate-400 hover:text-slate-600"
        >
          Reset demo data
        </button>
      </div>
    </div>
  );
}
