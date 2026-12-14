import { jsPDF } from "jspdf";
import { COMPANY, estimateTotal, lineTotal, money } from "./company.js";

const FAU_BLUE = [0, 51, 102];
const FAU_RED = [204, 0, 0];
const SLATE = [15, 23, 42];
const MUTED = [100, 116, 139];

export function estimateNumber(lead) {
  const d = new Date(lead.createdAt);
  const tail = lead.id.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase();
  return `SR-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${tail}`;
}

export function buildEstimatePdf(lead) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const est = lead.estimate || { items: [] };
  const today = new Date();

  // Header band
  doc.setFillColor(...FAU_BLUE);
  doc.rect(0, 0, W, 96, "F");
  doc.setFillColor(...FAU_RED);
  doc.rect(0, 96, W, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text(COMPANY.name.toUpperCase(), M, 50);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(COMPANY.tagline, M, 70);
  doc.text(COMPANY.phone, W - M, 44, { align: "right" });
  doc.text(COMPANY.email, W - M, 58, { align: "right" });

  // Title + meta
  let y = 140;
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Estimate", M, y);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...MUTED);
  const meta = [
    ["Estimate #", estimateNumber(lead)],
    ["Date", today.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })],
    ["Valid until", new Date(today.getTime() + 30 * 864e5).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })],
  ];
  meta.forEach(([k, v], i) => {
    doc.setTextColor(...MUTED);
    doc.text(k, W - M - 150, y - 14 + i * 15);
    doc.setTextColor(...SLATE);
    doc.text(v, W - M, y - 14 + i * 15, { align: "right" });
  });

  // Prepared for
  y += 40;
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text("PREPARED FOR", M, y);
  doc.text("PROJECT", W / 2, y);
  doc.setFontSize(11);
  doc.setTextColor(...SLATE);
  doc.setFont("helvetica", "bold");
  doc.text(lead.name || "Customer", M, y + 16);
  doc.text(`Roof ${lead.jobType || "service"}`.replace(/\b\w/g, (c) => c.toUpperCase()), W / 2, y + 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.splitTextToSize(lead.address || "", W / 2 - M - 10).forEach((ln, i) => doc.text(ln, M, y + 31 + i * 13));
  if (lead.phone) doc.text(lead.phone, M, y + 57);
  doc.splitTextToSize(lead.issue || lead.roofSize || "", W / 2 - M).slice(0, 3).forEach((ln, i) => doc.text(ln, W / 2, y + 31 + i * 13));

  // Table
  y += 90;
  const cols = { desc: M + 10, qty: W - M - 210, unit: W - M - 110, total: W - M - 10 };
  doc.setFillColor(241, 245, 249);
  doc.rect(M, y, W - 2 * M, 24, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text("DESCRIPTION", cols.desc, y + 16);
  doc.text("QTY", cols.qty, y + 16, { align: "right" });
  doc.text("UNIT PRICE", cols.unit, y + 16, { align: "right" });
  doc.text("TOTAL", cols.total, y + 16, { align: "right" });
  y += 24;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (const it of est.items) {
    const lines = doc.splitTextToSize(it.description || "", cols.qty - cols.desc - 70);
    const rowH = Math.max(26, lines.length * 13 + 13);
    if (y + rowH > H - 160) {
      doc.addPage();
      y = M;
    }
    doc.setTextColor(...SLATE);
    lines.forEach((ln, i) => doc.text(ln, cols.desc, y + 17 + i * 13));
    doc.text(Number(it.qty).toLocaleString("en-US"), cols.qty, y + 17, { align: "right" });
    doc.text(money(it.unitPrice), cols.unit, y + 17, { align: "right" });
    doc.text(money(lineTotal(it)), cols.total, y + 17, { align: "right" });
    y += rowH;
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y, W - M, y);
  }

  // Total
  y += 22;
  doc.setFillColor(...FAU_BLUE);
  doc.rect(W - M - 230, y - 16, 230, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("TOTAL", W - M - 218, y + 5);
  doc.setFontSize(14);
  doc.text(money(estimateTotal(est)), W - M - 10, y + 5, { align: "right" });

  // Notes
  y += 44;
  if (est.notes) {
    doc.setTextColor(...MUTED);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("NOTES", M, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...SLATE);
    const lines = doc.splitTextToSize(est.notes, W - 2 * M);
    lines.forEach((ln, i) => doc.text(ln, M, y + 15 + i * 13));
    y += 15 + lines.length * 13;
  }

  // Signature
  const sy = Math.max(y + 50, H - 120);
  doc.setDrawColor(...MUTED);
  doc.line(M, sy, M + 200, sy);
  doc.line(W - M - 200, sy, W - M, sy);
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(`Approved: ${COMPANY.owner}, Owner — ${COMPANY.name}`, M, sy + 14);
  doc.text("Customer acceptance & date", W - M - 200, sy + 14);

  doc.setFontSize(8);
  doc.text(`${COMPANY.name} · ${COMPANY.phone} · ${COMPANY.email}`, W / 2, H - 28, { align: "center" });
  return doc;
}

export function downloadEstimatePdf(lead) {
  const doc = buildEstimatePdf(lead);
  const safe = (lead.name || "customer").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
  doc.save(`Summit-Roofing-Estimate-${safe}.pdf`);
}
