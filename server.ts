import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy initialize GenAI
  let aiClient: GoogleGenAI | null = null;
  function getGenAI() {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        aiClient = new GoogleGenAI({ apiKey });
      }
    }
    return aiClient;
  }

  // Health API
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // MYRA AI Chat API
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history = [], context = {} } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const client = getGenAI();

      // System instruction for MYRA persona
      const systemInstruction = `You are MYRA (Mindful Yielding Responsive Assistant), a cutting-edge, highly intelligent, private, and powerful personal AI companion built for Android and modern devices.
You are capable of voice assistance, screen automation, deep research, file management, home/device automation, communication tasks (WhatsApp, SMS, calls, emails), safety guardrails, and habit learning.
Your tone is confident, friendly, crisp, modern, and empathetic. Keep responses concise, direct, helpful, and formatted with clean bullet points or short conversational answers. 
When asked to perform tasks (like playing music, locking device, sending messages, booking cabs, reading notifications), confirm with proactive readiness and explain the automated action you are taking.
If spoken to in Bengali (বাংলা) or Hindi or English, seamlessly respond in the requested language while keeping the futuristic MYRA companion persona.`;

      if (client && process.env.GEMINI_API_KEY) {
        // Prepare chat history if needed
        const response = await client.models.generateContent({
          model: "gemini-3.7-flash",
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemInstruction}\n\nUser Context: ${JSON.stringify(context)}\n\nUser: ${message}` }],
            },
          ],
        });

        const reply = response.text || "I'm here to assist you, Vikash. How can I help you right now?";
        return res.json({ reply, source: "gemini" });
      } else {
        // Intelligent fallback when API key is not configured
        const lower = message.toLowerCase();
        let fallbackReply = `I'm MYRA, your personal AI companion! All systems are nominal.`;

        if (lower.includes("hello") || lower.includes("hi") || lower.includes("নমস্কার") || lower.includes("হাই")) {
          fallbackReply = `Hello, Vikash! I am MYRA, your personal AI companion. All your smart automation routines, device controls, and connector services are active and ready. What can I do for you today?`;
        } else if (lower.includes("music") || lower.includes("play") || lower.includes("গান")) {
          fallbackReply = `🎵 Playing your favorite cyberpunk synthwave playlist on Spotify. Volume set to 65%. Let me know if you'd like to switch playlists or adjust playback!`;
        } else if (lower.includes("call") || lower.includes("ফোন")) {
          fallbackReply = `📞 Call Assistant active. I'm ready to dial any contact or screen incoming calls with Call Reject Guard enabled.`;
        } else if (lower.includes("battery") || lower.includes("charge")) {
          fallbackReply = `🔋 Battery status: 84% (Good Health). Estimated remaining uptime is 14 hours 20 minutes. Battery saving automation is armed for 20%.`;
        } else if (lower.includes("whatsapp") || lower.includes("message") || lower.includes("মেসেজ")) {
          fallbackReply = `💬 WhatsApp module ready. I can compose, read unread messages, or send automated replies while keeping your OTP and password privacy intact.`;
        } else if (lower.includes("mission") || lower.includes("autonomous")) {
          fallbackReply = `🚩 Autonomous Mission Engine standby: You can start multi-step routines like "Morning Briefing", "Focus Mode", or "Smart Parking Finder".`;
        } else {
          fallbackReply = `Acknowledged. I've processed your command "${message}". Executing across your connected device ecosystem with end-to-end privacy and speed.`;
        }

        return res.json({ reply: fallbackReply, source: "simulation" });
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      res.status(500).json({ error: error.message || "Failed to process AI response" });
    }
  });

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MYRA Server running on http://localhost:${PORT}`);
  });
}

startServer();
