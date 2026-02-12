const express = require("express");
const router = express.Router();
const { prenotazioni, ordini, chiamate } = require("../services/database");

// GET tutte le prenotazioni
router.get("/", (req, res) => {
  try {
    const lista = prenotazioni.getAll();
    res.json(lista);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET prenotazioni di oggi
router.get("/oggi", (req, res) => {
  try {
    const lista = prenotazioni.getOggi();
    res.json(lista);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST nuova prenotazione
router.post("/", (req, res) => {
  try {
    const { nome, telefono, data_prenotazione, ora, numero_persone, note } =
      req.body;

    if (!nome || !data_prenotazione || !ora) {
      return res.status(400).json({
        error: "Campi obbligatori: nome, data_prenotazione, ora",
      });
    }

    // Verifica disponibilità
    if (!prenotazioni.checkDisponibilita(data_prenotazione, ora)) {
      return res.status(409).json({
        error: "Nessuna disponibilità per questo orario",
      });
    }

    const nuova = prenotazioni.create({
      nome,
      telefono,
      data_prenotazione,
      ora,
      numero_persone: numero_persone || 2,
      note,
      creato_da: "Dashboard",
    });

    res.status(201).json(nuova);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT aggiorna stato prenotazione
router.put("/:id/stato", (req, res) => {
  try {
    const { id } = req.params;
    const { stato } = req.body;

    const stati_validi = ["confermata", "completata", "cancellata", "no_show"];
    if (!stati_validi.includes(stato)) {
      return res.status(400).json({
        error: `Stato non valido. Valori accettati: ${stati_validi.join(", ")}`,
      });
    }

    prenotazioni.updateStato(id, stato);
    res.json({ success: true, id, stato });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE prenotazione
router.delete("/:id", (req, res) => {
  try {
    const { id } = req.params;
    prenotazioni.delete(id);
    res.json({ success: true, message: "Prenotazione eliminata" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET ordini asporto
router.get("/ordini", (req, res) => {
  try {
    const lista = ordini.getAll();
    res.json(lista);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST nuovo ordine asporto
router.post("/ordini", (req, res) => {
  try {
    const { nome, telefono, indirizzo, piatti, totale, orario_ritiro } =
      req.body;

    if (!nome || !telefono || !piatti) {
      return res.status(400).json({
        error: "Campi obbligatori: nome, telefono, piatti",
      });
    }

    const nuovo = ordini.create({
      nome,
      telefono,
      indirizzo,
      piatti,
      totale,
      orario_ritiro,
    });

    res.status(201).json(nuovo);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET statistiche
router.get("/statistiche", (req, res) => {
  try {
    const stats = chiamate.getStatistiche();
    const prenotazioniOggi = prenotazioni.getOggi().length;

    res.json({
      ...stats,
      prenotazioni_oggi: prenotazioniOggi,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET log chiamate
router.get("/chiamate", (req, res) => {
  try {
    const lista = chiamate.getAll();
    res.json(lista);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
