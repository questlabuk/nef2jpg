"""Make each site's icons, share image, manifest, robots.txt and 404 page (run locally; needs Playwright).
Usage: python3 scripts/make-assets.py arw2jpg crw2jpg"""
import asyncio, sys, json, pathlib
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).resolve().parent.parent
FAV = (root / "sites/nef2jpg/favicon.svg").read_text()
INFO = {
  "nef2jpg": ("NEF", "Nikon", "NEF", "Free Nikon RAW to JPEG converter."),
  "arw2jpg": ("ARW", "Sony", "ARW", "Free Sony RAW to JPEG converter."),
  "crw2jpg": ("CRW", "Canon", "CRW · CR2 · CR3", "Free Canon RAW to JPEG converter."),
  "dng2jpg": ("DNG", "DNG", "DNG", "Free DNG RAW to JPEG converter."),
  "raf2jpg": ("RAF", "Fujifilm", "RAF", "Free Fujifilm RAW to JPEG converter."),
  "orf2jpg": ("ORF", "Olympus", "ORF", "Free Olympus RAW to JPEG converter."),
  "pef2jpg": ("PEF", "Pentax", "PEF", "Free Pentax RAW to JPEG converter."),
}
def og(L, line):
    return f'''<html><body style="margin:0;width:1200px;height:630px;background:#fff;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:56px">
<div style="width:300px;height:300px;border-radius:40px;background:#f6f0fa;display:grid;place-items:center;border:3px dashed #f4a99a">
 <svg viewBox="0 0 24 24" width="150" height="150" fill="none" stroke="#5b3f7a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/></svg></div>
<div style="color:#5b3f7a;max-width:640px">
 <div style="font-size:96px;font-weight:800;letter-spacing:-3px;line-height:1">{L}<span style="color:#f08f7a">2</span>JPG</div>
 <div style="font-size:36px;margin-top:22px;line-height:1.3;color:#6a5283">{line}<br>Full resolution. Nothing uploaded.</div>
 <div style="display:flex;gap:12px;margin-top:30px;font-size:24px;font-weight:600">
  <span style="background:#ecdff5;border-radius:999px;padding:10px 20px">In your browser</span><span style="background:#ecdff5;border-radius:999px;padding:10px 20px">Batch ZIP</span></div>
</div></body></html>'''
async def main(keys):
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1200, "height": 630})
        for key in keys:
            L, brand, exts, line = INFO[key]; d = root / "sites" / key; d.mkdir(parents=True, exist_ok=True)
            name = f"{L}2JPG"
            (d / "favicon.svg").write_text(FAV)
            await pg.set_viewport_size({"width": 1200, "height": 630}); await pg.set_content(og(L, line)); await pg.screenshot(path=str(d / "og-image.png"))
            for s, n in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
                await pg.set_viewport_size({"width": s, "height": s})
                await pg.set_content(f'<html><body style="margin:0;background:#ecdff5">{FAV.replace("<svg ", f"<svg width=\"{s}\" height=\"{s}\" style=\"display:block\" ")}</body></html>')
                await pg.screenshot(path=str(d / n))
            (d / "site.webmanifest").write_text(json.dumps({"name": f"{name} – {L} to JPG Converter", "short_name": name, "description": f"Convert {brand} RAW files to JPG in your browser.",
              "start_url": "/", "scope": "/", "display": "standalone", "background_color": "#ffffff", "theme_color": "#ecdff5",
              "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
                        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}, {"src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml"}]}, separators=(",", ":")) + "\n")
            (d / "robots.txt").write_text("User-agent: *\nAllow: /\nDisallow: /stats/\nDisallow: /analytics/\nDisallow: /api/\nDisallow: /playbook/\n\nSitemap: __SITE__/sitemap.xml\n")
            (d / "404.html").write_text(f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found · {name}</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff;color:#5b3f7a;font:17px/1.5 system-ui,sans-serif;text-align:center;padding:24px}}a{{display:inline-block;margin-top:16px;background:#ecdff5;color:#5b3f7a;border-radius:999px;padding:12px 22px;text-decoration:none;font-weight:600}}h1{{font-size:32px;margin:0 0 6px}}</style></head>
<body><main><h1>Page not found</h1><p>This page doesn't exist, but the converter does.</p><a href="/">Convert {exts} to JPG</a></main></body></html>
''')
            print("assets for", key)
        await b.close()
asyncio.run(main(sys.argv[1:] or ["arw2jpg", "crw2jpg"]))
