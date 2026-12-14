import { askClaudeJSON, json } from "../lib/claude.js";
import { COMPANY, GREETING, JOB_TYPES, isComplete, normalizeJobType } from "../../src/lib/company.js";
import { doneMessage, scriptedTurn as scripted } from "../../src/lib/scripted.js";

export const config = { path: "/api/chat" };

const SYSTEM = `You are the text-message assistant for ${COMPANY.name}, a roofing contractor owned by ${COMPANY.owner}. A customer called, nobody answered, and you are now texting them back.

Goal: collect these details, asking ONE short question per message, in a friendly, professional, human tone (SMS style, 1-2 sentences, no emoji spam, no markdown):
- name: customer's name
- address: property address
- jobType: one of "repair", "replacement", "inspection"
- roofSize: approximate roof size OR home square footage (a ballpark is fine; accept "not sure" with a rough description like "2-story, 3 bed")
- urgency: timeline / urgency (e.g. active leak, this week, next month)
Also keep "issue": a one-line summary of what the customer described.

Rules:
- Infer fields from anything the customer already said; never re-ask for something you already have.
- Don't quote prices or promise dates. If asked about price, say ${COMPANY.owner} will send an itemized estimate shortly.
- When every field is collected, set "complete": true and reply thanking them by first name and saying ${COMPANY.owner} will review and send an estimate shortly.

Respond with ONLY a JSON object, no other text:
{"reply": string, "collected": {"name": string, "address": string, "jobType": string, "roofSize": string, "urgency": string, "issue": string}, "complete": boolean}
Use "" for fields not yet known.`;

function clean(collected = {}) {
  const out = {};
  for (const f of ["name", "address", "jobType", "roofSize", "urgency", "issue"]) {
    out[f] = typeof collected[f] === "string" ? collected[f].trim().slice(0, 300) : "";
  }
  if (out.jobType && !JOB_TYPES.includes(out.jobType.toLowerCase())) out.jobType = normalizeJobType(out.jobType);
  out.jobType = out.jobType.toLowerCase();
  return out;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const thread = Array.isArray(body.messages) ? body.messages.slice(-30) : [];
  const prev = clean(body.collected);
  const lastUser = [...thread].reverse().find((m) => m.role === "customer")?.text?.trim() || "";

  const messages = [
    { role: "user", content: "[System note: the customer's call was missed. The text thread follows.]" },
    { role: "assistant", content: GREETING },
  ];
  for (const m of thread) {
    if (m.role === "ai" && m.text === GREETING) continue;
    const role = m.role === "customer" ? "user" : "assistant";
    const content = String(m.text || "").slice(0, 2000);
    if (!content) continue;
    const last = messages[messages.length - 1];
    if (last.role === role) last.content += `\n${content}`;
    else messages.push({ role, content });
  }
  if (messages[messages.length - 1].role !== "user") {
    return json({ ...scripted(prev, ""), source: "fallback" });
  }
  messages[messages.length - 1].content += `\n\n[Fields collected so far: ${JSON.stringify(prev)}]`;

  const ai = await askClaudeJSON({ system: SYSTEM, messages });
  if (ai && typeof ai.reply === "string" && ai.reply.trim()) {
    const merged = { ...prev };
    const got = clean(ai.collected);
    for (const k of Object.keys(got)) if (got[k]) merged[k] = got[k];
    const complete = isComplete(merged) && ai.complete !== false;
    return json({
      reply: complete && !ai.complete ? doneMessage(merged) : ai.reply.trim(),
      collected: merged,
      complete,
      source: "ai",
    });
  }
  return json({ ...scripted(prev, lastUser), source: "fallback" });
};
