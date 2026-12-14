// Shared between the browser app and the Netlify Functions.

export const COMPANY = {
  name: "Summit Roofing",
  owner: "Mike",
  phone: "(555) 014-7720",
  email: "mike@summitroofing.example",
  tagline: "Licensed & insured roofing contractor",
};

export const PRICING = {
  tearOff: { label: "Tear-off of existing roofing", unit: "sq ft", price: 1.5 },
  shingles: { label: "Architectural shingles (materials)", unit: "sq ft", price: 4.25 },
  underlayment: { label: "Synthetic underlayment", unit: "sq ft", price: 0.75 },
  labor: { label: "Installation labor", unit: "sq ft", price: 2.0 },
  flashing: { label: "Flashing (chimney, vents, valleys)", unit: "flat", price: 350 },
  dumpster: { label: "Dumpster & debris haul-away", unit: "flat", price: 450 },
  repairCall: { label: "Repair service call (minimum)", unit: "flat", price: 275 },
};

export const GREETING = `Hi, this is ${COMPANY.name} — sorry we missed your call! What can we help you with?`;

export const JOB_TYPES = ["repair", "replacement", "inspection"];

export const REQUIRED_FIELDS = ["name", "address", "jobType", "roofSize", "urgency"];

export function isComplete(collected) {
  return REQUIRED_FIELDS.every((f) => typeof collected?.[f] === "string" && collected[f].trim());
}

export function normalizeJobType(text = "") {
  const t = text.toLowerCase();
  if (/inspect|look at|check (it|out)|assess|insurance claim/.test(t)) return "inspection";
  if (/replac|new roof|re-?roof|whole roof|full roof|entire roof|tear.?off/.test(t)) return "replacement";
  if (/repair|leak|fix|missing shingle|damage|drip|patch|flashing/.test(t)) return "repair";
  return "";
}

/** Best-effort roof area in sq ft from a free-text answer. */
export function estimateRoofSqft(roofSize = "") {
  const t = String(roofSize).toLowerCase().replace(/,/g, "");
  const m = t.match(/(\d+(?:\.\d+)?)\s*(k)?/);
  if (!m) return 2000;
  let n = parseFloat(m[1]) * (m[2] ? 1000 : 1);
  // Roofers quote in "squares" (100 sq ft each).
  if (/square(s)?\b/.test(t) && !/sq\.? ?ft|square f(ee|oo)t/.test(t) && n < 100) n *= 100;
  // A home's living area understates roof area (overhangs + pitch).
  if (/home|house|living|floor/.test(t)) n *= 1.15;
  if (!Number.isFinite(n) || n < 200) return 2000;
  return Math.round(n / 10) * 10;
}

let _id = 0;
export const newItemId = () => `li_${Date.now().toString(36)}_${(_id++).toString(36)}`;

function item(key, qty, overrides = {}) {
  const p = PRICING[key];
  return {
    id: newItemId(),
    description: overrides.description || p.label,
    qty,
    unitPrice: p.price,
  };
}

/** Deterministic estimate from the price book — used as the AI fallback and for seed data. */
export function priceBookEstimate(lead) {
  const jobType = lead.jobType || normalizeJobType(`${lead.issue || ""} ${lead.roofSize || ""}`) || "repair";
  const issue = `${lead.issue || ""} ${lead.urgency || ""}`.toLowerCase();

  if (jobType === "replacement") {
    const sqft = estimateRoofSqft(lead.roofSize);
    return {
      items: [
        item("tearOff", sqft),
        item("underlayment", sqft),
        item("shingles", sqft),
        item("labor", sqft),
        item("flashing", 1),
        item("dumpster", 1),
      ],
      notes: `Full replacement based on approx. ${sqft.toLocaleString()} sq ft of roof area. Final measurement confirmed on site.`,
    };
  }

  if (jobType === "inspection") {
    return {
      items: [item("repairCall", 1, { description: "Roof inspection with photo report" })],
      notes: "Inspection fee is credited toward any repair or replacement booked within 30 days.",
    };
  }

  const items = [item("repairCall", 1, { description: "Repair service call (includes first hour & minor materials)" })];
  if (/leak|flashing|chimney|vent|skylight|valley|water/.test(issue)) items.push(item("flashing", 1));
  return {
    items,
    notes: "Repair scope confirmed on arrival. Additional damage found will be quoted before any work proceeds.",
  };
}

export const lineTotal = (it) => (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);
export const estimateTotal = (est) => (est?.items || []).reduce((s, it) => s + lineTotal(it), 0);

export const money = (n) =>
  (Number(n) || 0).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
