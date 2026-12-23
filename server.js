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
    providers: {
      gemini: {
        configured: Boolean(process.env.GEMINI_API_KEY),
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash"
      },
      groq: {
        configured: Boolean(process.env.GROQ_API_KEY),
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b"
      }
    }
  });
});

app.post("/api/task", async (req, res) => {
  const task = typeof req.body?.task === "string" ? req.body.task.trim() : "";
  const provider = req.body?.provider || "gemini";
  if (!task) return res.status(400).json({ error: "Please enter a task." });
  if (task.length > 2000) return res.status(400).json({ error: "Task must be 2,000 characters or fewer." });
  if (!["gemini", "groq"].includes(provider)) {
    return res.status(400).json({ error: "Choose either Gemini or Groq as the provider." });
  }

  const isDirectAppTask = Boolean(resolveDirectAppTask(task));
  const configured = provider === "groq"
    ? Boolean(process.env.GROQ_API_KEY)
    : Boolean(process.env.GEMINI_API_KEY);
  const client = isDirectAppTask || provider === "groq" ? null : getAIClient();
  if (!client && !isDirectAppTask) {
    if (!configured) {
      const keyName = provider === "groq" ? "GROQ_API_KEY" : "GEMINI_API_KEY";
      const providerName = provider === "groq" ? "Groq" : "Google AI Studio";
      return res.status(503).json({ error: `Missing ${keyName}. Add your ${providerName} API key to the server's .env file.` });
    }
  }

  try {
    const result = await runAgentTask({ client, provider, task });
    res.json(result);
  } catch (error) {
    console.error(`${provider} task error:`, error);
    const status = Number(error?.status);
    const providerName = provider === "groq" ? "Groq" : "Gemini";
    const keyName = provider === "groq" ? "GROQ_API_KEY" : "GEMINI_API_KEY";
    if (status === 429) return res.status(429).json({ error: `${providerName} rate limit or quota reached. Check your provider account and quota.` });
    if (status === 401 || status === 403) return res.status(502).json({ error: `${providerName} rejected the API key or project permissions. Check ${keyName}.` });
    if (status === 404) {
      const modelSetting = provider === "groq" ? "GROQ_MODEL" : "GEMINI_MODEL";
      return res.status(502).json({
        error: `${providerName} returned 404. Check ${modelSetting} and confirm the model is available for your API account.${error?.message ? ` Details: ${error.message}` : ""}`
      });
    }
    if (status >= 400) return res.status(502).json({ error: `${providerName} API returned HTTP ${status}. Check the configured model and provider account.` });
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
