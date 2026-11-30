/*
 * Shikayat Saathi — voice-first scam checker and complaint report builder.
 * Team Bol Bharat · Scaler × Wispr "India Runs on Voice" hackathon.
 *
 * Voice in : browser Web Speech API (SpeechRecognition, hi-IN)
 * Voice out: browser SpeechSynthesis (hi-IN)
 * No API keys, no backend, no external libraries.
 */
"use strict";

/* =========================================================
 * 1. SCAM DETECTION RULES
 * Each rule has words in Hindi (Devanagari) and Hinglish/English,
 * because Chrome's hi-IN recognition can return either.
 * ========================================================= */
const RULES = [
  {
    id: "otp", weight: 4, critical: true,
    label: "OTP / 6 अंकों का कोड माँगा",
    why: "बैंक या कोई भी कंपनी कभी फ़ोन पर OTP नहीं माँगती।",
    words: ["otp", "ओटीपी", "ओ टी पी", "6 digit", "six digit", "6 अंक", "छह अंक", "छः अंक", "६ अंक",
      "6 अंकों", "छह अंकों", "6 डिजिट", "सिक्स डिजिट", "कोड बताओ", "कोड बताइए", "कोड बता", "verification code", "वेरिफिकेशन कोड"],
  },
  {
    id: "pin", weight: 4, critical: true,
    label: "UPI PIN / ATM PIN / पासवर्ड माँगा",
    why: "PIN या पासवर्ड सिर्फ़ आपको पता होना चाहिए, किसी को नहीं।",
    words: ["upi pin", "यूपीआई पिन", "पिन", "pin", "password", "पासवर्ड", "cvv", "सीवीवी", "atm pin", "एटीएम पिन"],
  },
  {
    id: "remote", weight: 4, critical: true,
    label: "ऐप डाउनलोड / स्क्रीन शेयर / QR स्कैन करवाया",
    why: "AnyDesk जैसे ऐप या QR स्कैन से ठग आपके खाते तक पहुँच जाते हैं।",
    words: ["anydesk", "एनीडेस्क", "teamviewer", "टीमव्यूअर", "screen share", "स्क्रीन शेयर", "apk", "qr", "क्यूआर",
      "स्कैन", "scan", "ऐप डाउनलोड", "app download", "ऐप इंस्टॉल"],
  },
  {
    id: "authority", weight: 4, critical: true,
    label: "पुलिस / CBI / कस्टम्स बनकर डराया",
    why: "असली पुलिस या CBI कभी वीडियो कॉल पर 'डिजिटल अरेस्ट' नहीं करती और पैसे नहीं माँगती।",
    words: ["पुलिस", "police", "cbi", "सीबीआई", "गिरफ्तार", "गिरफ़्तार", "arrest", "डिजिटल अरेस्ट", "digital arrest",
      "कस्टम", "customs", "कोर्ट", "court", "पार्सल", "parcel", "ड्रग्स", "drugs", "नारकोटिक्स"],
  },
  {
    id: "lottery", weight: 3,
    label: "लॉटरी / इनाम का लालच",
    why: "जिस लॉटरी का आपने टिकट ही नहीं लिया, वो लग नहीं सकती।",
    words: ["lottery", "लॉटरी", "लाटरी", "लोटरी", "इनाम", "ईनाम", "inaam", "prize", "प्राइज", "प्राइज़", "kbc", "केबीसी",
      "लकी ड्रा", "lucky draw", "गिफ्ट", "गिफ़्ट", "gift", "कैशबैक", "cashback", "जीत गए", "जीता है"],
  },
  {
    id: "kyc", weight: 3,
    label: "KYC अपडेट / खाता या सिम बंद होने की धमकी",
    why: "बैंक KYC के लिए फ़ोन पर जानकारी नहीं माँगता, ब्रांच या ऐप में होता है।",
    words: ["kyc", "केवाईसी", "के वाई सी", "अकाउंट बंद", "खाता बंद", "account band", "account block", "ब्लॉक",
      "block", "बंद हो जाएगा", "बंद हो जायेगा", "सिम बंद", "पैन कार्ड", "pan card", "आधार अपडेट"],
  },
  {
    id: "link", weight: 3,
    label: "किसी लिंक पर क्लिक करने को कहा",
    why: "अनजान लिंक नकली वेबसाइट पर ले जाकर आपकी जानकारी चुरा सकते हैं।",
    words: ["link", "लिंक", "click", "क्लिक", "वेबसाइट", "website"],
  },
  {
    id: "money", weight: 3,
    label: "पैसे भेजने / फ़ीस भरने को कहा",
    why: "इनाम या मदद के बदले पहले पैसे माँगना धोखाधड़ी का पक्का संकेत है।",
    words: ["पैसे भेजो", "पैसे भेजिए", "पैसे भेजने", "फीस", "फ़ीस", "fee", "चार्ज", "charge", "टैक्स", "tax",
      "प्रोसेसिंग", "processing", "एडवांस", "advance", "ट्रांसफर करो", "transfer"],
  },
  {
    id: "offer", weight: 2,
    label: "रिफंड / बिजली बिल / नौकरी / निवेश का झांसा",
    why: "आसान कमाई या बिजली कटने की धमकी — दोनों आम ठगी के तरीके हैं।",
    words: ["refund", "रिफंड", "बिजली बिल", "बिजली का बिल", "electricity", "कनेक्शन कट", "part time", "पार्ट टाइम",
      "टास्क", "task", "निवेश", "investment", "पैसे डबल", "डबल", "double", "work from home"],
  },
  {
    id: "urgency", weight: 1,
    label: "जल्दी करने का दबाव",
    why: "ठग सोचने का समय नहीं देते, ताकि आप घबरा कर गलती करें।",
    words: ["तुरंत", "turant", "जल्दी", "jaldi", "आज ही", "24 घंटे", "urgent", "वरना", "warna", "नहीं तो"],
  },
  {
    id: "bank", weight: 1,
    label: "बैंक या कंपनी के नाम पर संपर्क",
    why: "ठग अक्सर बैंक या कस्टमर केयर बनकर बात करते हैं।",
    words: ["bank", "बैंक", "sbi", "एसबीआई", "customer care", "कस्टमर केयर", "मैनेजर", "manager", "paytm", "पेटीएम",
      "phonepe", "फोनपे", "gpay", "गूगल पे"],
  },
];

// Words that suggest a normal, genuine message (only used when no red flags matched)
const SAFE_WORDS = ["salary", "सैलरी", "वेतन", "credited", "क्रेडिट", "जमा हो", "जमा हुई", "जमा हुए", "डिलीवर", "delivered"];

// Scam type in priority order (first match wins)
const SCAM_TYPES = [
  { ids: ["authority"], name: "डिजिटल अरेस्ट / सरकारी अधिकारी बनकर धोखा" },
  { ids: ["lottery"], name: "लॉटरी / इनाम फ्रॉड" },
  { ids: ["remote"], name: "रिमोट ऐप / QR कोड फ्रॉड" },
  { ids: ["kyc"], name: "KYC / बैंक खाता फ्रॉड" },
  { ids: ["offer"], name: "रिफंड / नौकरी / निवेश फ्रॉड" },
  { ids: ["otp", "pin"], name: "OTP / UPI फ्रॉड" },
  { ids: ["link"], name: "फ़िशिंग लिंक फ्रॉड" },
  { ids: ["money"], name: "पैसे ऐंठने की कोशिश" },
];

/* =========================================================
 * 2. TEXT HELPERS (pure functions — also unit-testable in Node)
 * ========================================================= */
const DEVANAGARI_DIGITS = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d])
    .replace(/\s+/g, " ")
    .trim();
}

// ASCII words are matched as whole words; Devanagari words by substring.
function containsWord(text, word) {
  if (/^[\x00-\x7F]+$/.test(word)) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z0-9])" + escaped + "($|[^a-z0-9])").test(text);
  }
  return text.includes(word);
}

function analyzeText(rawText) {
  const text = normalize(rawText);
  const flags = [];
  let score = 0;
  let critical = false;

  for (const rule of RULES) {
    const hit = rule.words.find((w) => containsWord(text, w));
    if (hit) {
      flags.push({ id: rule.id, label: rule.label, why: rule.why, matched: hit, weight: rule.weight });
      score += rule.weight;
      if (rule.critical) critical = true;
    }
  }

  let risk = "LOW";
  if (critical || score >= 5) risk = "HIGH";
  else if (score >= 2) risk = "MEDIUM";

  const flagIds = flags.map((f) => f.id);
  const typeMatch = SCAM_TYPES.find((t) => t.ids.some((id) => flagIds.includes(id)));
  let scamType = typeMatch ? typeMatch.name : (flags.length ? "संदिग्ध कॉल / मैसेज" : "सामान्य संदेश");

  // Genuine-looking message: only weak flags (like "bank") plus a safe word such as "salary credited"
  const strongFlags = flags.filter((f) => f.weight >= 2);
  const looksSafe = risk === "LOW" && strongFlags.length === 0 && SAFE_WORDS.some((w) => containsWord(text, w));
  if (looksSafe) {
    scamType = "सामान्य / असली संदेश लग रहा है";
    return { risk, score, flags: [], scamType, looksSafe };
  }
  if (risk === "LOW" && flags.length) scamType = "हल्का संदिग्ध — सावधान रहें";

  return { risk, score, flags, scamType, looksSafe };
}

const NUMBER_WORDS = {
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "छः": 6, "सात": 7, "आठ": 8,
  "नौ": 9, "दस": 10, "बीस": 20, "पच्चीस": 25, "तीस": 30, "चालीस": 40, "पचास": 50, "सौ": 100,
  "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "ten": 10, "fifty": 50, "hundred": 100,
};
const MULTIPLIERS = { "हजार": 1000, "हज़ार": 1000, "hazar": 1000, "hajar": 1000, "thousand": 1000, "लाख": 100000, "lakh": 100000, "lac": 100000 };

function parseYesNo(rawText) {
  const t = normalize(rawText);
  // Check "no" first: "नहीं बताया" contains "बताया"
  if (/(नहीं|नही|नहि|नाह|मना|\bnahi\b|\bnahin\b|\bnai\b|\bno\b|\bnope\b)/.test(t)) return false;
  // Note: JS \b does not work with Devanagari, so Hindi words use plain/space matching
  if (/(हाँ|हां|(^|\s)हा($|\s)|हम्म|जी हां|\bhaan\b|\bhan\b|\bha\b|\byes\b|बता दिया|दे दिया|बताया|बताई|दिया|गलती से)/.test(t)) return true;
  return null;
}

// Returns amount in rupees: 0 = no money lost, -1 = lost but amount unknown, null = unclear
function parseAmount(rawText) {
  const t = normalize(rawText).replace(/,/g, "");
  if (/(नहीं|नही|\bnahi\b|\bno\b|कुछ नहीं|एक भी)/.test(t) && /(कट|पैसे|money|amount|रुपये|रुपए|rupee)/.test(t)) return 0;

  let base = null;
  const digitMatch = t.match(/\d+(\.\d+)?/);
  if (digitMatch) base = parseFloat(digitMatch[0]);
  if (base === null) {
    for (const [word, val] of Object.entries(NUMBER_WORDS)) {
      if (t.split(" ").includes(word)) { base = val; break; }
    }
  }
  let multiplier = 1;
  for (const [word, val] of Object.entries(MULTIPLIERS)) {
    if (t.includes(word)) { multiplier = val; break; }
  }
  if (base === null && multiplier > 1) base = 1;
  if (base !== null) return Math.round(base * multiplier);

  if (parseYesNo(t) === true || /(कटे|कट गए|कट गये|गए|गये)/.test(t)) return -1;
  return null;
}

function extractPhone(rawText) {
  const candidates = normalize(rawText).match(/(?:\+91[\s-]?)?(?:\d[\s-]?){5,12}/g) || [];
  const digits = candidates.map((candidate) => candidate.replace(/\D/g, ""))
    .map((value) => value.length > 10 && value.startsWith("91") ? value.slice(-10) : value)
    .find((value) => value.length === 10 || (value.length >= 5 && candidates.length === 1));
  return digits || null;
}

function formatRupees(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

function makeReportId(date) {
  const d = date || new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SS-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${rand}`;
}

/* =========================================================
 * 3. VOICE QUESTIONS (asked one by one after the scam check)
 * ========================================================= */
const QUESTIONS = [
  { key: "when", label: "कब आया", ask: "यह कॉल या मैसेज कब आया था?" },
  {
    key: "number", label: "किस नंबर से", ask: "किस नंबर से कॉल या मैसेज आया था? नंबर बोलिए।",
    parse: (t) => { const value = extractPhone(t); return value && value.length === 10 ? value : null; }, mustParse: true,
  },
  {
    key: "shared", label: "OTP / PIN बताया?", ask: "क्या आपने उन्हें OTP, PIN या कोई और जानकारी बता दी? हाँ या नहीं बोलिए।",
    parse: parseYesNo, mustParse: true,
  },
  {
    key: "lost", label: "पैसे कटे", ask: "क्या आपके खाते से पैसे कटे? अगर हाँ, तो कितने रुपये?",
    parse: parseAmount,
  },
  {
    key: "txn", label: "ट्रांजैक्शन ID / बैंक मैसेज", ask: "अगर कोई ट्रांजैक्शन आईडी या बैंक का मैसेज है, तो बोलिए। नहीं है तो 'नहीं' बोलिए।",
    skipIf: (a) => !(a.lost && a.lost.value !== 0 && a.lost.value !== null),
  },
  { key: "bank", label: "बैंक / भुगतान ऐप", ask: "कौन सा बैंक या भुगतान ऐप इस्तेमाल हुआ था? पता न हो तो 'नहीं पता' बोलिए।" },
  { key: "evidence", label: "उपलब्ध सबूत", ask: "क्या आपके पास SMS, कॉल लॉग या स्क्रीनशॉट है? जो उपलब्ध हो बताइए।" },
  { key: "name", label: "शिकायतकर्ता का नाम", ask: "रिपोर्ट के लिए अपना पूरा नाम बताइए।" },
  { key: "mobile", label: "आपका मोबाइल नंबर", ask: "आपसे संपर्क करने के लिए अपना 10 अंकों का मोबाइल नंबर बताइए।", parse: (t) => { const value = extractPhone(t); return value && value.length === 10 ? value : null; }, mustParse: true },
];

const FORM_FIELDS = [
  ["name", "पूरा नाम"], ["phone", "आपका मोबाइल नंबर"], ["category", "फ्रॉड की श्रेणी"],
  ["when", "घटना की तारीख / समय"], ["description", "घटना का विवरण"], ["amount", "लेन-देन की राशि"],
  ["transactionId", "ट्रांजैक्शन ID"], ["bank", "बैंक का नाम"], ["upiId", "UPI ID"],
  ["suspectPhone", "संदिग्ध नंबर"], ["paymentMethod", "भुगतान का तरीका"], ["evidence", "उपलब्ध सबूत"],
];

/* =========================================================
 * Node export for unit tests (ignored in the browser)
 * ========================================================= */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { analyzeText, parseYesNo, parseAmount, extractPhone, normalize, makeReportId, QUESTIONS };
}

/* =========================================================
 * 4. BROWSER APP
 * ========================================================= */
if (typeof document !== "undefined") {
  const $ = (sel) => document.querySelector(sel);
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const hasSTT = Boolean(SpeechRec);
  const hasTTS = "speechSynthesis" in window;
  const STORAGE_KEY = "shikayat_saathi_reports";

  const state = {
    statement: "",
    analysis: null,
    answers: {},
    qIndex: 0,
    retried: {},
    report: null,
    muted: false,
    rec: null,
    listenId: 0,
    flow: 0, // increases on reset, so old async steps stop
    language: "hi-IN",
    form: {},
    reviewMode: false,
    nextTimer: null,
  };

  const ERROR_TEXT = {
    "not-allowed": "माइक की अनुमति नहीं मिली। ब्राउज़र में माइक Allow करें, या नीचे लिखें।",
    "service-not-allowed": "माइक की अनुमति नहीं मिली। ब्राउज़र में माइक Allow करें।",
    "no-speech": "कुछ सुनाई नहीं दिया। माइक दबाकर फिर से बोलिए।",
    "audio-capture": "माइक नहीं मिला। माइक जोड़ें या नीचे लिखें।",
    "network": "बोली पहचानने के लिए इंटरनेट चाहिए। नीचे लिखकर भी जवाब दे सकते हैं।",
    "unsupported": "इस ब्राउज़र में बोलकर इनपुट नहीं चलता। कृपया Google Chrome खोलें, या नीचे लिखें।",
  };

  /* ---------- Screens ---------- */
  function showScreen(name) {
    for (const id of ["home", "check", "chat", "report"]) {
      $("#screen-" + id).classList.toggle("hidden", id !== name);
    }
    window.scrollTo(0, 0);
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function emptyForm() {
    return Object.fromEntries(FORM_FIELDS.map(([key]) => [key, { value: "", confirmed: false }]));
  }

  function setField(key, value, confirmed = false) {
    if (!state.form[key] || value === undefined || value === null) return;
    const clean = String(value).trim();
    if (!clean) return;
    state.form[key] = { value: clean, confirmed: confirmed || state.form[key].confirmed };
    renderLiveFields();
  }

  function fieldValue(key) { return state.form[key] ? state.form[key].value : ""; }

  function renderLiveFields() {
    const box = $("#live-fields");
    if (!box) return;
    box.innerHTML = FORM_FIELDS.map(([key, label]) => {
      const field = state.form[key] || { value: "", confirmed: false };
      const stateText = field.value ? (field.confirmed ? "पुष्ट" : "जाँच बाकी") : "खाली";
      return `<dl class="live-field ${field.value && !field.confirmed ? "unconfirmed" : ""}"><dt>${esc(label)} <small>${stateText}</small></dt><dd>${esc(field.value || "अभी उपलब्ध नहीं")}</dd></dl>`;
    }).join("");
    const complete = FORM_FIELDS.filter(([key]) => state.form[key]?.value).length;
    $("#form-status").textContent = `${complete}/${FORM_FIELDS.length} जानकारी मिली`;
  }

  function extractInitialFields(text) {
    setField("description", text, true);
    const phone = extractPhone(text);
    if (phone && phone.length === 10) setField("suspectPhone", phone);
    const bank = text.match(/\b(sbi|hdfc|icici|axis|paytm|phonepe|gpay|google pay)\b/i);
    if (bank) setField("bank", bank[1].toUpperCase());
  }

  async function loadServiceStatus() {
    if (window.location.protocol === "file:") {
      $("#service-status").textContent = "डेमो मोड · स्थानीय सर्वर उपलब्ध नहीं है";
      return;
    }
    try {
      const response = await fetch("/api/status");
      if (!response.ok) throw new Error("status-failed");
      const status = await response.json();
      $("#service-status").textContent = status.aiConfigured ? "AI service configured" : "डेमो मोड · AI service configured नहीं है";
    } catch (error) {
      $("#service-status").textContent = "डेमो मोड · स्थानीय सर्वर उपलब्ध नहीं है";
    }
  }

  function runDemo() {
    const sample = "आज बैंक से कॉल आया, बोला 1 लाख की लॉटरी लगी है, लेने के लिए OTP बताओ";
    $("#home-text").value = sample;
    $(".type-fallback").open = true;
    $("#btn-home-text").click();
  }

  async function registerComplaint(report) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
        signal: controller.signal,
      });
      const body = await response.json();
      if (response.status === 409) return { duplicate: true, complaint: body.complaint };
      if (!response.ok) return { error: body.error || "registration failed" };
      return { complaint: body.complaint };
    } catch (error) {
      return { error: "local server unavailable" };
    } finally {
      clearTimeout(timeout);
    }
  }

  /* ---------- Text to speech ---------- */
  let hindiVoice = null;
  function loadVoices() {
    if (!hasTTS) return;
    const voices = speechSynthesis.getVoices();
    hindiVoice = voices.find((v) => v.lang === state.language) || voices.find((v) => v.lang && v.lang.startsWith(state.language.slice(0, 2))) || null;
  }
  if (hasTTS) {
    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
  }

  function speak(text) {
    return new Promise((resolve) => {
      if (!hasTTS || state.muted) return resolve();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = state.language;
      if (hindiVoice) u.voice = hindiVoice;
      u.rate = 0.95;
      let finished = false;
      const done = () => { if (!finished) { finished = true; resolve(); } };
      u.onend = done;
      u.onerror = done;
      // Safety net: some browsers never fire onend
      setTimeout(done, Math.max(4000, text.length * 110));
      speechSynthesis.speak(u);
    });
  }

  /* ---------- Speech to text ---------- */
  function setListening(on, btn) {
    document.querySelectorAll(".mic-btn").forEach((b) => b.classList.remove("listening"));
    if (on && btn) btn.classList.add("listening");
  }

  function stopListening() {
    if (state.rec) {
      const rec = state.rec;
      state.rec = null;
      setListening(false);
      try { rec.stop(); } catch (e) { /* already stopped */ }
    }
  }

  async function requestMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch (e) {
      throw new Error(e.name === "NotAllowedError" ? "not-allowed" : "audio-capture");
    }
  }

  /**
   * Listen once and resolve with the final transcript.
   * continuous=true keeps listening through short pauses until silenceMs of quiet.
   */
  function listen({ button, onInterim, continuous = false, silenceMs = 3000 } = {}) {
    return new Promise((resolve, reject) => {
      if (!hasSTT) return reject(new Error("unsupported"));
      stopListening();
      if (hasTTS) speechSynthesis.cancel();

      const rec = new SpeechRec();
      const listenId = ++state.listenId;
      rec.lang = "hi-IN";
      rec.interimResults = true;
      rec.continuous = continuous;
      rec.maxAlternatives = 1;

      let finalText = "";
      const finalIndexes = new Set();
      let errorCode = null;
      let silenceTimer = null;
      const resetSilence = () => {
        if (!continuous) return;
        clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => rec.stop(), silenceMs);
      };

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal && !finalIndexes.has(i)) {
            finalIndexes.add(i);
            finalText += " " + r[0].transcript;
          }
          else interim += r[0].transcript;
        }
        if (onInterim) onInterim((finalText + " " + interim).trim());
        resetSilence();
      };
      rec.onerror = (event) => { errorCode = event.error; };
      rec.onend = () => {
        clearTimeout(silenceTimer);
        if (state.rec === rec && state.listenId === listenId) {
          state.rec = null;
          setListening(false);
        }
        const text = finalText.trim();
        if (text) resolve(text);
        else reject(new Error(errorCode || "no-speech"));
      };

      state.rec = rec;
      setListening(true, button);
      try {
        rec.start();
        resetSilence();
      } catch (e) {
        state.rec = null;
        setListening(false);
        reject(new Error("audio-capture"));
      }
    });
  }

  function errorMessage(err) {
    return ERROR_TEXT[err && err.message] || "कुछ गड़बड़ हुई। फिर से कोशिश करें।";
  }

  /* ---------- Step 1: capture the user's statement ---------- */
  async function startStatement() {
    const flow = ++state.flow;
    showScreen("check");
    $("#result").classList.add("hidden");
    $("#live-transcript").textContent = "...";
    $("#check-status").textContent = "🎙️ सुन रहा हूँ... बोलिए कि क्या हुआ। बोलकर रुक जाइए।";
    $("#btn-stop").classList.remove("hidden");
    try {
      await speak(state.language === "en-IN"
        ? "Hello. I will help you prepare a fraud complaint. Please tell me what happened."
        : "नमस्ते। मैं आपकी धोखाधड़ी की रिपोर्ट तैयार करने में मदद करूँगा। बताइए क्या हुआ।");
      if (flow !== state.flow) return;
      await requestMic();
      const text = await listen({
        button: $("#btn-start"),
        continuous: true,
        silenceMs: 3500,
        onInterim: (t) => { $("#live-transcript").textContent = t; },
      });
      if (flow !== state.flow) return;
      $("#btn-stop").classList.add("hidden");
      runCheck(text, flow);
    } catch (err) {
      if (flow !== state.flow) return;
      $("#btn-stop").classList.add("hidden");
      $("#check-status").textContent = errorMessage(err);
      speak("कुछ सुनाई नहीं दिया, दोबारा बोलें बटन दबाइए।");
    }
  }

  /* ---------- Step 2: scam check + spoken warning ---------- */
  async function runCheck(text, flow) {
    state.statement = text;
    state.analysis = analyzeText(text);
    extractInitialFields(text);
    setField("category", state.analysis.scamType, true);
    const a = state.analysis;

    $("#live-transcript").textContent = text;
    $("#check-status").textContent = "";
    const riskText = { HIGH: "🔴 खतरा ज़्यादा — यह धोखा लग रहा है", MEDIUM: "🟠 सावधान — संदिग्ध लग रहा है", LOW: "🟢 कम खतरा" }[a.risk];
    const badge = $("#risk-badge");
    badge.className = "risk-badge risk-" + a.risk;
    badge.textContent = riskText;
    $("#result").className = "card result risk-border-" + a.risk;
    $("#scam-type").textContent = "प्रकार: " + a.scamType;

    const advice = {
      HIGH: "रुकिए! किसी को OTP, PIN या पैसे मत दीजिए। कॉल काट दीजिए। आइए आपकी शिकायत रिपोर्ट बनाते हैं।",
      MEDIUM: "इसमें कुछ बातें संदिग्ध हैं। कोई जानकारी या पैसे देने से पहले बैंक के असली नंबर पर पुष्टि करें।",
      LOW: a.looksSafe
        ? "यह सामान्य संदेश लग रहा है। फिर भी कोई OTP या PIN किसी को न बताएं।"
        : "इसमें कोई साफ़ खतरा नहीं दिखा। फिर भी कोई OTP या PIN किसी को न बताएं।",
    }[a.risk];
    $("#risk-advice").textContent = advice;

    const flagsEl = $("#flags");
    flagsEl.innerHTML = a.flags.map((f) => `<li>🚩 ${esc(f.label)}<small>${esc(f.why)}</small></li>`).join("");
    $("#flags-wrap").classList.toggle("hidden", a.flags.length === 0);
    $("#btn-report").textContent = a.risk === "LOW" ? "📝 समीक्षा खोलें" : "📝 समीक्षा खोलें";
    $("#result").classList.remove("hidden");

    if (a.risk === "HIGH") {
      await speak("रुकिए! यह धोखाधड़ी लग रही है। " + a.scamType + "। अपना OTP या PIN किसी को मत बताइए।");
    } else if (a.risk === "MEDIUM") {
      await speak("सावधान! इसमें कुछ बातें संदिग्ध हैं। कोई जानकारी देने से पहले पुष्टि करें।");
    } else {
      await speak(a.looksSafe ? "यह सामान्य संदेश लग रहा है। फिर भी OTP किसी को न बताएं।" : "इसमें कोई बड़ा खतरा नहीं दिखा।");
      return; // LOW risk: user decides whether to make a report
    }

    // HIGH / MEDIUM: continue to the voice questions automatically
    if (flow !== state.flow) return;
    $("#auto-next").textContent = "रिपोर्ट के लिए कुछ सवाल पूछ रहा हूँ...";
    clearTimeout(state.nextTimer);
    state.nextTimer = setTimeout(() => {
      if (flow === state.flow && !$("#screen-check").classList.contains("hidden")) startQuestions();
    }, 1200);
  }

  /* ---------- Step 3: voice Q&A ---------- */
  function addBubble(text, who) {
    const div = document.createElement("div");
    div.className = "bubble " + who;
    div.textContent = text;
    $("#chat").appendChild(div);
    div.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  function visibleQuestions() {
    return QUESTIONS.filter((q) => !(q.skipIf && q.skipIf(state.answers)));
  }

  function updateProgress() {
    const total = visibleQuestions().length;
    const done = Object.keys(state.answers).length;
    $("#progress-bar").style.width = Math.min(100, Math.round((done / total) * 100)) + "%";
  }

  function currentQuestion() {
    while (state.qIndex < QUESTIONS.length) {
      const q = QUESTIONS[state.qIndex];
      if (q.skipIf && q.skipIf(state.answers)) { state.qIndex++; continue; }
      return q;
    }
    return null;
  }

  async function startQuestions() {
    clearTimeout(state.nextTimer);
    const flow = ++state.flow;
    state.answers = {};
    state.qIndex = 0;
    state.retried = {};
    renderLiveFields();
    $("#chat").innerHTML = "";
    $("#auto-next").textContent = "";
    showScreen("chat");
    updateProgress();
    addBubble("मैं कुछ छोटे सवाल पूछूँगा। हर सवाल के बाद बोलकर जवाब दीजिए।", "info");
    await speak("मैं आपसे कुछ छोटे सवाल पूछूँगा।");
    if (flow === state.flow) askCurrent(flow);
  }

  async function askCurrent(flow, isRetry) {
    const q = currentQuestion();
    if (!q) return finishQuestions();
    if (!isRetry) addBubble(q.ask, "bot");
    $("#chat-status").textContent = "🔊 सवाल सुनिए...";
    await speak(q.ask);
    if (flow !== state.flow) return;
    listenForAnswer(flow);
  }

  async function listenForAnswer(flow) {
    if (!hasSTT) {
      $("#chat-status").textContent = ERROR_TEXT.unsupported;
      return;
    }
    $("#chat-status").textContent = "🎙️ सुन रहा हूँ... जवाब बोलिए";
    try {
      await requestMic();
      const text = await listen({
        button: $("#btn-answer"),
        onInterim: (t) => { $("#chat-status").textContent = "🎙️ " + t; },
      });
      if (flow !== state.flow) return;
      handleAnswer(text, flow);
    } catch (err) {
      if (flow !== state.flow) return;
      $("#chat-status").textContent = errorMessage(err) + " (माइक दबाएं, लिखें, या छोड़ें)";
    }
  }

  async function handleAnswer(text, flow) {
    const q = currentQuestion();
    if (!q) return;
    addBubble(text, "user");
    const value = q.parse ? q.parse(text) : text;

    if (q.mustParse && value === null && !state.retried[q.key]) {
      state.retried[q.key] = true;
      const again = "माफ़ कीजिए, समझ नहीं आया। कृपया सिर्फ़ हाँ या नहीं बोलिए।";
      addBubble(again, "bot");
      await speak(again);
      if (flow === state.flow) listenForAnswer(flow);
      return;
    }

    state.answers[q.key] = { text, value };
    if (q.key === "when") setField("when", text, true);
    if (q.key === "number" && value) setField("suspectPhone", value, true);
    if (q.key === "shared" && value !== null) setField("evidence", `OTP/PIN साझा किया: ${value ? "हाँ" : "नहीं"}`, true);
    if (q.key === "lost" && value !== null) setField("amount", value < 0 ? "राशि नहीं बताई" : formatRupees(value), true);
    if (q.key === "txn") setField("transactionId", text, true);
    if (q.key === "bank") {
      setField("bank", text, true);
      if (/(upi|phonepe|paytm|gpay|google pay)/i.test(text)) setField("paymentMethod", text, true);
    }
    if (q.key === "evidence") setField("evidence", text, true);
    if (q.key === "name") setField("name", text, true);
    if (q.key === "mobile" && value && value.length === 10) setField("phone", value, true);
    state.qIndex++;
    updateProgress();

    // Immediate safety tip if money was lost
    if (q.key === "lost" && value !== 0 && value !== null) {
      const tip = "ज़रूरी: तुरंत 1930 पर कॉल करें। जितनी जल्दी शिकायत होगी, पैसे वापस मिलने की संभावना उतनी ज़्यादा होगी।";
      addBubble("⚠️ " + tip, "info");
      await speak(tip);
    }
    if (flow === state.flow) askCurrent(flow);
  }

  function skipQuestion() {
    const q = currentQuestion();
    if (!q) return;
    stopListening();
    state.flow++;
    const flow = state.flow;
    state.answers[q.key] = { text: "(नहीं बताया)", value: null };
    addBubble("(छोड़ दिया)", "user");
    state.qIndex++;
    updateProgress();
    askCurrent(flow);
  }

  function sendTyped() {
    const input = $("#chat-text");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    stopListening();
    state.flow++;
    handleAnswer(text, state.flow);
  }

  /* ---------- Step 4: build, save and show the report ---------- */
  function renderReviewForm() {
    $("#review-form").innerHTML = FORM_FIELDS.map(([key, label]) => {
      const value = fieldValue(key);
      const control = key === "description" || key === "evidence"
        ? `<textarea data-field="${key}">${esc(value)}</textarea>`
        : `<input data-field="${key}" type="text" value="${esc(value)}" />`;
      return `<div class="review-field ${key === "description" || key === "evidence" ? "full" : ""}"><label for="review-${key}">${esc(label)}</label>${control}</div>`;
    }).join("");
    $("#review-form").querySelectorAll("[data-field]").forEach((input) => {
      input.id = "review-" + input.dataset.field;
      input.addEventListener("input", () => {
        if (state.form[input.dataset.field]) state.form[input.dataset.field].value = input.value;
      });
    });
  }

  function finishQuestions() {
    $("#chat-status").textContent = "";
    state.reviewMode = true;
    renderReviewForm();
    $("#review-card").classList.remove("hidden");
    $("#report").classList.add("hidden");
    showScreen("report");
    speak("आपकी रिपोर्ट की जानकारी जाँच लें। सही होने पर पुष्टि करें।");
  }

  async function confirmReport() {
    if (!fieldValue("description") || !fieldValue("category")) {
      $("#review-card .helper").textContent = "घटना का विवरण और फ्रॉड की श्रेणी जरूरी है। कृपया इन्हें भरें।";
      return;
    }
    const now = new Date();
    const report = {
      id: makeReportId(now),
      createdAt: now.toISOString(),
      statement: state.statement,
      analysis: state.analysis || analyzeText(state.statement),
      answers: state.answers,
      form: Object.fromEntries(FORM_FIELDS.map(([key]) => [key, fieldValue(key)])),
    };
    const button = $("#btn-confirm-report");
    button.disabled = true;
    const registration = await registerComplaint(report);
    if (registration.complaint) {
      report.id = registration.complaint.id;
      report.submissionStatus = registration.duplicate ? "duplicate" : "registered";
    } else {
      report.submissionStatus = "local";
    }
    state.report = report;
    saveReport(report);
    renderReport(report);
    $("#review-card").classList.add("hidden");
    $("#report").classList.remove("hidden");
    button.disabled = false;
    const lost = report.answers.lost && report.answers.lost.value;
    speak(lost && lost !== 0
      ? "आपकी रिपोर्ट सेव हो गई है। इसे डाउनलोड करें और तुरंत 1930 पर कॉल करें।"
      : "आपकी रिपोर्ट सेव हो गई है। इसे डाउनलोड कर सकते हैं।");
  }

  function answerText(report, key) {
    const a = report.answers[key];
    if (!a) return "—";
    if (key === "shared") return a.value === true ? "हाँ" : a.value === false ? "नहीं" : esc(a.text);
    if (key === "lost") {
      if (a.value === 0) return "नहीं";
      if (a.value === -1) return "हाँ (राशि नहीं बताई)";
      if (typeof a.value === "number") return formatRupees(a.value);
      return esc(a.text);
    }
    if (key === "number" && a.value) return esc(a.value) + ` <small>(बोला: "${esc(a.text)}")</small>`;
    return esc(a.text);
  }

  function renderReport(r) {
    const a = r.analysis;
    const date = new Date(r.createdAt);
    const lost = r.answers.lost ? r.answers.lost.value : null;
    const moneyLost = lost !== null && lost !== undefined && lost !== 0;
    const riskName = { HIGH: "ज़्यादा (HIGH)", MEDIUM: "मध्यम (MEDIUM)", LOW: "कम (LOW)" }[a.risk];
    $("#submission-status").textContent = r.submissionStatus === "registered"
      ? "✓ शिकायत स्थानीय backend में registered है।"
      : r.submissionStatus === "duplicate"
        ? "✓ यह complaint पहले से registered थी; duplicate नहीं बनाया गया।"
        : "डेमो/local mode: backend उपलब्ध नहीं था, रिपोर्ट केवल इस device पर सेव है।";

    const form = r.form || {};
    const rows = FORM_FIELDS.map(([key, label]) => `<tr><th>${esc(label)}</th><td>${esc(form[key] || "अभी उपलब्ध नहीं")}</td></tr>`).join("");
    const flags = a.flags.length
      ? `<ul>${a.flags.map((f) => `<li><b>${esc(f.label)}</b> — ${esc(f.why)}</li>`).join("")}</ul>`
      : "<p>कोई साफ़ खतरे का संकेत नहीं मिला।</p>";

    const steps = [];
    if (moneyLost) steps.push("<b>तुरंत 1930 (राष्ट्रीय साइबर क्राइम हेल्पलाइन) पर कॉल करें</b> — जल्दी शिकायत से पैसे रुकने की संभावना बढ़ती है।");
    steps.push("<b>cybercrime.gov.in</b> पर ऑनलाइन शिकायत दर्ज करें और यह रिपोर्ट साथ रखें।");
    if (moneyLost || r.answers.shared?.value === true) steps.push("अपने बैंक को तुरंत बताएं — कार्ड / UPI / नेट बैंकिंग ब्लॉक करवाएं और PIN बदलें।");
    steps.push("कॉल लॉग, SMS, ट्रांजैक्शन मैसेज और स्क्रीनशॉट सँभालकर रखें — इन्हें डिलीट न करें।");
    steps.push("धोखाधड़ी वाले नंबर की शिकायत संचार साथी पोर्टल (sancharsaathi.gov.in) के 'चक्षु' पर करें।");
    steps.push("आगे से किसी को भी OTP, PIN, CVV या पासवर्ड न बताएं।");

    $("#report").innerHTML = `
      <h2>🛡️ साइबर धोखाधड़ी शिकायत रिपोर्ट</h2>
      <p class="meta">रिपोर्ट ID: <b>${esc(r.id)}</b> · ${esc(date.toLocaleString("hi-IN"))} · शिकायत साथी</p>
      <span class="risk-badge risk-${a.risk}">खतरा: ${riskName}</span>
      <p><b>धोखाधड़ी का प्रकार:</b> ${esc(a.scamType)}</p>
      ${moneyLost ? `<div class="alert-money">⚠️ पैसे कटे हैं — तुरंत 1930 पर कॉल करें!</div>` : ""}
      <h3>शिकायतकर्ता ने क्या बताया</h3>
      <p class="statement">"${esc(r.statement)}"</p>
      <h3>घटना का विवरण</h3>
      <table>${rows}</table>
      <h3>खतरे के संकेत</h3>
      ${flags}
      <h3>अगले कदम</h3>
      <ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol>
      <p class="disclaimer">यह रिपोर्ट शिकायत साथी ऐप द्वारा उपयोगकर्ता की आवाज़ से तैयार किया गया एक सहायक ड्राफ्ट है। यह आधिकारिक FIR या पुलिस शिकायत नहीं है। आधिकारिक शिकायत के लिए 1930 या cybercrime.gov.in का उपयोग करें।</p>
    `;
  }

  function downloadPdf() {
    if (!state.report) return;
    const oldTitle = document.title;
    document.title = "Shikayat-Saathi-" + state.report.id; // becomes the PDF file name
    window.print();
    setTimeout(() => { document.title = oldTitle; }, 1500);
  }

  /* ---------- Saved reports (localStorage) ---------- */
  function loadReports() {
    try {
      const reports = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(reports) ? reports.filter((r) => r && r.id && r.analysis && r.analysis.risk) : [];
    } catch (e) { return []; }
  }

  function saveReport(report) {
    try {
      const all = loadReports().filter((r) => r.id !== report.id);
      all.unshift(report);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 20)));
    } catch (e) { /* storage full or blocked — report still shown */ }
  }

  function renderHistory() {
    const list = loadReports();
    const box = $("#history");
    if (!list.length) { box.classList.add("hidden"); return; }
    box.classList.remove("hidden");
    const icon = { HIGH: "🔴", MEDIUM: "🟠", LOW: "🟢" };
    box.innerHTML = `<h3>📁 मेरी पिछली रिपोर्ट्स</h3>` +
      list.map((r) => `
        <button class="history-item" data-id="${esc(r.id)}">
          <span>${icon[r.analysis.risk] || ""} ${esc(r.analysis.scamType)}</span>
          <small>${esc(new Date(r.createdAt).toLocaleDateString("hi-IN"))}</small>
        </button>`).join("") +
      `<button class="history-clear" id="btn-clear">सभी रिपोर्ट्स हटाएं</button>`;

    box.querySelectorAll(".history-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = loadReports().find((x) => x.id === btn.dataset.id);
        if (!r) return;
        state.report = r;
        renderReport(r);
        showScreen("report");
      });
    });
    $("#btn-clear").addEventListener("click", () => {
      if (confirm("सभी सेव रिपोर्ट्स हटा दें?")) {
        localStorage.removeItem(STORAGE_KEY);
        renderHistory();
      }
    });
  }

  /* ---------- Reset ---------- */
  function goHome() {
    state.flow++;
    clearTimeout(state.nextTimer);
    stopListening();
    if (hasTTS) speechSynthesis.cancel();
    state.statement = "";
    state.analysis = null;
    state.answers = {};
    state.report = null;
    state.form = emptyForm();
    state.reviewMode = false;
    renderHistory();
    showScreen("home");
  }

  /* ---------- Wire up buttons ---------- */
  function init() {
    state.form = emptyForm();
    $("#voice-language").addEventListener("change", (e) => {
      state.language = e.target.value;
      loadVoices();
    });
    if (!hasSTT) {
      const n = $("#support-notice");
      n.textContent = "⚠️ " + ERROR_TEXT.unsupported;
      n.classList.remove("hidden");
      $(".type-fallback").open = true;
    }

    $("#btn-start").addEventListener("click", () => {
      if (!hasSTT) { $("#home-text").focus(); return; }
      startStatement();
    });
    $("#btn-home-text").addEventListener("click", () => {
      const text = $("#home-text").value.trim();
      if (!text) return;
      const flow = ++state.flow;
      showScreen("check");
      $("#btn-stop").classList.add("hidden");
      runCheck(text, flow);
    });
    $("#btn-check-text").addEventListener("click", () => {
      const text = $("#check-text").value.trim();
      if (!text) return;
      const flow = ++state.flow;
      stopListening();
      $("#check-text").value = "";
      runCheck(text, flow);
    });
    $("#btn-retry").addEventListener("click", startStatement);
    $("#btn-stop").addEventListener("click", () => {
      state.flow++;
      stopListening();
      if (hasTTS) speechSynthesis.cancel();
      $("#btn-stop").classList.add("hidden");
      $("#check-status").textContent = "रुक गया। चाहें तो दोबारा बोलें या नीचे लिखें।";
    });
    $("#btn-report").addEventListener("click", startQuestions);
    $("#btn-new-1").addEventListener("click", goHome);
    $("#btn-new-2").addEventListener("click", goHome);
    $("#btn-answer").addEventListener("click", () => {
      if (state.rec) { stopListening(); return; }
      state.flow++;
      listenForAnswer(state.flow);
    });
    $("#btn-skip").addEventListener("click", skipQuestion);
    $("#btn-chat-send").addEventListener("click", sendTyped);
    $("#chat-text").addEventListener("keydown", (e) => { if (e.key === "Enter") sendTyped(); });
    $("#btn-pdf").addEventListener("click", downloadPdf);
    $("#btn-demo").addEventListener("click", runDemo);
    $("#btn-confirm-report").addEventListener("click", confirmReport);
    $("#btn-back-chat").addEventListener("click", () => {
      state.reviewMode = false;
      showScreen("chat");
    });
    $("#btn-mute").addEventListener("click", () => {
      state.muted = !state.muted;
      $("#btn-mute").textContent = state.muted ? "🔇" : "🔊";
      if (state.muted && hasTTS) speechSynthesis.cancel();
    });

    renderHistory();
    loadServiceStatus();
  }

  document.addEventListener("DOMContentLoaded", init);
}
