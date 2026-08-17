const express = require("express");
const cors = require("cors");
require("dotenv").config();

const apiRouter = require("./routes/api");
const { verifyConnectivity, closeDriver } = require("./db");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", apiRouter);

app.use((req, res) => {
  res.status(404).json({ error: "not_found", message: "Unknown endpoint." });
});

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await verifyConnectivity();
    console.log("[server] Connected to CognoDB successfully.");
  } catch (err) {
    console.error(
      "[server] Could not connect to CognoDB at startup:",
      err.message,
      "\n[server] The server will still start; requests will return 503 until the database is reachable."
    );
  }
  app.listen(PORT, () => console.log(`[server] TeamGraph API listening on :${PORT}`));
}

process.on("SIGINT", async () => {
  await closeDriver();
  process.exit(0);
});

start();
