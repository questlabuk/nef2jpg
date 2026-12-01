// Netlify "ignore" check: exit 0 skips this site's build, exit 1 builds it.
// A site rebuilds only when shared code or its own folder changed, so a push touching one site doesn't redeploy (and bill) all seven.
import { execSync } from "node:child_process";
const site = process.env.SITE_NAME || "nef2jpg";
const from = process.env.CACHED_COMMIT_REF, to = process.env.COMMIT_REF;
const build = (why) => { console.log(`ignore-build: building ${site} (${why})`); process.exit(1); };
if (!from || !to || from === to) build("first build, manual deploy or settings change");
let files;
try { files = execSync(`git diff --name-only ${from} ${to}`, { encoding: "utf8" }).split("\n").filter(Boolean); }
catch { build("could not compare commits"); }
const shared = /^(shared\/|src\/|netlify\/|netlify\.toml$|package(-lock)?\.json$|scripts\/(assemble|ignore-build)\.mjs$)/;
// the photo-of-the-day function is only used on nef2jpg.com (the other sites read it from there)
const onlyNef = (f) => f === "netlify/functions/photo.mjs";
const hit = files.find((f) => (onlyNef(f) ? site === "nef2jpg" : shared.test(f)) || f.startsWith(`sites/${site}/`));
if (hit) build(`changed: ${hit}`);
console.log(`ignore-build: skipping ${site}, nothing it uses changed`);
process.exit(0);
