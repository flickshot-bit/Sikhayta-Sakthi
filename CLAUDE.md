# Shikayat Saathi — project instructions

## Scope

This is a voice-first hackathon prototype for fraud complaint drafting. Keep the implementation small, honest, and reproducible. The app must work without an API key through browser speech, local rules, typed fallback, and demo mode.

## Runtime

- `docker compose up --build` must expose the app at `http://localhost:3000`.
- Node 20 Alpine serves the frontend and the local `/api/complaints` workflow.
- The `.env` file is optional. Never put secrets in frontend files.
- Complaint data is prototype JSON storage in the Docker volume.

## Product boundaries

- Preserve the user's original description.
- Never invent names, dates, amounts, phone numbers, transaction IDs, or bank details.
- Show extracted information and allow correction.
- Require explicit confirmation before registering a complaint.
- cybercrime.gov.in is an external handoff only; never claim automatic submission.
- Use fictional numbers in demos.

## Voice and fallback

- Use browser Web Speech API and SpeechSynthesis where supported.
- Support Hindi/Hinglish (`hi-IN`) and English (`en-IN`) selection.
- Handle denial, silence, network failure, unsupported browsers, and empty input.
- Always keep a typed fallback.

## Code style

- Vanilla HTML, CSS, and JavaScript only.
- No external CDN or unnecessary dependency.
- Reuse the existing rule engine and simple state flow.
- Add a focused regression test for new parsing, money, security, or persistence logic.
