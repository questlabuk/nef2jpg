// POST /api/e (formerly /api/track) — records one anonymous, cookie-free event.
// Each event is stored as an empty blob whose KEY carries the data, so the
// dashboard can read thousands of events with a few list() calls.
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|monitor|curl|wget|python|axios|go-http|java\//i;
const EVENTS = ["pv", "convert", "download", "view", "donate"];  // anything else is ignored, not counted as a page view

function parseUA(ua) {
  const device = /iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(ua) ? "Tablet"
    : /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) ? "Mobile" : "Desktop";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /Firefox\/|FxiOS/.test(ua) ? "Firefox" : /Chrome\/|CriOS/.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other";
  const os = /Windows/.test(ua) ? "Windows" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X|Macintosh/.test(ua) ? "macOS"
    : /Android/.test(ua) ? "Android" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "Other";
  return { device, browser, os };
}
const clip = (s, n) => String(s ?? "").replace(/[\u0000-\u001f]/g, "").slice(0, n);

export default async (req, context) => {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });

  let body = {};
  try { body = JSON.parse((await req.text()).slice(0, 2000)); } catch { /* ignore */ }
  if (body.e && !EVENTS.includes(body.e)) return new Response(null, { status: 204 });
  const e = body.e || "pv";

  // Visitor id: salted hash of IP + browser. The IP itself is never stored.
  const salt = process.env.STATS_SALT || process.env.STATS_KEY || "nef-to-jpg";
  const v = createHash("sha256").update(`${salt}|${context.ip || ""}|${ua}`).digest("base64url").slice(0, 12);

  const g = context.geo || {};
  const { device, browser, os } = parseUA(ua);
  let ref = "";
  try {
    if (body.r) {
      const r = new URL(body.r);
      if (r.hostname !== new URL(req.url).hostname) ref = r.hostname.replace(/^www\./, "");
    }
  } catch { /* ignore */ }

  const t = Date.now();
  const rec = {
    t, e, v,
    p: clip(body.p, 40), c: clip(g.country?.code, 2), rg: clip(g.subdivision?.name, 30), ci: clip(g.city, 30),
    d: device, b: browser, o: os, r: clip(ref, 40), l: clip(body.l, 10), s: clip(body.s, 20), u: clip(body.u, 24),
    n: Math.max(0, Math.min(parseInt(body.n, 10) || 0, 9999)),
  };
  const day = new Date(t).toISOString().slice(0, 10);
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const prefix = `e/${day}/${t.toString(36)}-${Math.random().toString(36).slice(2, 7)}.`;
  let key = prefix + enc(rec);
  if (Buffer.byteLength(key) > 590) { delete rec.r; delete rec.u; delete rec.rg; key = prefix + enc(rec); }

  try { await getStore("analytics").set(key, "1"); } catch { /* never break the page */ }
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
};

// "/api/e" is the main address: blocker lists often block anything with "/track" in it. The old one stays for cached pages.
export const config = { path: ["/api/e", "/api/track"] };
