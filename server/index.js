import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { getState, placeBet } from "./state.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/state", (_req, res) => {
  res.json(getState());
});

app.post("/api/bet", (req, res) => {
  const { roomId, amount } = req.body;
  const numAmount = Number(amount);
  if (!roomId || !Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: "Invalid roomId or amount" });
  }
  const state = placeBet(roomId, numAmount);
  if (!state) return res.status(400).json({ error: "Invalid room" });
  res.json(state);
});

// In production, serve the built React app from the same origin so one public link = app + API
if (isProduction) {
  const distPath = path.join(__dirname, "..", "client", "dist");
  app.use(express.static(distPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`AKAK DIDDY on port ${PORT}${isProduction ? " (production)" : ""}`);
});
