# NEF to JPG — deploy guide

A free, in-browser Nikon NEF/NRW → JPG converter with built-in SEO and a private, cookie-free visitor dashboard at `/stats`.

## What's inside

```
public/                  ← the website Netlify serves
  index.html             converter page (generated — see below)
  app.js, app.css        the whole app, shared by every tool page
  nikon-shutter-count/   shutter count checker page (generated)
  nef-exif-viewer/       EXIF viewer page (generated)
  nef-to-jpg-for-unsplash/  stock-site page with the Unsplash preset (generated)
  stats/index.html       password-protected visitor dashboard
  playbook/index.html    your organic-traffic playbook (built from docs/playbook.md)
  404.html, robots.txt, sitemap.xml, site.webmanifest
  favicon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, og-image.png
netlify/functions/
  track.mjs              POST /api/track  – records an anonymous visit
  stats.mjs              GET  /api/stats  – returns visits to the dashboard
src/page.html            the page template all tool pages are built from
scripts/build-pages.py   builds the tool pages: titles, descriptions, articles, FAQs, structured data, sitemap
netlify.toml             build, headers, redirects
package.json             one dependency: @netlify/blobs
set-domain.mjs           fills in your site address (runs on every build)
```

## Deploy (pick one)

The stats need Netlify Functions, which run only when Netlify **builds** the site. Use Git or the CLI.
Plain drag-and-drop of `public/` will host the converter, but `/stats` will stay empty.

**A. GitHub (recommended — every push redeploys)**
1. This repository: https://github.com/questlabuk/nef2jpg
2. In Netlify: **Add new project → Import an existing project → GitHub**, pick the repo.
   The settings come from `netlify.toml`; leave them as they are. Click **Deploy**.

**B. Netlify CLI**
```
npm install -g netlify-cli
npm install
netlify login
netlify deploy --build --prod
```

## After the first deploy

1. **Set the stats password.** Netlify → Project configuration → Environment variables → add
   `STATS_KEY` = a long password only you know. Optional: `STATS_SALT` = any random text.
   Then **Deploys → Trigger deploy** so the functions pick it up.
2. **Check your address is filled in.** View the page source and search for `canonical`.
   It should show your real URL. The build fills it in from Netlify's `URL` setting automatically,
   so if you add a custom domain later, just redeploy.
3. **Open the dashboard:** `https://your-site/stats/` and enter the password.
4. **Read the playbook:** `https://your-site/playbook/`. It is hidden from search engines but not password-protected.
   Edit `docs/playbook.md`, then run `pip install markdown && python3 scripts/build-playbook.py`.

## Tracking campaigns

Add `?utm_source=reddit` (or `?ref=reddit`) to links you share. The dashboard groups visits by it.

## Privacy

No cookies, no local storage for tracking, no IP addresses stored. Visitors are counted with a salted
hash of network address + browser. Do Not Track / Global Privacy Control visitors and bots are skipped.
Photos are never uploaded — conversion happens in the visitor's browser.

## Editing the tool pages

Page text, FAQs and search data live in `scripts/build-pages.py`; the shared layout is `src/page.html`.
After a change run `python3 scripts/build-pages.py` and commit the regenerated files in `public/`.
The app itself is `public/app.js` and `public/app.css`.
