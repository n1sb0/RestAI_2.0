"use client";

import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3001";

function formatDateTime(dateStr) {
  if (!dateStr) return "-";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPiatti(value) {
  if (!value) return "-";
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.join(", ");
  } catch (_) {
    return value;
  }
  return value;
}

export default function OrdiniPage() {
  const [ordini, setOrdini] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrdini = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`http://localhost:3001/api/prenotazioni/ordini`);
      if (!res.ok) {
        throw new Error("Errore caricamento ordini");
      }
      const data = await res.json();
      setOrdini(data);
    } catch (err) {
      setError(err.message || "Errore caricamento ordini");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrdini();
  }, []);

  return (
    <AppShell
      title="Ordini Asporto"
      subtitle="Monitora gli ordini da preparare e gli orari di ritiro."
      active="ordini"
    >
      <div className="action-row">
        <div className="muted">Ordini registrati: {ordini.length}</div>
        <button className="btn btn-outline" onClick={loadOrdini}>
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
                <th>Telefono</th>
                <th>Piatti</th>
                <th>Ritiro</th>
                <th>Stato</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7" className="muted">
                    Caricamento in corso...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan="7" className="muted">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && ordini.length === 0 && (
                <tr>
                  <td colSpan="7" className="muted">
                    Nessun ordine trovato.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                ordini.map((o) => (
                  <tr key={o.id}>
                    <td>{o.id}</td>
                    <td>{o.nome}</td>
                    <td>{o.telefono || "-"}</td>
                    <td>{formatPiatti(o.piatti)}</td>
                    <td>{o.orario_ritiro || "-"}</td>
                    <td>
                      <span
                        className={`status-pill status-${o.stato || "in_preparazione"}`}
                      >
                        {o.stato || "in_preparazione"}
                      </span>
                    </td>
                    <td>{formatDateTime(o.created_at)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
