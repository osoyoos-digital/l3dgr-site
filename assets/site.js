/* L3dgr website */

// ---- Google Play link ----------------------------------------------------
// When the Play listing goes live, set PLAY_LIVE to true. Every "Get the app" button then links to the store.
const PLAY_LIVE = false;
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.l3dgr.app';

document.querySelectorAll('[data-play]').forEach(a => {
  if (PLAY_LIVE) { a.href = PLAY_URL; a.rel = 'noopener'; }
  else a.href = '#get';
});

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- nav turns solid after the top of the page ----------------------------
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 24);
onScroll(); addEventListener('scroll', onScroll, { passive: true });

// ---- reveal on scroll -------------------------------------------------------
if ('IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll('.rv').forEach((el, i) => {
    // siblings in a grid come in one after another
    const sib = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
    el.style.transitionDelay = Math.min(sib.indexOf(el), 4) * 80 + 'ms';
    io.observe(el);
  });
} else document.querySelectorAll('.rv').forEach(el => el.classList.add('in'));

// ---- "+$14.50 → Coffee → Done" plays step by step when it scrolls into view ----
const flow = document.getElementById('flow');
if (flow && !reduce) {
  // tied to scroll: each part appears in turn as the line moves up the screen, and goes back if you scroll up
  const steps = [...flow.querySelectorAll('[data-step]')], tick = flow.querySelector('.tick');
  const ease = t => 1 - (1 - t) ** 3;
  let raf = 0;
  const draw = () => {
    raf = 0;
    const r = flow.getBoundingClientRect(), vh = innerHeight;
    const q = Math.min(1, Math.max(0, (vh * .92 - r.top) / (vh * .5)));   // 0 when the line enters at the bottom, 1 once it's 42% up the screen
    steps.forEach((s, i) => {
      const a = i / steps.length * .8, t = Math.min(1, Math.max(0, (q - a) / .28));
      s.style.setProperty('--p', ease(t).toFixed(3));
      if (i === steps.length - 1 && tick) tick.style.setProperty('--tp', ease(Math.min(1, Math.max(0, (t - .5) / .5))).toFixed(3));
    });
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
} else if (flow) flow.classList.remove('anim');

// ---- monthly / yearly prices ------------------------------------------------
document.querySelectorAll('.toggle button').forEach(b => b.addEventListener('click', () => {
  const p = b.dataset.period === 'year' ? 'y' : 'm';
  document.querySelectorAll('.toggle button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('[data-m]').forEach(el => { el.textContent = el.dataset[p]; });
}));

// ---- the closing section's video loads only when it's near ------------------
const lateVid = document.querySelector('video[data-src]');
if (lateVid && !reduce && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    lateVid.src = matchMedia('(max-width: 760px)').matches ? lateVid.dataset.srcSm : lateVid.dataset.src; lateVid.play().catch(() => {}); o.disconnect();
  }, { rootMargin: '400px' }).observe(lateVid);
}
// pause the hero video for people who prefer less motion
if (reduce) document.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('autoplay'); });

document.querySelectorAll('[data-year]').forEach(s => { s.textContent = new Date().getFullYear(); });


// hero popups: the first two pop in on load, then scrolling brings in two more and fades them all out, in 3D
(() => {
  const hero = document.querySelector('.hero'), fl = [...document.querySelectorAll('.hero .float')];
  if (!hero || !fl.length || reduce) return;
  // per popup: pop in on load after `load` ms, or over a scroll window `in`; fade out over a scroll window `out` (fractions of the scroll range)
  const plan = [{ load: 300, out: [.25, .50] }, { load: 650, out: [.32, .58] }, { in: [.05, .22], out: [.60, .85] }, { in: [.12, .30], out: [.70, .95] }];
  const clamp = v => Math.min(1, Math.max(0, v)), win = (p, [a, b]) => clamp((p - a) / (b - a));
  const back = t => { const c = 1.6; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };   // ease out with a small overshoot: the "pop"
  const inEase = t => t * t * t;
  const cur = fl.map(() => ({ i: 0, o: 0 })), t0 = performance.now();
  let raf = 0;
  const frame = now => {
    raf = 0;
    const p = clamp(scrollY / (hero.offsetHeight * .6));
    let moving = false;
    fl.forEach((el, k) => {
      const s = plan[k] || plan[plan.length - 1];
      const ti = s.load != null ? clamp((now - t0 - s.load) / 650) : win(p, s.in);
      const tgtI = back(ti), tgtO = inEase(win(p, s.out)), c = cur[k];
      // follow the target smoothly, so wheel steps don't make the popups jump
      c.i += (tgtI - c.i) * (s.load != null && ti < 1 ? 1 : .18); c.o += (tgtO - c.o) * .18;
      if (Math.abs(tgtI - c.i) > .001 || Math.abs(tgtO - c.o) > .001 || (s.load != null && ti < 1)) moving = true;
      el.style.setProperty('--in', c.i.toFixed(4)); el.style.setProperty('--out', c.o.toFixed(4));
    });
    if (moving) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
  fl.slice(0, 2).forEach(el => el.style.setProperty('--in', 0));
  kick();
})();
