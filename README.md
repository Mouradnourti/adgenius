# AdGenius — AI ad studio

AdGenius writes video ad scripts, Facebook and Instagram ad copy, Google Flow (Veo) video prompts and stock-footage keywords, in **English, French or Moroccan Darija**, and **turns scripts into finished video ads (MP4)** with its Video Builder. Answers stream in live, as sections you can copy one by one, edit, download, and save to a personal library.

It writes with **Claude** when an Anthropic API key is set. Without one, a **built-in offline engine** writes the drafts from your own inputs, so the app runs on any laptop at no cost.

**React · Vite · Node.js · Express 5 · SQLite (node:sqlite) · Anthropic SDK (Claude) · Server-Sent Events**

![Script generator](docs/screenshots/script.jpg)

## Features

**Four generators**
- **Video scripts:** a hook, problem, solution, benefits, offer and call to action, each with its timing, fitted to 15, 30, 40 or 60 seconds. Then the full voice-over and filming tips.
- **Ad copy:** three angles (pain point, transformation, offer), each with primary text, headline, description and a call-to-action button.
- **Google Flow prompts:** one shot per 8-second clip, with the camera, setting, action and the voice-over line for each. Add a **product photo** and the prompt tells Flow to keep the packaging exactly as it is.
- **Footage keywords:** search terms in English, Arabic and Darija, plus scenes and emotional and problem visuals.

**Video Builder: from script to MP4**
- **Scenes from the script:** each timed beat of a script becomes a scene. Edit the text, the duration and the order, or start from a blank page.
- **The video:** captions revealed word by word, with the current word highlighted. Add your product photo with a slow zoom, scene labels, progress bars and your brand name. The closing scene has a pulsing button and your website.
- **Formats and themes:** 9:16 (Reels, TikTok, Stories), 1:1 or 16:9, in four colour themes. Darija captions are drawn right to left.
- **Sound:** background music generated in the browser (upbeat or calm), free to use. Add your own voice-over file and the music is lowered under it.
- **Rendering:** happens on your computer in real time (canvas + MediaRecorder), as MP4 in Chrome, Edge and Safari and WebM elsewhere. Nothing is uploaded.
- **Starting points:** "Make a video" on any script result or saved script.

![Video Builder](docs/screenshots/video.jpg)

**For your work**
- **Live streaming:** the text appears as it is written, with a Stop button.
- **Section cards:** copy any section on its own, edit the whole text, or download it as a .txt file.
- **Arabic and Darija:** shown right to left automatically, with an optional right-to-left layout for the whole app.
- **Creative library:** save with folders and tags, then search, filter by tool, mark favourites, edit, delete, and **reuse the inputs** of any saved creative.
- **Brand kit:** your brand name, voice and words to avoid. Claude follows it in every generation.
- **Dashboard:** generations over the last 14 days, usage per tool, saved creatives and favourites.
- **Accounts, light and dark mode, and phone-sized screens.** It installs on a phone as an app (manifest, icons, service worker).

| Dashboard | Darija ad copy |
|---|---|
| ![Dashboard](docs/screenshots/overview.jpg) | ![Ad copy in Darija](docs/screenshots/copy.jpg) |

| Google Flow prompt | Creative library |
|---|---|
| ![Flow prompt](docs/screenshots/flow.jpg) | ![Library](docs/screenshots/library.jpg) |

## Run it

Requirements: **Node.js 22.13 or newer**.

**On Windows**, double-click `Start AdGenius.bat`. It installs the packages the first time, builds the app, starts it and opens http://localhost:5180.

**Or from a terminal:**

```bash
npm install
npm start          # builds the web app and serves everything on http://localhost:5180
```

For development with hot reload, run `npm run dev` and open http://localhost:5173.

### On your phone, as an app

AdGenius is an installable web app (PWA): icon, full screen, home-screen shortcuts.

1. Start it in **phone mode**: double-click `Start AdGenius (phone).bat`, or run `npm run phone`. If Windows asks, allow Node.js on **private networks**.
2. Connect the phone to the **same Wi-Fi** as the computer.
3. Scan the QR code shown in the terminal, or in the app under **Use on your phone**. You can also type the address it shows, such as `http://192.168.1.51:5180`.
4. Add it to the home screen:
   - **iPhone (Safari):** Share → Add to Home Screen.
   - **Android (Chrome):** ⋮ → Add to Home screen.

The computer must stay on and connected while you use the phone. In phone mode, anyone on the same Wi-Fi can open the app, so use it on a network you trust.

**Demo account:** `demo@adgenius.test` / `Demo123!`. Its library and two weeks of usage are created on first start. Or create your own account; guests can generate without one but can't save.

**To write with Claude:** copy `.env.example` to `.env`, set `ANTHROPIC_API_KEY`, and restart. The badge at the top changes from "Offline engine" to "Claude · claude-opus-5-5". The screenshots above show the offline engine.

## How it writes

`POST /api/generate` streams Server-Sent Events: `start` (which engine), `delta` (text chunks), `notice` and `done`.

**Claude engine** (`server/engines/claude.js`):
- **Model:** `claude-opus-5-5` through the official `@anthropic-ai/sdk`, streamed.
- **Prompts:** one system prompt per tool, cached with prompt caching. It sets the output format and the rules: write natural Darija in Arabic letters, use only facts from the inputs, and never invent claims, prices, reviews or offers.
- **Data, not instructions:** the inputs and brand kit are sent in tags, and the product photo as an image block.
- **Effort:** set to `medium`.
- **Refusals:** if the model declines, Anthropic's server-side fallback model retries.
- **Errors:** if Claude can't be reached before any text is sent, the offline engine writes the draft and the app says so.

**Offline engine** (`server/engines/template.js`):
- Writes from templates in English, French and Darija. For Arabic and Swahili it writes in English and adds a note.
- Recognises the product category (skincare, hair, food, fitness, tech, home, fashion, kids), which sets the problem, scenes and footage terms.
- Uses the benefits and the offer exactly as you typed them, and never adds an offer of its own.

## Tests

```bash
npm test
```

32 tests with Node's built-in test runner:
- **Offline engine:** all three languages, timings that match the duration, no invented offers, Flow shot counts and keyword sections.
- **Video scenes:** scripts in all three languages, and Claude-style scripts, are split into scenes whose durations add up.
- **API:** sign-up and sign-in, forged cookies, streaming, input checks, the rate limit, library permissions between accounts, image checks and the brand kit.
- **Claude engine, with a stand-in client** (no API key, no cost):
  - the request shape: model, caching, effort and fallback;
  - streaming;
  - falling back to the offline engine on errors;
  - a connection lost mid-answer;
  - refusals.

## Security

- **Passwords:** hashed with scrypt.
- **Sessions:** an HMAC-signed, httpOnly, `SameSite=Strict` cookie, with a secret generated on first start.
- **Your data stays yours:** every library and upload query is limited to the signed-in user.
- **Uploads:** only PNG, JPEG or WebP, under 5 MB, and the file contents are checked, not just the type the browser claims.
- **Limits:** inputs are capped in size, and generation is limited to 30 per 10 minutes for each user or IP.
- **The API key stays on the server** and is never sent to the browser.

## Project structure

```
server/
  index.js          Starts the server and creates the demo account
  app.js            Express API: auth, generation (SSE), library, uploads, stats
  engines/claude.js Claude engine and prompts
  engines/template.js, categories.js   Offline engine
  auth.js, db.js, config.js, seed.js
src/
  App.jsx           App state and pages
  components/       Layout, Dashboard, Generator, Library, Modals, VideoBuilder
  markup.jsx        Renders the output as section cards
  video/            Video Builder: scenes, canvas renderer, music and recording
  api.js, tools.js, styles.css
tests/              node:test suites
```

## Author

**Mourad Nourti** — [Portfolio](https://mouradnourti.github.io/Portfolio/) · [LinkedIn](https://www.linkedin.com/in/mourad-nourti-106b57246/)

Atlas Naturals, Kahwa and Stride are fictional brands used for the demo.
