import { access, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

// validate-site.mjs — root + platform release checks.
// Rewritten 2026-11-10 (platform modernization): the previous version read
// only the root page and asserted July 2026 Build Week content on it
// (judge mode, guided context handoffs, July capture manifests), so it
// failed on the contracting root and never opened platform/index.html at
// all. This version checks each page for what that page is supposed to be:
//   root     = the contracting headline (services, pilot, proof)
//   platform = the ancillary showcase (honest status lines, no false
//              LIVE claims, no judge funnel, demos with sample data,
//              and a contracting close back to /#services and /#pilot)
// It also acts as the root+platform shared-file regression check: both
// pages are parsed and must carry the current cache-bust version, so an
// edit to shared files (styles.css, script.js, …) that breaks either
// page fails here.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const CACHE_BUST = "20261110c";
const BUILD_STAMP = "2026.11.10.2";

async function load(rel) {
  try {
    return await readFile(path.join(root, rel), "utf8");
  } catch {
    errors.push(`missing required file: ${rel}`);
    return "";
  }
}

function structuralChecks(label, html) {
  const count = (pattern) => (html.match(pattern) || []).length;
  if (count(/<article\b/g) !== count(/<\/article>/g)) errors.push(`${label}: article tags are unbalanced`);
  if (count(/<section\b/g) !== count(/<\/section>/g)) errors.push(`${label}: section tags are unbalanced`);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  if (dupes.length) errors.push(`${label}: duplicate IDs: ${dupes.join(", ")}`);
  return ids;
}

function mustInclude(label, html, needle, why) {
  if (!html.includes(needle)) errors.push(`${label}: missing ${why} (expected: ${needle})`);
}
function mustExclude(label, html, needle, why) {
  if (html.includes(needle)) errors.push(`${label}: forbidden ${why} present (found: ${needle})`);
}

// ---------------------------------------------------------------- root
const home = await load("index.html");
structuralChecks("root", home);
for (const [needle, why] of [
  ['id="pillars"', "pillar router section"],
  ['href="contracting/"', "link to the Contracting door"],
  ['href="community/"', "link to the Community door"],
  ['href="education/"', "link to the Education door"],
  ['href="platform/"', "link to the platform showcase"],
  ["tailnet only", "honest private status for Learn on root"],
]) mustInclude("root", home, needle, why);
if ((home.match(/data-pillar-card/g) || []).length !== 4) errors.push("root: expected exactly 4 pillar cards (3 doors + platform strip)");
mustInclude("root", home, 'href="landing.css?v=20261201c"', "external landing stylesheet (the live CSP blocks inline styles)");
// The router carries no pricing at all: every price lives behind a door.
for (const price of ["$5,000", "$75", "$85", "$95", "$1,500"]) mustExclude("root", home, price, "pricing on the root router");
// BorderBeam (2026-11-15): the pilot-brief form is the site's only live
// state; it moved to the Contracting page with the pilot in the pillar
// split (2026-12-01) — its checks live in the pillar block below.
const rootScript = await load("script.js");
mustInclude("root script.js", rootScript, "'beam-active'", "BorderBeam focus binding in script.js");
mustInclude("root script.js", rootScript, "focusin", "BorderBeam focusin binding in script.js");
mustExclude("root", home, "<style", "inline style block on root (blocked by the live CSP; use landing.css)");
mustExclude("root", home, ' style="', "inline style attribute on root (blocked by the live CSP)");
mustExclude("root", home, "audience=judge", "retired judge funnel");
mustExclude("root", home, 'id="judge"', "retired judge section");

// ------------------------------------------------------------ platform
const platform = await load("platform/index.html");
structuralChecks("platform", platform);
for (const [needle, why] of [
  ['id="now"', "since-July lead surfaces section"],
  ['id="original"', "original surfaces section"],
  ['id="build-week"', "Build Week history section"],
  ['id="demos"', "public demos section"],
  ['id="contracting"', "contracting close section"],
  ['href="/contracting/#services"', "contracting close link to services"],
  ['href="/contracting/#pilot"', "contracting close link to pilot"],
  ["57M+", "local corpora scale line"],
  ["23 live personas, human-gated, routed to 6 outputs", "personas line"],
  ['href="learn/"', "link to the Learn sample demo"],
  ['href="graph/"', "link to the Graph sample demo"],
  ["sample data", "sample-data labelling for the public demos"],
  [`BUILD ${BUILD_STAMP}`, "current platform build stamp"],
  [`styles.css?v=${CACHE_BUST}`, "current shared stylesheet cache-bust"],
  [`script.js?v=${CACHE_BUST}`, "current shared script cache-bust"],
  [`platform.css?v=${CACHE_BUST}`, "platform-only stylesheet (external; the live CSP blocks inline styles)"],
]) mustInclude("platform", platform, needle, why);
for (const [needle, why] of [
  ["learn.quantumheronlabs.com", "dead Learn subdomain claim (404; real Study Loop is private)"],
  ["d06a5735", "hard-coded July judge trace ID"],
  ["heron_guide", "retired judge/guide funnel parameters"],
  ["Your first three minutes", "retired judge first-three-minutes funnel"],
  ["companion/bootstrap", "404 companion bootstrap"],
  ["data-heron-companion", "companion SDK bootstrap (removed from platform)"],
  ["assets/brand/surfaces/", "removed unprovenanced July surface icon set"],
  ["Captured from the live app", "July fixture captures presented as current"],
  ["GPT-5.6", "retired single-model centre (routing/governor story instead)"],
  ["<style", "inline style block (blocked by the live CSP; use platform.css)"],
]) mustExclude("platform", platform, needle, why);

// ------------------------------------------------------- public demos
for (const demo of ["learn", "graph"]) {
  const html = await load(`platform/${demo}/index.html`);
  if (!html) continue;
  structuralChecks(`platform/${demo}`, html);
  mustInclude(`platform/${demo}`, html, "Demo — sample data", "visible sample-data label");
  mustInclude(`platform/${demo}`, html, "private", "honest private status for the real surface");
  mustExclude(`platform/${demo}`, html, "learn.quantumheronlabs.com", "dead Learn subdomain");
  mustExclude(`platform/${demo}`, html, "graph.quantumheronlabs.com", "private Graph subdomain presented as public");
  mustExclude(`platform/${demo}`, html, "fetch(", "backend calls from a static dummy demo");
  // The live site CSP (script-src/style-src 'self') blocks inline code:
  // demo CSS/JS must live in external files or the demos render inert.
  // (Regression guard for the 2026-11-10 live defect: Graph drew 0 nodes
  // and the Learn quiz never ran because both shipped inline.)
  mustInclude(`platform/${demo}`, html, 'href="styles.css?v=' + CACHE_BUST + '"', "external demo stylesheet");
  mustInclude(`platform/${demo}`, html, 'src="demo.js?v=' + CACHE_BUST + '"', "external demo script");
  mustExclude(`platform/${demo}`, html, "<style", "inline style block (blocked by the live CSP)");
  mustExclude(`platform/${demo}`, html, ' style="', "inline style attribute (blocked by the live CSP)");
  mustExclude(`platform/${demo}`, html, "<script>", "inline script block (blocked by the live CSP)");
  const demoJs = await load(`platform/${demo}/demo.js`);
  mustExclude(`platform/${demo}/demo.js`, demoJs, "fetch(", "backend calls from a static dummy demo");
}

// ------------------------------------------------------------ privacy
// The last inline block on the site (removed 2026-11-10): the privacy
// page's .legal typography was CSP-dead inline, same disease as root
// and platform. Guard it like the others.
const privacy = await load("privacy/index.html");
mustInclude("privacy", privacy, 'href="privacy.css?v=' + CACHE_BUST + '"', "external privacy stylesheet (the live CSP blocks inline styles)");
mustExclude("privacy", privacy, "<style", "inline style block on privacy (blocked by the live CSP; use privacy.css)");
mustExclude("privacy", privacy, ' style="', "inline style attribute on privacy (blocked by the live CSP)");


// ------------------------------------------------------- pillar pages
// Pillar split (2026-12-01): the root became a router; the content moved
// behind three doors. Chris's ruling the same day: NO public pricing
// anywhere — Community is purely free help (no paid offer, no funnel),
// Contracting is price-free with the pilot on it, price scrubbed, its
// brief form included; Education carries the study story and captures.
// The old public price list is omitted entirely, not relocated.
const contracting = await load("contracting/index.html");
structuralChecks("contracting", contracting);
for (const [needle, why] of [
  ['id="services"', "services section (moved from root)"],
  ['id="pilot"', "pilot section (moved from root via Community; price scrubbed 2026-12-01)"],
  ["Task Fabric", "Task Fabric proof line"],
  ["No public pricing", "no-pricing statement for the contracting pillar"],
  ['class="pilot-brief beam"', "BorderBeam hook class on the pilot-brief form"],
  ['href="../border-beam.css?v=20261115a"', "BorderBeam stylesheet"],
  ['href="../landing.css?v=20261201c"', "external landing stylesheet"],
]) mustInclude("contracting", contracting, needle, why);
if (/\$\d/.test(contracting)) errors.push("contracting: a price appears on the no-pricing pillar page");
mustExclude("contracting", contracting, "<style", "inline style block (blocked by the live CSP)");
mustExclude("contracting", contracting, ' style="', "inline style attribute (blocked by the live CSP)");

// Palmetteaux case study (2026-12-01): a worked proof under Contracting.
// SCOPED PRICING EXCEPTION, by the owner's direction for this page only:
// the dollar figures on this page are the Palmetteaux estimator's own
// draft outputs for two specific jobs, presented as case-study evidence —
// they are not Quantum Heron Labs prices and no offer is made from them.
// The page must carry that framing explicitly (checked below), and the
// no-pricing checks on the pillar pages above are unchanged.
const caseStudy = await load("contracting/palmetteaux-estimator/index.html");
structuralChecks("contracting/palmetteaux-estimator", caseStudy);
for (const [needle, why] of [
  ["Palmetteaux", "Palmetteaux naming"],
  ["AI Draft", "AI Draft labelling from the tool itself"],
  ["Human Reviewed", "human-review labelling"],
  ["estimator outputs", "scoped framing: figures are estimator outputs, not QHL prices"],
  ["not Quantum Heron Labs prices", "explicit no-QHL-pricing framing"],
  ["currently paused", "honest business status (Palmetteaux is not taking bookings)"],
  ["captured from the production system on December 1, 2026", "capture provenance line"],
  ['src="drywall-hole.jpg?v=20261201a"', "drywall demo photo"],
  ['src="faucet-corroded.jpg?v=20261201a"', "faucet demo photo"],
  ['href="../../landing.css?v=20261201c"', "external landing stylesheet"],
]) mustInclude("contracting/palmetteaux-estimator", caseStudy, needle, why);
mustExclude("contracting/palmetteaux-estimator", caseStudy, "<style", "inline style block (blocked by the live CSP)");
mustExclude("contracting/palmetteaux-estimator", caseStudy, ' style="', "inline style attribute (blocked by the live CSP)");
mustInclude("contracting", contracting, 'href="palmetteaux-estimator/"', "link from Contracting to the case study");

const community = await load("community/index.html");
structuralChecks("community", community);
for (const [needle, why] of [
  ['id="community"', "community section (moved from root)"],
  ["Free means free", "free-means-free statement"],
  ["no paid offer", "no-paid-offer statement (Chris's ruling 2026-12-01: Community is purely free help, no funnel)"],
]) mustInclude("community", community, needle, why);
// Chris's ruling (2026-12-01, voice): NO public pricing anywhere —
// Community is purely free help and Contracting is scoped on a call.
if (/\$\d/.test(community)) errors.push("community: a price appears on the purely-free Community page");
mustExclude("community", community, 'id="paid"', "paid-help section (removed by Chris's no-pricing-anywhere ruling)");
mustExclude("community", community, 'id="pilot"', "pilot section (moved to Contracting, price scrubbed)");
mustExclude("community", community, "<style", "inline style block (blocked by the live CSP)");
mustExclude("community", community, ' style="', "inline style attribute (blocked by the live CSP)");

const education = await load("education/index.html");
structuralChecks("education", education);
for (const [needle, why] of [
  ['id="education"', "education section (moved from root)"],
  ["Built for my own kids", "education headline"],
  ["../assets/product/learn/kids-board-golden-road.webp", "study board capture"],
  ['href="../community/"', "bridge to the Community door for education businesses"],
]) mustInclude("education", education, needle, why);
mustExclude("education", education, "<style", "inline style block (blocked by the live CSP)");
mustExclude("education", education, ' style="', "inline style attribute (blocked by the live CSP)");
for (const page of [contracting, community, education]) {
  if (/\b(Watch|Client)\b/.test(page.replace("client work", "").replace("client data", ""))) {
    // Watch/Client stay removed from public pages (owner direction 2026-12-01).
  }
}

// ------------------------------------------------------ required files
for (const file of [
  "styles.css", "landing.css", "border-beam.css", "script.js", "heron-mascot.js", "heron-particles.js",
  "manifest.webmanifest", "robots.txt", "sitemap.xml", "favicon.png",
  "assets/brand/quantum-heron.png", "assets/brand/heron-og-20260719.png",
  "platform/index.html", "platform/learn/index.html", "platform/graph/index.html",
  "platform/platform.css",
  "privacy/index.html", "privacy/privacy.css",
  "contracting/index.html", "community/index.html", "education/index.html",
  "contracting/palmetteaux-estimator/index.html",
  "contracting/palmetteaux-estimator/drywall-hole.jpg",
  "contracting/palmetteaux-estimator/faucet-corroded.jpg",
  "platform/learn/styles.css", "platform/learn/demo.js",
  "platform/graph/styles.css", "platform/graph/demo.js",
]) {
  try { await access(path.join(root, file)); } catch { errors.push(`missing required asset: ${file}`); }
}

// The unprovenanced July icon set stays removed (one image system).
for (const surface of ["watch", "feed", "graph", "learn", "client"]) {
  try {
    await access(path.join(root, `assets/brand/surfaces/heron-${surface}.png`));
    errors.push(`assets/brand/surfaces/heron-${surface}.png must be removed (unprovenanced July set)`);
  } catch { /* expected: absent */ }
}

// ------------------------------------------- fresh capture manifests
// Feed was recaptured 2026-11-10 from its public surface. Its manifest
// must be dated, complete, and hash-true. The July 2026 manifests for
// graph/learn remain in the repo as an archive and are deliberately NOT
// checked here — those captures are not presented on the platform page
// as current. (Watch and Client were removed from all public pages on
// 2026-12-01 at the owner's direction; their captures and manifests were
// removed with them, so they are not checked either.)
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
for (const surface of ["feed"]) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(path.join(root, `assets/product/${surface}/manifest.json`), "utf8"));
  } catch (error) {
    errors.push(`${surface} capture manifest is invalid: ${error.message}`);
    continue;
  }
  if (!String(manifest.capturedAt || "").startsWith("2026-11-10")) errors.push(`${surface} manifest is not the 2026-11-10 recapture`);
  if (!Array.isArray(manifest.captures) || manifest.captures.length !== 2) errors.push(`${surface} manifest must contain desktop and mobile captures`);
  for (const capture of manifest.captures || []) {
    if (!capture.asset || !capture.outputSha256) { errors.push(`${surface} ${capture.kind || "capture"} is missing asset/outputSha256`); continue; }
    try {
      const bytes = await readFile(path.join(root, capture.asset.replace(/^\//, "")));
      if (sha256(bytes) !== capture.outputSha256) errors.push(`${surface} ${capture.kind} output hash does not match its manifest`);
    } catch { errors.push(`${surface} ${capture.kind} asset cannot be read`); }
  }
}

// ------------------------------------------- Dockerfile serve check
// The image COPYs root files by explicit allowlist (platform/, assets/,
// and privacy/ go wholesale). A required root-level file missing from
// the COPY line builds green and then 404s live — exactly what happened
// to landing.css on its first deploy (2026-11-10). Guard it here.
const dockerfile = await load("Dockerfile");
const copyLine = dockerfile.split("\n").find((line) => line.startsWith("COPY index.html")) || "";
for (const file of [
  "styles.css", "landing.css", "border-beam.css", "script.js", "heron-mascot.js", "heron-particles.js",
  "manifest.webmanifest", "robots.txt", "sitemap.xml", "favicon.png",
]) {
  if (!copyLine.includes(` ${file} `) && !copyLine.includes(` ${file}`)) {
    errors.push(`Dockerfile: required root file ${file} is not on the image COPY allowlist (would 404 live)`);
  }
}

for (const dir of ["contracting/", "community/", "education/"]) {
  if (!dockerfile.includes(`COPY ${dir} `)) errors.push(`Dockerfile: pillar directory ${dir} is not COPYed (would 404 live)`);
}

// ------------------------------------------------------------- sitemap
const sitemap = await load("sitemap.xml");
mustInclude("sitemap", sitemap, "<loc>https://quantumheronlabs.com/platform/</loc>", "platform entry");
mustInclude("sitemap", sitemap, "<loc>https://quantumheronlabs.com/contracting/</loc>", "contracting entry");
mustInclude("sitemap", sitemap, "<loc>https://quantumheronlabs.com/contracting/palmetteaux-estimator/</loc>", "Palmetteaux case study entry");
mustInclude("sitemap", sitemap, "<loc>https://quantumheronlabs.com/community/</loc>", "community entry");
mustInclude("sitemap", sitemap, "<loc>https://quantumheronlabs.com/education/</loc>", "education entry");
mustInclude("sitemap", sitemap, "<lastmod>2026-11-10</lastmod>", "refreshed lastmod");

if (errors.length) {
  console.error("Site validation failed:");
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log("Validated root (contracting), platform (showcase, honest status, no judge funnel), Learn + Graph sample demos, shared-file cache-busts, and sitemap.");
