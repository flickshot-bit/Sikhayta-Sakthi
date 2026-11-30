# Shikayat Saathi — pitch deck

## 1. Problem and solution

**Problem:** Fraud victims, especially older and first-time digital-payment users, may struggle to describe an incident and complete a long complaint form quickly.

**Solution:** A voice-first assistant that detects common scam signals, asks focused questions, keeps the original statement, shows extracted fields, and requires confirmation before registering a complaint draft.

## 2. Target users and market

**Initial users:** Hindi/Hinglish-speaking smartphone users, families helping older relatives, digital-payment support desks, colleges, and civic cyber-safety campaigns.

**Market framing:** India has hundreds of millions of internet and digital-payment users. The exact addressable market for this prototype is not independently measured here; the practical launch segment is Hindi-speaking users who need help documenting a fraud incident. Any market-size number should be replaced with a current cited government or industry source before a funding presentation.

## 3. Technology and dependencies

- Browser Web Speech API and Speech Synthesis for voice input/output.
- Vanilla HTML/CSS/JavaScript frontend.
- Node.js standard-library backend.
- JSON file persistence for the prototype.
- Optional future AI provider for extraction and adaptive questions.
- No required API key, paid service, framework, or third-party runtime dependency.

## 4. AI and voice cost assumptions

The submitted prototype has no external AI cost: it uses browser speech services and deterministic local rules. Future costs are estimates, not current spend: speech recognition, text-to-speech, and an LLM would be priced per minute/token by the selected provider. A production budget should be built from measured average complaint duration, language mix, retries, storage, and support volume.

## 5. Fallback strategy

If an AI provider or speech service is unavailable:

1. Keep the local rule-based scam check.
2. Offer typed complaint text and typed answers.
3. Keep extracted fields editable.
4. Save through the local backend when available.
5. Fall back to a device-local draft and print/PDF export when the backend is unavailable.

## 6. Initial launch strategy

Pilot with cyber-safety volunteers, banks' assisted-digital desks, NGOs, and community service centers. Measure completion rate, correction rate, time to a confirmed report, speech failure rate, and the percentage of users who reach the official 1930 or cybercrime.gov.in handoff.

## 7. Acquisition and growth

Start with Hindi safety campaigns and referral partnerships. Add regional languages only after measuring recognition quality and field-correction rates. Build trust with clear privacy language, visible confirmation, and a strict separation between a helper draft and an official government submission.

## Claims discipline

The prototype does not automatically submit to cybercrime.gov.in. Market figures and provider prices above are planning assumptions unless replaced with dated, linked sources for a final presentation.
