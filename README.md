# 🍽️ RestAI - Sistema di Gestione Ristorante con AI

Sistema completo per gestire prenotazioni e ordini ristorante tramite **chiamate telefoniche automatizzate con Intelligenza Artificiale**.

## 🎯 Funzionalità

- **📞 Risposta automatica chiamate** - AI risponde alle chiamate e comprende le richieste
- **🗣️ Speech-to-Text** - Converte voce in testo tramite Twilio
- **🤖 AI Conversazionale** - GPT-4 gestisce le conversazioni naturali
- **💾 Salvataggio automatico** - Prenotazioni e ordini salvati nel database
- **📊 Dashboard intuitiva** - Visualizza e gestisci tutte le prenotazioni

## 🏗️ Architettura

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Cliente       │───►│   Twilio        │───►│   RestAI        │
│   (Telefono)    │    │   (Voice API)   │    │   (Server)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                      │
                              ┌────────────────────────┼────────────────────────┐
                              ▼                        ▼                        ▼
                       ┌─────────────┐         ┌─────────────┐         ┌─────────────┐
                       │   OpenAI    │         │   SQLite    │         │  Dashboard  │
                       │   GPT-4     │         │   Database  │         │   (HTML)    │
                       └─────────────┘         └─────────────┘         └─────────────┘
```

## 📁 Struttura Progetto

```
restai-app/
├── server.js                 # Server Express principale
├── package.json              # Dipendenze Node.js
├── .env.example              # Template configurazione
├── restai.db                 # Database SQLite (auto-generato)
├── services/
│   ├── aiService.js          # Integrazione OpenAI GPT-4
│   ├── twilioService.js      # Gestione chiamate Twilio
│   └── database.js           # Operazioni database SQLite
├── routes/
│   ├── twilio.js             # Webhook per chiamate Twilio
│   └── prenotazioni.js       # API REST prenotazioni
└── public/
    └── index.html            # Dashboard web
```

## 🚀 Installazione

### 1. Prerequisiti

- **Node.js** 18+ installato
- Account **Twilio** (https://www.twilio.com)
- API Key **OpenAI** (https://platform.openai.com)

### 2. Setup Progetto

```bash
# Entra nella cartella
cd restai-app

# Installa dipendenze
npm install

# Copia configurazione
copy .env.example .env
```

### 3. Configurazione `.env`

Modifica il file `.env` con le tue credenziali:

```env
# Server
PORT=3000

# Twilio (https://console.twilio.com)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# OpenAI (https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx

# Ristorante
RESTAURANT_NAME=Il Buon Gusto
RESTAURANT_PHONE=+39123456789
```

### 4. Configurazione Twilio

1. Vai su [Twilio Console](https://console.twilio.com)
2. Acquista un numero di telefono con capacità **Voice**
3. Configura il **Webhook** per le chiamate in ingresso:
   - URL: `https://your-server.com/twilio/voice`
   - Metodo: `POST`

**Per test locale**, usa **ngrok**:

```bash
ngrok http 3000
# Copia l'URL https e configuralo su Twilio
```

### 5. Avvia il Server

```bash
# Produzione
npm start

# Sviluppo (con auto-reload)
npm run dev
```

## 📱 Utilizzo

### Dashboard Web

Apri `http://localhost:3000` nel browser per:

- Visualizzare tutte le prenotazioni
- Aggiungere/modificare/cancellare prenotazioni
- Vedere gli ordini asporto
- Consultare il log delle chiamate AI

### Chiamata Telefonica

1. Chiama il numero Twilio configurato
2. L'AI risponde: _"Buongiorno, sono l'assistente del ristorante..."_
3. Parla normalmente, es: _"Vorrei prenotare per 4 persone domani sera alle 20"_
4. L'AI conferma e salva automaticamente la prenotazione

## 🔌 API Endpoints

| Metodo | Endpoint                        | Descrizione                 |
| ------ | ------------------------------- | --------------------------- |
| GET    | `/api/prenotazioni`             | Lista tutte le prenotazioni |
| GET    | `/api/prenotazioni/oggi`        | Prenotazioni di oggi        |
| POST   | `/api/prenotazioni`             | Crea nuova prenotazione     |
| PUT    | `/api/prenotazioni/:id/stato`   | Aggiorna stato              |
| DELETE | `/api/prenotazioni/:id`         | Elimina prenotazione        |
| GET    | `/api/prenotazioni/ordini`      | Lista ordini asporto        |
| GET    | `/api/prenotazioni/statistiche` | Statistiche                 |
| POST   | `/twilio/voice`                 | Webhook chiamate Twilio     |

### Esempio creazione prenotazione via API:

```bash
curl -X POST http://localhost:3000/api/prenotazioni \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Mario Rossi",
    "data_prenotazione": "2026-02-01",
    "ora": "20:00",
    "numero_persone": 4,
    "telefono": "+39123456789"
  }'
```

## 💰 Costi Stimati

| Servizio                     | Costo                 |
| ---------------------------- | --------------------- |
| Twilio - Ricezione chiamate  | ~$0.01/min            |
| Twilio - Trascrizione voce   | ~$0.035/min           |
| OpenAI GPT-4                 | ~$0.06/1K token input |
| **Totale per chiamata 1min** | **~$0.10-0.15**       |

## 🔒 Sicurezza (Produzione)

- [ ] Usa HTTPS
- [ ] Valida signature Twilio
- [ ] Proteggi API con autenticazione
- [ ] Usa variabili ambiente sicure
- [ ] Backup regolari database

## 📈 Prossimi Sviluppi

- [ ] Integrazione WhatsApp Business
- [ ] Chatbot sul sito web
- [ ] Notifiche SMS conferma prenotazione
- [ ] Integrazione con Google Calendar
- [ ] Multi-lingua (EN, ES, FR)

## 📄 Licenza

Progetto basato sulla presentazione **RestAI** - Sistema gestione ristorante con AI.

---

**Creato con ❤️ per semplificare la gestione del tuo ristorante**
