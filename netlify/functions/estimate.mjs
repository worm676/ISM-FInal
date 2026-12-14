import { askClaudeJSON, json } from "../lib/claude.js";
import { COMPANY, PRICING, newItemId, priceBookEstimate } from "../../src/lib/company.js";

export const config = { path: "/api/estimate" };

const priceList = Object.values(PRICING)
  .map((p) => `- ${p.label}: $${p.price.toFixed(2)}${p.unit === "flat" ? " flat" : `/${p.unit}`}`)
  .join("\n");

const SYSTEM = `You draft itemized roofing estimates for ${COMPANY.name} (owner ${COMPANY.owner}). ${COMPANY.owner} reviews and edits before sending.

Price book (use these exact unit prices; do not invent other prices):
${priceList}

Guidelines:
- Replacement: tear-off, underlayment, architectural shingles and labor are priced per sq ft of ROOF area; add flashing and dumpster once each. If the customer gave home living area, roof area is roughly 1.1-1.3x the footprint (use ~1.15x living area for a typical home). "Squares" = 100 sq ft. If unknown, assume 2,000 sq ft and say so in notes.
- Repair: one repair service call ($275 minimum); add flashing only if the issue involves leaks around chimneys, vents, skylights, valleys or flashing.
- Inspection: one line "Roof inspection with photo report" at the repair-call price.
- Round quantities to whole sq ft. Keep descriptions short and customer-friendly.

Respond with ONLY a JSON object:
{"items": [{"description": string, "qty": number, "unitPrice": number}], "notes": string}
"notes" is 1-2 sentences for the customer (assumptions, what's included).`;

function valid(ai) {
  if (!ai || !Array.isArray(ai.items) || ai.items.length === 0 || ai.items.length > 15) return null;
  const items = [];
  for (const it of ai.items) {
    const qty = Number(it.qty);
    const unitPrice = Number(it.unitPrice);
    if (typeof it.description !== "string" || !it.description.trim()) return null;
    if (!Number.isFinite(qty) || qty <= 0 || qty > 100000) return null;
    if (!Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 100000) return null;
    items.push({ id: newItemId(), description: it.description.trim().slice(0, 120), qty, unitPrice });
  }
  return { items, notes: typeof ai.notes === "string" ? ai.notes.trim().slice(0, 500) : "" };
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  let lead;
  try {
    ({ lead } = await req.json());
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (!lead) return json({ error: "Missing lead" }, 400);

  const details = {
    name: lead.name,
    address: lead.address,
    jobType: lead.jobType,
    roofSize: lead.roofSize,
    urgency: lead.urgency,
    issue: lead.issue,
  };
  const transcript = (lead.transcript || [])
    .slice(-30)
    .map((m) => `${m.role === "customer" ? "Customer" : COMPANY.name}: ${m.text}`)
    .join("\n");

  const ai = await askClaudeJSON({
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Lead details:\n${JSON.stringify(details, null, 2)}\n\nText transcript:\n${transcript}\n\nDraft the estimate.`,
      },
    ],
  });
  const draft = valid(ai);
  if (draft) return json({ ...draft, source: "ai" });
  return json({ ...priceBookEstimate(lead), source: "fallback" });
};
