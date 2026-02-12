require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");

// Import routes
const twilioRoutes = require("./routes/twilio");
const prenotazioniRoutes = require("./routes/prenotazioni");

// Import database
const db = require("./services/database");

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files (Dashboard)
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/twilio", twilioRoutes);
app.use("/api/prenotazioni", prenotazioniRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "RestAI Server funzionante!" });
});

// Info ristorante
app.get("/api/info", (req, res) => {
  res.json({
    nome: process.env.RESTAURANT_NAME || "Ristorante RestAI",
    telefono: process.env.RESTAURANT_PHONE || "Non configurato",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🍽️  RestAI Server avviato su http://localhost:${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
  console.log(`📞 Webhook Twilio: http://localhost:${PORT}/twilio/voice`);
});
