# Shikayat Saathi

Shikayat Saathi is a voice-first fraud complaint assistant for Hindi, Hinglish, and English-speaking users. It helps a person describe a suspicious call or payment, identifies common warning signs, asks focused follow-up questions, shows the extracted complaint fields, and saves the complaint only after explicit confirmation.

This is a hackathon prototype. It is designed to be reproducible without an API key. The default assistant is local rule-based demo mode; an optional API key is reported by the status endpoint but is not required for the core flow.

## Problem

Fraud victims often have the evidence but struggle to complete a long complaint form, especially after an emotional phone or UPI scam. A voice-first guided flow reduces typing and makes the next action clear: preserve evidence, contact the bank, and call 1930 when money was lost.

## Features

- Browser microphone permission and Web Speech API speech-to-text.
- Hindi/Hinglish (`hi-IN`) and English (`en-IN`) speech selection where the browser supports it.
- Text fallback for unsupported browsers, network failures, or denied microphone access.
- Rule-based fraud detection for OTP, PIN, KYC, lottery, phishing, remote-access, authority, and payment scams.
- Conversational follow-up questions for incident time, caller number, OTP sharing, money loss, transaction ID, bank/app, evidence, name, and mobile number.
- Live extracted-field panel with confirmed/unconfirmed status.
- Editable review screen before registration.
- Local backend complaint registration at `POST /api/complaints`.
- Duplicate prevention by transaction ID, or description plus mobile number.
- Persistent complaint JSON storage through the Docker volume.
- API-key-free demo mode and sample conversation button.
- Local browser history and print/PDF report export.
- Explicit disclaimer: cybercrime.gov.in is opened as an external handoff; the app does not submit to that portal.

## Technology

- Frontend: HTML, CSS, vanilla JavaScript.
- Voice: browser `SpeechRecognition`/`webkitSpeechRecognition` and `SpeechSynthesis`.
- Backend: Node.js built-in `http`, `fs`, and `crypto` modules.
- Storage: JSON file in `data/` or the Docker `complaints-data` volume.
- Deployment: Docker Compose and Node 20 Alpine.
- Dependencies: none.

## Architecture

```text
Browser UI
  ├─ Web Speech API or typed fallback
  ├─ local rule engine + field extraction
  ├─ editable review + explicit confirmation
  └─ POST /api/complaints
         │
         └─ Node server → data/complaints.json
```

Key files: [app.js](./app.js), [server.js](./server.js), [index.html](./index.html), [style.css](./style.css), [tests/test.js](./tests/test.js), [tests/server.test.js](./tests/server.test.js), [docker-compose.yml](./docker-compose.yml), [pitch-deck.pdf](./pitch-deck.pdf), and [demo-script.md](./demo-script.md).

## Run with Docker

Requirements: Docker Desktop or Docker Engine with Compose.

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The application port is `3000`.

No `.env` file and no API key are required. Stop it with:

```bash
docker compose down
```

Complaint data is stored in the named `complaints-data` volume. To remove prototype data as well:

```bash
docker compose down -v
```

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm start
```

Then open [http://localhost:3000](http://localhost:3000).

Run unit tests with:

```bash
npm test
```

## Environment variables

Copy [.env.example](./.env.example) to `.env` only when you want to customize the local run.

| Variable | Default | Purpose |
|---|---:|---|
| `PORT` | `3000` | HTTP port |
| `DATA_DIR` | `./data` locally, `/app/data` in Docker | Complaint storage directory |
| `AI_API_KEY` | empty | Optional status-only configuration marker; never put secrets in frontend files |

## Demo mode

The home screen shows the current service mode. With no API key or unavailable backend, click **डेमो चलाएं** or use the manual text fallback. The demo still exercises fraud classification, follow-up questions, field synchronization, review, and local fallback behavior.

The current implementation does not call an external AI model. It must not be presented as an external LLM integration.

## API

### `GET /health`

Returns `{ "ok": true }` for Docker health checks.

### `GET /api/status`

Returns whether `AI_API_KEY` is present and whether the server reports `demo` or `configured` mode.

### `POST /api/complaints`

Accepts the confirmed report JSON. The backend requires `form.description` and `form.category`, rejects oversized/invalid JSON, stores at most the latest 100 complaints, and returns HTTP `409` for duplicates.

This endpoint is a prototype registration workflow, not an official government complaint submission API.

## Known limitations

- Browser speech recognition support and accuracy vary by browser, device, language, and network.
- Chrome may process recognition audio through its speech service; do not speak secrets such as OTPs or PINs.
- The local JSON store is not production-grade secure storage and has no user accounts or encryption.
- No external AI model is wired in yet. Extraction is deterministic and conservative.
- The cybercrime portal is an external link only. No automatic portal submission is claimed.
- The browser keeps the last local reports in `localStorage` for convenience.

## Submission checklist

- [x] API-key-free startup path
- [x] Docker Compose service on port 3000
- [x] Health endpoint
- [x] Manual fallback and demo mode
- [x] Review and explicit confirmation
- [x] Prototype backend persistence
- [x] Duplicate response handling
- [x] README, environment example, pitch source, and demo script
- [ ] Real microphone testing on the evaluator's Chrome/device
- [ ] Production security review and official portal integration

## Team Bol Bharat

Built for the Scaler × Wispr “India Runs on Voice” hackathon.
