import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import { ROADMAP_PROMPT_MARKDOWN } from "./prompt.js";

dotenv.config();

const app = express();

/* ---------- MIDDLEWARE ---------- */
app.use(
  cors({
    origin: "*", // allow frontend (Vercel)
    methods: ["GET", "POST"],
  })
);
app.use(express.json());

/* ---------- GROQ CLIENT ---------- */
if (!process.env.GROQ_API_KEY) {
  console.error("❌ GROQ_API_KEY missing in .env");
  process.exit(1);
}

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/* ---------- ROUTES ---------- */
app.get("/", (req, res) => {
  res.send("✅ Backend running successfully");
});

app.post("/roadmap-generate", async (req, res) => {
  try {
    const {
      current_role,
      skills,
      target_role,
      time_commitment,
    } = req.body;

    // ✅ Basic validation
    if (!current_role || !skills || !target_role) {
      return res.status(400).json({
        error: "Missing required fields",
      });
    }

    const prompt = ROADMAP_PROMPT_MARKDOWN
      .replace("{current_role}", current_role)
      .replace("{skills}", skills)
      .replace("{target_role}", target_role)
      .replace("{time_commitment}", time_commitment || "Flexible");

    const completion = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1200,
    });

    const roadmap =
      completion?.choices?.[0]?.message?.content;

    if (!roadmap) {
      throw new Error("Empty response from Groq");
    }

    res.json({ roadmap });
  } catch (error) {
    console.error("❌ Groq Error:", error.message);
    res.status(500).json({
      error: "Roadmap generation failed",
    });
  }
});

/* ---------- SERVER ---------- */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
