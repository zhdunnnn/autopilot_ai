import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { GoogleGenAI } from "@google/genai";
import { runAgentTask, resolveDirectAppTask, closeBrowser } from "./src/agent.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

let aiClient;
function getAIClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!aiClient) aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return aiClient;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    provider: "Google Gemini API",
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash"
  });
});

app.post("/api/task", async (req, res) => {
  const task = typeof req.body?.task === "string" ? req.body.task.trim() : "";
  if (!task) return res.status(400).json({ error: "Please enter a task." });
  if (task.length > 2000) return res.status(400).json({ error: "Task must be 2,000 characters or fewer." });

  const isDirectAppTask = Boolean(resolveDirectAppTask(task));
  const client = isDirectAppTask ? null : getAIClient();
  if (!client && !isDirectAppTask) {
    return res.status(503).json({ error: "Missing GEMINI_API_KEY. Copy .env.example to .env and add your Google AI Studio API key." });
  }

  try {
    const result = await runAgentTask({ client, task });
    res.json(result);
  } catch (error) {
    console.error("Gemini task error:", error);
    const status = Number(error?.status);
    if (status === 429) return res.status(429).json({ error: "Gemini API rate limit or quota reached. Check your Google AI Studio project and billing/quota." });
    if (status === 401 || status === 403) return res.status(502).json({ error: "Gemini rejected the API key or project permissions. Check GEMINI_API_KEY." });
    res.status(500).json({ error: error?.message || "The agent encountered an unexpected error." });
  }
});

const server = app.listen(port, host, () => {
  console.log(`AutoPilot AI is running at http://${host}:${port}`);
});

async function shutdown() {
  server.close();
  await closeBrowser();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
