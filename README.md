# 💌 going_on_date

A cute website to ask Gulasal out — and let her plan the whole date. Every plan she submits can be sent to your Telegram.

## How it works
1. **Main page** — "Gulasal, will you go on a date with me?"
   - Each **No** click changes the button text and makes **Yes** bigger.
   - After 5 clicks the No button starts running away 🏃‍♂️
2. **Date planner** (after she clicks Yes):
   - 📅 Pick a day (calendar + quick buttons: Tomorrow / This Saturday / This Sunday) and a time
   - 🎯 Choose up to 3 activities (coffee, dinner, movie, park, bowling…)
   - 😋 Choose food (plov, shashlik, pizza, sushi…)
   - ✨ Dress vibe, pick-up or meet there, and a personal note
   - 💌 Review and **Send** → the plan reaches you on Telegram
3. She can tap **Plan another date** any time — every new plan is sent to you too.

## 🔐 Login
The whole site is behind a login screen (`gate.js`). For now: **login `HELLO`**, **password `12345`** (login isn't case-sensitive). Once logged in, the browser remembers it.

It's a light lock to keep casual visitors out, not real security — GitHub Pages is a static site, so the files are downloadable. The password is only stored as a SHA-256 hash. To change it: open the site, press F12 → Console, run `hashLogin("newlogin", "newpassword")`, and paste the result into `HASH` in `gate.js`.

## 🌸 Flowers
A new flower on every page load, every "No" click and every planner step (roses, lilies, sunflowers, hydrangeas, lavender, tulips, daisies), plus an automatic change every few seconds.

## ⚙️ Telegram delivery (optional)
Do **not** put a bot token in `config.js` — GitHub Pages serves every file publicly, so anyone could read it.

With the Telegram fields empty (the default), after she taps **Send** she sees a "Send on Telegram" button and a "Copy the plan" button, so the plan still reaches you. Set `MY_TELEGRAM_USERNAME` (without @) in `config.js` so the button opens a chat with you.

To get plans delivered automatically, send them through a small server-side function (e.g. a Cloudflare Worker or Vercel function) that keeps the bot token as a secret, and point `sendToTelegram` in `planner.js` at it.

## Files
| File | What's inside |
|---|---|
| `index.html` | Main page with the question |
| `script.js` | Yes/No button logic and hearts |
| `gate.js` | Login screen (login `HELLO`, password `12345` for now) |
| `flowers.js` | 3D particle-flower animation (roses → lilies → sunflowers → hydrangeas → lavender) |
| `styles.css` | Shared styles, incl. the flower stage |
| `yes_page.html` | The date planner |
| `planner.js` | Planner steps, summary, sending to Telegram |
| `yes_style.css` | Planner styles |
| `config.js` | **Your settings** — her name and Telegram bot |

## How to customize
- Her name — `HER_NAME` in `config.js`
- Activities / food options — the buttons in `yes_page.html` (copy a `<button class="chip">` line and change it)
- No-button texts — `messages` in `script.js`
- Colors — variables at the top of `styles.css`
- Flower animation — bouquets, captions and timing (`HOLD`, `MORPH`) in `flowers.js`; the dark stage look is `.flower-stage` in `styles.css`
