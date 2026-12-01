// GET /api/photo-of-the-day — one Unsplash editorial photo per day, shared by every *2jpg site.
// Needs UNSPLASH_ACCESS_KEY (an Unsplash developer "Access Key") on the nef2jpg project; the other sites read from nef2jpg.com.
// The result is stored for the day, so Unsplash is called about twice a day in total (well within the free API limits).
// Unsplash guidelines followed: images are hotlinked from Unsplash's own URLs, and the photographer and Unsplash are credited with links.
import { getStore } from "@netlify/blobs";

const ORIGIN = /^https:\/\/((www\.)?(nef|arw|crw|dng|raf|orf|pef)2jpg\.com|([a-z0-9-]+--)?(nef|arw|crw|dng|raf|orf|pef)2jpg\.netlify\.app)$/;
const UTM = "utm_source=nef2jpg&utm_medium=referral";
const withUtm = (u) => u + (u.includes("?") ? "&" : "?") + UTM;

export default async (req) => {
  const origin = req.headers.get("origin") || "";
  const cors = ORIGIN.test(origin) ? { "access-control-allow-origin": origin, vary: "Origin" } : { vary: "Origin" };
  const out = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...cors, ...extra } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors, "access-control-allow-methods": "GET" } });

  const key = (globalThis.Netlify?.env?.get("UNSPLASH_ACCESS_KEY") ?? process.env.UNSPLASH_ACCESS_KEY ?? "").trim();
  if (!key) return out({ error: "Photo of the day is not set up (UNSPLASH_ACCESS_KEY missing)." }, 404, { "cache-control": "public, max-age=600" });

  const day = new Date().toISOString().slice(0, 10);
  const store = getStore("photo-of-the-day");
  let data = null;
  try { data = await store.get(day, { type: "json" }); } catch { /* not cached yet */ }

  if (!data) {
    const h = { authorization: `Client-ID ${key}`, "accept-version": "v1" };
    try {
      const list = await fetch("https://api.unsplash.com/photos?per_page=30&order_by=latest", { headers: h }).then((r) => (r.ok ? r.json() : []));
      const pool = list.filter((p) => !p.sponsorship && p.width > p.height * 1.15);
      const p = pool[0] || list.find((x) => !x.sponsorship);
      if (!p) return out({ error: "Unsplash is unavailable right now." }, 503, { "cache-control": "public, max-age=300" });
      let full = p;
      try { const r = await fetch(`https://api.unsplash.com/photos/${p.id}`, { headers: h }); if (r.ok) full = await r.json(); } catch { /* exif is optional */ }
      const e = full.exif || {};
      data = {
        day, id: p.id,
        img: `${p.urls.raw}&w=1400&q=75&auto=format&fit=max`,
        img2: `${p.urls.raw}&w=700&q=72&auto=format&fit=max`,
        w: p.width, h: p.height, color: p.color || "#ecdff5",
        alt: p.alt_description || p.description || "Photo of the day from Unsplash",
        title: (p.description || "").slice(0, 140),
        name: p.user?.name || "Unsplash photographer",
        profile: withUtm(p.user?.links?.html || "https://unsplash.com"),
        link: withUtm(p.links?.html || "https://unsplash.com"),
        unsplash: withUtm("https://unsplash.com/"),
        location: full.location?.name || "",
        exif: { make: e.make || "", model: e.model || "", exposure: e.exposure_time || "", aperture: e.aperture || "", focal: e.focal_length || "", iso: e.iso || "" },
      };
      try { await store.setJSON(day, data); } catch { /* serve anyway */ }
    } catch {
      return out({ error: "Unsplash is unavailable right now." }, 503, { "cache-control": "public, max-age=300" });
    }
  }
  return out(data, 200, { "cache-control": "public, max-age=1800" });
};

export const config = { path: "/api/photo-of-the-day" };
