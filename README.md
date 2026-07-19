# Mira Museum Guide - Complete Demo

This version follows the two-column interface sketch:

- Left: visitor photo, conversation, avatar, and response.
- Right: matched canonical museum image with curated hotspots.

## Knowledge base

The running app reads `knowledge/artifacts.json`. This is the easiest format for adding, deleting, or editing artifact records and hotspot coordinates.

A curator-friendly Word copy is included as `knowledge/Museum_Artifact_Knowledge_Base.docx`. The Word file is for planning and review; after editing it, copy the final values into `artifacts.json` so the app can use them.

For only three artifacts, JSON is simpler and more reliable than a PDF retrieval system. A later production version can add OpenAI File Search for longer curatorial PDFs while keeping image filenames and hotspot coordinates in JSON.

## Run

```bash
npm install
cp .env.example .env
```

Add your API key to `.env`, then:

```bash
npm start
```

Open `http://localhost:3000`.

## Tests

- `What is this?`
- `What should I notice?`
- `How much did this artwork sell for?`
- `If this artwork could talk, what would it say?`

## Replace the sample collection

1. Replace the canonical images in `public/images/artifacts/`.
2. Replace visitor sample photos in `public/images/visitor-samples/` if desired.
3. Edit `knowledge/artifacts.json`.
4. Keep each artifact ID and hotspot ID unique.
5. Adjust `xPercent` and `yPercent` values between 0 and 100.


## Version 2 interface layout

This version follows a two-column museum-app layout:

- **Left:** matched high-resolution museum image and curated hotspots
- **Right top:** Mira avatar profile and confidence state
- **Right middle:** answer and conversation history
- **Right bottom:** image upload preview, upload button, text input, and send button
