# AutoPilot AI — Gemini & Groq Windows prototype

A local Node.js prototype that uses Google Gemini or Groq to select from a small, guarded set of computer actions. Choose the provider in the website; API keys remain on the server in `.env`.

The selected AI provider receives the task and any page text the agent reads to complete it.

## What changed

- Uses Google's official `@google/genai` SDK and Gemini Interactions API, or Groq's OpenAI-compatible Chat Completions API.
- Converts the same limited tool allowlist to each provider's function-calling format.
- Adds a website selector that remembers the chosen provider and shows whether its server-side key is configured.
- Supports independently configurable `GEMINI_MODEL` and `GROQ_MODEL`.
- Added a single-task guard because browser tools share one browser page.
- Bound the local server to `127.0.0.1` by default.
- Added checks against local/private IP destinations and re-checks browser requests, including redirects and subresources.
- Kept the original limited action allowlist and safety boundaries.

## Capabilities

- Open public `http` or `https` websites in a visible Chromium browser.
- Click visible links by accessible name.
- Search using a visible search field.
- Read visible page text.
- Launch Windows Notepad, Calculator, Paint, or File Explorer.
- Clear, single-app launch instructions are handled locally without a Gemini model round trip.
- Independent Windows app launches returned in the same model turn run concurrently; browser actions remain ordered because they share one page.

## Deliberate limitations

This is not unrestricted computer control. It does not send arbitrary keyboard/mouse events, run arbitrary shell commands, submit forms, send emails/messages, purchase items, delete or modify files, install software, or handle passwords/payment details. The browser's private-network filtering is defense-in-depth, not a substitute for a hardened browser sandbox or OS-level network isolation.

## Requirements

- Windows 10 or 11
- Node.js 22+
- A Gemini API key from Google AI Studio, a Groq API key, or both (not needed for clear, single-app launches)

## Setup

1. Extract the ZIP to a folder, for example `C:\autopilot-ai`.
2. Open PowerShell in that folder.
3. Install dependencies:

   ```powershell
   npm install
   npx playwright install chromium
   ```

4. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

5. Add one or both provider keys to `.env`:
   - `GEMINI_API_KEY` from Google AI Studio
   - `GROQ_API_KEY` from the Groq Console
   
   Choose Gemini or Groq from the provider menu in the website. Clear single-app launch requests can run locally without a key. Keep `.env` private; never paste a key into the website or commit `.env` to Git.
6. Optionally change `GEMINI_MODEL` or `GROQ_MODEL` to a model available to your provider account. Defaults are `gemini-3.8-flash` and `openai/gpt-oss-120b`.
7. Start the server:

   ```powershell
   npm start
   ```

8. Open `http://127.0.0.1:3000` in your browser.

The first browser task launches a separate visible Chromium window. The app keeps that browser session alive until the Node server is stopped.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | Google Gemini API key |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Gemini model ID |
| `GROQ_API_KEY` | — | Groq API key |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Groq model ID |
| `HOST` | `127.0.0.1` | Local server bind address |
| `PORT` | `3000` | Local server port |

## Example tasks

- `Open https://www.wikipedia.org and tell me what the homepage says.`
- `Open https://www.python.org and read the homepage.`
- `Open Calculator on Windows.`

## Troubleshooting

- **Missing API key:** confirm `.env` exists beside `server.js` and includes the key for the selected provider.
- **Invalid key or permission error:** check the selected key in Google AI Studio or the Groq Console.
- **Quota/rate limit:** check usage and quota in the selected provider account.
- **Model not available:** set the corresponding `GEMINI_MODEL` or `GROQ_MODEL` to an available model.
- **Browser does not launch:** run `npx playwright install chromium` again.
- **Port busy:** change `PORT=3000` in `.env`, for example to `3001`.

## Important production notes

Before exposing this beyond a single-user local prototype, add authentication, CSRF protection, per-user rate limiting, robust DNS/IP pinning and redirect validation, browser isolation, action approvals, cancellation, and persistent audit logging. Do not expose a general-purpose shell or unrestricted desktop session directly to model-generated code.
