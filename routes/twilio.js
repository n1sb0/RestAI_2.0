const express = require("express");
const router = express.Router();
const twilioService = require("../services/twilioService");
const aiService = require("../services/aiService");
const { chiamate, prenotazioni, ordini } = require("../services/database");

// Memoria conversazioni (in produzione usare Redis)
const conversations = new Map();

const INTENT = {
  PRENOTAZIONE: "prenotazione",
  ASPORTO: "ordine_asporto",
  INFO: "informazione",
};

function getConversation(callSid) {
  if (!conversations.has(callSid)) {
    conversations.set(callSid, {
      history: [],
      intent: null,
      data: {},
      awaitingConfirmation: false,
      awaitingMoreHelp: false,
    });
  }
  return conversations.get(callSid);
}

function normalizePiatti(value) {
  if (!value) return null;
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return null;
}

function mergeExtraction(convo, extracted) {
  if (!extracted) return;

  if (extracted.nome) convo.data.nome = extracted.nome;
  if (extracted.telefono) convo.data.telefono = extracted.telefono;
  if (extracted.data) convo.data.data_prenotazione = extracted.data;
  if (extracted.ora) convo.data.ora = extracted.ora;
  if (
    extracted.numero_persone !== null &&
    extracted.numero_persone !== undefined
  ) {
    const parsed = parseInt(extracted.numero_persone, 10);
    if (!Number.isNaN(parsed)) convo.data.numero_persone = parsed;
  }
  if (extracted.note) convo.data.note = extracted.note;

  const piatti = normalizePiatti(extracted.piatti);
  if (piatti && piatti.length > 0) convo.data.piatti = piatti;
}

function getMissingFields(intent, data) {
  if (intent === INTENT.PRENOTAZIONE) {
    const missing = [];
    if (!data.nome) missing.push("nome");
    if (!data.data_prenotazione) missing.push("data_prenotazione");
    if (!data.ora) missing.push("ora");
    if (!data.numero_persone) missing.push("numero_persone");
    return missing;
  }

  if (intent === INTENT.ASPORTO) {
    const missing = [];
    if (!data.nome) missing.push("nome");
    if (!data.piatti || data.piatti.length === 0) missing.push("piatti");
    if (!data.orario_ritiro && !data.ora) missing.push("orario_ritiro");
    return missing;
  }

  return [];
}

function getQuestionForField(intent, field) {
  if (intent === INTENT.PRENOTAZIONE) {
    if (field === "nome") return "A che nome desidera prenotare?";
    if (field === "data_prenotazione")
      return "Per quale data desidera prenotare?";
    if (field === "ora") return "A che ora preferisce?";
    if (field === "numero_persone")
      return "Per quante persone devo registrare la prenotazione?";
  }

  if (intent === INTENT.ASPORTO) {
    if (field === "nome") return "A che nome devo registrare l'ordine?";
    if (field === "piatti") return "Quali piatti desidera ordinare?";
    if (field === "orario_ritiro")
      return "A che ora desidera ritirare l'ordine?";
  }

  return "Mi scusi, può ripetere?";
}

function buildConfirmation(intent, data) {
  if (intent === INTENT.PRENOTAZIONE) {
    return `Confermo la prenotazione a nome ${data.nome} per ${data.data_prenotazione} alle ${data.ora} per ${data.numero_persone} persone. Va bene?`;
  }

  const piatti = (data.piatti || []).join(", ");
  const orario = data.orario_ritiro || data.ora;
  return `Confermo l'ordine d'asporto a nome ${data.nome} con: ${piatti}. Ritiro alle ${orario}. Va bene?`;
}

function extractNomeFromText(text) {
  if (!text) return null;
  const match = text.match(
    /\b(?:mi chiamo|sono|a nome)\s+([\p{L}'-]{2,}(?:\s+[\p{L}'-]{2,})?)/iu,
  );
  return match ? match[1].trim() : null;
}

function isAffirmative(text) {
  return /\b(si|sì|va bene|confermo|ok|certo|perfetto)\b/i.test(text);
}

function isNegative(text) {
  return /\b(no|non|annulla|negativo|non va bene)\b/i.test(text);
}

// Webhook principale per chiamate in ingresso
router.post("/voice", (req, res) => {
  console.log("📞 Nuova chiamata in arrivo:", req.body.From);

  const response = twilioService.welcomeResponse();

  // Log chiamata
  chiamate.create({
    call_sid: req.body.CallSid,
    telefono_chiamante: req.body.From,
    tipo: "incoming",
  });

  res.type("text/xml");
  res.send(response.toString());
});

// Processa input vocale
router.post("/process", async (req, res) => {
  const callSid = req.body.CallSid;
  const speechResult = req.body.SpeechResult;
  const callerPhone = req.body.From;

  console.log("🎤 Trascrizione:", speechResult);

  const conversation = getConversation(callSid);
  const userText = (speechResult || "").trim();

  if (userText) {
    conversation.history.push({ role: "user", content: userText });
  }

  let responseText = "";
  let shouldHangup = false;
  let isInfoResponse = false;

  if (conversation.awaitingMoreHelp) {
    if (isNegative(userText)) {
      responseText = "Grazie per la chiamata. A presto!";
      shouldHangup = true;
      conversations.delete(callSid);
    } else if (isAffirmative(userText)) {
      conversation.awaitingMoreHelp = false;
      responseText = "Perfetto, mi dica pure.";
    } else {
      responseText = "Mi scusi, puo rispondere con si o no?";
    }
  }

  const shouldProcessFlow = !responseText;

  let extractedData = null;
  if (shouldProcessFlow) {
    const conversationText = conversation.history
      .map((h) => `${h.role}: ${h.content}`)
      .join("\n");

    extractedData = userText
      ? await aiService.extractBookingData(conversationText)
      : null;

    if (extractedData) {
      if (extractedData.tipo && extractedData.tipo !== INTENT.INFO) {
        conversation.intent = conversation.intent || extractedData.tipo;
      }
      mergeExtraction(conversation, extractedData);
    }

    if (!conversation.data.telefono && callerPhone) {
      conversation.data.telefono = callerPhone;
    }

    if (!conversation.data.nome) {
      const guessedNome = extractNomeFromText(userText);
      if (guessedNome) {
        conversation.data.nome = guessedNome;
      }
    }
  }

  if (shouldProcessFlow && conversation.awaitingConfirmation) {
    if (isAffirmative(userText)) {
      if (conversation.intent === INTENT.PRENOTAZIONE) {
        const nuovaPrenotazione = prenotazioni.create({
          nome: conversation.data.nome,
          telefono: conversation.data.telefono,
          data_prenotazione: conversation.data.data_prenotazione,
          ora: conversation.data.ora,
          numero_persone: conversation.data.numero_persone || 2,
          note: conversation.data.note,
          creato_da: "AI Telefono",
        });

        console.log("✅ Prenotazione salvata:", nuovaPrenotazione);
        responseText =
          "Perfetto! La sua prenotazione e stata confermata. A presto!";
      } else if (conversation.intent === INTENT.ASPORTO) {
        const nuovoOrdine = ordini.create({
          nome: conversation.data.nome,
          telefono: conversation.data.telefono,
          piatti: conversation.data.piatti || [],
          orario_ritiro:
            conversation.data.orario_ritiro || conversation.data.ora,
        });

        console.log("✅ Ordine asporto salvato:", nuovoOrdine);
        responseText = "Perfetto! Il suo ordine e stato registrato. A presto!";
      }

      shouldHangup = true;
      conversations.delete(callSid);
    } else if (isNegative(userText)) {
      conversation.awaitingConfirmation = false;
      responseText = "Va bene. Cosa desidera modificare?";
    } else {
      responseText = "Mi scusi, puo confermare con si o no?";
    }
  } else if (shouldProcessFlow && !conversation.intent) {
    if (extractedData && extractedData.tipo === INTENT.INFO) {
      const historyForAI = conversation.history.slice(0, -1);
      const aiResult = await aiService.processRequest(userText, historyForAI);
      responseText = aiResult.response;
      isInfoResponse = true;
    } else {
      responseText = "Vuole prenotare un tavolo o fare un ordine da asporto?";
    }
  } else if (shouldProcessFlow) {
    if (conversation.intent === INTENT.ASPORTO && conversation.data.ora) {
      conversation.data.orario_ritiro =
        conversation.data.orario_ritiro || conversation.data.ora;
    }

    const missing = getMissingFields(conversation.intent, conversation.data);

    if (missing.length > 0) {
      responseText = getQuestionForField(conversation.intent, missing[0]);
    } else {
      responseText = buildConfirmation(conversation.intent, conversation.data);
      conversation.awaitingConfirmation = true;
    }
  }

  if (responseText) {
    conversation.history.push({ role: "assistant", content: responseText });
  }

  const logType =
    conversation.intent === INTENT.ASPORTO
      ? "asporto"
      : conversation.intent === INTENT.PRENOTAZIONE
        ? "prenotazione"
        : "altro";

  chiamate.create({
    call_sid: callSid,
    telefono_chiamante: callerPhone,
    trascrizione: userText,
    risposta_ai: responseText,
    tipo: logType,
  });

  // Crea risposta TwiML
  const twiml = new twilioService.VoiceResponse();

  twiml.say(
    {
      voice: "Polly.Carla",
      language: "it-IT",
    },
    responseText,
  );

  if (shouldHangup) {
    twiml.hangup();
  } else {
    const gather = twiml.gather({
      input: "speech",
      language: "it-IT",
      speechTimeout: "auto",
      action: "/twilio/process",
      method: "POST",
      timeout: 10,
    });

    if (isInfoResponse) {
      gather.say(
        {
          voice: "Polly.Carla",
          language: "it-IT",
        },
        "C'e altro che posso fare per lei?",
      );
      conversation.awaitingMoreHelp = true;
    } else {
      conversation.awaitingMoreHelp = false;
    }
  }

  res.type("text/xml");
  res.send(twiml.toString());
});

// Callback stato chiamata
router.post("/status", (req, res) => {
  console.log(
    "📊 Stato chiamata:",
    req.body.CallStatus,
    "Durata:",
    req.body.CallDuration,
  );

  if (req.body.CallStatus === "completed") {
    // Aggiorna durata chiamata
    // In produzione, aggiornare il record nel database
  }

  res.sendStatus(200);
});

// Trasferisci a operatore
router.post("/transfer", (req, res) => {
  const twiml = new twilioService.VoiceResponse();

  twiml.say(
    {
      voice: "Polly.Carla",
      language: "it-IT",
    },
    "La metto in contatto con un operatore. Attenda in linea.",
  );

  twiml.dial(process.env.RESTAURANT_PHONE);

  res.type("text/xml");
  res.send(twiml.toString());
});

// Test: effettua chiamata
router.post("/test-call", async (req, res) => {
  const { to, message } = req.body;

  if (!to) {
    return res.status(400).json({ error: "Numero destinatario richiesto" });
  }

  const result = await twilioService.makeOutboundCall(
    to,
    message ||
      `Questa è una chiamata di test dal ristorante ${process.env.RESTAURANT_NAME}`,
  );

  res.json(result);
});

module.exports = router;
