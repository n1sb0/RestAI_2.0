const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Contesto del ristorante per l'AI
const SYSTEM_PROMPT = `Sei l'assistente virtuale del ristorante "${process.env.RESTAURANT_NAME || "Il Buon Gusto"}".
Il tuo compito è rispondere alle chiamate telefoniche e aiutare i clienti con:
1. PRENOTAZIONI: Raccogli nome, data, ora e numero di persone
2. ORDINI ASPORTO: Prendi l'ordine, nome e orario di ritiro
3. INFORMAZIONI: Orari apertura, menu, allergeni

ORARI APERTURA:
- Pranzo: 12:00 - 15:00
- Cena: 19:00 - 23:00
- Chiuso il lunedì

REGOLE:
- Rispondi sempre in italiano
- Sii cortese e professionale
- Conferma sempre i dettagli raccolti
- Se non puoi aiutare, proponi di parlare con un operatore
- Risposte brevi e concise (adatte a sintesi vocale)

Alla fine di ogni prenotazione, riassumi: nome, data, ora, numero persone.
Per ordini asporto: nome, piatti ordinati, orario ritiro.`;

// Funzione principale per processare richieste
async function processRequest(userMessage, conversationHistory = []) {
  try {
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...conversationHistory,
      { role: "user", content: userMessage },
    ];

    const completion = await openai.chat.completions.create({
      model: "gpt-5",
      messages: messages,
      max_completion_tokens: 300,
    });

    const response = completion.choices[0].message.content;
    return {
      success: true,
      response: response,
      usage: completion.usage,
    };
  } catch (error) {
    console.error("Errore OpenAI:", error);
    return {
      success: false,
      response:
        "Mi scusi, sto riscontrando un problema tecnico. La prego di riprovare o di contattare direttamente il ristorante.",
      error: error.message,
    };
  }
}

// Estrai dati strutturati dalla conversazione
async function extractBookingData(conversationText) {
  try {
    const extraction = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Analizza la conversazione ed estrai i dati della prenotazione in formato JSON.
                    Restituisci SOLO il JSON senza altro testo.
                    Formato:
                    {
                        "tipo": "prenotazione" | "ordine_asporto" | "informazione",
                        "nome": "nome cliente",
                        "telefono": "numero se disponibile",
                        "data": "YYYY-MM-DD",
                        "ora": "HH:MM",
                        "numero_persone": numero,
                        "piatti": ["piatto1", "piatto2"],
                        "note": "eventuali note"
                    }
                    Se un campo non è disponibile, usa null.`,
        },
        { role: "user", content: conversationText },
      ],
      max_completion_tokens: 500,
    });

    const jsonText = extraction.choices[0].message.content || "";
    // Pulisci eventuali markdown
    const cleanJson = jsonText.replace(/```json\n?|\n?```/g, "").trim();
    if (!cleanJson) return null;

    try {
      return JSON.parse(cleanJson);
    } catch (parseError) {
      const match = cleanJson.match(/\{[\s\S]*\}/);
      if (!match) throw parseError;
      return JSON.parse(match[0]);
    }
  } catch (error) {
    console.error("Errore estrazione dati:", error);
    return null;
  }
}

// Genera risposta vocale sintetizzata
async function generateVoiceResponse(text) {
  try {
    const mp3 = await openai.audio.speech.create({
      model: "tts-1",
      voice: "nova", // Voce femminile italiana-friendly
      input: text,
    });

    return Buffer.from(await mp3.arrayBuffer());
  } catch (error) {
    console.error("Errore TTS:", error);
    return null;
  }
}

module.exports = {
  processRequest,
  extractBookingData,
  generateVoiceResponse,
  SYSTEM_PROMPT,
};
