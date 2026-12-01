# Quantum Heron Labs — site

The public site for Quantum Heron Labs LLC, live at <https://quantumheronlabs.com/>.

The landing page is the whole front door: a full-viewport, cards-only
horizontal track — no hero, no vertical page scroll — with three cards, one
per door, and a bottom pill nav (Contracting / Community / Education /
Contact) that moves between them.

## The three doors

- **Contracting — Build** (`/contracting/`): agent harnesses, MCP and tool
  integration, verified reasoning and evaluation, legacy and OS-level
  automation, governed device and field action, and local-first deployment
  for startups, agencies, and tech teams. Scoped, demo-driven,
  fixed-outcome engagements. **No public pricing** — engagements are scoped
  on a short call and priced in the proposal.
  - Proof: [Task Fabric](https://github.com/QuantumHeronLabs/task-fabric-svn),
    public code with 416 tests.
  - Case study: [Palmetteaux Services estimator](https://quantumheronlabs.com/contracting/palmetteaux-estimator/)
    — a photo in, a governed AI draft estimate out, run live against the
    production system on two real jobs from my own Upstate handyman
    business. The AI proposes; a human confirms before anything is booked.
  - The Field Service Workflow Pilot is a scoped 2–4 week private
    prototype, priced on the scoping call — there is no published pilot
    price.
- **Community — Local** (`/community/`): free, hands-on AI help for
  independently owned businesses across the Upstate (Greenville,
  Spartanburg, Simpsonville, Mauldin, Greer, Woodruff) — one boring job
  that eats the week, built with the owner in the tools they already use.
  This is the work I am applying to OpenAI's OpenWorks program to do:
  four community days a month plus one open workshop ("Reclaiming Five
  Hours of Your Workweek"). Applying now — not selected yet. There is
  nothing to buy behind this door.
- **Education — Learn** (`/education/`): learning tools built for my own
  two kids — and for myself — measured in real use (908 attempts across
  322 sessions) and rebuilt against that evidence. Not a product and
  nothing for sale: ideas in development about edtech, homeschool and
  hybrid school, and building real learning capacity at home.

## Live experience

- Landing (cards only): <https://quantumheronlabs.com/>
- Contracting: <https://quantumheronlabs.com/contracting/>
- Palmetteaux estimator case study: <https://quantumheronlabs.com/contracting/palmetteaux-estimator/>
- Community: <https://quantumheronlabs.com/community/>
- Education: <https://quantumheronlabs.com/education/>
- Privacy: <https://quantumheronlabs.com/privacy/>

There is no `/platform/` page. It was removed in the December 2026
minimize pass and now returns 404. The private Heron systems behind the
three doors are not public destinations; the case study and the public
Task Fabric repo are the checkable proof.

## History

This repository began as the OpenAI Build Week 2026 submission site
(July 13–21, 2026, track: Apps for Your Life). That history is preserved,
dated, in:

- [`SUBMISSION.md`](./SUBMISSION.md) — **historical record** of the July submission
- [`BUILDWEEK_DELTA.md`](./BUILDWEEK_DELTA.md) — **historical record** of the Build Week changes

The site has been rebuilt several times since July; the current
three-door, cards-only form shipped in December 2026.

## Run locally

No package installation or build step is required:

```bash
python3 -m http.server 8080
```

Then open <http://127.0.0.1:8080/>.

Validate site structure and claims with:

```bash
npm run lint
npm test
```

## Run with Docker

```bash
docker compose up -d --build
curl -fsS http://127.0.0.1:8465/health
```

The container is read-only, drops all capabilities except the minimum
Nginx runtime set, and binds only to localhost. Host Nginx terminates TLS
and proxies `quantumheronlabs.com` to port `8465`. Deployment is a
separate, explicitly approved step; this repository's default flow is
branch → review → merge → deploy from the canonical VPS checkout.

## Files

- `index.html` — the cards-only landing page (root)
- `contracting/` — the Contracting door, including
  `contracting/palmetteaux-estimator/` (the case study)
- `community/` — the Community door
- `education/` — the Education door
- `privacy/` — privacy page
- `landing.css` / `styles.css` — visual system (landing track + door pages)
- `script.js` — pill navigation, card track, contact dialog, progressive reveal
- `package.json` / `scripts/validate-site.mjs` — dependency-free release checks
- `assets/product/<surface>/` — dated product captures used on the door pages
- `nginx.conf` — static serving, health check, caching, CSP, and security headers
- `Dockerfile` / `docker-compose.yml` — independent production runtime
- `deploy/quantumheronlabs.com.conf` — source-controlled host Nginx proxy configuration

## Accessibility and performance

- Semantic headings, landmarks, navigation labels, and skip link
- Keyboard-friendly links and controls
- Reduced-motion support
- Responsive layouts down to narrow mobile screens
- No third-party JavaScript, tracking, font, or image requests
