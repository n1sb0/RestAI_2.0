const Database = require("better-sqlite3");
const path = require("path");

// Crea/Apri database SQLite
const db = new Database(path.join(__dirname, "..", "restai.db"));

// Inizializza tabelle
db.exec(`
    CREATE TABLE IF NOT EXISTS prenotazioni (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        telefono TEXT,
        data_prenotazione TEXT NOT NULL,
        ora TEXT NOT NULL,
        numero_persone INTEGER DEFAULT 2,
        note TEXT,
        stato TEXT DEFAULT 'confermata',
        creato_da TEXT DEFAULT 'AI',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS ordini_asporto (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        telefono TEXT NOT NULL,
        indirizzo TEXT,
        piatti TEXT NOT NULL,
        totale REAL,
        orario_ritiro TEXT,
        stato TEXT DEFAULT 'in_preparazione',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chiamate_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        call_sid TEXT,
        telefono_chiamante TEXT,
        trascrizione TEXT,
        risposta_ai TEXT,
        durata_secondi INTEGER,
        tipo TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// Funzioni per prenotazioni
const prenotazioni = {
  // Ottieni tutte le prenotazioni
  getAll: () => {
    return db
      .prepare(
        `
            SELECT * FROM prenotazioni 
            ORDER BY data_prenotazione DESC, ora DESC
        `,
      )
      .all();
  },

  // Ottieni prenotazioni di oggi
  getOggi: () => {
    const oggi = new Date().toISOString().split("T")[0];
    return db
      .prepare(
        `
            SELECT * FROM prenotazioni 
            WHERE data_prenotazione = ?
            ORDER BY ora ASC
        `,
      )
      .all(oggi);
  },

  // Crea nuova prenotazione
  create: (prenotazione) => {
    const stmt = db.prepare(`
            INSERT INTO prenotazioni (nome, telefono, data_prenotazione, ora, numero_persone, note, creato_da)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
    const result = stmt.run(
      prenotazione.nome,
      prenotazione.telefono || null,
      prenotazione.data_prenotazione,
      prenotazione.ora,
      prenotazione.numero_persone || 2,
      prenotazione.note || null,
      prenotazione.creato_da || "AI",
    );
    return { id: result.lastInsertRowid, ...prenotazione };
  },

  // Aggiorna stato prenotazione
  updateStato: (id, stato) => {
    return db
      .prepare(
        `
            UPDATE prenotazioni SET stato = ? WHERE id = ?
        `,
      )
      .run(stato, id);
  },

  // Elimina prenotazione
  delete: (id) => {
    return db.prepare(`DELETE FROM prenotazioni WHERE id = ?`).run(id);
  },

  // Cerca disponibilità
  checkDisponibilita: (data, ora) => {
    const count = db
      .prepare(
        `
            SELECT COUNT(*) as count FROM prenotazioni 
            WHERE data_prenotazione = ? AND ora = ? AND stato != 'cancellata'
        `,
      )
      .get(data, ora);
    return count.count < 10; // Max 10 prenotazioni per slot orario
  },
};

// Funzioni per ordini asporto
const ordini = {
  getAll: () => {
    return db
      .prepare(`SELECT * FROM ordini_asporto ORDER BY created_at DESC`)
      .all();
  },

  create: (ordine) => {
    const stmt = db.prepare(`
            INSERT INTO ordini_asporto (nome, telefono, indirizzo, piatti, totale, orario_ritiro)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
    const result = stmt.run(
      ordine.nome,
      ordine.telefono,
      ordine.indirizzo || null,
      JSON.stringify(ordine.piatti),
      ordine.totale || 0,
      ordine.orario_ritiro || null,
    );
    return { id: result.lastInsertRowid, ...ordine };
  },

  updateStato: (id, stato) => {
    return db
      .prepare(`UPDATE ordini_asporto SET stato = ? WHERE id = ?`)
      .run(stato, id);
  },
};

// Funzioni per log chiamate
const chiamate = {
  create: (chiamata) => {
    const stmt = db.prepare(`
            INSERT INTO chiamate_log (call_sid, telefono_chiamante, trascrizione, risposta_ai, durata_secondi, tipo)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
    const result = stmt.run(
      chiamata.call_sid || null,
      chiamata.telefono_chiamante || null,
      chiamata.trascrizione || null,
      chiamata.risposta_ai || null,
      chiamata.durata_secondi || 0,
      chiamata.tipo || "prenotazione",
    );
    return { id: result.lastInsertRowid };
  },

  getAll: () => {
    return db
      .prepare(`SELECT * FROM chiamate_log ORDER BY created_at DESC LIMIT 100`)
      .all();
  },

  getStatistiche: () => {
    return db
      .prepare(
        `
            SELECT 
                COUNT(*) as totale_chiamate,
                AVG(durata_secondi) as durata_media,
                SUM(CASE WHEN tipo = 'prenotazione' THEN 1 ELSE 0 END) as prenotazioni,
                SUM(CASE WHEN tipo = 'asporto' THEN 1 ELSE 0 END) as ordini_asporto
            FROM chiamate_log
            WHERE created_at >= date('now', '-7 days')
        `,
      )
      .get();
  },
};

module.exports = {
  db,
  prenotazioni,
  ordini,
  chiamate,
};
