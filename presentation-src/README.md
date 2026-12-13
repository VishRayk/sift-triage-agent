# Sift pitch deck: source

Builds `../sift/docs/Sift-presentation.pptx` (16 slides, speaker notes, native charts, real product screenshots).

```bash
npm ci
# 1. Start the Board on the recorded run's data (in ../sift: npm run dev), then capture screenshots + icons:
node capture.mjs
# 2. Build the deck (APPLY_THEME points at the pptx skill's apply_theme.js, which writes the colour theme):
NODE_PATH=$PWD/node_modules APPLY_THEME=/path/to/pptx/scripts/apply_theme.js node build.js
# 3. Optional layout check (Calibri-metric previews + overflow report), needs python-pptx + Pillow:
python preview.py ../sift/docs/Sift-presentation.pptx preview
```

`assets/` holds the captured images (Board screenshots from the recorded run, rendered Sift outputs, the two sample phone screenshots, white Lucide icons). Lucide icons are ISC-licensed.
