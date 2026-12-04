
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const OpenAI = require("openai");
const { GoogleGenAI } = require("@google/genai");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
app.use(cors());
app.use(express.json());

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const gemini = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

app.post("/api/chat", async (req, res) => {
  try {
    const { message, provider } = req.body;

    if (!message || !["openai", "gemini"].includes(provider)) {
      return res.status(400).json({
        error: "Please provide a message and valid AI provider."
      });
    }

    const client = provider === "openai" ? openai : gemini;
    if (!client) {
      return res.status(503).json({
        error: `${provider === "openai" ? "OpenAI" : "Gemini"} API key is not configured.`
      });
    }

    let reply;

    if (provider === "openai") {
      const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        input: message
      });

      reply = response.output_text;
    } else {
      const response = await gemini.models.generateContent({
        model: "gemini-2.5-flash",
        contents: message
      });

      reply = response.text;
    }

    res.json({ reply });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "AI request failed. Check your API keys and try again."
    });
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "index.html"));
});

app.get("/healthz", (req, res) => {
  res.json({ status: "ok" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
