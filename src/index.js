require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { testConnection } = require("./config/database");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Fotos estáticas
app.use("/fotos", express.static(path.join(__dirname, "../uploads")));

// Rotas
app.use("/auth",       require("./routes/auth"));
app.use("/objetos",    require("./routes/objetos"));
app.use("/relatorios", require("./routes/relatorios"));
app.use("/aux",        require("./routes/aux"));

// Health check
app.get("/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
);

// 404
app.use((req, res) =>
  res.status(404).json({ error: `Rota ${req.method} ${req.path} não encontrada.` })
);

// Error handler
app.use((err, req, res, next) => {
  console.error("Erro:", err);
  res.status(500).json({ error: "Erro interno no servidor." });
});

async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`🚀 API rodando em http://localhost:${PORT}`);
  });
}

start();
