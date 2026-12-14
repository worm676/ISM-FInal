import { useSyncExternalStore } from "react";
import { COMPANY, estimateTotal, money, priceBookEstimate } from "./company.js";
import { scriptedTurn } from "./scripted.js";

const KEY = "quoteback.leads.v2"; // v2: seeds include quote timing + delivered quote text
const listeners = new Set();
let leads = load();

function seed() {
  const now = Date.now();
  const H = 3600_000;
  const sarah = {
    id: "seed-sarah",
    createdAt: new Date(now - 3 * H).toISOString(),
    phone: "(555) 014-3382",
    name: "Sarah Mitchell",
    address: "418 Ridgeview Dr, Boulder, CO 80302",
    jobType: "replacement",
    roofSize: "About 2,400 sq ft house, two stories",
    urgency: "Within the next month — insurance approved the hail claim",
    issue: "Hail damage, insurance approved a full roof replacement",
    transcript: [
      ["ai", "Hi, this is Summit Roofing — sorry we missed your call! What can we help you with?"],
      ["customer", "Hi! We had hail damage last week and insurance approved a full replacement."],
      ["ai", "Sorry to hear about the hail — glad insurance came through. Can I get your name?"],
      ["customer", "Sarah Mitchell"],
      ["ai", "Thanks, Sarah! What's the address of the property?"],
      ["customer", "418 Ridgeview Dr, Boulder 80302"],
      ["ai", "Got it. Do you know the approximate roof size, or your home's square footage?"],
      ["customer", "About 2,400 sq ft house, two stories"],
      ["ai", "Perfect. How soon are you hoping to get this done?"],
      ["customer", "Within the next month ideally"],
      ["ai", "Perfect, thanks Sarah! Mike will review this and text you an itemized estimate shortly. — Summit Roofing"],
    ],
    status: "ready",
  };
  const dave = {
    id: "seed-dave",
    createdAt: new Date(now - 26 * H).toISOString(),
    phone: "(555) 018-9045",
    name: "Dave Thompson",
    address: "92 Aspen Ct, Louisville, CO 80027",
    jobType: "repair",
    roofSize: "Small ranch, ~1,600 sq ft",
    urgency: "ASAP — water coming in around the chimney",
    issue: "Leak around the chimney after the storm",
    transcript: [
      ["ai", "Hi, this is Summit Roofing — sorry we missed your call! What can we help you with?"],
      ["customer", "Got a leak around my chimney after that storm, dripping into the living room"],
      ["ai", "That's no fun — we'll get you taken care of. What's your name?"],
      ["customer", "Dave Thompson"],
      ["ai", "Thanks, Dave! What's the property address?"],
      ["customer", "92 Aspen Ct, Louisville"],
      ["ai", "Got it. Roughly how big is the home or roof? A ballpark is fine."],
      ["customer", "Small ranch, maybe 1600 sq ft"],
      ["ai", "And how soon do you need someone out there?"],
      ["customer", "ASAP, water is coming in"],
      ["ai", "Perfect, thanks Dave! Mike will review this and text you an itemized estimate shortly. — Summit Roofing"],
    ],
    status: "sent",
  };
  return [sarah, dave].map((l, i) => {
    const t0 = new Date(l.createdAt).getTime();
    const transcript = l.transcript.map(([role, text], j) => ({ role, text, at: new Date(t0 + j * 40_000).toISOString() }));
    const estimate = { ...priceBookEstimate(l), source: "ai", draftedAt: new Date(t0 + 60_000).toISOString() };
    const out = { ...l, transcript, estimate, total: estimateTotal(estimate), order: i };
    if (l.status === "sent") {
      // Mike approved from his truck 3m 12s after the missed call.
      out.sentAt = new Date(t0 + 192_000).toISOString();
      out.transcript = [...transcript, quoteMessage(out, out.sentAt)];
    }
    return out;
  });
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* corrupted storage: reseed */
  }
  const s = seed();
  persist(s);
  return s;
}

function persist(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full / disabled: keep in memory */
  }
}

function set(next) {
  leads = next;
  persist(next);
  listeners.forEach((l) => l());
}

window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    leads = load();
    listeners.forEach((l) => l());
  }
});

const subscribe = (l) => (listeners.add(l), () => listeners.delete(l));

export function useLeads() {
  return useSyncExternalStore(subscribe, () => leads);
}
export function useLead(id) {
  return useSyncExternalStore(subscribe, () => leads.find((l) => l.id === id));
}

export function addLead(lead) {
  set([lead, ...leads]);
}
export function updateLead(id, patch) {
  set(leads.map((l) => (l.id === id ? { ...l, ...(typeof patch === "function" ? patch(l) : patch) } : l)));
}
/** The text the customer receives when Mike approves the estimate. */
export function quoteMessage(lead, at = new Date().toISOString()) {
  const first = (lead.name || "").trim().split(/\s+/)[0] || "there";
  const job = lead.jobType ? `roof ${lead.jobType}` : "roofing work";
  return {
    role: "ai",
    kind: "quote",
    at,
    total: estimateTotal(lead.estimate),
    text: `Hi ${first}, it's ${COMPANY.owner} from ${COMPANY.name}. Your estimate for the ${job} is ready: ${money(estimateTotal(lead.estimate))}. The itemized PDF is attached. Reply YES to get on the schedule, or text me with any questions.`,
  };
}

/** Approve: freeze the estimate, text the quote to the customer, mark Sent. */
export function sendQuote(id, estimate) {
  const sentAt = new Date().toISOString();
  updateLead(id, (l) => {
    const next = { ...l, estimate, total: estimateTotal(estimate) };
    return { estimate, total: next.total, status: "sent", sentAt, transcript: [...l.transcript, quoteMessage(next, sentAt)] };
  });
  return leads.find((l) => l.id === id);
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  set(load());
}

// ---- AI calls (with in-browser fallback if the function is unreachable) ----

async function post(path, body, ms = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function chatTurn(messages, collected) {
  try {
    const r = await post("/api/chat", { messages, collected });
    if (typeof r.reply === "string") return r;
    throw new Error("bad response");
  } catch (err) {
    console.warn("chat function unavailable, using scripted flow", err);
    const last = [...messages].reverse().find((m) => m.role === "customer")?.text || "";
    return { ...scriptedTurn(collected, last), source: "fallback" };
  }
}

const inflight = new Map();
export function draftEstimate(id) {
  if (inflight.has(id)) return inflight.get(id);
  const lead = leads.find((l) => l.id === id);
  if (!lead) return Promise.resolve();
  const p = (async () => {
    let est;
    try {
      const r = await post("/api/estimate", { lead }, 20000);
      if (!Array.isArray(r.items) || !r.items.length) throw new Error("bad response");
      est = r;
    } catch (err) {
      console.warn("estimate function unavailable, using price book", err);
      est = { ...priceBookEstimate(lead), source: "fallback" };
    }
    const estimate = { items: est.items, notes: est.notes || "", source: est.source, draftedAt: new Date().toISOString() };
    updateLead(id, (l) => (l.status === "sent" ? {} : { estimate, total: estimateTotal(estimate), status: "ready" }));
  })().finally(() => inflight.delete(id));
  inflight.set(id, p);
  return p;
}
