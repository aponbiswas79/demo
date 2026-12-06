// Birthday site server — zero dependencies (Node 18+).
//
//   npm run build   → builds the website into ./dist
//   npm start       → serves ./dist + the admin API on http://localhost:3000
//
// What it does
//  * Checks the Visitor / Admin passwords on the SERVER (passwords are no longer in the website code).
//  * Stores everything the admin customises in ./data/config.json (text, times, photo links, ...).
//  * Stores photos / songs the admin uploads in ./data/uploads.
//  * Visitors can only READ the saved config. Only the admin can change it.
//
// Environment variables (all optional):
//  PORT=3000   VISITOR_PASSWORD=...   ADMIN_PASSWORD=...  (only used the first time, to create ./data/auth.json)
//  DATA_DIR=./data   (put this on a persistent disk when you host the site)

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DIST_DIR = path.join(__dirname, "dist");
const CONFIG_FILE = path.join(DATA_DIR, "config.json");
const AUTH_FILE = path.join(DATA_DIR, "auth.json");
const WISH_FILE = path.join(DATA_DIR, "wishes.json");

const COOKIE = "birthday_session";
const SESSION_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const MAX_JSON = 2 * 1024 * 1024; // 2 MB of settings is plenty
const MAX_UPLOAD = 40 * 1024 * 1024; // 40 MB (songs)

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ------------------------------------------------------------------ auth */

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return { salt, hash };
}

function loadAuth() {
  try {
    const a = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
    if (a && a.admin && a.visitor && a.secret) return a;
  } catch {
    /* create below */
  }
  const auth = {
    secret: crypto.randomBytes(32).toString("hex"),
    admin: hashPassword(process.env.ADMIN_PASSWORD || "apon-admin"),
    visitor: hashPassword(process.env.VISITOR_PASSWORD || "pecha-love"),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(auth, null, 2), { mode: 0o600 });
  return auth;
}
let auth = loadAuth();

function passwordMatches(role, password) {
  const rec = auth[role];
  const { hash } = hashPassword(String(password), rec.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(rec.hash, "hex"));
}

function sign(payload) {
  return crypto.createHmac("sha256", auth.secret).update(payload).digest("base64url");
}
function makeToken(role) {
  const payload = Buffer.from(JSON.stringify({ role, exp: Date.now() + SESSION_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
function readToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.exp < Date.now() || (data.role !== "admin" && data.role !== "visitor")) return null;
    return data.role;
  } catch {
    return null;
  }
}
function getRole(req) {
  const cookies = Object.fromEntries(
    String(req.headers.cookie || "")
      .split(";")
      .map(c => c.trim().split("="))
      .filter(p => p.length === 2)
  );
  return readToken(cookies[COOKIE]);
}

// very small brute-force guard: 10 wrong tries / 5 minutes / IP
const attempts = new Map();
function tooManyAttempts(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter(t => now - t < 5 * 60 * 1000);
  attempts.set(ip, list);
  return list.length >= 10;
}
function noteFailure(ip) {
  attempts.set(ip, [...(attempts.get(ip) || []), Date.now()]);
}

/* ---------------------------------------------------------------- helpers */

function send(res, status, body, headers = {}) {
  const isObj = typeof body === "object" && !Buffer.isBuffer(body);
  res.writeHead(status, {
    "Content-Type": isObj ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", c => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error("Too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const buf = await readBody(req, MAX_JSON);
  try {
    return JSON.parse(buf.toString("utf8") || "{}");
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

function writeAtomic(file, text, mode = 0o644) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text, { mode });
  fs.renameSync(tmp, file);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
};

// what the admin may upload (no .svg/.html on purpose: they can carry scripts)
const UPLOAD_TYPES = {
  ".jpg": "image", ".jpeg": "image", ".png": "image", ".webp": "image", ".gif": "image",
  ".mp3": "audio", ".m4a": "audio", ".wav": "audio", ".ogg": "audio",
};

function serveFile(req, res, file, cache) {
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return send(res, 404, "Not found");
    const ext = path.extname(file).toLowerCase();
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": cache,
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    };
    // Range support so audio can be sought in the music player
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (range) {
      let start = range[1] ? parseInt(range[1], 10) : 0;
      let end = range[2] ? parseInt(range[2], 10) : stat.size - 1;
      if (!range[1] && range[2]) { start = Math.max(0, stat.size - parseInt(range[2], 10)); end = stat.size - 1; }
      end = Math.min(end, stat.size - 1);
      if (start > end || start >= stat.size) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        return res.end();
      }
      res.writeHead(206, { ...headers, "Content-Range": `bytes ${start}-${end}/${stat.size}`, "Content-Length": end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, "Content-Length": stat.size });
    fs.createReadStream(file).pipe(res);
  });
}

function safeJoin(root, urlPath) {
  const decoded = decodeURIComponent(urlPath);
  const full = path.normalize(path.join(root, decoded));
  return full.startsWith(root + path.sep) || full === root ? full : null;
}

/* ---------------------------------------------------------------- server */

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const p = url.pathname;
    const ip = req.socket.remoteAddress || "?";

    /* ---- API ---- */
    if (p.startsWith("/api/")) {
      // CSRF guard for anything that changes data
      if (req.method !== "GET" && req.headers["x-requested-with"] !== "birthday-site") {
        return send(res, 403, { error: "Forbidden" });
      }

      if (p === "/api/login" && req.method === "POST") {
        if (tooManyAttempts(ip)) return send(res, 429, { error: "Too many tries. Please wait a few minutes." });
        const { password } = await readJson(req);
        let role = null;
        if (typeof password === "string" && password.length < 200) {
          if (passwordMatches("admin", password)) role = "admin";
          else if (passwordMatches("visitor", password)) role = "visitor";
        }
        if (!role) {
          noteFailure(ip);
          return send(res, 401, { error: "Wrong password" });
        }
        const secure = req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
        return send(res, 200, { role }, {
          "Set-Cookie": `${COOKIE}=${makeToken(role)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}${secure}`,
        });
      }

      if (p === "/api/logout" && req.method === "POST") {
        return send(res, 200, { ok: true }, { "Set-Cookie": `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0` });
      }

      // The login screen's wording is the only thing visible before logging in
      if (p === "/api/public" && req.method === "GET") {
        let cfg = {};
        try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch { /* defaults */ }
        return send(res, 200, { login: cfg.login || {}, pageTitle: cfg.general && cfg.general.pageTitle });
      }

      const role = getRole(req);
      if (!role) return send(res, 401, { error: "Please log in" });

      if (p === "/api/me" && req.method === "GET") return send(res, 200, { role });

      if (p === "/api/config" && req.method === "GET") {
        let config = {};
        try { config = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch { /* none saved yet → website uses its defaults */ }
        return send(res, 200, { role, config });
      }

      // ---- wish jar: she (or the admin) can add wishes; everyone logged in sees them ----
      if (p === "/api/wishes" && req.method === "GET") {
        let wishes = [];
        try { wishes = JSON.parse(fs.readFileSync(WISH_FILE, "utf8")); } catch { /* none yet */ }
        return send(res, 200, { wishes });
      }
      if (p === "/api/wish" && req.method === "POST") {
        const { text } = await readJson(req);
        const clean = typeof text === "string" ? text.trim().slice(0, 300) : "";
        if (!clean) return send(res, 400, { error: "Write a wish first" });
        let wishes = [];
        try { wishes = JSON.parse(fs.readFileSync(WISH_FILE, "utf8")); } catch { /* none yet */ }
        wishes.push({ text: clean, at: new Date().toISOString() });
        writeAtomic(WISH_FILE, JSON.stringify(wishes.slice(-200), null, 2));
        return send(res, 200, { ok: true });
      }

      // ---- admin only below ----
      if (role !== "admin") return send(res, 403, { error: "Only the admin can do this" });

      if (p === "/api/config" && req.method === "PUT") {
        const body = await readJson(req);
        if (!body || typeof body !== "object" || Array.isArray(body)) return send(res, 400, { error: "Config must be an object" });
        writeAtomic(CONFIG_FILE, JSON.stringify(body, null, 2));
        return send(res, 200, { ok: true });
      }

      if (p === "/api/config" && req.method === "DELETE") {
        try { fs.unlinkSync(CONFIG_FILE); } catch { /* already default */ }
        return send(res, 200, { ok: true });
      }

      if (p === "/api/wishes" && req.method === "DELETE") {
        try { fs.unlinkSync(WISH_FILE); } catch { /* already empty */ }
        return send(res, 200, { ok: true });
      }

      if (p === "/api/password" && req.method === "POST") {
        const { target, password } = await readJson(req);
        if ((target !== "admin" && target !== "visitor") || typeof password !== "string" || password.length < 4 || password.length > 100) {
          return send(res, 400, { error: "Password must be 4–100 characters" });
        }
        auth = { ...auth, [target]: hashPassword(password) };
        // changing the admin password also rotates the signing secret → every old session is logged out
        if (target === "admin") auth.secret = crypto.randomBytes(32).toString("hex");
        writeAtomic(AUTH_FILE, JSON.stringify(auth, null, 2), 0o600);
        const headers = target === "admin"
          ? { "Set-Cookie": `${COOKIE}=${makeToken("admin")}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}` }
          : {};
        return send(res, 200, { ok: true }, headers);
      }

      if (p === "/api/upload" && req.method === "POST") {
        const original = String(url.searchParams.get("name") || "file");
        const ext = path.extname(original).toLowerCase();
        if (!UPLOAD_TYPES[ext]) return send(res, 400, { error: "Only JPG, PNG, WEBP, GIF, MP3, M4A, WAV and OGG files are allowed" });
        const buf = await readBody(req, MAX_UPLOAD);
        if (!buf.length) return send(res, 400, { error: "Empty file" });
        const base = original.slice(0, -ext.length).replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 40) || "file";
        const name = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}-${base}${ext}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
        return send(res, 200, { url: `/uploads/${name}`, kind: UPLOAD_TYPES[ext] });
      }

      return send(res, 404, { error: "Unknown API" });
    }

    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");

    /* ---- uploaded files: only for logged-in people ---- */
    if (p.startsWith("/uploads/")) {
      if (!getRole(req)) return send(res, 401, "Please log in");
      const file = safeJoin(UPLOAD_DIR, p.slice("/uploads/".length));
      if (!file) return send(res, 400, "Bad path");
      return serveFile(req, res, file, "private, max-age=31536000, immutable");
    }

    /* ---- the built website ---- */
    if (!fs.existsSync(DIST_DIR)) {
      return send(res, 503, "The website has not been built yet. Run:  npm run build   and then   npm start");
    }
    const rel = p === "/" ? "/index.html" : p;
    const file = safeJoin(DIST_DIR, rel);
    if (!file) return send(res, 400, "Bad path");
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      return serveFile(req, res, file, rel.endsWith(".html") ? "no-cache" : "public, max-age=3600");
    }
    // a missing file with an extension (e.g. a song that was never added) is a real 404, not the home page
    if (path.extname(p)) return send(res, 404, "Not found");
    return serveFile(req, res, path.join(DIST_DIR, "index.html"), "no-cache");
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    if (!res.headersSent) send(res, status, { error: status === 500 ? "Server error" : err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Birthday site running → http://localhost:${PORT}`);
  console.log(`Data folder: ${DATA_DIR}`);
});
