
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:5174"]
}));

app.use(express.json({ limit: "100kb" }));

if (!process.env.GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY is missing from .env");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const SYSTEM_INSTRUCTIONS = `
You are MiniGPT, a helpful general-purpose AI assistant.

1. Answer questions from a wide range of subjects.
2. Explain difficult topics in simple English.
3. Give detailed theoretical explanations when requested.
4. Use headings, examples and bullet points when useful.
5. Remember conversation context for follow-up questions.
6. Never invent facts. Admit when you are uncertain.
7. You are a text-only assistant.
`;

app.get("/", (req, res) => {
  res.send("MiniGPT Gemini backend is running!");
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please enter a question."
      });
    }

    if (
      messages.length > 30 ||
      messages.some(message =>
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        message.content.length > 10000
      )
    ) {
      return res.status(400).json({
        error: "Invalid conversation format."
      });
    }

    const conversation = messages.map(message => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }]
    }));

    let response;

for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: conversation,
      config: {
        systemInstruction: SYSTEM_INSTRUCTIONS,
        maxOutputTokens: 1500
      }
    });

    break;
  } catch (error) {
    if (attempt === 3 || ![429, 500, 503].includes(error.status)) {
      throw error;
    }

    console.log(`Gemini busy. Retrying (${attempt}/3)...`);

    await new Promise(resolve => setTimeout(resolve, attempt * 2000));
  }
}

    res.json({
      answer: response.text || "I couldn't generate a response. Please try again."
    });

  } catch (error) {
    console.error("Gemini API Error:", error.message);

    res.status(500).json({
      error: "Gemini could not generate an answer. Check your API key, model and usage limits."
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`MiniGPT Gemini backend running at http://localhost:${PORT}`);
});
