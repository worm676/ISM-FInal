// Scripted intake flow: used when the AI is unavailable (server or browser side).
import { COMPANY, normalizeJobType } from "./company.js";

const ORDER = ["issue", "name", "address", "jobType", "roofSize", "urgency"];

export const firstName = (n = "") => n.trim().split(/\s+/)[0].replace(/^./, (c) => c.toUpperCase());

export const doneMessage = (c) =>
  `Perfect, thanks ${firstName(c.name)}! ${COMPANY.owner} will review this and text you an itemized estimate shortly. — ${COMPANY.name}`;

const QUESTIONS = {
  name: () => "Thanks for the details! Can I get your name?",
  address: (c) => `Thanks${c.name ? `, ${firstName(c.name)}` : ""}! What's the address of the property?`,
  jobType: () => "Got it. Is this a repair, a full replacement, or an inspection?",
  roofSize: () => "Do you know the approximate roof size, or your home's square footage? A ballpark is fine.",
  urgency: () => "Last question — how soon do you need this done? Any active leaks?",
};

/** The latest customer message answers the first missing field; returns the next question. */
export function scriptedTurn(collected = {}, lastUserText = "") {
  const c = { ...collected };
  const next = ORDER.find((f) => !c[f]);
  if (next && lastUserText) {
    if (next === "issue") {
      c.issue = lastUserText;
      c.jobType = c.jobType || normalizeJobType(lastUserText);
    } else if (next === "name") {
      c.name =
        lastUserText
          .replace(/^(hi|hey|hello)[,!.\s]*/i, "")
          .replace(/^(it'?s|this is|i'?m|my name is|name'?s)\s+/i, "")
          .replace(/[.!]+$/, "")
          .trim() || lastUserText;
    } else if (next === "jobType") {
      c.jobType = normalizeJobType(lastUserText) || "repair";
    } else {
      c[next] = lastUserText;
    }
  }
  const after = ORDER.find((f) => !c[f]);
  if (!after) return { reply: doneMessage(c), collected: c, complete: true };
  return { reply: QUESTIONS[after](c), collected: c, complete: false };
}
