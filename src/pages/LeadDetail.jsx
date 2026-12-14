import { useEffect, useState } from "react";
import { COMPANY, estimateTotal, lineTotal, money, newItemId } from "../lib/company.js";
import { downloadEstimatePdf, estimateNumber } from "../lib/pdf.js";
import { Link } from "../lib/router.jsx";
import { draftEstimate, sendQuote, updateLead, useLead } from "../lib/store.js";
import { QuoteBubble, StatusBadge, cap, formatDuration, timeAgo, timeToQuote, useNow } from "../lib/ui.jsx";

const fmtTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function LeadDetail({ id }) {
  const lead = useLead(id);
  const now = useNow();
  const [delivered, setDelivered] = useState(false);

  useEffect(() => {
    if (lead && !lead.estimate && lead.status !== "sent") draftEstimate(lead.id);
  }, [lead?.id, lead?.estimate]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!lead) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="text-slate-600">Lead not found.</p>
        <Link to="/dashboard" className="mt-3 inline-block font-semibold text-brand-700">Back to dashboard</Link>
      </div>
    );
  }

  const est = lead.estimate;
  const locked = lead.status === "sent";
  const total = estimateTotal(est);

  const setEstimate = (fn) =>
    updateLead(lead.id, (l) => {
      const estimate = fn(l.estimate);
      return { estimate, total: estimateTotal(estimate) };
    });
  const setItem = (itemId, field, value) =>
    setEstimate((e) => ({ ...e, items: e.items.map((it) => (it.id === itemId ? { ...it, [field]: value } : it)) }));

  function approve() {
    const items = est.items.filter((it) => it.description.trim() || lineTotal(it));
    if (!items.length) return alert("Add at least one line item first.");
    const sent = sendQuote(lead.id, { ...est, items });
    downloadEstimatePdf(sent);
    setDelivered(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/dashboard" className="text-sm font-medium text-slate-500 hover:text-slate-800">← All leads</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{lead.name}</h1>
            <StatusBadge status={lead.status} />
          </div>
          <p className="text-sm text-slate-500">
            {cap(lead.jobType)} · {lead.address} · {lead.phone} · called {timeAgo(lead.createdAt, now)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Transcript */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-200 px-5 py-3 text-sm font-semibold text-slate-900">Text conversation</h2>
          <div className="max-h-[620px] space-y-2 overflow-y-auto p-4">
            {lead.transcript.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === "customer" ? "items-end" : "items-start"}`}>
                {m.kind === "quote" ? (
                  <QuoteBubble message={m} compact onOpen={() => downloadEstimatePdf(lead)} />
                ) : (
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                      m.role === "customer" ? "rounded-br-md bg-blue-500 text-white" : "rounded-bl-md bg-slate-100 text-slate-900"
                    }`}
                  >
                    {m.text}
                  </div>
                )}
                <span className="mt-0.5 px-1 text-[10px] text-slate-400">
                  {m.role === "customer" ? lead.name.split(" ")[0] : m.kind === "quote" ? `${COMPANY.owner} (approved)` : `${COMPANY.name} AI`} · {fmtTime(m.at)}
                </span>
              </div>
            ))}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200 p-5 text-sm">
            <dt className="text-slate-500">Roof / home size</dt>
            <dd className="text-slate-900">{lead.roofSize}</dd>
            <dt className="text-slate-500">Urgency</dt>
            <dd className="text-slate-900">{lead.urgency}</dd>
          </dl>
        </section>

        {/* Estimate */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Estimate {est && <span className="font-normal text-slate-400">#{estimateNumber(lead)}</span>}
            </h2>
            {est && (
              <span className="text-xs text-slate-400">
                {est.source === "ai" ? "Drafted by AI" : "Drafted from price book"} · {locked ? "sent" : "editable"}
              </span>
            )}
          </div>

          {!est ? (
            <div className="flex flex-col items-center justify-center gap-3 p-16 text-slate-500">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
              Drafting itemized estimate…
            </div>
          ) : (
            <div className="p-5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="pb-2 text-left font-semibold">Description</th>
                      <th className="w-24 pb-2 text-right font-semibold">Qty</th>
                      <th className="w-28 pb-2 text-right font-semibold">Unit price</th>
                      <th className="w-28 pb-2 text-right font-semibold">Total</th>
                      {!locked && <th className="w-8" />}
                    </tr>
                  </thead>
                  <tbody>
                    {est.items.map((it) => (
                      <tr key={it.id} className="border-t border-slate-100">
                        <td className="py-1.5 pr-2">
                          <input
                            value={it.description}
                            disabled={locked}
                            onChange={(e) => setItem(it.id, "description", e.target.value)}
                            aria-label="Description"
                            className="w-full rounded-md border border-transparent px-2 py-1.5 hover:border-slate-200 focus:border-brand-500 focus:outline-none disabled:bg-transparent"
                          />
                        </td>
                        <td className="py-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={it.qty}
                            disabled={locked}
                            onChange={(e) => setItem(it.id, "qty", e.target.value === "" ? "" : Number(e.target.value))}
                            aria-label="Quantity"
                            className="w-full rounded-md border border-transparent px-2 py-1.5 text-right hover:border-slate-200 focus:border-brand-500 focus:outline-none disabled:bg-transparent"
                          />
                        </td>
                        <td className="py-1.5">
                          <div className="flex items-center">
                            <span className="pl-1 text-slate-400">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={it.unitPrice}
                              disabled={locked}
                              onChange={(e) => setItem(it.id, "unitPrice", e.target.value === "" ? "" : Number(e.target.value))}
                              aria-label="Unit price"
                              className="w-full rounded-md border border-transparent px-1 py-1.5 text-right hover:border-slate-200 focus:border-brand-500 focus:outline-none disabled:bg-transparent"
                            />
                          </div>
                        </td>
                        <td className="py-1.5 text-right font-medium text-slate-900">{money(lineTotal(it))}</td>
                        {!locked && (
                          <td className="py-1.5 text-right">
                            <button
                              onClick={() => setEstimate((e) => ({ ...e, items: e.items.filter((x) => x.id !== it.id) }))}
                              aria-label="Remove line"
                              className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600"
                            >
                              ✕
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!locked && (
                <button
                  onClick={() => setEstimate((e) => ({ ...e, items: [...e.items, { id: newItemId(), description: "", qty: 1, unitPrice: 0 }] }))}
                  className="mt-2 text-sm font-semibold text-brand-700 hover:text-brand-600"
                >
                  + Add line item
                </button>
              )}

              <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-900 px-5 py-4 text-white">
                <span className="font-semibold">Grand total</span>
                <span className="text-2xl font-extrabold" data-testid="grand-total">{money(total)}</span>
              </div>

              <label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Notes to customer</label>
              <textarea
                value={est.notes || ""}
                disabled={locked}
                onChange={(e) => setEstimate((x) => ({ ...x, notes: e.target.value }))}
                rows={3}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none disabled:bg-slate-50"
              />

              <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                {locked ? (
                  <>
                    <span className="text-sm text-green-700">
                      ✓ Texted to customer
                      {timeToQuote(lead) != null && ` ${formatDuration(timeToQuote(lead))} after the missed call`}
                    </span>
                    <button
                      onClick={() => downloadEstimatePdf(lead)}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Download PDF
                    </button>
                  </>
                ) : (
                  <button onClick={approve} className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">
                    Approve &amp; Send
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {delivered && locked && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-labelledby="sent-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-green-100 text-xl text-green-700">✓</span>
              <div>
                <h2 id="sent-title" className="text-lg font-bold text-slate-900">Quote sent to {lead.name.split(" ")[0]}</h2>
                <p className="text-sm text-slate-500">
                  Texted to {lead.phone}
                  {timeToQuote(lead) != null && ` · ${formatDuration(timeToQuote(lead))} after the missed call`}
                </p>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="mb-2 text-center text-[11px] uppercase tracking-wide text-slate-400">What {lead.name.split(" ")[0]} sees</p>
              <QuoteBubble message={lead.transcript[lead.transcript.length - 1]} onOpen={() => downloadEstimatePdf(lead)} />
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button onClick={() => setDelivered(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                Close
              </button>
              <Link to="/dashboard" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                Back to dashboard
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
