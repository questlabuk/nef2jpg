# NEF2JPG family

Seven free, private RAW-to-JPG converters that run entirely in the browser, built from one codebase:

| Site | Formats | Netlify project |
| --- | --- | --- |
| https://nef2jpg.com | Nikon NEF, NRW | nef2jpg |
| https://arw2jpg.com | Sony ARW (SRF, SR2) | arw2jpg |
| https://crw2jpg.com | Canon CRW, CR2, CR3 | crw2jpg |
| https://dng2jpg.com | Adobe DNG (iPhone ProRAW, Pixel, DJI, Leica, Ricoh/Pentax) | dng2jpg |
| https://raf2jpg.com | Fujifilm RAF | raf2jpg |
| https://orf2jpg.com | Olympus / OM System ORF | orf2jpg |
| https://pef2jpg.com | Pentax PEF | pef2jpg |

Each site uses the camera's full-size JPEG inside the RAW file when there is one. When the camera only stored a small preview
(many Sony bodies, old Canon CRW, often Fujifilm), it develops the RAW data at full size with LibRaw (WebAssembly, LGPL 2.1), in the browser.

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
netlify/functions/      track.mjs (POST /api/e), stats.mjs (GET /api/stats), photo.mjs (GET /api/photo-of-the-day) — shared; each site keeps its own data
netlify.toml            build, headers, redirects (shared)
```

## Deploying

All seven Netlify projects are linked to this repository with the default settings: Netlify runs
`node scripts/assemble.mjs`, which uses the project name (`SITE_NAME`) to pick `sites/<name>/`, and publishes `dist/`.
`scripts/ignore-build.mjs` skips a site's build when neither shared code nor its own `sites/<name>/` folder changed,
so a push that only touches one site deploys (and bills) only that site.

To add another site: create a Netlify project named `<fmt>2jpg`, link it to this repo, add its entry to
`scripts/build-pages.py` and `scripts/make-assets.py`, and to `SITES` in `shared/analytics/index.html`.

## Donations and messages

Under the photo and quote is a "Buy the maker a coffee" card: £3 / £5 / £10, "Surprise me" (random £2–£20) or any amount,
opening https://paypal.me/QuestLabLTD/<amount>GBP. The optional message / feature idea (with name and email) is sent with
Netlify Forms as form `feedback` and appears privately in each project's **Forms** tab; turn on email notifications there.
Donate clicks are counted in /stats and /analytics (`donate` event).

## Photo of the day

Below the drop box every site shows an Unsplash "Photo of the day" and a "Quote of the week".
The photo (nature, architecture or abstract, rotating daily) comes from `netlify/functions/photo.mjs` on **nef2jpg.com only** (the other sites read it from there), which needs
`UNSPLASH_ACCESS_KEY` (an Unsplash developer Access Key) set on the nef2jpg project. Without it the photo is hidden and the quote fills the space.
The photo is fetched once a day and cached, so Unsplash's free demo limit (50 requests an hour) is plenty.
Quotes live in `shared/app.js` (`QUOTES`) and change every Monday.

The stats pages (`/stats`, `/analytics`) are open to anyone with the address; they're hidden from search engines and store no IP addresses or cookies.

## Editing

- Page text, FAQs, search data: `scripts/build-pages.py`, then `python3 scripts/build-pages.py`.
- Layout: `src/page.html`, then rebuild the pages.
- App behaviour: `shared/app.js` and `shared/app.css` (no build step).
- Try a site locally: `node scripts/assemble.mjs arw2jpg && npx serve dist`.

## Privacy

Photos never leave the visitor's device. Visit stats are cookie-free: a salted hash of network address + browser,
no IP addresses stored, Do Not Track / Global Privacy Control respected.
