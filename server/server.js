// ============================================================
// Recipe Generator API — everything in one file
// ============================================================

// 1. Load the .env file (works if .env is in this folder or the folder above)
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import process from "node:process";

const thisFolder = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(thisFolder, ".env") });
dotenv.config({ path: path.join(thisFolder, "..", ".env") });

// 2. Other imports
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { GoogleGenAI } from "@google/genai";

// 3. Settings
const PORT = process.env.PORT || 5000;
const API_KEY = process.env.GEMINI_API_KEY?.trim();
const MAX_INGREDIENTS = 20;
const MAX_INGREDIENT_LENGTH = 50;

if (!API_KEY) {
  console.error("❌ GEMINI_API_KEY not found. Check your .env file.");
  process.exit(1);
}

// 4. Gemini setup (created here, AFTER the key has loaded)
const ai = new GoogleGenAI({ apiKey: API_KEY });

const SYSTEM_PROMPT = `
You are an assistant that receives a list of ingredients
that a user has and suggests a recipe they could make
with some or all of those ingredients.

You don't need to use every ingredient they mention.
You can include additional ingredients, but avoid
including too many extras.

Only respond with a recipe. If the input is not a list of
food ingredients, politely say you can only help with recipes.

Format your response in Markdown to make it easier
to display on a web page.
`;

async function getRecipeFromGemini(ingredients) {
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: `I have ${ingredients.join(", ")}. Please give me a recipe you'd recommend I make!`,
    config: { systemInstruction: SYSTEM_PROMPT },
  });

  const text = response.text;
  if (!text || !text.trim()) {
    throw new Error("Gemini returned an empty response.");
  }
  return text;
}

// 5. Express app
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json({ limit: "10kb" }));

const recipeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // 10 requests per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a bit and try again." },
});

// 6. Routes
app.get("/", (req, res) => {
  res.send("Recipe Generator API is running!");
});

app.post("/api/recipe", recipeLimiter, async (req, res) => {
  const { ingredients } = req.body ?? {};

  if (!Array.isArray(ingredients)) {
    return res.status(400).json({ error: "Ingredients must be a list." });
  }

  const cleaned = ingredients
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  if (cleaned.length === 0) {
    return res
      .status(400)
      .json({ error: "Please provide at least one ingredient." });
  }
  if (cleaned.length > MAX_INGREDIENTS) {
    return res.status(400).json({
      error: `Please provide no more than ${MAX_INGREDIENTS} ingredients.`,
    });
  }
  if (cleaned.some((item) => item.length > MAX_INGREDIENT_LENGTH)) {
    return res.status(400).json({
      error: `Each ingredient must be ${MAX_INGREDIENT_LENGTH} characters or fewer.`,
    });
  }

  try {
    const recipe = await getRecipeFromGemini(cleaned);
    res.json({ recipe });
  } catch (error) {
    console.error("❌ Recipe generation error:", error);
    res.status(500).json({
      error: "Failed to generate recipe. Please try again.",
      // Shows the real reason while you're developing. Remove before deploying.
      details: error?.message || String(error),
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

// 7. Start
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
