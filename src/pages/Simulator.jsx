import { useEffect, useMemo, useRef, useState } from "react";
import { COMPANY, GREETING } from "../lib/company.js";
import { addLead, chatTurn, draftEstimate, useLead } from "../lib/store.js";
import { QuoteBubble, formatDuration, timeToQuote } from "../lib/ui.jsx";
import { downloadEstimatePdf } from "../lib/pdf.js";
import { Link } from "../lib/router.jsx";

const SUGGESTIONS = [
  "I've got a leak in my ceiling after the storm last night",
  "Looking to get my whole roof replaced, it's 20+ years old",
  "Need a roof inspection on a house I'm buying",
];

const randomPhone = () => `(555) 01${Math.floor(Math.random() * 10)}-${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}`;
const fmtTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function Simulator() {
  const phone = useMemo(randomPhone, []);
  const startedAt = useMemo(() => new Date().toISOString(), []);
  const [messages, setMessages] = useState(() => [{ role: "ai", text: GREETING, at: new Date().toISOString() }]);
  const [collected, setCollected] = useState({});
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [leadId, setLeadId] = useState(null);
  const lead = useLead(leadId);
  const quoted = lead?.status === "sent";
  // Once the lead exists, show its transcript so Mike's approved quote appears here
  // (live, even when he approves it in another tab or window).
  const thread = lead ? lead.transcript : messages;
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const box = endRef.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [thread.length, typing]);

  async function send(text) {
    const t = text.trim();
    if (!t || typing || leadId) return;
    const next = [...messages, { role: "customer", text: t, at: new Date().toISOString() }];
    setMessages(next);
    setInput("");
    setTyping(true);
    const minDelay = new Promise((r) => setTimeout(r, 700));
    const res = await chatTurn(next, collected);
    await minDelay;
    const withReply = [...next, { role: "ai", text: res.reply, at: new Date().toISOString() }];
    setMessages(withReply);
    setCollected(res.collected || collected);
    setTyping(false);

    if (res.complete) {
      const c = res.collected;
      const id = `lead_${Date.now().toString(36)}`;
      addLead({
        id,
        createdAt: startedAt,
        phone,
        name: c.name,
        address: c.address,
        jobType: c.jobType,
        roofSize: c.roofSize,
        urgency: c.urgency,
        issue: c.issue || "",
        transcript: withReply,
        status: "new",
        estimate: null,
        total: 0,
        aiSource: res.source,
      });
      setLeadId(id);
      draftEstimate(id); // draft in the background; dashboard updates when ready
    } else {
      inputRef.current?.focus();
    }
  }

  function restart() {
    setMessages([{ role: "ai", text: GREETING, at: new Date().toISOString() }]);
    setCollected({});
    setLeadId(null);
    setInput("");
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_400px]">
      <div className="order-2 lg:order-1">
        <h1 className="text-2xl font-bold text-slate-900">Missed-call simulator</h1>
        <p className="mt-2 text-slate-600">
          You're the homeowner. You just called {COMPANY.name} and nobody picked up — this is the text thread you get
          back. Answer the questions and watch a lead land in {COMPANY.owner}'s dashboard.
        </p>
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Details collected</h2>
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            {[
              ["Name", collected.name],
              ["Address", collected.address],
              ["Job type", collected.jobType],
              ["Roof / home size", collected.roofSize],
              ["Urgency", collected.urgency],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2">
                <dt className="text-slate-500">{k}</dt>
                <dd className={`text-right font-medium ${v ? "text-slate-900 first-letter:uppercase" : "text-slate-300"}`}>
                  {v || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        {leadId && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5">
            {quoted ? (
              <>
                <p className="font-semibold text-green-900">Quote delivered to {collected.name}.</p>
                <p className="mt-1 text-sm text-green-800">
                  Missed call to sent quote in {formatDuration(timeToQuote(lead))}. Check the phone →
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold text-green-900">Lead created for {collected.name}.</p>
                <p className="mt-1 text-sm text-green-800">
                  {lead?.estimate ? "Estimate drafted" : `The AI is drafting an itemized estimate`} for {COMPANY.owner} to approve.
                  Tip: open the lead in a second window and approve it, and the quote lands on this phone.
                </p>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/leads/${leadId}`} className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800">
                Open lead
              </Link>
              <Link to="/dashboard" className="rounded-lg border border-green-300 bg-white px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-100">
                Go to dashboard
              </Link>
              <button onClick={restart} className="rounded-lg px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-100">
                Simulate another call
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Phone */}
      <div className="order-1 mx-auto w-full max-w-[380px] lg:order-2">
        <div className="rounded-[2.75rem] bg-slate-900 p-3 shadow-2xl">
          <div className="flex h-[680px] flex-col overflow-hidden rounded-[2.2rem] bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 pb-3 pt-4 text-center">
              <div className="mx-auto mb-2 h-1.5 w-20 rounded-full bg-slate-300" />
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">SR</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{COMPANY.name}</div>
              <div className="text-xs text-slate-500">Text Message · to {phone}</div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
              <div className="mx-auto mb-3 w-fit rounded-full bg-red-50 px-3 py-1 text-[11px] font-medium text-red-600">
                ✆ Missed call to {COMPANY.name} · {fmtTime(startedAt)}
              </div>
              {thread.map((m, i) => (
                <div key={i} className={`flex ${m.role === "customer" ? "justify-end" : "justify-start"}`}>
                  {m.kind === "quote" ? (
                    <QuoteBubble message={m} onOpen={() => downloadEstimatePdf(lead)} />
                  ) : (
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
                      m.role === "customer" ? "rounded-br-md bg-blue-500 text-white" : "rounded-bl-md bg-slate-200 text-slate-900"
                    }`}
                  >
                    {m.text}
                  </div>
                  )}
                </div>
              ))}
              {typing && (
                <div className="flex justify-start">
                  <div className="flex gap-1 rounded-2xl rounded-bl-md bg-slate-200 px-4 py-3">
                    {[0, 150, 300].map((d) => (
                      <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-slate-500" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </div>
                </div>
              )}
              {messages.length === 1 && !typing && (
                <div className="space-y-1.5 pt-4">
                  <p className="text-center text-[11px] uppercase tracking-wide text-slate-400">Try a reply</p>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="block w-full rounded-xl border border-blue-200 px-3 py-2 text-left text-sm text-blue-700 hover:bg-blue-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 border-t border-slate-200 p-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={!!leadId}
                placeholder={leadId ? "Conversation complete" : "Text message"}
                aria-label="Reply as the customer"
                className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-[15px] outline-none focus:border-blue-400 disabled:bg-slate-100"
                autoFocus
              />
              <button
                type="submit"
                disabled={!input.trim() || typing || !!leadId}
                aria-label="Send"
                className="grid h-9 w-9 place-items-center rounded-full bg-blue-500 text-white disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
