"use strict";

const http = require("http");
const https = require("https");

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

function resolveGoogleMapsRedirects(targetUrl, hopsLeft = 6) {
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
          resolveGoogleMapsRedirects(nextUrl, hopsLeft - 1).then(resolve).catch(reject);
          return;
        }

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

module.exports = {
  isAllowedGoogleMapsUrl,
  resolveGoogleMapsRedirects,
};
