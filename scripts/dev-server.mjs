#!/usr/bin/env node
/**
 * Dev server: static files + runtime-env.js from .env (never written to disk).
 */
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, extname, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv, readSupabaseEnv } from "./parse-env.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");
const port = Number(process.env.PORT) || 3000;
const runtimeEnvPath = "/shared/js/runtime-env.js";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function runtimeEnvBody() {
  const { url, anonKey, error } = readSupabaseEnv(envPath);
  return `/**
 * Generated at request time from .env — not stored on disk.
 * Served only by: npm run dev
 */
export const SUPABASE_URL = ${JSON.stringify(url)};
export const SUPABASE_ANON_KEY = ${JSON.stringify(anonKey)};
export const SUPABASE_CONFIG_ERROR = ${JSON.stringify(error)};
`;
}

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const relative = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const filePath = resolve(join(root, relative));
  if (!filePath.startsWith(resolve(root))) return null;
  return filePath;
}

function serveStatic(req, res) {
  let urlPath = req.url === "/" ? "/index.html" : req.url;
  const filePath = safePath(urlPath);
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  if (!existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const stat = statSync(filePath);
  if (stat.isDirectory()) {
    const indexPath = join(filePath, "index.html");
    if (!existsSync(indexPath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    return sendFile(indexPath, res);
  }
  sendFile(filePath, res);
}

function sendFile(filePath, res) {
  const type = MIME[extname(filePath)] ?? "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  res.end(readFileSync(filePath));
}

const server = createServer((req, res) => {
  const urlPath = req.url?.split("?")[0] ?? "/";
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    res.end("Method not allowed");
    return;
  }
  if (urlPath === runtimeEnvPath) {
    const body = runtimeEnvBody();
    res.writeHead(200, {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(req.method === "HEAD" ? "" : body);
    return;
  }
  serveStatic(req, res);
});

function logEnvStatus() {
  if (!existsSync(envPath)) {
    console.warn("Warning: .env missing — copy .env.example and add SUPABASE_URL + SUPABASE_ANON_KEY.");
    return;
  }
  const env = parseEnv(readFileSync(envPath, "utf8"));
  const keys = Object.keys(env);
  const unexpected = keys.filter(
    (k) => k.startsWith("SUPABASE_") && k !== "SUPABASE_URL" && k !== "SUPABASE_ANON_KEY"
  );
  if (unexpected.length) {
    console.warn(
      `Warning: .env has unexpected key(s): ${unexpected.join(", ")}. Expected SUPABASE_URL and SUPABASE_ANON_KEY.`
    );
  }
  const { url, anonKey, error } = readSupabaseEnv(envPath);
  if (error === "secret-key") {
    console.error(
      "Error: SUPABASE_ANON_KEY is a secret/service_role key. Use the anon (public) key from Supabase Dashboard → Project Settings → API."
    );
    return;
  }
  if (url && anonKey) {
    console.log("Supabase: configured from .env");
    return;
  }
  const hasUrlKey = Object.hasOwn(env, "SUPABASE_URL");
  const hasAnonKey = Object.hasOwn(env, "SUPABASE_ANON_KEY");
  if (!hasUrlKey || !hasAnonKey) {
    const missing = [];
    if (!hasUrlKey) missing.push("SUPABASE_URL");
    if (!hasAnonKey) missing.push("SUPABASE_ANON_KEY");
    console.warn(`Warning: .env missing key(s): ${missing.join(", ")}. See .env.example.`);
    return;
  }
  console.warn(
    "Warning: .env has SUPABASE_URL and SUPABASE_ANON_KEY but values look like placeholders — replace them with your project URL and anon key."
  );
}

server.listen(port, () => {
  console.log(`eLunsad dev server: http://localhost:${port}`);
  logEnvStatus();
  console.log(`Runtime env: ${runtimeEnvPath} (read from .env, not written to disk)`);
  console.log("Use this server for login — npx serve does not load .env.");
});
