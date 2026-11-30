# Three-minute demo script

## 0:00–0:20 — Open

“This is Shikayat Saathi, a voice-first fraud complaint assistant. It is deliberately usable without an API key. The top banner shows whether the app is in demo mode.”

Show the home screen, the language selector, the microphone button, and the manual fallback.

## 0:20–0:50 — Start a complaint

Select Hindi/Hinglish and click the microphone. Say:

> “आज बैंक के नाम से कॉल आया। उन्होंने OTP माँगा और कहा कि KYC बंद हो जाएगी।”

If the browser microphone is unavailable, click **डेमो चलाएं** or use the text box. Explain that this is the supported fallback, not simulated external submission.

## 0:50–1:30 — Scam check and questions

Show the HIGH warning and red flags. Let the assistant ask:

- When did it happen?
- Which number called?
- Was OTP shared?
- Was money deducted?
- Which bank or payment app?
- What evidence is available?

Answer with a fictional demo case: “आज”, “98765 43210”, “हाँ”, “15000 रुपये”, “HDFC बैंक”, and “SMS और call log”.

## 1:30–2:05 — Live extraction

Point to the side panel. Explain that fields are marked as confirmed or still needing review. The original complaint description remains visible and is not replaced by extracted guesses.

## 2:05–2:35 — Review and correction

Enter a fictional name and mobile number. Change one field manually, such as the bank name or transaction ID. Explain that the report is not registered until the user confirms it.

## 2:35–2:55 — Confirm

Click **पुष्टि करके रिपोर्ट सेव करें**. Show the registered/local status and the final report. Explain that the prototype backend registers the confirmed JSON locally, while the government portal remains an external handoff.

## 2:55–3:00 — Close

“For a real incident, preserve the SMS and call evidence, contact the bank, and call 1930 quickly when money was lost. This prototype never claims that it submitted an official government complaint.”
