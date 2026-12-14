import { useRoute, Link } from "./lib/router.jsx";
import Landing from "./pages/Landing.jsx";
import Simulator from "./pages/Simulator.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import LeadDetail from "./pages/LeadDetail.jsx";
import { COMPANY } from "./lib/company.js";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-600 text-white">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11 12 4l9 7" />
          <path d="M5 10v9h14v-9" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      </span>
      QuoteBack
    </Link>
  );
}

export default function App() {
  const path = useRoute();
  let page;
  if (path === "/simulate") page = <Simulator />;
  else if (path === "/dashboard") page = <Dashboard />;
  else if (path.startsWith("/leads/")) page = <LeadDetail id={decodeURIComponent(path.slice(7))} />;
  else page = <Landing />;

  const nav = (to, label) => (
    <Link
      to={to}
      className={`rounded-md px-3 py-1.5 text-sm font-medium ${
        path === to || (to === "/dashboard" && path.startsWith("/leads/"))
          ? "bg-slate-900 text-white"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav className="flex items-center gap-1">
            {nav("/simulate", "Simulator")}
            {nav("/dashboard", "Dashboard")}
          </nav>
        </div>
      </header>
      <main className="flex-1">{page}</main>
      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        QuoteBack demo · configured for {COMPANY.name}
      </footer>
    </div>
  );
}
