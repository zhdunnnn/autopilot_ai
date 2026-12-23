# AutoPilot AI — Gemini-powered Windows prototype 0.2

A local Node.js prototype that uses the official Google Gen AI JavaScript SDK (`@google/genai`) and Gemini function calling to select from a small, guarded set of computer actions.

## What changed

- Replaced the OpenAI SDK and Responses API with Google's official `@google/genai` SDK and Gemini Interactions API.
- Reworked function declarations into Gemini JSON-schema declarations and added the Gemini function-call/function-response loop.
- Uses the Interactions API to manage multi-step state and function-call context.
- Added configurable `GEMINI_MODEL` and a Gemini-aware health endpoint and error messages.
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
- A Gemini API key from Google AI Studio for Gemini-powered tasks (not needed for clear, single-app launches)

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

5. Add your Google AI Studio API key after `GEMINI_API_KEY=` for Gemini-powered tasks. Clear single-app launch requests can run locally without the key. Keep `.env` private; never paste the key into the website or commit `.env` to Git.
6. Optionally change `GEMINI_MODEL` to a model enabled for your project. The default is `gemini-3.8-flash`.
7. Start the server:

   ```powershell
   npm start
   ```

8. Open `http://127.0.0.1:3000` in your browser.

The first browser task launches a separate visible Chromium window. The app keeps that browser session alive until the Node server is stopped.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | Google Gemini API key (required for Gemini-powered tasks) |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Gemini model ID |
| `HOST` | `127.0.0.1` | Local server bind address |
| `PORT` | `3000` | Local server port |

## Example tasks

- `Open https://www.wikipedia.org and tell me what the homepage says.`
- `Open https://www.python.org and read the homepage.`
- `Open Calculator on Windows.`

## Troubleshooting

- **Missing API key:** confirm `.env` exists beside `server.js` and contains `GEMINI_API_KEY=...`.
- **Invalid key or permission error:** create/check the key in Google AI Studio and verify the project is enabled.
- **Quota/rate limit:** check the Gemini API usage and quota for your Google project.
- **Model not available:** set `GEMINI_MODEL` to a model available to your API project.
- **Browser does not launch:** run `npx playwright install chromium` again.
- **Port busy:** change `PORT=3000` in `.env`, for example to `3001`.

## Important production notes

Before exposing this beyond a single-user local prototype, add authentication, CSRF protection, per-user rate limiting, robust DNS/IP pinning and redirect validation, browser isolation, action approvals, cancellation, and persistent audit logging. Do not expose a general-purpose shell or unrestricted desktop session directly to model-generated code.
