# QuoteBack

Every missed call becomes a sent quote. A demo for roofing contractors (configured for **Summit Roofing**): when a call is missed, an AI texts the customer back, collects the job details, and drafts an itemized estimate the contractor approves and sends as a branded PDF.

**Live:** https://quoteback-summit.netlify.app

## Stack
- Vite + React + Tailwind CSS
- Netlify Functions (`netlify/functions/`) call the Anthropic API (`claude-sonnet-5-5`)
- Leads stored in `localStorage` (no database, no login)
- PDFs generated in the browser with jsPDF

## Screens
- `#/` landing page
- `#/simulate` missed-call text thread simulator
- `#/dashboard` leads, status, and revenue recovered
- `#/leads/:id` transcript + editable estimate, Approve & Send (PDF)

## AI fallback
If `ANTHROPIC_API_KEY` is missing or a call fails, times out, or is refused, the functions fall back to a scripted intake flow and the price-book estimator in `src/lib/`. The browser falls back the same way if the functions can't be reached, so the demo never breaks.

## Develop
```bash
npm install
npx netlify dev     # app + functions on http://localhost:8888
```
Set `ANTHROPIC_API_KEY` in Netlify → Project configuration → Environment variables (Functions scope). Pricing and company details live in `src/lib/company.js`.

## Deploy
```bash
npx netlify deploy --prod --build
```
