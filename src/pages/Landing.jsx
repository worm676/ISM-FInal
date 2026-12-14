import { Link } from "../lib/router.jsx";

const steps = [
  ["Missed call", "A homeowner calls while you're on a roof. QuoteBack texts them back in seconds."],
  ["AI intake", "It asks one question at a time: name, address, job type, roof size and urgency."],
  ["Drafted estimate", "An itemized estimate is drafted from your price book, ready for review."],
  ["Approve & send", "Tweak any line, tap approve, and a branded PDF quote goes out."],
];

// Placeholder pricing for the pitch; edit freely.
const PLANS = [
  {
    name: "Solo",
    price: "$149",
    blurb: "For owner-operators who are on the roof all day.",
    features: ["AI text-back on every missed call", "Up to 100 conversations / month", "AI-drafted estimates from your price book", "Branded PDF quotes"],
  },
  {
    name: "Crew",
    price: "$349",
    blurb: "For growing crews running several jobs at once.",
    features: ["Everything in Solo", "Unlimited conversations", "Up to 5 team members", "Revenue-recovered and speed-to-quote reporting"],
    featured: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    blurb: "For multi-location roofing companies.",
    features: ["Everything in Crew", "Multiple locations and price books", "CRM and scheduling integrations", "Dedicated onboarding"],
  },
];

function Pricing() {
  return (
    <section id="pricing" className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Simple pricing. Pays for itself with one job.</h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            A single recovered roof replacement covers QuoteBack many times over. Every plan starts with a 14-day free trial.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-2xl border bg-white p-6 ${
                p.featured ? "border-brand-500 shadow-xl shadow-brand-600/10 ring-1 ring-brand-500" : "border-slate-200"
              }`}
            >
              {p.featured && (
                <span className="absolute -top-3 left-6 rounded-full bg-accent-600 px-3 py-0.5 text-xs font-semibold text-white">Most popular</span>
              )}
              <h3 className="text-lg font-bold text-slate-900">{p.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{p.blurb}</p>
              <p className="mt-5">
                <span className="text-4xl font-extrabold tracking-tight text-slate-900">{p.price}</span>
                {p.price.startsWith("$") && <span className="text-slate-500"> / month</span>}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-700">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-brand-600">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/simulate"
                className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${
                  p.featured ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-slate-300 text-slate-800 hover:bg-slate-50"
                }`}
              >
                Try the demo
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-20 text-center">
        <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
          For roofing contractors
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
          Every missed call becomes a <span className="text-brand-600">sent quote.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          When you can't pick up, QuoteBack texts the customer back, collects the job details, and drafts an itemized
          estimate you approve and send as a PDF.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/simulate"
            className="inline-flex w-64 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
              <path d="m16 2 6 6M22 2l-6 6" />
            </svg>
            Simulate Missed Call
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex w-64 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 font-semibold text-slate-800 hover:bg-slate-50"
          >
            Contractor Dashboard
          </Link>
        </div>
      </section>
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, body], i) => (
            <div key={title}>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-sm font-bold text-white">{i + 1}</div>
              <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>
      <Pricing />
    </div>
  );
}
