// Netlify build step. Combines shared/ (the app) with sites/<name>/ (that site's pages and branding) into dist/,
// then fills in the site's address. All three Netlify projects build from this one repo; Netlify's SITE_NAME
// variable (the project name: nef2jpg, arw2jpg or crw2jpg) picks the site.
// Local use: node scripts/assemble.mjs arw2jpg [https://arw2jpg.com]
import { cpSync, rmSync, existsSync, readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const want = process.argv[2] || process.env.SITE_NAME || "nef2jpg";
const site = existsSync(join("sites", want)) ? want : "nef2jpg";
if (site !== want) console.warn(`assemble: no sites/${want}, building nef2jpg`);
rmSync("dist", { recursive: true, force: true });
cpSync("shared", "dist", { recursive: true });
cpSync(join("sites", site), "dist", { recursive: true });
const url = (process.argv[3] || process.env.URL || "").replace(/\/+$/, "");
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
let n = 0;
if (/^https?:\/\/[^/]+$/.test(url)) {
  for (const f of walk("dist").filter((f) => /\.(html|xml|txt)$/.test(f))) {
    const s = readFileSync(f, "utf8");
    if (s.includes("__SITE__")) { writeFileSync(f, s.replaceAll("__SITE__", url)); n++; }
  }
} else console.warn("assemble: no site address given, leaving __SITE__ placeholders in place.");
console.log(`assemble: built ${site} into dist/ (${walk("dist").length} files, address set in ${n})`);
