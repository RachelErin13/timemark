"use strict";

const { isAllowedGoogleMapsUrl, resolveGoogleMapsRedirects } = require("../lib/gmaps-resolver");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  const rawUrl = (req.query && req.query.url ? String(req.query.url) : "").trim();
  if (!rawUrl || !isAllowedGoogleMapsUrl(rawUrl)) {
    res.status(400).json({ error: "URL Google Maps tidak valid." });
    return;
  }

  try {
    const resolvedUrl = await resolveGoogleMapsRedirects(rawUrl);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ resolvedUrl });
  } catch (err) {
    res.status(502).json({ error: err.message || "Gagal resolve link." });
  }
};
