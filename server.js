import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { readFileSync } from "node:fs";

import { buildMuseumInstructions } from "./bot-design.js";
import { MuseumResponse } from "./response-schema.js";

const app = express();
const port = Number(process.env.PORT) || 3000;
const model = process.env.OPENAI_MODEL || "gpt-5-mini";

if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const knowledge = JSON.parse(
  readFileSync(new URL("./knowledge/artifacts.json", import.meta.url), "utf8")
);
const artifacts = knowledge.artifacts;

function normalizeMatchKey(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function findMatchedArtifact(artifactId) {
  const normalized =
    normalizeMatchKey(artifactId);

  return artifacts.find((item) => {
    return [
      item.id,
      item.title,
      `${item.creator} ${item.title}`
    ].some(
      (key) =>
        normalizeMatchKey(key) ===
        normalized
    );
  }) || null;
}

app.use(express.json({ limit: "12mb" }));
app.use(express.static("public"));

app.get("/api/artifacts", (req, res) => {
  res.json({ artifacts });
});

app.post("/api/chat", async (req, res) => {
  const message = req.body?.message;
  const imageDataUrl = req.body?.imageDataUrl;
  const previousResponseId = req.body?.previousResponseId;
  const currentArtifactId = req.body?.currentArtifactId;

  if (typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ error: "Please enter a question." });
  }

  const hasPreviousResponse =
    typeof previousResponseId === "string" && previousResponseId.length > 0;

  const hasImage =
    typeof imageDataUrl === "string" &&
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(imageDataUrl);

  if (!hasPreviousResponse && !hasImage) {
    return res.status(400).json({ error: "Upload or select a visitor photo first." });
  }

  try {
    const content = [{ type: "input_text", text: message.trim() }];

    if (hasImage) {
      content.push({ type: "input_image", image_url: imageDataUrl, detail: "auto" });
    }

    const request = {
      model,
      reasoning: { effort: "low" },
      instructions: buildMuseumInstructions({ artifacts, currentArtifactId }),
      input: [{ role: "user", content }],
      text: {
        format: zodTextFormat(MuseumResponse, "museum_response")
      },
      store: true
    };

    if (hasPreviousResponse) {
      request.previous_response_id = previousResponseId;
    }

    const response = await openai.responses.parse(request);
    const structured = response.output_parsed;

    if (!structured) {
      throw new Error("The model did not return structured output.");
    }

    const matchedArtifact = findMatchedArtifact(structured.artifactId);
    let selectedHotspot = null;

    if (matchedArtifact && structured.focusId) {
      selectedHotspot = matchedArtifact.hotspots.find(
        (item) => item.id === structured.focusId
      ) || null;
    }

    return res.json({
      structured,
      matchedArtifact,
      selectedHotspot,
      responseId: response.id,
      model
    });
  } catch (error) {
    console.error("OpenAI request failed:", error);
    const status = Number.isInteger(error?.status) ? error.status : 500;
    const safeStatus = status >= 400 && status < 600 ? status : 500;

    const errorMessage =
      safeStatus === 401
        ? "Authentication failed. Check your API key."
        : safeStatus === 403
          ? "This API project cannot use the selected model. Check OPENAI_MODEL in .env."
          : safeStatus === 429
            ? "Rate limit or quota reached. Check API usage and billing."
            : "The museum guide could not respond. Please try again.";

    return res.status(safeStatus).json({ error: errorMessage });
  }
});

app.listen(port, () => {
  console.log(`Museum bot running at http://localhost:${port}`);
  console.log(`Model: ${model}`);
});
