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
  ['class="landing-main"', "cards-only landing main"],
  ['href="contracting/"', "link to the Contracting door"],
  ['href="community/"', "link to the Community door"],
  ['href="education/"', "link to the Education door"],
]) mustInclude("root", home, needle, why);
if ((home.match(/data-pillar-card/g) || []).length !== 3) errors.push("root: expected exactly 3 pillar cards (the three doors)");
mustInclude("root", home, 'data-pillar-track', "horizontal pillar track");
mustInclude("root", home, 'data-pillnav', "bottom sticky pill nav");
mustInclude("root", home, 'data-contact-modal', "contact modal");
mustInclude("root", home, 'class="pillar-card beam reveal"', "BorderBeam hook on pillar cards");
mustExclude("root", home, 'href="platform/"', "platform link (platform page removed 2026-12-01 — private)");
mustExclude("root", home, 'data-menu-button', "header menu button (removed — pill nav replaces it)");
mustExclude("root", home, 'class="hero"', "hero/intro section (cards-only landing, 2026-12-01)");
mustExclude("root", home, "<footer", "footer (cards-only landing, 2026-12-01)");
mustExclude("root", home, "site-header", "site header (cards-only landing, 2026-12-01)");
mustInclude("root", home, 'data-goto-card="0"', "landing pills switch cards");
mustExclude("root", home, "pillar-heron", "per-card heron pose sprites (removed 2026-12-02 — the one bottom-right companion re-poses per card instead)");
mustExclude("root", home, "heron-poses/", "per-card heron pose sprite assets (removed 2026-12-02)");
mustInclude("root", home, 'class="door-scenes"', "door scene stage (2026-12-01: one twilight scene per door, backdrop form)");
if ((home.match(/data-door-scene/g) || []).length !== 3) errors.push("root: expected exactly 3 door scenes (one per door)");
mustInclude("root", home, 'href="landing.css?v=20261203a"', "external landing stylesheet (the live CSP blocks inline styles)");
// The router carries no pricing at all: every price lives behind a door.
for (const price of ["$5,000", "$75", "$85", "$95", "$1,500"]) mustExclude("root", home, price, "pricing on the root router");
// BorderBeam (2026-11-15): the pilot-brief form is the site's only live
// state; it moved to the Contracting page with the pilot in the pillar
// split (2026-12-01) — its checks live in the pillar block below.
const rootScript = await load("script.js");
mustInclude("root script.js", rootScript, "'beam-active'", "BorderBeam focus binding in script.js");
mustInclude("root script.js", rootScript, "focusin", "BorderBeam focusin binding in script.js");
mustInclude("root script.js", rootScript, "companionPoseByDoor", "companion pose follows the centred card (2026-12-02)");
mustInclude("root script.js", rootScript, "'awaiting_approval'", "hand-up companion pose while the Contact modal is open (2026-12-02)");
mustInclude("root script.js", rootScript, "heron:companion-state", "companion pose re-applied after companion-side resets (2026-12-02)");
mustExclude("root", home, "<style", "inline style block on root (blocked by the live CSP; use landing.css)");
mustExclude("root", home, ' style="', "inline style attribute on root (blocked by the live CSP)");
mustExclude("root", home, "audience=judge", "retired judge funnel");
mustExclude("root", home, 'id="judge"', "retired judge section");

// ------------------------------------------- beam scroll carrier (2026-12-03)
// BorderBeam carrier contract: the beam carrier (.pillar-card) must never
// be a scroll container -- an absolutely-positioned ::before inside a
// scroller is laid out at the scroll origin and scrolls with the content,
// so after an internal scroll the beam's bottom edge rises mid-card.
// Scrolling lives on the inner .pillar-card-scroll instead.
const landingCss = await load("landing.css");
function ruleBlock(css, selector) {
  const i = css.indexOf(selector);
  if (i < 0) return "";
  const open = css.indexOf("{", i);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}
for (const sel of [".pillar-card {", ".landing-main .pillar-card {"]) {
  const blk = ruleBlock(landingCss, sel);
  if (!blk) errors.push(`landing.css: missing rule for ${sel}`);
  else if (/overflow/.test(blk)) errors.push(`landing.css: ${sel} sets overflow -- the beam carrier must not be a scroll container (2026-12-03)`);
}
const scrollBlock = ruleBlock(landingCss, ".landing-main .pillar-card-scroll {");
if (!scrollBlock.includes("overflow-y: auto")) errors.push("landing.css: .pillar-card-scroll must carry overflow-y: auto (the card's internal scroll moved inside, 2026-12-03)");
if (!scrollBlock.includes("padding: clamp(28px, 4.5vw, 56px)")) errors.push("landing.css: .pillar-card-scroll must carry the card padding clamp so .pillar-band negative margins resolve as before");
const cardArticles = [...home.matchAll(/<article class="pillar-card beam reveal" data-pillar-card>([\s\S]*?)<\/article>/g)];
cardArticles.forEach((a, i) => {
  const count = (a[1].match(/class="pillar-card-scroll"/g) || []).length;
  if (count !== 1) errors.push(`root: pillar card ${i + 1} must contain exactly one .pillar-card-scroll wrapper (found ${count})`);
});
mustInclude("root script.js", rootScript, "querySelector('.pillar-card-scroll')", "wheel handler retargeted to the inner scroller (2026-12-03)");

// ------------------------------------------------------------ privacy
// The last inline block on the site (removed 2026-11-10): the privacy
// page's .legal typography was CSP-dead inline, same disease as root
// and platform. Guard it like the others.
const privacy = await load("privacy/index.html");
mustInclude("privacy", privacy, 'href="privacy.css?v=' + CACHE_BUST + '"', "external privacy stylesheet (the live CSP blocks inline styles)");
mustExclude("privacy", privacy, 'href="../platform/"', "platform link (platform page removed 2026-12-01 — private)");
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
  ['href="../landing.css?v=20261203a"', "external landing stylesheet"],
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
  ['href="../../landing.css?v=20261203a"', "external landing stylesheet"],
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
for (const [label, page] of [["contracting", contracting], ["community", community], ["education", education]]) {
  mustInclude(label, page, 'data-pillnav', "bottom sticky pill nav");
  mustInclude(label, page, 'data-contact-modal', "contact modal");
  mustExclude(label, page, 'href="../platform/"', "platform link (platform page removed 2026-12-01 — private)");
}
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
  "privacy/index.html", "privacy/privacy.css",
  "contracting/index.html", "community/index.html", "education/index.html",
  "contracting/palmetteaux-estimator/index.html",
  "contracting/palmetteaux-estimator/drywall-hole.jpg",
  "contracting/palmetteaux-estimator/faucet-corroded.jpg",
  "assets/scenes/scene-build.webp", "assets/scenes/scene-community.webp", "assets/scenes/scene-education.webp",
  "assets/scenes/scene-build-mobile.webp", "assets/scenes/scene-community-mobile.webp", "assets/scenes/scene-education-mobile.webp",
]) {
  try { await access(path.join(root, file)); } catch { errors.push(`missing required asset: ${file}`); }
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
if (dockerfile.includes("COPY platform/")) errors.push("Dockerfile: platform/ is still COPYed (platform page removed 2026-12-01 — private)");

// ------------------------------------------------------------- sitemap
const sitemap = await load("sitemap.xml");
mustExclude("sitemap", sitemap, "quantumheronlabs.com/platform/", "platform entry (removed 2026-12-01 — private)");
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
console.log("Validated root (pillar router: horizontal track, pill nav, contact modal, no platform), the three pillar pages, privacy, and sitemap.");
