"use strict";

const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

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

const ALLOWED_GMAPS_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "maps.google.com",
  "www.google.com",
  "google.com",
  "g.co",
]);

function isAllowedGoogleMapsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    return ALLOWED_GMAPS_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function hasMapsCoordinates(urlStr) {
  return /!3d-?\d+\.\d+!4d-?\d+\.\d+|@-?\d+\.\d+,-?\d+\.\d+|[?&](?:q|ll|center)=-?\d+\.\d+,-?\d+\.\d+/.test(
    urlStr
  );
}

function resolveRedirects(targetUrl, hopsLeft = 6) {
  return new Promise((resolve, reject) => {
    if (hopsLeft <= 0) {
      resolve(targetUrl);
      return;
    }
    if (!isAllowedGoogleMapsUrl(targetUrl)) {
      reject(new Error("Domain URL tidak diizinkan."));
      return;
    }

    const client = targetUrl.startsWith("https:") ? https : http;
    const req = client.get(
      targetUrl,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        const location = res.headers.location;

        if (status >= 300 && status < 400 && location) {
          res.resume();
          const nextUrl = new URL(location, targetUrl).toString();
          if (hasMapsCoordinates(nextUrl)) {
            resolve(nextUrl);
            return;
          }
          resolveRedirects(nextUrl, hopsLeft - 1).then(resolve).catch(reject);
          return;
        }

        // Jika server mengirim HTML dengan meta-refresh / canonical link
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          if (body.length < 32768) body += chunk;
        });
        res.on("end", () => {
          const metaMatch =
            body.match(/https:\/\/(?:www\.)?google\.com\/maps\/[^"'\s<>]+/i) ||
            body.match(/https:\/\/maps\.google\.com\/[^"'\s<>]+/i);
          if (metaMatch) {
            resolve(metaMatch[0].replace(/&amp;/g, "&"));
            return;
          }
          resolve(targetUrl);
        });
      }
    );

    req.setTimeout(8000, () => {
      req.destroy(new Error("Timeout saat membuka link Google Maps."));
    });
    req.on("error", reject);
  });
}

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
      const resolvedUrl = await resolveRedirects(target);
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
  console.log(`Timemark Studio berjalan di:`);
  console.log(`  Lokal : http://localhost:${PORT}`);
  console.log(`  Ready untuk resolve link maps.app.goo.gl secara langsung!`);
});
