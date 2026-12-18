# AI না আসল? — AI Fact Check

A one-page website: drop an image or a video and it tells you whether it is **likely AI-generated, unsure, or likely real**. It shows a chance-of-AI percentage and the reasons behind it.

**Everything runs in your browser.** The file is never uploaded anywhere. The site is static (GitHub Pages) and the detector model is downloaded once from Hugging Face (~163 MB), then cached.

> No tool can tell AI from real with certainty. Treat the result as a hint, not proof.

## How it decides

1. **File labels:** C2PA Content Credentials ("made with AI" / signed camera capture), IPTC/XMP `DigitalSourceType`, AI tool names in `Software`/`CreatorTool`, Stable Diffusion settings in PNG text chunks, and camera make/model.
2. **Pixel check:** an open-source image classifier ([`amrita-detectly/detect-ai-image-v1`](https://huggingface.co/amrita-detectly/detect-ai-image-v1), quantized ONNX) run with Transformers.js in a Web Worker.
3. **Combined:** a clear AI label decides on its own. Otherwise the model's score is used (see `src/config.ts` for thresholds). Videos: 16 frames are checked and averaged.

## Accuracy test (2026-12-18)

`node scripts/eval.mjs` on a local sample set (not in the repo): 32 real photos (phone and camera photos from Wikimedia Commons, 5 re-saved WhatsApp-style at 1280 px JPEG q60, 3 as PNG screenshots) and 56 AI images (Stable Diffusion, DALL-E, Midjourney, Flux, Imagen; 31 mostly artwork, 25 photo-realistic).

| Model | All (88) | Compressed/screenshot (16) | Photo-realistic AI (25) | Separation (AUC) |
|---|---|---|---|---|
| detect-ai-image-v1 (used) | 85% | 94% | 72% | 0.92 |
| CommunityForensics-DeepfakeDet-ViT (rejected) | 65% | 63% | — | 0.67 |

The model is often very confident even when it is wrong, and it misses about 1 in 4 photo-realistic AI images. So the site labels its score as **experimental** (`MODEL_EXPERIMENTAL = true`) and uses a wider "Unsure" band.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173/ai-fact-check/
npm test         # unit tests
npm run build    # static site in dist/
```

Pushing to `main` publishes the site to GitHub Pages (`.github/workflows/deploy.yml`).
