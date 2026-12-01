// GET /api/stats?days=30 — returns raw events for the /stats dashboard.
// Open to read (no password). Stats are pseudonymous: no IP addresses or cookies are stored.
// The combined /analytics/ page on any of the three sites may read every site's stats, so those origins are allowed (CORS).
import { getStore } from "@netlify/blobs";

const ORIGIN = /^https:\/\/((www\.)?(nef|arw|crw|dng|raf|orf|pef)2jpg\.com|([a-z0-9-]+--)?(nef|arw|crw|dng|raf|orf|pef)2jpg\.netlify\.app)$/;
let cors = {};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...cors } });

export default async (req) => {
  const origin = req.headers.get("origin") || "";
  cors = ORIGIN.test(origin) ? { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, OPTIONS", "access-control-max-age": "86400", vary: "Origin" } : { vary: "Origin" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const days = Math.min(Math.max(parseInt(new URL(req.url).searchParams.get("days"), 10) || 30, 1), 400);
  const from = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);

  // One list() per month in range (auto-paginates).
  const months = new Set();
  for (let i = 0; i < days; i++) months.add(new Date(Date.now() - i * 864e5).toISOString().slice(0, 7));
  const store = getStore("analytics");
  const lists = await Promise.all([...months].map((m) => store.list({ prefix: `e/${m}` })));

  const events = [];
  for (const { blobs } of lists) {
    for (const { key: k } of blobs) {
      const day = k.slice(2, 12);
      if (day < from) continue;
      const dot = k.indexOf(".", k.lastIndexOf("/"));
      try { events.push(JSON.parse(Buffer.from(k.slice(dot + 1), "base64url").toString())); } catch { /* skip */ }
    }
  }
  events.sort((a, b) => a.t - b.t);
  return json({ days, from, count: events.length, events });
};

export const config = { path: "/api/stats" };
