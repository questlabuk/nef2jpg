"""Build every site's tool pages (nef2jpg, arw2jpg, crw2jpg) from src/page.html into sites/<name>/.
Usage: python3 scripts/build-pages.py
Each page gets its own title, description, structured data, article and FAQ; the app (public/app.js, app.css) is shared.
FAQ answers are written once here and used for both the visible FAQ and the FAQPage structured data."""
import json, html, pathlib, datetime
root = pathlib.Path(__file__).resolve().parent.parent
TPL = (root / "src/page.html").read_text(encoding="utf-8")
TODAY = datetime.date.today().isoformat()
SITE = "__SITE__"

NEF_NAV = [("", "Converter"), ("nikon-shutter-count/", "Shutter count"), ("nef-exif-viewer/", "EXIF viewer"), ("nef-to-jpg-for-unsplash/", "For Unsplash & stock")]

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

NEF_PAGES = [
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

RAW_FAQ = ("Why are some photos marked RAW?", "Those files only contain a small camera preview, so the converter develops the RAW sensor data itself, at full size, using the open-source LibRaw engine. It takes a few seconds per photo and gives natural, neutral colours. Switch off Full RAW to use the small preview instead.")

# ---------------- Sony ARW (arw2jpg.com) ----------------
ARW_NAV = [("", "Converter"), ("sony-arw-exif-viewer/", "EXIF viewer"), ("arw-to-jpg-for-unsplash/", "For Unsplash & stock")]
ARW_FEATURES = ["Convert Sony ARW RAW files to JPG, WebP or AVIF", "Full-resolution output: uses the camera's full-size JPEG when present, otherwise develops the RAW with LibRaw",
  "Runs entirely in the browser; files are never uploaded", "Whole folders and ZIP files", "Keeps camera details (EXIF) and can remove GPS location",
  "Copyright, watermark and file renaming", "Presets for Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram and the web",
  "Viewer with zoom, star ratings, pick and reject, histogram and clipping warnings", "Burst grouping with automatic sharpest-photo pick", "XMP sidecars for Lightroom, Capture One and Bridge"]
ARW_PAGES = [
  dict(path="", mode="", preset="",
    title="ARW to JPG Converter – Free, Full Size &amp; Private | ARW2JPG",
    desc="Convert Sony ARW RAW files to full-size JPG in your browser. Free and private: nothing is uploaded. Folders and ZIPs, camera details kept, stock presets, culling and ratings.",
    og="ARW to JPG – free Sony RAW to JPEG converter", ogd="Drop your Sony ARW files, folders or ZIPs and get full-size JPGs. Runs in your browser — nothing is uploaded.",
    app="ARW to JPG Converter", features=ARW_FEATURES,
    howto=[("Add your ARW files", "Drag ARW files, a folder or a ZIP onto the page, or use the Files, Folder or ZIP buttons."),
           ("Choose the output", "Pick a preset such as Original, Unsplash or Instagram, and decide whether to keep camera details, remove location, add copyright or a watermark."),
           ("Review and download", "Optionally rate and pick photos in the viewer, then download each JPG or press Download all for one ZIP.")],
    lead="Convert Sony ARW RAW photos to full-size JPG files, free and right in your browser. Nothing is uploaded and there’s no sign-up. Add single files, whole folders or ZIPs, then cull, rename, watermark and download the lot in one ZIP.",
    body="""
  <section aria-labelledby="full">
    <h2 id="full">Full size, even when the camera’s preview is small</h2>
    <p>Many Sony cameras only store a small 1616 × 1080 preview inside each ARW file, so simple converters give you a 1.7 MP JPG. Newer bodies store a full-size JPEG. ARW2JPG checks every file: it uses the camera’s own full-size JPEG when there is one, and otherwise develops the RAW sensor data itself at full resolution with LibRaw, an open-source RAW engine. Those photos are marked <strong>RAW</strong> and take a few seconds each.</p>
  </section>
  <section aria-labelledby="why">
    <h2 id="why">Everything around the drop box</h2>
    <ul class="ticks">
      <li><strong>Private.</strong> Photos are processed on your own device and never sent to a server.</li>
      <li><strong>Camera details kept.</strong> Shutter speed, aperture, ISO, lens and date are copied into each JPG. GPS location is removed unless you switch it back on.</li>
      <li><strong>Presets.</strong> One click for Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram 4:5 or a 2048 px WebP, with warnings when a photo is too small.</li>
      <li><strong>Copyright and watermark.</strong> Write your name and copyright into every file, and add a visible watermark if you want one.</li>
      <li><strong>Rename.</strong> Turn <code>DSC01234</code> into <code>2026-11-24_A7IV_0042</code> using date, time, camera, number or stars, and keep your folders in the ZIP.</li>
      <li><strong>Cull fast.</strong> Full-screen viewer with 100% zoom, star ratings, pick and reject, histogram and clipping warnings.</li>
      <li><strong>Bursts.</strong> Similar shots taken within a second are grouped, and one click picks the sharpest.</li>
      <li><strong>Lightroom-ready.</strong> Save your ratings as XMP sidecars for Lightroom Classic, Capture One and Bridge.</li>
    </ul>
  </section>
  <section aria-labelledby="cams">
    <h2 id="cams">Works with Sony Alpha, FX and ZV cameras</h2>
    <p>ARW is the RAW format of Sony’s Alpha cameras, such as the A7 III, A7 IV, A7R V, A7C, A1, A9, A6400 and A6700, and of FX and ZV models such as the FX30 and ZV-E10. Compressed and uncompressed ARW files are supported. Open any photo in the viewer to see whether your camera stored a full-size preview.</p>
  </section>""",
    faq=[("Are my photos uploaded to a server?", "No. Everything runs in your browser, so your ARW files and JPGs never leave your device."),
         ("Is it free?", "Yes. It's free with no sign-up, no watermark of ours and no limit on the number of files."),
         ("Will the JPG be full resolution?", "Yes. If your camera stored a full-size JPEG it’s used directly; if it only stored a small preview, the RAW data is developed at full size instead. Each photo shows which method it uses."),
         RAW_FAQ,
         ("Does it keep EXIF data like shutter speed and lens?", "Yes, when Camera info is switched on (the default). Exposure, ISO, lens, focal length and date are written into each JPG. GPS location is removed unless you turn off No location."),
         ("Can I convert a whole folder or a ZIP of ARW files?", "Yes. Drop a folder or ZIP onto the page, or use the Folder or ZIP buttons. Every ARW file inside is found, including subfolders."),
         ("Will the colours match my camera’s JPEGs?", "When the camera’s full-size JPEG is used, yes. Photos developed from RAW use neutral colours and your camera’s white balance, without Sony’s Creative Look or Picture Profile.")]),
  dict(path="sony-arw-exif-viewer/", mode="exif", preset="",
    title="Sony ARW EXIF Viewer – Camera, Lens, Settings &amp; GPS | ARW2JPG",
    desc="See the EXIF data inside Sony ARW files: camera, lens, exposure, date, GPS location, histogram and preview size. Free, private, nothing uploaded.",
    og="Sony ARW EXIF viewer", ogd="Camera, lens, exposure, GPS and a histogram for every ARW file. Runs in your browser — nothing is uploaded.",
    app="Sony ARW EXIF Viewer", features=["Camera, lens, exposure, focal length and date for ARW files", "GPS location with map link, and removal before sharing", "Histogram with clipping warnings", "Shows the embedded preview size against the sensor size", "Runs in the browser; files are never uploaded"],
    howto=[("Drop your ARW files", "Drag ARW files, a folder or a ZIP onto the page."), ("Open the viewer", "Click any photo to see its camera, lens, settings, location and histogram."), ("Copy or clean", "Copy the details as text, or download JPGs with location removed.")],
    lead="See what’s inside your Sony RAW files: camera, lens, exposure, focal length, date and GPS location, with a histogram and clipping warnings. Drop the files and click any photo. Nothing is uploaded.",
    body="""
  <section aria-labelledby="what">
    <h2 id="what">What the viewer shows</h2>
    <ul class="ticks">
      <li><strong>Camera and lens.</strong> Model, firmware and lens name or focal range.</li>
      <li><strong>Exposure.</strong> Shutter speed, aperture, ISO, exposure compensation, mode, metering and flash.</li>
      <li><strong>Location.</strong> GPS coordinates and altitude from the camera or a paired phone, with a map link.</li>
      <li><strong>Preview size.</strong> Whether the ARW holds a full-size JPEG or only a small preview.</li>
      <li><strong>Histogram and clipping.</strong> Blown highlights in red and crushed shadows in blue, right on the photo.</li>
    </ul>
  </section>
  <section aria-labelledby="privacy-gps">
    <h2 id="privacy-gps">Remove location before you share</h2>
    <p>Sony cameras can record GPS through the Creators’ App or Imaging Edge Mobile. With <strong>No location</strong> switched on (the default), every JPG you download has its GPS data removed while the rest of the camera details stay.</p>
  </section>""",
    faq=[("What is EXIF data?", "EXIF is information your camera saves inside each photo: the camera and lens, exposure settings, date and time, and sometimes the location."),
         ("Can I see my Sony shutter count here?", "No. Sony stores it in an encoded form that this site doesn’t read yet."),
         ("Are my photos uploaded?", "No. Everything happens in your browser."),
         ("Can I remove GPS from my photos?", "Yes. Keep No location switched on and download your photos: the location is removed from every JPG, and the other camera details are kept.")]),
  dict(path="arw-to-jpg-for-unsplash/", mode="", preset="unsplash",
    title="ARW to JPG for Unsplash &amp; Stock Sites – Free Converter | ARW2JPG",
    desc="Convert Sony ARW files to full-size JPGs that pass Unsplash, Pexels, Adobe Stock and Shutterstock checks. Size warnings, camera details kept, location removed.",
    og="ARW to JPG for Unsplash and stock sites", ogd="Presets for Unsplash, Pexels, Adobe Stock and Shutterstock that check every photo’s size. Runs in your browser.",
    app="ARW to JPG for Unsplash and Stock Sites", features=["Presets for Unsplash, Pexels, Adobe Stock and Shutterstock", "Full-size output even from ARW files with small previews", "Warns when a photo is below a site’s minimum size", "Keeps camera details, removes GPS, adds copyright", "Runs in the browser; files are never uploaded"],
    howto=[("Pick your site", "The Unsplash preset is selected; choose Pexels, Adobe Stock or Shutterstock from the preset button if you need another."), ("Add your ARWs", "Drop files, a folder or a ZIP. Any photo too small for the site gets a warning badge."), ("Download and upload", "Press Download all, unzip, and upload the JPGs to the site.")],
    lead="Stock and free-photo sites only take JPEGs. This page starts with the Unsplash preset selected: drop your Sony ARW files and you get full-size, high-quality JPGs with camera details kept and location removed.",
    body="""
  <section aria-labelledby="rules">
    <h2 id="rules">What each site accepts</h2>
    """ + STOCK_TABLE + """
    <p class="small">Rules from each site’s contributor help pages; check them before a big upload, as they change. Keep <strong>Full RAW</strong> on: a 1616 × 1080 Sony preview is only 1.7 MP, below every site’s minimum.</p>
  </section>
  <section aria-labelledby="tips">
    <h2 id="tips">Tips for photos that get accepted</h2>
    <ul class="ticks">
      <li><strong>Keep camera details.</strong> Unsplash shows camera, lens and settings on your photo page. Camera info is on by default.</li>
      <li><strong>Remove your location.</strong> No location is on by default.</li>
      <li><strong>Add your copyright.</strong> Use the Copyright button so your name travels with every file.</li>
      <li><strong>No watermarks for stock.</strong> Stock and free-photo sites reject watermarked images.</li>
    </ul>
  </section>""",
    faq=[("Why are my Sony JPGs only 1.7 MP elsewhere?", "Many Sony cameras store just a 1616 × 1080 preview in each ARW. Here those files are developed from the RAW data at full size instead."),
         ("What size do Unsplash photos need to be?", "Unsplash asks for JPG photos of at least 5 megapixels."),
         ("Do stock sites accept ARW files?", "No. They take JPEG uploads for photos, so ARWs must be converted first.")]),
]

# ---------------- Canon CRW / CR2 / CR3 (crw2jpg.com) ----------------
CRW_NAV = [("", "Converter"), ("cr2-to-jpg/", "CR2 to JPG"), ("cr3-to-jpg/", "CR3 to JPG"), ("canon-raw-exif-viewer/", "EXIF viewer")]
CRW_FEATURES = ["Convert Canon CRW, CR2 and CR3 RAW files to JPG, WebP or AVIF", "Full-resolution output: uses the camera's full-size JPEG when present, otherwise develops the RAW with LibRaw",
  "Runs entirely in the browser; files are never uploaded", "Whole folders and ZIP files", "Keeps camera details (EXIF) and can remove GPS location",
  "Copyright, watermark and file renaming", "Presets for Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram and the web",
  "Viewer with zoom, star ratings, pick and reject, histogram and clipping warnings", "Burst grouping with automatic sharpest-photo pick", "XMP sidecars for Lightroom, Capture One and Bridge"]
def canon_page(path, title, desc, og, ogd, app, lead, extra, faq, mode="", preset=""):
    return dict(path=path, mode=mode, preset=preset, title=title, desc=desc, og=og, ogd=ogd, app=app, features=CRW_FEATURES,
      howto=[("Add your Canon RAW files", "Drag CRW, CR2 or CR3 files, a folder or a ZIP onto the page, or use the Files, Folder or ZIP buttons."),
             ("Choose the output", "Pick a preset such as Original, Unsplash or Instagram, and decide whether to keep camera details, remove location, add copyright or a watermark."),
             ("Review and download", "Optionally rate and pick photos in the viewer, then download each JPG or press Download all for one ZIP.")],
      lead=lead, body=extra + """
  <section aria-labelledby="why">
    <h2 id="why">Everything around the drop box</h2>
    <ul class="ticks">
      <li><strong>Private.</strong> Photos are processed on your own device and never sent to a server.</li>
      <li><strong>Full size.</strong> CR2 and CR3 files contain a full-size JPEG that’s used directly. Older CRW files are developed from the RAW data with LibRaw.</li>
      <li><strong>Camera details kept.</strong> Shutter speed, aperture, ISO, lens and date are copied into each JPG; GPS is removed unless you switch it back on.</li>
      <li><strong>Presets.</strong> Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram 4:5 or a 2048 px WebP, with size warnings.</li>
      <li><strong>Copyright, watermark and rename.</strong> Your name in every file, an optional watermark, and names like <code>2026-11-24_R6_0042</code>.</li>
      <li><strong>Cull fast.</strong> Viewer with 100% zoom, stars, pick and reject, histogram, clipping warnings, burst grouping and XMP sidecars.</li>
    </ul>
  </section>""", faq=faq)
CANON_COMMON = [("Are my photos uploaded to a server?", "No. Everything runs in your browser, so your RAW files and JPGs never leave your device."),
                ("Is it free?", "Yes. It's free with no sign-up, no watermark of ours and no limit on the number of files.")]
CRW_PAGES = [
  canon_page("", "Canon RAW to JPG – CRW, CR2 &amp; CR3 Converter, Free &amp; Private | CRW2JPG",
    "Convert Canon CRW, CR2 and CR3 RAW files to full-size JPG in your browser. Free and private: nothing is uploaded. Folders and ZIPs, EXIF kept, stock presets and culling.",
    "CRW to JPG – free Canon RAW converter (CRW, CR2, CR3)", "Drop Canon CRW, CR2 or CR3 files, folders or ZIPs and get full-size JPGs. Runs in your browser — nothing is uploaded.",
    "Canon RAW to JPG Converter",
    "Convert Canon RAW photos to full-size JPG files, free and right in your browser: old CRW files from the first EOS digital cameras, CR2 and the newer CR3. Nothing is uploaded and there’s no sign-up.",
    """
  <section aria-labelledby="formats">
    <h2 id="formats">CRW, CR2 and CR3: every Canon RAW format</h2>
    <div class="scroll"><table>
      <thead><tr><th scope="col">Format</th><th scope="col">Cameras</th><th scope="col">How it’s converted</th></tr></thead>
      <tbody>
        <tr><td>CRW</td><td>EOS D30, D60, 10D, 300D and PowerShot G and Pro models (about 2000–2004)</td><td>Developed from RAW at full size</td></tr>
        <tr><td>CR2</td><td>EOS DSLRs from 2004, such as the 5D series, 6D, 7D and 80D</td><td>Camera’s full-size JPEG</td></tr>
        <tr><td>CR3</td><td>EOS R mirrorless cameras, M50, 90D and newer</td><td>Camera’s full-size JPEG</td></tr>
      </tbody>
    </table></div>
    <p class="small">More: <a href="cr2-to-jpg/">CR2 to JPG</a> · <a href="cr3-to-jpg/">CR3 to JPG</a>.</p>
  </section>""",
    CANON_COMMON + [("Can it open old CRW files from my first Canon DSLR?", "Yes. CRW files from cameras like the EOS 10D and 300D are developed from the RAW data at full size, so old archives become normal JPGs."), RAW_FAQ,
      ("Will the JPG be full resolution?", "Yes. CR2 and CR3 files contain a full-size JPEG from the camera, and CRW files are developed at full size."),
      ("Does it keep EXIF data like shutter speed and lens?", "Yes, when Camera info is switched on (the default). GPS location is removed unless you turn off No location."),
      ("Can I convert a whole folder or a ZIP?", "Yes. Drop a folder or ZIP onto the page, or use the Folder or ZIP buttons. Every CRW, CR2 and CR3 file inside is found, including subfolders.")]),
  canon_page("cr2-to-jpg/", "CR2 to JPG Converter – Free, Full Size &amp; Private | CRW2JPG",
    "Convert Canon CR2 RAW files to full-size JPG in your browser. Free, private and fast: uses the camera’s own full-size JPEG. Folders, ZIPs, EXIF kept.",
    "CR2 to JPG – free Canon CR2 converter", "Full-size JPGs from Canon CR2 files, converted privately in your browser.", "CR2 to JPG Converter",
    "Convert Canon CR2 RAW files to full-size JPGs in seconds. Every CR2 contains a full-size JPEG made by the camera, with your Picture Style and white balance; this tool saves it, with camera details, without uploading anything.",
    """
  <section aria-labelledby="cr2">
    <h2 id="cr2">About CR2 files</h2>
    <p>CR2 is the RAW format of Canon EOS DSLRs made from 2004 until the switch to CR3, including the 5D Mark II, III and IV, 6D, 7D Mark II, 80D and the Rebel/xxxD series. Because each CR2 holds a full-size camera JPEG, conversion is fast and the colours match the photo on the camera’s screen.</p>
  </section>""",
    CANON_COMMON + [("Will the colours match my camera?", "Yes. The JPG is the image your camera already processed, with your Picture Style and white balance."),
      ("Can I change exposure or white balance?", "No. To re-develop the RAW data use Canon Digital Photo Professional, Lightroom, Capture One or darktable.")]),
  canon_page("cr3-to-jpg/", "CR3 to JPG Converter – Free, Full Size &amp; Private | CRW2JPG",
    "Convert Canon CR3 RAW files from EOS R and newer cameras to full-size JPG in your browser. Free and private. Folders, ZIPs, EXIF kept, stock presets.",
    "CR3 to JPG – free Canon CR3 converter", "Full-size JPGs from Canon CR3 files, converted privately in your browser.", "CR3 to JPG Converter",
    "Convert Canon CR3 RAW files from EOS R mirrorless and newer DSLRs to full-size JPGs. CR3 files carry a full-size JPEG made by the camera, so conversion is quick, colours match the camera, and nothing is uploaded.",
    """
  <section aria-labelledby="cr3">
    <h2 id="cr3">About CR3 files</h2>
    <p>CR3 replaced CR2 in 2018. It’s used by EOS R cameras such as the R5, R6, R7, R8, R10 and R50, and by models like the M50 and 90D. C-RAW (compact RAW) CR3 files work too. Many apps and older computers still can’t open CR3, which is why converting to JPG is so common.</p>
  </section>""",
    CANON_COMMON + [("Does it work with C-RAW files?", "Yes. Compact C-RAW files are CR3 files too and contain the same full-size camera JPEG."),
      ("Why won’t my computer open CR3 files?", "CR3 needs up-to-date RAW support. Converting to JPG makes the photos open anywhere.")]),
  canon_page("canon-raw-exif-viewer/", "Canon RAW EXIF Viewer – CR3, CR2 &amp; CRW Details | CRW2JPG",
    "See the EXIF data inside Canon CR3, CR2 and CRW files: camera, lens, exposure, date, owner, GPS, histogram and preview size. Free and private.",
    "Canon RAW EXIF viewer", "Camera, lens, exposure, GPS and a histogram for Canon RAW files. Runs in your browser.", "Canon RAW EXIF Viewer",
    "See what’s inside your Canon RAW files: camera, lens, exposure, focal length, date, owner name and GPS location, with a histogram and clipping warnings. Drop the files and click any photo. Nothing is uploaded.",
    """
  <section aria-labelledby="what">
    <h2 id="what">What the viewer shows</h2>
    <ul class="ticks">
      <li><strong>Camera and lens.</strong> Model, serial number where recorded, firmware and lens.</li>
      <li><strong>Exposure.</strong> Shutter speed, aperture, ISO, exposure compensation, mode and metering.</li>
      <li><strong>Owner.</strong> The owner name set in the camera, when there is one.</li>
      <li><strong>Location.</strong> GPS from the camera or a paired phone, with a map link and removal on download.</li>
      <li><strong>Histogram and clipping.</strong> Blown highlights in red and crushed shadows in blue, right on the photo.</li>
    </ul>
  </section>""",
    CANON_COMMON + [("Can I see the Canon shutter count?", "Not here. Most Canon cameras don’t write the shutter count into their RAW files."),
      ("Can I remove GPS from my photos?", "Yes. Keep No location switched on and download your photos: the location is removed from every JPG.")], mode="exif"),
]

# ---------------- DNG, RAF, ORF, PEF: generated from one brand description each ----------------
def brand_pages(b):
    L, X = b["L"], b["label"]
    feats = [f"Convert {b['fmtname']} files to JPG, WebP or AVIF", "Full-resolution output: uses the camera's full-size JPEG when present, otherwise develops the RAW with LibRaw",
             "Runs entirely in the browser; files are never uploaded", "Whole folders and ZIP files", "Keeps camera details (EXIF) and can remove GPS location",
             "Copyright, watermark and file renaming", "Presets for Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram and the web",
             "Viewer with zoom, star ratings, pick and reject, histogram and clipping warnings", "Burst grouping with automatic sharpest-photo pick", "XMP sidecars for Lightroom, Capture One and Bridge"]
    how = [(f"Add your {X} files", f"Drag {X} files, a folder or a ZIP onto the page, or use the Files, Folder or ZIP buttons."),
           ("Choose the output", "Pick a preset such as Original, Unsplash or Instagram, and decide whether to keep camera details, remove location, add copyright or a watermark."),
           ("Review and download", "Optionally rate and pick photos in the viewer, then download each JPG or press Download all for one ZIP.")]
    common = [("Are my photos uploaded to a server?", f"No. Everything runs in your browser, so your {X} files and JPGs never leave your device."),
              ("Is it free?", "Yes. It's free with no sign-up, no watermark of ours and no limit on the number of files.")]
    tools = f"""
  <section aria-labelledby="why">
    <h2 id="why">Everything around the drop box</h2>
    <ul class="ticks">
      <li><strong>Private.</strong> Photos are processed on your own device and never sent to a server.</li>
      <li><strong>Full size.</strong> {b['fullsize']}</li>
      <li><strong>Camera details kept.</strong> Shutter speed, aperture, ISO, lens and date are copied into each JPG; GPS is removed unless you switch it back on.</li>
      <li><strong>Presets.</strong> Unsplash, Pexels, Adobe Stock, Shutterstock, Instagram 4:5 or a 2048 px WebP, with size warnings.</li>
      <li><strong>Copyright, watermark and rename.</strong> Your name in every file, an optional watermark, and names like <code>{b['rename']}</code>.</li>
      <li><strong>Cull fast.</strong> Viewer with 100% zoom, stars, pick and reject, histogram, clipping warnings, burst grouping and XMP sidecars.</li>
    </ul>
  </section>"""
    main = dict(path="", mode="", preset="", features=feats, howto=how, app=f"{L} to JPG Converter",
      title=f"{L} to JPG Converter – Free, Full Size &amp; Private | {L}2JPG",
      desc=f"Convert {b['fmtname']} files to full-size JPG in your browser. Free and private: nothing is uploaded. Folders and ZIPs, EXIF kept, stock presets, culling and ratings.",
      og=f"{L} to JPG – free {b['brand']} RAW to JPEG converter", ogd=f"Drop {X} files, folders or ZIPs and get full-size JPGs. Runs in your browser — nothing is uploaded.",
      lead=f"Convert {b['fmtname']} files to full-size JPGs, free and right in your browser. Nothing is uploaded and there’s no sign-up. Add single files, whole folders or ZIPs, then cull, rename, watermark and download the lot in one ZIP.",
      body=b["about"] + tools, faq=common + b["faq"] + [RAW_FAQ])
    exif = dict(path=b["exifpath"], mode="exif", preset="", app=f"{b['brand']} {X} EXIF Viewer",
      features=[f"Camera, lens, exposure, focal length and date for {X} files", "GPS location with map link, and removal before sharing", "Histogram with clipping warnings", "Shows the embedded preview size against the sensor size", "Runs in the browser; files are never uploaded"],
      howto=[(f"Drop your {X} files", f"Drag {X} files, a folder or a ZIP onto the page."), ("Open the viewer", "Click any photo to see its camera, lens, settings, location and histogram."), ("Copy or clean", "Copy the details as text, or download JPGs with location removed.")],
      title=f"{b['brand']} {X} EXIF Viewer – Camera, Lens, Settings &amp; GPS | {L}2JPG",
      desc=f"See the EXIF data inside {b['fmtname']} files: camera, lens, exposure, date, GPS location, histogram and preview size. Free, private, nothing uploaded.",
      og=f"{b['brand']} {X} EXIF viewer", ogd=f"Camera, lens, exposure, GPS and a histogram for every {X} file. Runs in your browser — nothing is uploaded.",
      lead=f"See what’s inside your {b['fmtname']} files: camera, lens, exposure, focal length, date and GPS location, with a histogram and clipping warnings. Drop the files and click any photo. Nothing is uploaded.",
      body=f"""
  <section aria-labelledby="what">
    <h2 id="what">What the viewer shows</h2>
    <ul class="ticks">
      <li><strong>Camera and lens.</strong> Model, serial number where recorded, firmware and lens.</li>
      <li><strong>Exposure.</strong> Shutter speed, aperture, ISO, exposure compensation, mode, metering and flash.</li>
      <li><strong>Location.</strong> GPS coordinates and altitude, with a map link, removed from downloads by default.</li>
      <li><strong>Preview size.</strong> Whether the {X} holds a full-size JPEG or only a smaller preview.</li>
      <li><strong>Histogram and clipping.</strong> Blown highlights in red and crushed shadows in blue, right on the photo.</li>
    </ul>
  </section>""",
      faq=[("What is EXIF data?", "EXIF is information your camera saves inside each photo: the camera and lens, exposure settings, date and time, and sometimes the location."),
           ("Are my photos uploaded?", "No. Everything happens in your browser."),
           ("Can I remove GPS from my photos?", "Yes. Keep No location switched on and download your photos: the location is removed from every JPG, and the other camera details are kept.")])
    stock = dict(path=b["stockpath"], mode="", preset="unsplash", app=f"{L} to JPG for Unsplash and Stock Sites",
      features=["Presets for Unsplash, Pexels, Adobe Stock and Shutterstock", f"Full-size output from {X} files", "Warns when a photo is below a site’s minimum size", "Keeps camera details, removes GPS, adds copyright", "Runs in the browser; files are never uploaded"],
      howto=[("Pick your site", "The Unsplash preset is selected; choose Pexels, Adobe Stock or Shutterstock from the preset button if you need another."), (f"Add your {X} files", "Drop files, a folder or a ZIP. Any photo too small for the site gets a warning badge."), ("Download and upload", "Press Download all, unzip, and upload the JPGs to the site.")],
      title=f"{L} to JPG for Unsplash &amp; Stock Sites – Free Converter | {L}2JPG",
      desc=f"Convert {b['fmtname']} files to full-size JPGs that pass Unsplash, Pexels, Adobe Stock and Shutterstock checks. Size warnings, EXIF kept, location removed.",
      og=f"{L} to JPG for Unsplash and stock sites", ogd="Presets for Unsplash, Pexels, Adobe Stock and Shutterstock that check every photo’s size. Runs in your browser.",
      lead=f"Stock and free-photo sites only take JPEGs. This page starts with the Unsplash preset selected: drop your {X} files and you get full-size, high-quality JPGs with camera details kept and location removed.",
      body=f"""
  <section aria-labelledby="rules">
    <h2 id="rules">What each site accepts</h2>
    {STOCK_TABLE}
    <p class="small">Rules from each site’s contributor help pages; check them before a big upload, as they change. Keep <strong>Full RAW</strong> on so small camera previews are developed at full size.</p>
  </section>
  <section aria-labelledby="tips">
    <h2 id="tips">Tips for photos that get accepted</h2>
    <ul class="ticks">
      <li><strong>Keep camera details.</strong> Unsplash shows camera, lens and settings on your photo page. Camera info is on by default.</li>
      <li><strong>Remove your location.</strong> No location is on by default.</li>
      <li><strong>Add your copyright.</strong> Use the Copyright button so your name travels with every file.</li>
      <li><strong>No watermarks for stock.</strong> Stock and free-photo sites reject watermarked images.</li>
    </ul>
  </section>""",
      faq=[("What size do Unsplash photos need to be?", "Unsplash asks for JPG photos of at least 5 megapixels."),
           (f"Do stock sites accept {X} files?", f"No. They take JPEG uploads for photos, so {X} files must be converted first.")])
    return [main, exif, stock]

DNG = dict(L="DNG", label="DNG", brand="Adobe", fmtname="DNG RAW", rename="2026-11-24_iPhone15Pro_0042",
  fullsize="Most DNGs include a large preview that’s used directly; when the preview is small, or missing, the RAW data is developed at full size with LibRaw.",
  exifpath="dng-exif-viewer/", stockpath="dng-to-jpg-for-unsplash/",
  about="""
  <section aria-labelledby="who">
    <h2 id="who">DNG files from phones, drones and cameras</h2>
    <p>DNG is Adobe’s open RAW format. You’ll get DNG files from iPhone ProRAW and Android phones such as Google Pixel and Samsung (Expert RAW), from DJI drones, from Leica and Ricoh/Pentax cameras, and from Adobe’s DNG Converter. Many apps and computers still won’t open them; this turns them into ordinary JPGs in seconds.</p>
  </section>""",
  faq=[("Does it work with iPhone ProRAW?", "Yes. ProRAW files are DNGs. The large preview inside is used, or the RAW data is developed when needed. Very new ProRAW files that use JPEG XL compression may fall back to the preview."),
       ("Can I convert DJI drone DNGs?", "Yes. DNGs from DJI Mavic, Air and Mini drones work the same way, and the drone’s GPS location is removed from downloads unless you switch No location off.")])
RAF = dict(L="RAF", label="RAF", brand="Fujifilm", fmtname="Fujifilm RAF RAW", rename="2026-11-24_X-T5_0042",
  fullsize="The camera’s JPEG inside each RAF keeps your Film Simulation look. When it’s smaller than the sensor, you can develop the RAW data at full size instead (neutral colours, no Film Simulation).",
  exifpath="fujifilm-raf-exif-viewer/", stockpath="raf-to-jpg-for-unsplash/",
  about="""
  <section aria-labelledby="fuji">
    <h2 id="fuji">Keep your Film Simulation, or go full size</h2>
    <p>RAF is the RAW format of Fujifilm X-series and GFX cameras, such as the X-T5, X-T50, X-H2, X-S20, X100VI and GFX100S II. Each RAF carries a JPEG rendered by the camera with your Film Simulation applied. If that preview is smaller than the sensor, each photo is marked <strong>RAW</strong> and developed at full size from the sensor data; switch off <strong>Full RAW</strong> in the top bar to keep the camera’s Film Simulation JPEG instead.</p>
  </section>""",
  faq=[("Will my Film Simulation be kept?", "In the camera’s own JPEG, yes. Photos developed from the RAW data use neutral colours, so turn off Full RAW if you prefer the Film Simulation look at the preview’s size."),
       ("Does it work with X-Trans sensors?", "Yes. X-Trans and Bayer RAF files are both supported, including compressed RAF.")])
ORF = dict(L="ORF", label="ORF", brand="Olympus", fmtname="Olympus and OM System ORF RAW", rename="2026-11-24_OM-1_0042",
  fullsize="The camera’s own JPEG is used when it’s full size; otherwise the RAW data is developed at full size with LibRaw.",
  exifpath="olympus-orf-exif-viewer/", stockpath="orf-to-jpg-for-unsplash/",
  about="""
  <section aria-labelledby="oly">
    <h2 id="oly">For Olympus and OM System cameras</h2>
    <p>ORF is the RAW format of Olympus and OM System cameras: the OM-1, OM-5 and OM-3, the OM-D E-M1, E-M5 and E-M10 series, and PEN models such as the E-P7 and PEN-F. Older ORF files can be hard to open in current apps; this converts them in your browser without installing anything.</p>
  </section>""",
  faq=[("Does it support OM System cameras?", "Yes. OM System bodies such as the OM-1 and OM-5 still save ORF files, and they work the same way as older Olympus files."),
       ("Can it open High Res Shot files?", "Yes, if your browser has enough memory: very large High Res Shot RAWs are developed at full size and can take longer.")])
PEF = dict(L="PEF", label="PEF", brand="Pentax", fmtname="Pentax PEF RAW", rename="2026-11-24_K-3III_0042",
  fullsize="The camera’s own JPEG is used when it’s full size; otherwise the RAW data is developed at full size with LibRaw.",
  exifpath="pentax-pef-exif-viewer/", stockpath="pef-to-jpg-for-unsplash/",
  about="""
  <section aria-labelledby="pentax">
    <h2 id="pentax">For Pentax DSLRs</h2>
    <p>PEF is Pentax’s own RAW format, used by DSLRs such as the K-1 Mark II, K-3 Mark III, KF, K-70 and the 645Z medium-format camera. Pentax cameras can also save DNG instead; for those files, use our sister site <a href="https://dng2jpg.com/">DNG2JPG</a>.</p>
  </section>""",
  faq=[("My Pentax saves DNG, not PEF. What should I use?", "Use DNG2JPG.com, which works the same way for DNG files."),
       ("Does it work with the 645Z?", "Yes. Large medium-format PEF files are supported; developing them from RAW takes longer.")])
DNG_PAGES, RAF_PAGES, ORF_PAGES, PEF_PAGES = brand_pages(DNG), brand_pages(RAF), brand_pages(ORF), brand_pages(PEF)
nav3 = lambda b: [("", "Converter"), (b["exifpath"], "EXIF viewer"), (b["stockpath"], "For Unsplash & stock")]

SITES = {
  "nef2jpg": dict(name="NEF2JPG", L="NEF", label="NEF", brand="nikon", brandtxt="Nikon", exts="nef,nrw", exttxt="NEF or NRW", nav=NEF_NAV, pages=NEF_PAGES, alt="NEF to JPG"),
  "arw2jpg": dict(name="ARW2JPG", L="ARW", label="ARW", brand="sony", brandtxt="Sony", exts="arw,srf,sr2", exttxt="ARW", nav=ARW_NAV, pages=ARW_PAGES, alt="ARW to JPG"),
  "crw2jpg": dict(name="CRW2JPG", L="CRW", label="Canon RAW", brand="canon", brandtxt="Canon", exts="crw,cr2,cr3", exttxt="CRW, CR2 or CR3", nav=CRW_NAV, pages=CRW_PAGES, alt="CRW to JPG"),
  "dng2jpg": dict(name="DNG2JPG", L="DNG", label="DNG", brand="dng", brandtxt="DNG", legal="Not affiliated with Adobe. DNG is a trademark of Adobe.", exts="dng", exttxt="DNG", nav=nav3(DNG), pages=DNG_PAGES, alt="DNG to JPG"),
  "raf2jpg": dict(name="RAF2JPG", L="RAF", label="RAF", brand="fujifilm", brandtxt="Fujifilm", exts="raf", exttxt="RAF", nav=nav3(RAF), pages=RAF_PAGES, alt="RAF to JPG"),
  "orf2jpg": dict(name="ORF2JPG", L="ORF", label="ORF", brand="olympus", brandtxt="Olympus", legal="Not affiliated with OM Digital Solutions or Olympus. Olympus and OM System are trademarks of their owners.", exts="orf,ori", exttxt="ORF", nav=nav3(ORF), pages=ORF_PAGES, alt="ORF to JPG"),
  "pef2jpg": dict(name="PEF2JPG", L="PEF", label="PEF", brand="pentax", brandtxt="Pentax", legal="Not affiliated with Ricoh Imaging. Pentax is a trademark of its owner.", exts="pef", exttxt="PEF", nav=nav3(PEF), pages=PEF_PAGES, alt="PEF to JPG"),
}

def jsonld(S, p):
    url = f"{SITE}/{p['path']}"
    graph = [
      {"@type": "WebSite", "@id": f"{SITE}/#website", "url": f"{SITE}/", "name": S["name"], "alternateName": S["alt"], "inLanguage": "en-GB"},
      {"@type": "WebApplication", "@id": f"{url}#app", "name": html.unescape(p["app"]), "url": url, "applicationCategory": "MultimediaApplication", "operatingSystem": "Any (web browser)",
       "browserRequirements": "Requires JavaScript and a modern browser", "isAccessibleForFree": True, "inLanguage": "en-GB", "image": f"{SITE}/og-image.png",
       "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GBP"}, "featureList": p["features"], "isPartOf": {"@id": f"{SITE}/#website"}},
      {"@type": "HowTo", "name": html.unescape(p["app"]), "totalTime": "PT1M", "step": [{"@type": "HowToStep", "position": i + 1, "name": n, "text": t} for i, (n, t) in enumerate(p["howto"])]},
      {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]},
    ]
    if p["path"]:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": S["name"], "item": f"{SITE}/"},
                                                                     {"@type": "ListItem", "position": 2, "name": html.unescape(p["app"]), "item": url}]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("<", "\\u003c")

def build(key, S, p):
    R = "../" * p["path"].count("/"); home = R or "./"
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
<script type="application/ld+json">{jsonld(S, p)}</script>"""
    nav = "".join(f'<a href="{(R + h) or home}"' + (' aria-current="page"' if h == p["path"] else "") + f">{t}</a>" for h, t in S["nav"])
    steps = "".join(f"<li><strong>{n}.</strong> {t}</li>" for n, t in p["howto"])
    faq = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in p["faq"])
    footnav = "".join(f'<a href="{(R + h) or home}">{t}</a>' for h, t in S["nav"]) + f'<a href="{R}#privacy">Privacy</a>'
    h1 = html.unescape(p["app"]) if (p["path"] or key != "nef2jpg") else "NEF to JPG converter"
    article = f"""<article class="seo" id="guide">
  <h1>{html.escape(h1)}</h1>
  <p class="lead">{p['lead']}</p>
  <section aria-labelledby="steps"><h2 id="steps">How it works</h2><ol class="steps">{steps}</ol></section>
{p['body']}
  <section aria-labelledby="faq"><h2 id="faq">Frequently asked questions</h2>{faq}</section>
  <footer class="foot">
    <nav aria-label="More tools">{footnav}</nav>
    <p id="privacy"><strong>Privacy.</strong> Photos never leave your device. To count visits, this site records anonymous, cookie-free statistics: the page, approximate location from your network, device type and browser. Your IP address is not stored. The photo of the day is loaded from Unsplash.</p>
    <p class="sister">More free converters: {{SISTERS}}</p>
    <p>© <span id="yr">2026</span> {S['name']} · {S.get('legal') or ('Not affiliated with ' + S['brandtxt'] + '. ' + S['brandtxt'] + ' is a trademark of its owner.')}""" + ("" if key == "nef2jpg" else """ RAW development uses <a href="{R}raw/LICENSE.txt">LibRaw</a> (LGPL 2.1).""".replace("{R}", R)) + """</p>
  </footer>
</article>"""
    article = article.replace("{SISTERS}", " · ".join(f'<a href="https://{k}.com/">{v["name"]}</a>' for k, v in SITES.items() if k != key))
    if key == "nef2jpg": article = article.replace("Not affiliated with Nikon. Nikon is a trademark of its owner.", "Not affiliated with Nikon Corporation. Nikon is a trademark of its owner.")
    body = f' data-brand="{S["brand"]}" data-ext="{S["exts"]}" data-label="{S["label"]}"' + (f' data-mode="{p["mode"]}"' if p["mode"] else "") + (f' data-preset="{p["preset"]}"' if p["preset"] else "")
    accept = ",".join(f".{e},.{e.upper()}" for e in S["exts"].split(","))
    out = (TPL.replace("{{HEAD}}", head).replace("{{NAV}}", nav).replace("{{ARTICLE}}", article).replace("{{BODY}}", body)
           .replace("{{HOME}}", home).replace("{{R}}", R).replace("{{NAME}}", S["name"]).replace("{{L}}", S["L"]).replace("{{LABEL}}", S["label"])
           .replace("{{BRANDTXT}}", S["brandtxt"]).replace("{{EXTTXT}}", S["exttxt"]).replace("{{ACCEPT}}", accept))
    f = root / "sites" / key / p["path"] / "index.html"
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(out, encoding="utf-8")
    print("wrote", f.relative_to(root))

for key, S in SITES.items():
    for p in S["pages"]: build(key, S, p)
    urls = "\n".join(f'  <url><loc>{SITE}/{p["path"]}</loc><lastmod>{TODAY}</lastmod><changefreq>monthly</changefreq><priority>{"1.0" if not p["path"] else "0.8"}</priority></url>' for p in S["pages"])
    (root / "sites" / key / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n', encoding="utf-8")
    print("wrote", key, "sitemap")
