import Link from "next/link";
import AppShell from "./components/AppShell";

export default function Home() {
  return (
    <AppShell
      title="RestAI Dashboard"
      subtitle="Prenotazioni e ordini asporto in un unico spazio. Seleziona la schermata che ti serve."
      active="home"
    >
      <div className="grid">
        <div className="card accent">
          <div className="card-title">Prenotazioni</div>
          <p className="muted">
            Visualizza tutte le prenotazioni, gli orari e i dettagli dei tavoli.
          </p>
          <div className="action-row">
            <Link className="btn btn-primary" href="/prenotazioni">
              Apri Prenotazioni
            </Link>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Ordini Asporto</div>
          <p className="muted">
            Controlla gli ordini in arrivo, i piatti richiesti e gli orari di
            ritiro.
          </p>
          <div className="action-row">
            <Link className="btn btn-primary" href="/ordini">
              Apri Ordini
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
