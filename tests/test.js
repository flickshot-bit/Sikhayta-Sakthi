// Unit tests for Shikayat Saathi logic. Run: node tests/test.js
const assert = require("assert");
const { analyzeText, parseYesNo, parseAmount, extractPhone } = require("../app.js");

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("✔", name); }
  catch (e) { console.error("✘", name, "\n ", e.message); process.exitCode = 1; }
}

// --- Scam detection ---
test("lottery + OTP is HIGH lottery fraud", () => {
  const r = analyzeText("आज बैंक से कॉल आया, बोला 1 लाख की लॉटरी लगी है, लेने के लिए 6 अंकों का नंबर बताओ");
  assert.strictEqual(r.risk, "HIGH");
  assert.strictEqual(r.scamType, "लॉटरी / इनाम फ्रॉड");
});
test("Hinglish lottery + otp is HIGH", () => {
  assert.strictEqual(analyzeText("bank se call aaya lottery lagi hai otp batao").risk, "HIGH");
});
test("KYC + link is HIGH KYC fraud", () => {
  const r = analyzeText("मैसेज आया कि आपका केवाईसी अपडेट करो वरना अकाउंट बंद हो जाएगा, एक लिंक भेजा");
  assert.strictEqual(r.risk, "HIGH");
  assert.strictEqual(r.scamType, "KYC / बैंक खाता फ्रॉड");
});
test("digital arrest is HIGH", () => {
  const r = analyzeText("पुलिस वाले ने वीडियो कॉल पर बोला आपके नाम से पार्सल में ड्रग्स मिले हैं");
  assert.strictEqual(r.risk, "HIGH");
  assert.ok(r.scamType.includes("डिजिटल अरेस्ट"));
});
test("Devanagari digits are understood", () => {
  assert.strictEqual(analyzeText("६ अंक का कोड माँगा").risk, "HIGH");
});
test("salary credited is LOW and looks safe", () => {
  const r = analyzeText("बैंक से मैसेज आया कि मेरी सैलरी जमा हो गई");
  assert.strictEqual(r.risk, "LOW");
  assert.strictEqual(r.looksSafe, true);
  assert.strictEqual(r.flags.length, 0);
});
test("only a link is MEDIUM", () => {
  assert.strictEqual(analyzeText("किसी ने एक लिंक भेजा है").risk, "MEDIUM");
});
test("English words match whole words only", () => {
  // "pineapple" must not trigger the PIN rule
  assert.strictEqual(analyzeText("I bought a pineapple").flags.length, 0);
});

// --- Yes / No ---
test("हाँ → true", () => assert.strictEqual(parseYesNo("हाँ बता दिया"), true));
test("नहीं बताया → false", () => assert.strictEqual(parseYesNo("नहीं, मैंने नहीं बताया"), false));
test("haan → true", () => assert.strictEqual(parseYesNo("haan"), true));
test("bare हा → true", () => assert.strictEqual(parseYesNo("हा"), true));
test("unclear → null", () => assert.strictEqual(parseYesNo("शायद"), null));

// --- Amounts ---
test("5000 rupees", () => assert.strictEqual(parseAmount("5000 रुपये कटे"), 5000));
test("5,000 with comma", () => assert.strictEqual(parseAmount("₹5,000"), 5000));
test("पांच हजार", () => assert.strictEqual(parseAmount("पांच हजार रुपये"), 5000));
test("2 लाख", () => assert.strictEqual(parseAmount("2 लाख"), 200000));
test("नहीं कटे → 0", () => assert.strictEqual(parseAmount("नहीं, पैसे नहीं कटे"), 0));
test("हाँ कटे, amount unknown → -1", () => assert.strictEqual(parseAmount("हाँ कटे"), -1));
test("नहीं कटे with a mentioned amount → 0", () => assert.strictEqual(parseAmount("नहीं, 500 रुपये नहीं कटे"), 0));

// --- Phone ---
test("phone with spaces", () => assert.strictEqual(extractPhone("98765 43210 से आया"), "9876543210"));
test("+91 phone keeps last 10", () => assert.strictEqual(extractPhone("+91 98765 43210"), "9876543210"));
test("no number → null", () => assert.strictEqual(extractPhone("पता नहीं"), null));
test("phone is not contaminated by a time", () => assert.strictEqual(extractPhone("98765 43210, शाम 5 बजे"), "9876543210"));

console.log(`\n${passed} tests passed`);
