const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const root = path.resolve(__dirname, "..");
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "shikayat-saathi-"));
const port = 3217;
const child = spawn(process.execPath, ["server.js"], {
  cwd: root,
  env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, AI_API_KEY: "" },
  stdio: "ignore",
});

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) return; } catch (error) { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("server did not start");
}

(async () => {
  try {
    await waitForServer();
    const payload = { statement: "OTP माँगा", analysis: { risk: "HIGH" }, form: { category: "OTP / UPI फ्रॉड", description: "OTP माँगा", transactionId: "TXN-TEST-1", phone: "9876543210" } };
    const first = await fetch(`http://127.0.0.1:${port}/api/complaints`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    assert.strictEqual(first.status, 201);
    const second = await fetch(`http://127.0.0.1:${port}/api/complaints`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    assert.strictEqual(second.status, 409);
    assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dataDir, "complaints.json"), "utf8")).length, 1);
    console.log("✔ backend registration and duplicate protection");
  } finally {
    child.kill();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
