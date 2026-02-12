"use client";

import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3001";

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("it-IT");
}

export default function PrenotazioniPage() {
  const [prenotazioni, setPrenotazioni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPrenotazioni = async () => {
    setLoading(true);
    setError("");
    console.log("Caricamento prenotazioni da", `${API_BASE}/api/prenotazioni`);
    try {
      const res = await fetch(`http://localhost:3001/api/prenotazioni`);
      console.log("response", res);
      if (!res.ok) {
        throw new Error("Errore caricamento prenotazioni");
      }
      const data = await res.json();
      setPrenotazioni(data);
    } catch (err) {
      setError(err.message || "Errore caricamento prenotazioni");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrenotazioni();
  }, []);

  return (
    <AppShell
      title="Prenotazioni"
      subtitle="Visualizza le prenotazioni del ristorante e lo stato attuale."
      active="prenotazioni"
    >
      <div className="action-row">
        <div className="muted">
          Aggiornate {prenotazioni.length} prenotazioni
        </div>
        <button className="btn btn-outline" onClick={loadPrenotazioni}>
          Aggiorna
        </button>
      </div>

      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>Data</th>
                <th>Ora</th>
                <th>Persone</th>
                <th>Telefono</th>
                <th>Stato</th>
                <th>Creato da</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="8" className="muted">
                    Caricamento in corso...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan="8" className="muted">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && prenotazioni.length === 0 && (
                <tr>
                  <td colSpan="8" className="muted">
                    Nessuna prenotazione trovata.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                prenotazioni.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.nome}</td>
                    <td>{formatDate(p.data_prenotazione)}</td>
                    <td>{p.ora}</td>
                    <td>{p.numero_persone}</td>
                    <td>{p.telefono || "-"}</td>
                    <td>
                      <span
                        className={`status-pill status-${p.stato || "confermata"}`}
                      >
                        {p.stato || "confermata"}
                      </span>
                    </td>
                    <td>{p.creato_da || "AI"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
