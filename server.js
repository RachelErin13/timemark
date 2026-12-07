"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { isAllowedGoogleMapsUrl, resolveGoogleMapsRedirects } = require("./lib/gmaps-resolver");

const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, payload) {
  const data = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && reqUrl.pathname === "/api/resolve-gmaps") {
    const target = (reqUrl.searchParams.get("url") || "").trim();
    if (!target || !isAllowedGoogleMapsUrl(target)) {
      sendJson(res, 400, { error: "URL Google Maps tidak valid." });
      return;
    }

    try {
      const resolvedUrl = await resolveGoogleMapsRedirects(target);
      sendJson(res, 200, { resolvedUrl });
    } catch (err) {
      sendJson(res, 502, { error: err.message || "Gagal resolve link." });
    }
    return;
  }

  // Serve static files safely from ROOT_DIR
  const rawPath = reqUrl.pathname === "/" ? "/index.html" : reqUrl.pathname;
  const decodedPath = decodeURIComponent(rawPath);
  const safePath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.resolve(ROOT_DIR, "." + path.sep + safePath);

  if (!fullPath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(err.code === "ENOENT" ? 404 : 500);
      res.end(err.code === "ENOENT" ? "Not Found" : "Server Error");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    res.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Timemark Studio berjalan di:");
  console.log(`  Lokal : http://localhost:${PORT}`);
  console.log("  Ready untuk resolve link maps.app.goo.gl secara langsung!");
});
