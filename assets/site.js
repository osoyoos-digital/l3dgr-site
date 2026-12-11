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


// hero popups: all four pop in (in 3D) once the phone is on screen, then fade out one by one as you scroll
(() => {
  const hero = document.querySelector('.hero'), fl = [...document.querySelectorAll('.hero .float')];
  if (!hero || !fl.length) return;
  if (reduce) { fl.forEach(el => el.style.setProperty('--in', 1)); return; }
  // all four pop in on load, top to bottom (DOM order is Coffee, On track, Rent, Needs vs wants); on scroll each fades out in its own
  // window, nudged a little at random on every visit so they don't leave together
  const jit = () => (Math.random() - .5) * .12;
  const plan = [[250, .10], [850, .30], [450, .02], [650, .20]].map(([load, a]) => { const s = Math.max(0, a + jit()); return { load, out: [s, s + .26] }; });
  const clamp = v => Math.min(1, Math.max(0, v)), win = (p, [a, b]) => clamp((p - a) / (b - a));
  const back = t => { const c = 1.6; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };   // ease out with a small overshoot: the "pop"
  const inEase = t => t * t * t;
  const stage = fl[0].parentElement, cur = fl.map(() => ({ i: 0, o: 0 }));
  let t0 = null;   // the pop-in starts once the phone is on screen (on phones it sits below the headline)
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { t0 = performance.now(); ob.disconnect(); kick(); } }, { threshold: .35 }).observe(stage);
  let raf = 0;
  const frame = now => {
    raf = 0;
    // fading starts once the top of the phone has scrolled up to 15% from the top of the screen
    const r = stage.getBoundingClientRect(), s0 = Math.max(0, r.top + scrollY - innerHeight * .15);
    const p = clamp((scrollY - s0) / (r.height * .8));
    let moving = false;
    fl.forEach((el, k) => {
      const s = plan[k] || plan[plan.length - 1];
      const ti = t0 == null ? 0 : clamp((now - t0 - s.load) / 650);
      const tgtI = back(ti), tgtO = inEase(win(p, s.out)), c = cur[k];
      // follow the target smoothly, so wheel steps don't make the popups jump
      c.i += (tgtI - c.i) * (ti < 1 ? 1 : .18); c.o += (tgtO - c.o) * .18;
      if (Math.abs(tgtI - c.i) > .001 || Math.abs(tgtO - c.o) > .001 || (t0 != null && ti < 1)) moving = true;
      el.style.setProperty('--in', c.i.toFixed(4)); el.style.setProperty('--out', c.o.toFixed(4));
    });
    if (moving) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
  
  kick();
})();
