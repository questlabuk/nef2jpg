# NEF2JPG: organic traffic playbook

Last updated 24 November 2026. The editable version lives in Claude Docs; this page is a copy for quick access.

## Summary

The site ships with its on-page SEO already done. Organic traffic now depends on three things: getting indexed fast, publishing more pages that answer specific searches, and earning links from photography communities.

**Already built into the site**

- Search-focused title, meta description, canonical URL, Open Graph and Twitter cards, plus a 1200×630 share image.
- Structured data: WebApplication (free, runs in the browser), HowTo and FAQPage. Google stopped showing FAQ rich results on 7 May 2026, but the markup is still valid and still helps search engines and AI answers understand the page.
- A crawlable guide and FAQ below the icon-only tool. Google ranks text, so an icon-only page would have almost nothing to rank on.
- robots.txt, sitemap.xml, web app manifest, icons, a 404 page, security and caching headers.
- A cookie-free analytics dashboard at /analytics (all sites) and /stats (one site).

**The order to work in**

1. Deploy with functions turned on, and set your domain and stats password (Step 1).
2. Verify in Google Search Console and Bing Webmaster Tools, and submit the sitemap (Step 2).
3. Build the long-tail landing pages (Step 3) and guides (Step 4), about one a week.
4. Promote in communities and directories to earn links (Step 5).
5. Run a weekly and monthly review using /stats and Search Console (Steps 6–7).

Expect a new site to take 2–6 months to rank for competitive terms. Long-tail pages like "NEF to JPG for Unsplash" usually start bringing visits first.

## Steps 1–2: Deploy, then get indexed

Deploy through GitHub or the Netlify CLI, not plain drag-and-drop. Netlify's own forum notes that [drag-and-drop deploys don't build functions](https://answers.netlify.com/t/edge-functions-not-detected-during-deploys/124223/2), and /stats depends on them. Full commands are in README.md in the repo.

**Step 1: Deploy and configure (about 20 minutes)**

1. The code is in [github.com/questlabuk/nef2jpg](https://github.com/questlabuk/nef2jpg). In Netlify choose Add new project → Import an existing project → GitHub, and pick that repo. The settings come from netlify.toml.
2. Open `/analytics/` to see all three sites' visitors in one place (no password needed).
3. Buy a short custom domain if you can, for example nef2jpg.com or neftojpg.app. Exact-match domains no longer get a ranking boost, but they earn more clicks and links. Add it under Domain management, then redeploy: the build fills in the canonical URL, sitemap and share tags automatically.
4. Check the page source: `canonical` should show your real address, not `__SITE__`.

**Step 2: Tell the search engines (day 1)**

1. [Google Search Console](https://search.google.com/search-console): add a Domain property, verify it with a DNS TXT record, then submit `/sitemap.xml` under Sitemaps.
2. Use URL Inspection on your home page, then Request indexing.
3. [Bing Webmaster Tools](https://www.bing.com/webmasters): choose Import from Google Search Console. Bing also feeds DuckDuckGo, Yahoo and Ecosia, and powers some AI search answers.
4. Run the home page through [PageSpeed Insights](https://pagespeed.web.dev/) and the [Rich Results Test](https://search.google.com/test/rich-results), and fix anything flagged.
5. Share the link once in a few places (Step 5) so crawlers find it through real links, not only the sitemap.

## Step 3: Keywords and landing pages

The home page targets the head terms. Each new page should answer one specific search, include the converter, and add something the home page doesn't. Near-copies with swapped keywords count as thin content and can hurt the whole site.

I don't have search-volume data here. Before building each page, check demand in Google Keyword Planner (free with a Google Ads account) or with a tool like Ahrefs' free keyword generator. After 4–6 weeks, Search Console's Queries report shows exactly what people typed to find you.

| Priority | Page (URL) | Main search target | What makes it unique |
| --- | --- | --- | --- |
| Built | / | nef to jpg, convert nef to jpg, nef to jpeg converter | The tool, plus a how-to and FAQ |
| 1 | /nef-to-jpg-for-unsplash/ | upload nef to unsplash, raw to unsplash | Each stock site's rules, recommended settings, and a checklist |
| 2 | /nef-to-jpg-mac/ and /nef-to-jpg-windows/ | convert nef to jpg mac / windows 11 | Built-in options (Photos, Preview) compared with the browser tool |
| 3 | /nef-to-jpg-iphone/ | open nef on iphone, nef to jpg android | Using Files or Photos on a phone with this tool |
| 4 | /nikon-z8-nef-to-jpg/ (one page per popular model) | z8 nef to jpg, d850 raw to jpeg | Real preview size for that model, tested on a sample file |
| 5 | /what-is-a-nef-file/ | what is a nef file, nef vs jpg | Plain explainer that earns links from beginners' guides |
| 6 | /nrw-to-jpg/ | nrw to jpg, coolpix raw to jpg | Coolpix NRW specifics |
| 7 | /batch-convert-nef-to-jpg/ | batch convert nef to jpg | Bulk workflow, ZIP, and large shoots |

For every new page:

- Write a unique title (under 60 characters) and meta description (under 155), and use one H1.
- Link to it from the home page footer, and link back to the home page tool.
- Add it to `public/sitemap.xml` with today's date.
- Only publish model pages after testing a real NEF from that camera, and state the actual JPEG size it gave.

## Step 4: Content plan

Publish one genuinely useful guide a week for the first three months, then two a month. Guides earn links and AI citations; the tool page converts them into users.

**Pillar guide (write first):** "How to upload Nikon RAW photos to Unsplash, Pexels and stock sites". Cover each site's limits:

| Site | Accepts | Minimum size | Source |
| --- | --- | --- | --- |
| Unsplash | .jpg and .jpeg only | 5 MP | [Unsplash help](https://help.unsplash.com/articles/2646387-why-can-t-my-photo-upload) |
| Pexels | JPEG only | 4 MP (2592 × 1520) | [Pexels help](https://help.pexels.com/hc/en-us/articles/360042795073-What-are-the-requirements-for-uploading-photos) |
| Adobe Stock | JPEG, sRGB | 4 MP; max 100 MP, 45 MB | [Adobe help](https://helpx.adobe.com/stock/contributor/help/photography-illustrations.html) |
| Shutterstock | JPEG | 4 MP; 50 MB max in the browser | [Shutterstock help](https://submit.shutterstock.com/help/en/articles/10617390-what-are-the-technical-requirements-for-images) |

**Next guides, in order:**

1. What is a NEF file? (explainer with diagrams of RAW vs JPEG)
2. NEF vs JPG: which should you shoot? (comparison with sample crops)
3. Why does my NEF look different in Lightroom than on my camera? (very common question)
4. Best free NEF viewers and converters (an honest comparison that includes yours)
5. Nikon camera settings for stock photography (sRGB, Picture Control, file naming)
6. How to batch rename and convert a Nikon shoot

**Make every guide citable:**

- Put the answer in the first two sentences. AI Overviews and chat assistants quote short, direct answers.
- Use your own photos and screenshots, never stock images. Original images can rank in Google Images.
- Add an author line with real photography experience, plus a last-updated date. Google's guidelines reward first-hand experience (E-E-A-T).
- Link each guide to the converter with descriptive anchor text such as "convert your NEF files to JPG".

## Step 5: Distribution and backlinks

Links from photography sites are what move a new tool up the rankings. Aim for 10–20 genuine links in the first three months. Tag every link you share with `?utm_source=<place>` so /stats shows which ones work.

**Week 1: launch posts**

- [ ] Reddit: r/Nikon, r/photography and r/AskPhotography. Answer existing "how do I convert NEF" threads first; post the tool only where rules allow, and say you built it.
- [ ] Product Hunt launch (Tuesday to Thursday), framed as "private RAW converter, nothing uploaded".
- [ ] Hacker News "Show HN". Lead with the technical angle: it pulls the embedded JPEG out client-side with no server.
- [ ] Nikon forums: DPReview Nikon forums, NikonCafe and Nikonians, in their software sections.

**Weeks 2–4: directories and listings**

- [ ] Free-tool directories: AlternativeTo (list it as an alternative to NX Studio and online converters), SaaSHub, There's An AI For That only if relevant, and Toolify-style lists.
- [ ] GitHub: the code is already public at github.com/questlabuk/nef2jpg. Add a link to the live site in the repo's About box. Developer links carry weight.
- [ ] Unsplash and Pexels: put the tool link in your own contributor profile or bio where allowed.

**Ongoing: earn links**

- [ ] Answer questions on Quora, Stack Exchange (Photography) and Reddit with a real answer first and the link second.
- [ ] Email bloggers who wrote "how to convert NEF to JPG" posts and offer your tool as a free, private option.
- [ ] Pitch a guest post ("Shooting Nikon for stock: settings that pass review") to photography blogs.
- [ ] Make short YouTube or TikTok screen recordings of a 3-second batch convert. Video results often appear for "how to" searches.

Avoid paid link schemes and mass directory submissions: Google can ignore or penalise them.

## Step 6: Technical upkeep

The site is a single light page with no external scripts or fonts, so it should pass Core Web Vitals from day one. Keep it that way.

- **Monthly:** run PageSpeed Insights on mobile and aim for 90+ in every category. Check Search Console's Core Web Vitals and Pages reports for errors.
- **After every change:** run the Rich Results Test and the [Schema.org validator](https://validator.schema.org/). Google stopped showing FAQ rich results on [7 May 2026](https://www.searchenginejournal.com/google-drops-faq-rich-results-from-search/574429/), and HowTo rich results went in 2023. Keep both markups anyway: they're still valid and help search engines and AI tools understand the page.
- **When you add a page:** update `sitemap.xml`, link it internally, and request indexing in Search Console.
- **Keep facts current:** stock-site rules change. Re-check the size table every six months and update the "last updated" date.
- **Don't add heavy extras.** Third-party chat widgets, ad scripts and cookie banners slow the page. The built-in stats need no cookie banner because they store nothing on the visitor's device.
- **Watch for test failures:** if users report a camera that doesn't work, fix it and say so on that model's page. Fixes like that earn trust and links.

## Step 7: Track progress with /stats

Open [/analytics/](/analytics/) for all three sites with a site filter, or [/stats/](/stats/) for just this one. No password is needed. It shows today, 7 days, 30 days, 90 days or 12 months, and can export everything as CSV.

| Dashboard panel | What it tells you |
| --- | --- |
| Unique visitors, page views | Overall growth |
| Returning visitors | People who came back on another day: a sign the tool is worth bookmarking |
| Files converted, photos downloaded | Whether visitors actually use it |
| Daily visitors chart | Spikes from launches and posts, and the slow organic climb |
| Countries, cities | Where to focus (e.g. translate the page if one non-English country grows) |
| Devices, browsers, operating systems | Whether to prioritise the phone or desktop experience |
| Came from | Which sites send visitors: google.com, reddit.com and so on |
| Campaigns (utm_source) | Which of your own shared links worked |
| Latest visits | The last 50 visits, with time, place, device and source |

**Weekly (10 minutes):** check visitors and "Came from"; note which posts worked; reply in any thread that sent traffic.

**Monthly (30 minutes):** in Search Console, open Performance → Queries. Find searches with many impressions but a position of 8–20, and improve or create the page that best matches each one. Compare with /stats to see conversions per source.

**Limits to know:** a visitor is counted from a hashed network address plus browser, so the same person on home Wi-Fi and mobile data counts twice. Visitors with Do Not Track or Global Privacy Control turned on aren't counted. Location is approximate. Search Console is the source of truth for Google search terms, which /stats can't see.

## Privacy and compliance (UK)

The stats are built to need no cookie banner, but they still count as processing personal data, so keep a short privacy notice. I'm not a lawyer; check the [ICO's guidance on cookies and analytics](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/) if you add anything more.

- **No cookies or device storage** for tracking, so the PECR consent rules for cookies don't apply to the stats.
- **Pseudonymous, not anonymous:** a salted hash of IP address and browser is still personal data under UK GDPR. The legitimate-interest basis (understanding how a free tool is used) is a reasonable fit; the footer notice explains it.
- **No IP addresses are stored**, and visitors with Do Not Track or Global Privacy Control are skipped.
- **Photos are never uploaded**, which is also your strongest selling point. Say it everywhere.
- **Change `STATS_SALT` once a year** if you want older visitor hashes to become unlinkable.
- Keep the "Not affiliated with Nikon" line in the footer, and don't use Nikon's logo.
