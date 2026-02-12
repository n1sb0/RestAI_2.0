import Link from "next/link";

export default function AppShell({ title, subtitle, active, children }) {
  return (
    <div className="page">
      <div className="app-shell">
        <header className="topbar">
          <div className="brand">
            <span className="brand-badge">RA</span>
            RestAI
          </div>
          <nav className="nav">
            <Link
              className={`nav-link ${active === "home" ? "active" : ""}`}
              href="/"
            >
              Panoramica
            </Link>
            <Link
              className={`nav-link ${active === "prenotazioni" ? "active" : ""}`}
              href="/prenotazioni"
            >
              Prenotazioni
            </Link>
            <Link
              className={`nav-link ${active === "ordini" ? "active" : ""}`}
              href="/ordini"
            >
              Ordini Asporto
            </Link>
            <Link
              className={`nav-link ${active === "chiamate" ? "active" : ""}`}
              href="/chiamate"
            >
              Chiamate
            </Link>
          </nav>
        </header>

        <section className="hero">
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </section>

        {children}
      </div>
    </div>
  );
}
