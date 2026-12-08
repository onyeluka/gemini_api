import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

// Health check for Render
app.get("/", (req, res) => {
  res.send("Gemini draft proxy is running.");
});

async function handleDraft(req, res) {
  try {
    const { instruction = "", context = "" } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "Missing GEMINI_API_KEY on server" });
    }

    const response = await fetch(
      "https://googleapis.com",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: String(instruction) }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: String(context) }],
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data.error?.message || "Gemini API error" });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return res.json({ text });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}

// Accepts POSTs to both the root URL and /api/draft
app.post("/", handleDraft);
app.post("/api/draft", handleDraft);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
