const menuButton = document.querySelector('[data-menu-button]');
const nav = document.querySelector('[data-nav]');
const header = document.querySelector('[data-header]');

menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  nav?.classList.toggle('is-open', !open);
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuButton?.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  });
});

let lastScroll = 0;
window.addEventListener('scroll', () => {
  const current = window.scrollY;
  header?.classList.toggle('is-compact', current > 36);
  header?.classList.toggle('is-hidden', current > lastScroll && current > 500);
  lastScroll = current;
}, { passive: true });

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.05, rootMargin: '0px 0px 80px 0px' });

document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

const loopButton = document.querySelector('[data-loop-button]');
const loopNodes = [...document.querySelectorAll('[data-loop-node]')];
let loopStep = 0;
let loopTimer;

function showLoopStep(index) {
  loopStep = index % loopNodes.length;
  loopNodes.forEach((node, nodeIndex) => node.classList.toggle('active', nodeIndex === loopStep));
}

function playLoop() {
  window.clearInterval(loopTimer);
  showLoopStep(0);
  loopButton?.classList.add('is-playing');
  let count = 0;
  loopTimer = window.setInterval(() => {
    count += 1;
    showLoopStep(count);
    if (count >= loopNodes.length + 1) {
      window.clearInterval(loopTimer);
      loopButton?.classList.remove('is-playing');
    }
  }, 820);
}

loopButton?.addEventListener('click', playLoop);

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'));
}

// Pilot brief: compose a structured email from the four brief fields and
// hand it to the visitor's own mail client. No backend, nothing stored,
// nothing sent until the visitor presses send in their client.
const briefForm = document.querySelector('[data-pilot-brief]');
briefForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(briefForm);
  const lines = [
    ['What workflow is failing?', data.get('workflow')],
    ['Who uses it?', data.get('users')],
    ['What systems or documents are involved?', data.get('systems')],
    ['What would a successful pilot demonstrate?', data.get('success')],
  ].map(([label, value]) => `${label}\n${String(value || '').trim() || '—'}`);
  const subject = encodeURIComponent('Field Service Workflow Pilot — brief');
  const body = encodeURIComponent(lines.join('\n\n'));
  window.location.href = `mailto:chris@quantumheronlabs.com?subject=${subject}&body=${body}`;
});

// BorderBeam motif (estate spec: borderbeam-motif/MOTIF.md, HeronGold
// #CFA85C only, state never decoration). The pilot-brief form is this
// site's ONLY qualifying live state, so it is the only element that can
// beam. Binding choice: the FORM CONTAINER beams while any field inside
// it is focused — one beam per screen, never one per field, and never on
// any static/marketing block. focusin/focusout bubble: moving between
// fields keeps the beam on; it drops only when focus leaves the fields.
const briefFieldSelector = 'input, textarea';
briefForm?.addEventListener('focusin', (event) => {
  if (event.target.matches(briefFieldSelector)) briefForm.classList.add('beam-active');
});
briefForm?.addEventListener('focusout', (event) => {
  const next = event.relatedTarget;
  if (!(next instanceof Element) || !briefForm.contains(next) || !next.matches(briefFieldSelector)) {
    briefForm.classList.remove('beam-active');
  }
});

// Companion clearance: hide the fixed Heron companion while the footer is
// on screen so it can never overlap the footer's Top link.
const footerEl = document.querySelector('footer');
if (footerEl && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      document.documentElement.classList.toggle('footer-in-view', entry.isIntersecting);
    });
  }, { threshold: 0.05 }).observe(footerEl);
}

// Pillar cards (root router): the card crossing the centre band of the
// viewport is the one you are reading, so it is the one that highlights.
// .is-active is added/removed by this observer only; CSS owns the look.
const pillarCards = [...document.querySelectorAll('[data-pillar-card]')];
if (pillarCards.length && 'IntersectionObserver' in window) {
  const pillarObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('is-active', entry.isIntersecting);
    });
  }, { rootMargin: '-38% 0px -38% 0px', threshold: 0 });
  pillarCards.forEach((card) => pillarObserver.observe(card));
}
