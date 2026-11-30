"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, "data"));
const DATA_FILE = path.join(DATA_DIR, "complaints.json");
const MAX_BODY = 1024 * 1024;

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]");

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

function readComplaints() {
  try {
    const value = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY) {
        req.destroy();
        reject(new Error("payload-too-large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function validComplaint(value) {
  return value && typeof value === "object" && value.form &&
    typeof value.form.description === "string" && value.form.description.trim() &&
    typeof value.form.category === "string" && value.form.category.trim();
}

function saveComplaint(input) {
  const complaints = readComplaints();
  const form = input.form;
  const duplicate = complaints.find((item) => {
    if (form.transactionId && item.form?.transactionId) return form.transactionId === item.form.transactionId;
    return form.description === item.form?.description && form.phone && form.phone === item.form.phone;
  });
  if (duplicate) return { duplicate: true, complaint: duplicate };

  const complaint = {
    id: `SS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    form,
    analysis: input.analysis || null,
    statement: input.statement || form.description,
  };
  complaints.unshift(complaint);
  fs.writeFileSync(DATA_FILE, JSON.stringify(complaints.slice(0, 100), null, 2));
  return { duplicate: false, complaint };
}

function staticFile(urlPath) {
  const pathname = urlPath === "/" ? "/index.html" : urlPath;
  const file = path.resolve(ROOT, `.${pathname}`);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return null;
  return file;
}

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true });
  if (req.method === "GET" && url.pathname === "/api/status") {
    return send(res, 200, { ok: true, aiConfigured: Boolean(process.env.AI_API_KEY), mode: process.env.AI_API_KEY ? "configured" : "demo" });
  }
  if (req.method === "POST" && url.pathname === "/api/complaints") {
    try {
      const input = JSON.parse(await readBody(req));
      if (!validComplaint(input)) return send(res, 400, { error: "description and category are required" });
      const result = saveComplaint(input);
      return send(res, result.duplicate ? 409 : 201, result);
    } catch (error) {
      return send(res, error.message === "payload-too-large" ? 413 : 400, { error: "invalid complaint payload" });
    }
  }
  if (req.method !== "GET") return send(res, 405, { error: "method not allowed" });
  const file = staticFile(url.pathname);
  if (!file) return send(res, 404, { error: "not found" });
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, "0.0.0.0", () => console.log(`Shikayat Saathi listening on http://0.0.0.0:${PORT}`));
