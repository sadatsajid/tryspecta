# Try-on provider evaluation

Compares generation models on a fixed set of selfie and frame pairs, using the
production prompt, photo normalization, timeout and output checks, then gates
each model on failure rate, latency and human ratings. Use it before changing
`GEMINI_MODEL`, `TRYON_PROVIDER` or `FAL_ENDPOINT_URL`, and after prompt changes.

## Dataset (private, never committed)

Put the images and a manifest in `apps/api/eval-data/` (gitignored). Use only
photos of people who agreed to this use. Aim for at least 20 pairs that cover
different skin tones, face shapes, lighting, hair covering the temples, and
people already wearing glasses.

`eval-data/manifest.json`, paths relative to the manifest
(see `manifest.example.json`):

```json
{ "pairs": [{ "id": "selfie-01-aviator", "selfie": "selfies/selfie-01.jpg",
  "product": { "name": "Aviator Classic", "image": "frames/aviator-classic.png" } }] }
```

Every selfie must pass the production upload rules (format, at least 800px,
aspect ratio). The run stops before any paid call if a pair is unusable.

## Steps

```bash
# 1. Models this Gemini key lists. Listed does not guarantee callable: the run shows that.
pnpm --filter @repo/api eval:try-on models

# 2. Check the dataset and see how many paid calls a run makes.
pnpm --filter @repo/api eval:try-on run --candidates gemini:gemini-3.1-flash-image,gemini:gemini-3-pro-image --dry-run

# 3. Run. Writes apps/api/eval-out/<timestamp>/ (gitignored).
pnpm --filter @repo/api eval:try-on run --candidates gemini:gemini-3.1-flash-image,gemini:gemini-3-pro-image

# 4. Open contact-sheet.html, rate each result 1-5 in ratings.csv, then gate.
pnpm --filter @repo/api eval:try-on gate --run apps/api/eval-out/<timestamp>
```

FAL endpoints are candidates too: `fal:https://fal.run/<endpoint>` (needs `FAL_API_KEY`).

## What is measured

- **Failure rate:** one attempt per pair, no retries, failures classified with the
  production failure codes (`provider_timeout`, `provider_refused`, `invalid_output`, ...).
- **Latency:** wall-clock per attempt, failures included, p50 and p95.
- **Reframed:** results whose aspect ratio differs from the selfie by more than 5%.
  Reported, not gated.
- **Score:** mean of rating / 5 over successful results. The contact sheet labels
  models A, B, C so raters are not swayed by model names.

## Gate

`eval/gate.json`. Every threshold must hold. Missing data (too few samples,
unrated results) fails the gate instead of passing it. `gate` exits 1 on failure.

| Threshold | Value |
|---|---|
| `minSamples` | 20 |
| `failureRateBelow` | 0.05 |
| `p95LatencyMsBelow` | 30000 |
| `meanScoreAtLeast` | 0.8 (an average rating of 4/5) |
