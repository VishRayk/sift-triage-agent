# Sift: the triage desk that finds before it asks

**GitHub:** https://github.com/VishRayk/sift-triage-agent

An [eve](https://eve.dev) agent on Gemini for **IndiaMART hackathon Problem 27: The "It's Broken" Bug Report**. Sift turns *"app not working"* into reports engineers can act on, and asks the reporter as little as possible.

| | |
|---|---|
| 📖 **Full README** (what it does, eve features and why, how to run, env vars, example conversations) | [`sift/README.md`](sift/README.md) |
| 🎬 **Demo video** (5 min, captions) | [`media/sift-demo.mp4`](media/sift-demo.mp4) |
| 📊 **Slides** (16, with speaker notes) | [`sift/docs/Sift-presentation.pptx`](sift/docs/Sift-presentation.pptx) |
| 🧩 **The agent** | [`sift/`](sift/) |
| 📝 Problem statement · design plan | [`27 — The It's Broken Bug Report.md`](<27 — The It's Broken Bug Report.md>) · [`INITIAL_PLAN.md`](INITIAL_PLAN.md) |

## What it does

- **Triage desk:** reports from 7 sources (Play Store, help desk, chat, email, WhatsApp, GitHub, Slack) become engineer-ready bug reports, one incident per pattern, reopened regressions, or an honest "not a bug". It looks things up before asking: the ₹1,240 customer is asked nothing.
- **🛰 Sentinel:** rules in code watch payments-without-orders and OTP delivery every 5 minutes, and open the incident **25 minutes before the first complaint**.
- **📋 Divya's Board:** one page with six live charts, incidents, the impact-sorted queue, and Approve / Deny for anything public, final or "won't fix".

From one recorded run on Gemini: **21 reports → 6 engineer items, 150 details found without asking vs 2 questions asked, ₹4,960 at risk caught before the first ticket.**

## Run it (≈5 minutes, nothing to deploy)

Needs Node.js 24+ and a free Gemini API key ([Google AI Studio](https://aistudio.google.com/apikey)).

```bash
cd sift
npm ci
cp .env.example .env.local            # put your key in GOOGLE_GENERATIVE_AI_API_KEY
npm run dev                           # then open http://127.0.0.1:2000/eve/v1/qa/board
bash scripts/sentinel-demo.sh         # (second terminal) Sentinel catches both incidents before any complaint
bash scripts/replay-overnight.sh      # the 21 overnight reports
```

Everything else (tests, evals, approvals, design choices) is in [`sift/README.md`](sift/README.md).

## Repo layout

```
sift/               the eve agent project (this is what runs)
media/              demo video
presentation-src/   source for the slide deck (screenshots, build script)
INITIAL_PLAN.md     the design plan written before building
```

All people, stores, networks and apps in the demo are fictional (ChantaGo, BasketBee, VayuNet, Kayalvaram Stores).
