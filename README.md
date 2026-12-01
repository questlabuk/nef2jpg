# NEF2JPG · ARW2JPG · CRW2JPG

Three free, private RAW-to-JPG converters that run entirely in the browser, built from one codebase:

| Site | Formats | Netlify project |
| --- | --- | --- |
| https://nef2jpg.com | Nikon NEF, NRW | nef2jpg |
| https://arw2jpg.com | Sony ARW (SRF, SR2) | arw2jpg |
| https://crw2jpg.com | Canon CRW, CR2, CR3 | crw2jpg |

Each site uses the camera's full-size JPEG inside the RAW file when there is one. When the camera only stored a small preview
(most Sony bodies, old Canon CRW), it develops the RAW data at full size with LibRaw (WebAssembly, LGPL 2.1), in the browser.

## How the repo is laid out

```
shared/                 the app, identical on every site
  app.js, app.css       converter, viewer, presets, EXIF, culling, ZIP/XMP export
  raw/                  LibRaw WebAssembly build (loaded only when needed) + licence
  stats/                visitor dashboard for one site (/stats)
  analytics/            all three sites in one dashboard with a site filter (/analytics)
sites/<name>/           each site's pages, icons, share image, manifest, robots, 404, sitemap
  nef2jpg/playbook/     the organic-traffic playbook (/playbook)
src/page.html           the page template every tool page is built from
scripts/
  build-pages.py        page text, FAQs, structured data and sitemaps for all three sites
  make-assets.py        icons, share images, manifest, robots and 404 per site (needs Playwright)
  build-playbook.py     /playbook from docs/playbook.md
  assemble.mjs          Netlify build: shared/ + sites/$SITE_NAME/ -> dist/, fills in the site address
netlify/functions/      track.mjs (POST /api/track), stats.mjs (GET /api/stats) — shared; each site keeps its own data
netlify.toml            build, headers, redirects (shared)
```

## Deploying

All three Netlify projects are linked to this repository with the default settings: Netlify runs
`node scripts/assemble.mjs`, which uses the project name (`SITE_NAME`) to pick `sites/<name>/`, and publishes `dist/`.
Every push to `main` redeploys all three.

The stats pages (`/stats`, `/analytics`) are open to anyone with the address; they're hidden from search engines and store no IP addresses or cookies.

## Editing

- Page text, FAQs, search data: `scripts/build-pages.py`, then `python3 scripts/build-pages.py`.
- Layout: `src/page.html`, then rebuild the pages.
- App behaviour: `shared/app.js` and `shared/app.css` (no build step).
- Try a site locally: `node scripts/assemble.mjs arw2jpg && npx serve dist`.

## Privacy

Photos never leave the visitor's device. Visit stats are cookie-free: a salted hash of network address + browser,
no IP addresses stored, Do Not Track / Global Privacy Control respected.
