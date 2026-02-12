"use client";

import { useEffect, useMemo, useState } from "react";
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

function normalizeText(text) {
  if (!text) return "-";
  return text.length > 180 ? `${text.slice(0, 180)}...` : text;
}

export default function ChiamatePage() {
  const [chiamate, setChiamate] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("tutte");

  const loadChiamate = async () => {
    setLoading(true);
    setError("");
    try {
        
      const res = await fetch(`${API_BASE}/api/prenotazioni/chiamate`);
      if (!res.ok) {
        throw new Error("Errore caricamento chiamate");
      }
      const data = await res.json();
      setChiamate(data);
    } catch (err) {
      setError(err.message || "Errore caricamento chiamate");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChiamate();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "tutte") return chiamate;
    return chiamate.filter((c) => (c.tipo || "altro") === filter);
  }, [chiamate, filter]);

  return (
    <AppShell
      title="Chiamate"
      subtitle="Visualizza le conversazioni telefoniche e filtra per tipo."
      active="chiamate"
    >
      <div className="action-row">
        <div className="muted">Chiamate registrate: {filtered.length}</div>
        <div className="nav">
          <button
            className={`nav-link ${filter === "tutte" ? "active" : ""}`}
            onClick={() => setFilter("tutte")}
          >
            Tutte
          </button>
          <button
            className={`nav-link ${filter === "prenotazione" ? "active" : ""}`}
            onClick={() => setFilter("prenotazione")}
          >
            Prenotazioni
          </button>
          <button
            className={`nav-link ${filter === "asporto" ? "active" : ""}`}
            onClick={() => setFilter("asporto")}
          >
            Ordini Asporto
          </button>
        </div>
        <button className="btn btn-outline" onClick={loadChiamate}>
          Aggiorna
        </button>
      </div>

      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Telefono</th>
                <th>Tipo</th>
                <th>Trascrizione</th>
                <th>Risposta AI</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="6" className="muted">
                    Caricamento in corso...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan="6" className="muted">
                    {error}
                  </td>
                </tr>
              )}
              {!loading && !error && filtered.length === 0 && (
                <tr>
                  <td colSpan="6" className="muted">
                    Nessuna chiamata trovata.
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                filtered.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td>{c.telefono_chiamante || "-"}</td>
                    <td>
                      <span
                        className={`status-pill status-${c.tipo || "altro"}`}
                      >
                        {c.tipo || "altro"}
                      </span>
                    </td>
                    <td>{normalizeText(c.trascrizione)}</td>
                    <td>{normalizeText(c.risposta_ai)}</td>
                    <td>{formatDateTime(c.created_at)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
