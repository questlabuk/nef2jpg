"""Build the tool pages from src/page.html.
Usage: python3 scripts/build-pages.py
Each page gets its own title, description, structured data, article and FAQ; the app (public/app.js, app.css) is shared.
FAQ answers are written once here and used for both the visible FAQ and the FAQPage structured data."""
import json, html, pathlib, datetime
root = pathlib.Path(__file__).resolve().parent.parent
TPL = (root / "src/page.html").read_text(encoding="utf-8")
TODAY = datetime.date.today().isoformat()
SITE = "__SITE__"

NAV = [("", "Converter"), ("nikon-shutter-count/", "Shutter count"), ("nef-exif-viewer/", "EXIF viewer"), ("nef-to-jpg-for-unsplash/", "For Unsplash & stock")]

STOCK_TABLE = """<div class="scroll"><table>
  <thead><tr><th scope="col">Site</th><th scope="col">Format</th><th scope="col">Size rules</th><th scope="col">Preset</th></tr></thead>
  <tbody>
    <tr><td>Unsplash</td><td>JPG</td><td>At least 5 MP</td><td>Unsplash</td></tr>
    <tr><td>Pexels</td><td>JPEG</td><td>At least 4 MP (2592 × 1520)</td><td>Pexels</td></tr>
    <tr><td>Adobe Stock</td><td>JPEG, sRGB</td><td>4–100 MP, up to 45 MB</td><td>Adobe Stock</td></tr>
    <tr><td>Shutterstock</td><td>JPEG</td><td>At least 4 MP, up to 50 MB</td><td>Shutterstock</td></tr>
  </tbody>
</table></div>"""

COMMON_FAQ = [
    ("Are my photos uploaded to a server?", "No. Everything runs in your browser, so your NEF files and JPGs never leave your device."),
    ("Is it free?", "Yes. It's free with no sign-up, no watermark of ours and no limit on the number of files."),
]

PAGES = [
  dict(
    path="", mode="", preset="",
    title="NEF to JPG Converter – Free, Private &amp; In-Browser | NEF2JPG",
    desc="Convert Nikon NEF and NRW RAW files to full-resolution JPG in your browser. Free and private. Folders and ZIPs, camera details kept, stock-site presets, culling and ratings.",
    og="NEF to JPG – free Nikon RAW to JPEG converter",
    ogd="Drop your Nikon NEF files, folders or ZIPs and get full-resolution JPGs. Runs in your browser — nothing is uploaded.",
    app="NEF to JPG Converter",
    features=["Convert Nikon NEF and NRW RAW files to JPG, WebP or AVIF", "Full-resolution output from the camera's embedded JPEG", "Runs entirely in the browser; files are never uploaded",
      "Whole folders and ZIP files", "Keeps camera details (EXIF) and can remove GPS location", "Copyright, watermark and file renaming",
      "Presets for Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram and the web", "Viewer with zoom, star ratings, pick and reject, histogram and clipping warnings",
      "Burst grouping with automatic sharpest-photo pick", "XMP sidecars for Lightroom, Capture One and Bridge"],
    howto=[("Add your NEF files", "Drag NEF or NRW files, a folder or a ZIP onto the page, or use the Files, Folder or ZIP buttons."),
           ("Choose the output", "Pick a preset such as Original, Unsplash or Instagram, and decide whether to keep camera details, remove location, add copyright or a watermark."),
           ("Review and download", "Optionally rate and pick photos in the viewer, then download each JPG or press Download all for one ZIP.")],
    lead="Convert Nikon NEF and NRW RAW photos to full-resolution JPG files, free and right in your browser. Nothing is uploaded and there’s no sign-up. Add single files, whole folders or ZIPs, then cull, rename, watermark and download the lot in one ZIP.",
    body="""
  <section aria-labelledby="why">
    <h2 id="why">Everything around the drop box</h2>
    <ul class="ticks">
      <li><strong>Private.</strong> Photos are processed on your own device and never sent to a server.</li>
      <li><strong>Full resolution.</strong> Most Nikon cameras store a full-size JPEG inside every NEF; the Original preset saves it without recompressing.</li>
      <li><strong>Camera details kept.</strong> Shutter speed, aperture, ISO, lens, date and serial are copied into each JPG. GPS location is removed unless you switch it back on.</li>
      <li><strong>Presets.</strong> One click for Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram 4:5 or a 2048 px WebP for the web, with warnings when a photo is too small.</li>
      <li><strong>Copyright and watermark.</strong> Write your name and copyright into every file, and add a visible watermark if you want one.</li>
      <li><strong>Rename.</strong> Turn <code>DSC_0042</code> into <code>2026-11-24_Z8_0042</code> using date, time, camera, number, stars or shutter count, and keep your folders in the ZIP.</li>
      <li><strong>Cull fast.</strong> Full-screen viewer with 100% zoom, star ratings, pick and reject, histogram and clipping warnings.</li>
      <li><strong>Bursts.</strong> Similar shots taken within a second are grouped, and one click picks the sharpest.</li>
      <li><strong>Lightroom-ready.</strong> Save your ratings as XMP sidecars that Lightroom Classic, Capture One and Bridge can read.</li>
    </ul>
  </section>
  <section aria-labelledby="stock">
    <h2 id="stock">Ready for Unsplash, Pexels and stock sites</h2>
    <p>Photo libraries take JPEGs, not RAW files. Choose the matching preset and the converter checks each photo’s size for you:</p>
    """ + STOCK_TABLE + """
    <p class="small">More detail in the <a href="nef-to-jpg-for-unsplash/">guide to uploading Nikon photos to Unsplash and stock sites</a>.</p>
  </section>
  <section aria-labelledby="cams">
    <h2 id="cams">Works with Nikon DSLR, Z mirrorless and Coolpix files</h2>
    <p>NEF is the RAW format used by Nikon DSLRs such as the D3500, D5600, D7500, D750, D780 and D850, and by Z-series mirrorless cameras such as the Z 5, Z 6, Z 7, Z 8, Z 9, Z f, Z fc and Z 50. Some Coolpix compacts save NRW files, which are supported too. Open any photo in the viewer to see whether your camera stored a full-size JPEG.</p>
  </section>""",
    faq=COMMON_FAQ + [
      ("Will the JPG be full resolution?", "Usually, yes. Most Nikon DSLRs and Z-series cameras store a full-size JPEG inside every NEF, and the Original preset saves it untouched. The viewer shows the embedded size next to the sensor size, and small previews are flagged."),
      ("Does it keep EXIF data like shutter speed and lens?", "Yes, when Camera info is switched on (the default). Exposure, ISO, lens, focal length, date and camera serial are written into each JPG. GPS location is removed unless you turn off No location."),
      ("Can I convert a whole folder or a ZIP of NEF files?", "Yes. Drop a folder or ZIP onto the page, or use the Folder or ZIP buttons. Every NEF and NRW file inside is found, including subfolders, and other files are skipped."),
      ("Can I rate photos and send the ratings to Lightroom?", "Yes. Open the viewer to give stars or pick and reject, then press Ratings (XMP) to download sidecar files. Put them next to your NEFs and use Read Metadata from Files in Lightroom Classic."),
      ("How do I check my Nikon shutter count?", "Open a NEF in the viewer: the shutter count is shown at the top of the details when the camera recorded it. There’s also a dedicated shutter count page."),
      ("Can I change exposure or white balance?", "No. This tool uses the JPEG your camera already processed. To re-develop the RAW data, use a RAW editor such as Nikon NX Studio, Lightroom, Capture One or darktable."),
    ]),
  dict(
    path="nikon-shutter-count/", mode="shutter", preset="",
    title="Nikon Shutter Count Checker – Free, Private, No Upload | NEF2JPG",
    desc="Check your Nikon shutter count from a NEF file in seconds. Free, private and in your browser: nothing is uploaded. Also shows the serial number, lens and settings.",
    og="Nikon shutter count checker – free and private",
    ogd="Drop a NEF straight from your Nikon to see its shutter count, serial number and settings. Nothing is uploaded.",
    app="Nikon Shutter Count Checker",
    features=["Reads the shutter count Nikon records in NEF files", "Shows camera serial number, lens and exposure settings", "Runs in the browser; files are never uploaded", "Check several cameras at once"],
    howto=[("Take a fresh photo", "Shoot one RAW (NEF) photo with the camera you want to check."),
           ("Copy the NEF", "Copy the file straight from the memory card to your computer or phone, without editing it."),
           ("Drop it here", "Drop the NEF on the page. The shutter count appears on the photo and at the top of the details.")],
    lead="Find out how many shots a Nikon camera has taken. Drop an unedited NEF straight from the camera and the shutter count, serial number, lens and settings appear in seconds. It all happens in your browser, so the file is never uploaded.",
    body="""
  <section aria-labelledby="how">
    <h2 id="how">How to check a Nikon shutter count</h2>
    <ol class="steps">
      <li><strong>Take a fresh photo</strong> in RAW (NEF) with the camera you want to check.</li>
      <li><strong>Copy the NEF</strong> straight from the memory card. Don’t open and re-save it in an editor first, because some apps remove the data the count lives in.</li>
      <li><strong>Drop it on this page.</strong> The count shows on the photo and at the top of the viewer’s details, with the serial number so you can confirm it’s the right body.</li>
    </ol>
  </section>
  <section aria-labelledby="buying">
    <h2 id="buying">Buying a used Nikon?</h2>
    <ul class="ticks">
      <li><strong>Ask for a fresh NEF.</strong> Get the seller to take a photo now and send the original file, not a screenshot or an exported JPG.</li>
      <li><strong>Match the serial number.</strong> The serial shown in the details should match the one printed on the camera body.</li>
      <li><strong>Compare with the rating.</strong> Nikon publishes a tested shutter life for many models. Check your model’s specification and compare.</li>
      <li><strong>Check several bodies at once.</strong> Drop NEFs from different cameras together; each card shows its own count.</li>
    </ul>
  </section>""",
    faq=COMMON_FAQ + [
      ("Which Nikon cameras does this work with?", "Most Nikon DSLRs and Z-series mirrorless cameras record a shutter count in every NEF. Some models don’t record it, and then the details say “Not recorded in this file”."),
      ("Why does it say the shutter count is not recorded?", "Either the camera doesn’t store it, or the file was edited or exported by another app that removed Nikon’s maker notes. Try a NEF copied straight from the memory card."),
      ("Can I use a JPG instead of a NEF?", "This page reads NEF and NRW files. Take a RAW photo for the most reliable result."),
      ("Does the count include electronic-shutter shots?", "It depends on the model. Treat the number as a guide to how much the camera has been used, alongside its overall condition."),
    ]),
  dict(
    path="nef-exif-viewer/", mode="exif", preset="",
    title="NEF EXIF Viewer – Camera, Lens, Shutter Count &amp; GPS | NEF2JPG",
    desc="See the EXIF data inside Nikon NEF files: camera, lens, settings, shutter count, serial, GPS location, histogram and full-size check. Free, private, nothing uploaded.",
    og="NEF EXIF viewer – see everything inside your Nikon RAW files",
    ogd="Camera, lens, exposure, shutter count, GPS and a histogram for every NEF. Runs in your browser — nothing is uploaded.",
    app="NEF EXIF Viewer",
    features=["Camera, lens, exposure, focal length and date for NEF files", "Nikon shutter count and serial number", "GPS location with map link, and removal before sharing",
      "Histogram with blown-highlight and crushed-shadow warnings", "Checks whether the embedded JPEG is full size", "Runs in the browser; files are never uploaded"],
    howto=[("Drop your NEF files", "Drag NEF or NRW files, a folder or a ZIP onto the page."),
           ("Open the viewer", "Click any photo to see its camera, lens, settings, shutter count, location and histogram."),
           ("Copy or clean", "Copy the details as text, or download JPGs with location removed.")],
    lead="See what’s inside your Nikon RAW files: camera, lens, exposure, focal length, date, shutter count, serial number and GPS location, with a histogram and clipping warnings. Drop the files and click any photo. Nothing is uploaded.",
    body="""
  <section aria-labelledby="what">
    <h2 id="what">What the viewer shows</h2>
    <ul class="ticks">
      <li><strong>Camera and lens.</strong> Model, serial number, firmware and lens name or focal range.</li>
      <li><strong>Exposure.</strong> Shutter speed, aperture, ISO, exposure compensation, mode, metering and flash.</li>
      <li><strong>Shutter count.</strong> When the camera recorded it in the file.</li>
      <li><strong>Location.</strong> GPS coordinates and altitude, with a link to open the spot on a map.</li>
      <li><strong>Full-size check.</strong> The embedded JPEG’s size compared with the sensor, so you know whether a conversion will be full resolution.</li>
      <li><strong>Histogram and clipping.</strong> See blown highlights in red and crushed shadows in blue, right on the photo.</li>
    </ul>
  </section>
  <section aria-labelledby="privacy-gps">
    <h2 id="privacy-gps">Remove location before you share</h2>
    <p>Photos taken with GPS or a paired phone can reveal where you live or work. With <strong>No location</strong> switched on (the default), every JPG you download from this site has its GPS data removed while the rest of the camera details stay.</p>
  </section>""",
    faq=COMMON_FAQ + [
      ("What is EXIF data?", "EXIF is information your camera saves inside each photo: the camera and lens, exposure settings, date and time, and sometimes the location."),
      ("Can I remove GPS from my photos?", "Yes. Keep No location switched on and download your photos: the location is removed from every JPG, and the other camera details are kept."),
      ("How do I know if my NEF has a full-size JPEG inside?", "Open the photo in the viewer. The details show the embedded JPEG size next to the sensor size and say whether it’s full resolution."),
      ("Can I see the shutter count?", "Yes, at the top of the details whenever the camera recorded it in the file."),
    ]),
  dict(
    path="nef-to-jpg-for-unsplash/", mode="", preset="unsplash",
    title="NEF to JPG for Unsplash &amp; Stock Sites – Free Converter | NEF2JPG",
    desc="Convert Nikon NEF files to JPGs that pass Unsplash, Pexels, Adobe Stock and Shutterstock checks. Size warnings, camera details kept, location removed. Free and private.",
    og="NEF to JPG for Unsplash and stock sites",
    ogd="Presets for Unsplash, Pexels, Adobe Stock and Shutterstock that check every photo’s size. Runs in your browser.",
    app="NEF to JPG for Unsplash and Stock Sites",
    features=["Presets for Unsplash, Pexels, Adobe Stock and Shutterstock", "Warns when a photo is below a site’s minimum size", "Keeps camera details that photo sites display", "Removes GPS location and adds your copyright", "Runs in the browser; files are never uploaded"],
    howto=[("Pick your site", "The Unsplash preset is selected; choose Pexels, Adobe Stock or Shutterstock from the preset button if you need another."),
           ("Add your NEFs", "Drop files, a folder or a ZIP. Any photo too small for the site gets a warning badge."),
           ("Download and upload", "Press Download all, unzip, and upload the JPGs to the site.")],
    lead="Stock and free-photo sites only take JPEGs. This page starts with the Unsplash preset selected: drop your NEF files and you get full-size, high-quality JPGs with camera details kept, location removed, and a warning on any photo that’s too small.",
    body="""
  <section aria-labelledby="rules">
    <h2 id="rules">What each site accepts</h2>
    """ + STOCK_TABLE + """
    <p class="small">Rules from each site’s contributor help pages; check them before a big upload, as they change.</p>
  </section>
  <section aria-labelledby="tips">
    <h2 id="tips">Tips for photos that get accepted</h2>
    <ul class="ticks">
      <li><strong>Keep camera details.</strong> Unsplash shows camera, lens and settings on your photo page, and stock reviewers use them too. Camera info is on by default.</li>
      <li><strong>Remove your location.</strong> No location is on by default, so home addresses don’t end up in public photos.</li>
      <li><strong>Add your copyright.</strong> Use the Copyright button so your name travels with every file.</li>
      <li><strong>Shoot in sRGB.</strong> Set your camera’s colour space to sRGB so colours look right on the web. The stock presets save in sRGB.</li>
      <li><strong>Pick before you upload.</strong> Use the viewer to rate and keep only your best frames, and the Sharpest button to clean up bursts.</li>
      <li><strong>No watermarks for stock.</strong> Stock and free-photo sites reject watermarked images, so leave Watermark off for these uploads.</li>
    </ul>
  </section>""",
    faq=COMMON_FAQ + [
      ("What size do Unsplash photos need to be?", "Unsplash asks for JPG photos of at least 5 megapixels. Most Nikon NEFs contain a full-size JPEG well above that."),
      ("Why is a photo marked as too small?", "Its embedded JPEG, or the size you chose, is below that site’s minimum. Use the Original or a stock preset rather than resizing, or check in the viewer whether your camera stored a full-size JPEG."),
      ("Do stock sites accept NEF files?", "No. Unsplash, Pexels, Adobe Stock and Shutterstock take JPEG uploads for photos, so NEFs must be converted first."),
    ]),
]

def jsonld(p):
    url = f"{SITE}/{p['path']}"
    graph = [
      {"@type": "WebSite", "@id": f"{SITE}/#website", "url": f"{SITE}/", "name": "NEF2JPG", "alternateName": "NEF to JPG", "inLanguage": "en-GB"},
      {"@type": "WebApplication", "@id": f"{url}#app", "name": p["app"], "url": url, "applicationCategory": "MultimediaApplication", "operatingSystem": "Any (web browser)",
       "browserRequirements": "Requires JavaScript and a modern browser", "isAccessibleForFree": True, "inLanguage": "en-GB", "image": f"{SITE}/og-image.png",
       "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GBP"}, "featureList": p["features"], "isPartOf": {"@id": f"{SITE}/#website"}},
      {"@type": "HowTo", "name": html.unescape(p["app"]), "totalTime": "PT1M", "step": [{"@type": "HowToStep", "position": i + 1, "name": n, "text": t} for i, (n, t) in enumerate(p["howto"])]},
      {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]},
    ]
    if p["path"]:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "NEF2JPG", "item": f"{SITE}/"},
                                                                     {"@type": "ListItem", "position": 2, "name": html.unescape(p["app"]), "item": url}]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("<", "\\u003c")

def build(p):
    R = "../" * p["path"].count("/")
    url = f"{SITE}/{p['path']}"
    head = f"""<title>{p['title']}</title>
<meta name="description" content="{p['desc']}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{url}">
<link rel="alternate" hreflang="x-default" href="{url}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{p['og']}">
<meta property="og:description" content="{p['ogd']}">
<meta name="twitter:title" content="{p['og']}">
<meta name="twitter:description" content="{p['ogd']}">
<script type="application/ld+json">{jsonld(p)}</script>"""
    home = R or "./"
    nav = "".join(f'<a href="{(R + h) or home}"' + (' aria-current="page"' if h == p["path"] else "") + f">{t}</a>" for h, t in NAV)
    steps = "".join(f"<li><strong>{n}.</strong> {t}</li>" for n, t in p["howto"])
    faq = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in p["faq"])
    footnav = "".join(f'<a href="{(R + h) or home}">{t}</a>' for h, t in NAV) + f'<a href="{R}#privacy">Privacy</a>'
    h1 = html.unescape(p["app"]) if p["path"] else "NEF to JPG converter"
    article = f"""<article class="seo" id="guide">
  <h1>{html.escape(h1)}</h1>
  <p class="lead">{p['lead']}</p>
  <section aria-labelledby="steps"><h2 id="steps">How it works</h2><ol class="steps">{steps}</ol></section>
{p['body']}
  <section aria-labelledby="faq"><h2 id="faq">Frequently asked questions</h2>{faq}</section>
  <footer class="foot">
    <nav aria-label="More tools">{footnav}</nav>
    <p id="privacy"><strong>Privacy.</strong> Photos never leave your device. To count visits, this site records anonymous, cookie-free statistics: the page, approximate location from your network, device type and browser. Your IP address is not stored.</p>
    <p>© <span id="yr">2026</span> NEF2JPG · Not affiliated with Nikon Corporation. Nikon is a trademark of its owner.</p>
  </footer>
</article>"""
    body = (f' data-mode="{p["mode"]}"' if p["mode"] else "") + (f' data-preset="{p["preset"]}"' if p["preset"] else "")
    out = TPL.replace("{{HEAD}}", head).replace("{{NAV}}", nav).replace("{{ARTICLE}}", article).replace("{{BODY}}", body).replace("{{HOME}}", home).replace("{{R}}", R)
    f = root / "public" / p["path"] / "index.html"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(out, encoding="utf-8")
    print("wrote", f.relative_to(root))

for p in PAGES: build(p)

urls = "\n".join(f'  <url><loc>{SITE}/{p["path"]}</loc><lastmod>{TODAY}</lastmod><changefreq>monthly</changefreq><priority>{"1.0" if not p["path"] else "0.8"}</priority></url>' for p in PAGES)
(root / "public/sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n', encoding="utf-8")
print("wrote public/sitemap.xml")
