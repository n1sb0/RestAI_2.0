const twilio = require("twilio");
const VoiceResponse = twilio.twiml.VoiceResponse;

// Inizializza client Twilio
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

// Crea risposta vocale TwiML
function createVoiceResponse(message, options = {}) {
  const response = new VoiceResponse();

  // Configura sintesi vocale
  const sayOptions = {
    voice: "Polly.Carla", // Voce italiana
    language: "it-IT",
  };

  // Aggiungi messaggio di benvenuto
  response.say(sayOptions, message);

  // Se deve raccogliere input vocale
  if (options.gather) {
    const gather = response.gather({
      input: "speech",
      language: "it-IT",
      speechTimeout: "auto",
      action: options.gatherAction || "/twilio/process",
      method: "POST",
    });

    if (options.gatherPrompt) {
      gather.say(sayOptions, options.gatherPrompt);
    }
  }

  // Se deve trasferire la chiamata
  if (options.transfer) {
    response.dial(process.env.RESTAURANT_PHONE);
  }

  return response;
}

// Messaggio di benvenuto
function welcomeResponse() {
  const response = new VoiceResponse();

  response.say(
    {
      voice: "Polly.Carla",
      language: "it-IT",
    },
    `Buongiorno e benvenuto al ristorante ${process.env.RESTAURANT_NAME || "Il Buon Gusto"}. 
        Sono l'assistente virtuale RestAI.`,
  );

  // Raccogli prima richiesta
  const gather = response.gather({
    input: "speech",
    language: "it-IT",
    speechTimeout: "auto",
    action: "/twilio/process",
    method: "POST",
    timeout: 5,
  });

  gather.say(
    {
      voice: "Polly.Carla",
      language: "it-IT",
    },
    "Come posso aiutarla? Può effettuare una prenotazione, ordinare per asporto o richiedere informazioni.",
  );

  // Se nessun input, ripeti
  response.redirect("/twilio/voice");

  return response;
}

// Effettua una chiamata in uscita
async function makeOutboundCall(to, message) {
  try {
    const call = await client.calls.create({
      to: to,
      from: process.env.TWILIO_PHONE_NUMBER,
      twiml: `<Response>
                <Say voice="Polly.Carla" language="it-IT">${message}</Say>
            </Response>`,
    });
    return { success: true, callSid: call.sid };
  } catch (error) {
    console.error("Errore chiamata:", error);
    return { success: false, error: error.message };
  }
}

// Invia SMS
async function sendSMS(to, message) {
  try {
    const sms = await client.messages.create({
      to: to,
      from: process.env.TWILIO_PHONE_NUMBER,
      body: message,
    });
    return { success: true, sid: sms.sid };
  } catch (error) {
    console.error("Errore SMS:", error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  client,
  createVoiceResponse,
  welcomeResponse,
  makeOutboundCall,
  sendSMS,
  VoiceResponse,
};
