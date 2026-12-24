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
  const p = b.dataset.period;   // m, y or l (lifetime)
  document.querySelectorAll('.toggle button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.period === p)));   // both switches (desktop and the phone panel) stay in step
  document.querySelectorAll('[data-m]').forEach(el => { el.textContent = el.dataset[p]; });
}));

// ---- phones: the plans are slices of one panel (like the app); tapping one shows its details under them ----------
(() => {
  const plans = document.querySelector('.plans'); if (!plans) return;
  const narrow = matchMedia('(max-width: 959px)'), kinds = ['free', 'plus', 'pro'];
  const heroes = [...plans.querySelectorAll('.plan')].map(p => [kinds.find(k => p.classList.contains(k)), p.querySelector('.pl-hero')]);
  const pick = k => { plans.dataset.sel = k; heroes.forEach(([x, h]) => { if (narrow.matches) h.setAttribute('aria-pressed', String(x === k)); }); };
  const roles = () => heroes.forEach(([, h]) => {   // a slice is a button only on phones; on desktop the cards are just cards
    if (narrow.matches) { h.setAttribute('role', 'button'); h.tabIndex = 0; } else { h.removeAttribute('role'); h.removeAttribute('tabindex'); h.removeAttribute('aria-pressed'); } });
  heroes.forEach(([k, h]) => {
    h.addEventListener('click', () => { if (narrow.matches) pick(k); });
    h.addEventListener('pointerenter', e => { if (narrow.matches && e.pointerType === 'mouse') pick(k); });   // with a mouse, pointing at a slice picks it, like hover on the desktop cards
    h.addEventListener('keydown', e => { if (narrow.matches && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(k); } });
  });
  narrow.addEventListener('change', () => { roles(); pick(plans.dataset.sel || 'plus'); });
  roles(); pick(plans.dataset.sel || 'plus');
})();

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
  // all four pop in once the phone has landed, roughly top to bottom (DOM order: Groceries, Emergency fund, Rent, Trip fund); on scroll each fades out in its own
  // window, nudged a little at random on every visit so they don't leave together
  const jit = () => (Math.random() - .5) * .12;
  const plan = [[550, .04], [700, .12], [900, .0], [1100, .16]].map(([load, a]) => { const s = Math.max(0, a + jit()); return { load, out: [s, s + .4] }; });
  const rnd = (a, b) => a + Math.random() * (b - a), px = v => v.toFixed(1) + 'px', deg = v => v.toFixed(1) + 'deg';
  // idle drift: a random loop per popup (path, speed, start point)
  fl.forEach(el => {
    const set = (k, v) => el.style.setProperty(k, v);
    set('--b1x', px(rnd(-6, 6))); set('--b1y', px(rnd(-13, -5))); set('--b2x', px(rnd(-6, 6))); set('--b2y', px(rnd(-6, 3)));
    const t = rnd(6.5, 10.5); set('--bt', t.toFixed(2) + 's'); set('--bd', (-rnd(0, t)).toFixed(2) + 's');
  });
  // keep every popup on screen: nudge it in with a margin when the window is narrower than the layout
  // popups placed with right: are moved with margin-right, those placed with left: with margin-left
  fl.forEach(el => { const l0 = el.offsetLeft; el.style.marginLeft = '10px'; el.dataset.side = el.offsetLeft !== l0 ? 'l' : 'r'; el.style.marginLeft = ''; });
  const fit = () => {
    const sx = stage.getBoundingClientRect().left, vw = document.documentElement.clientWidth, pad = 12;
    fl.forEach(el => {
      el.style.margin = '';
      const sc = parseFloat(getComputedStyle(el).scale) || 1, w = el.offsetWidth * sc, c = sx + el.offsetLeft + el.offsetWidth / 2;
      const l = c - w / 2, r = c + w / 2, d = r > vw - pad ? vw - pad - r : l < pad ? pad - l : 0;
      if (d) { if (el.dataset.side === 'l') el.style.marginLeft = px(d); else el.style.marginRight = px(-d); }
    });
  };
  // the fly-out: each popup moves straight away from the phone's centre (a random distance) while it zooms towards you
  const aim = () => fl.forEach(el => {
    const W = stage.offsetWidth, H = stage.offsetHeight;
    let x = el.offsetLeft + el.offsetWidth / 2 - W / 2, y = el.offsetTop + el.offsetHeight / 2 - H * .48;
    const len = Math.hypot(x, y) || 1, d = rnd(.12, .2) * W;
    el.style.setProperty('--dx', px(x / len * d)); el.style.setProperty('--dy', px(y / len * d * .8));
  });
  const clamp = v => Math.min(1, Math.max(0, v)), win = (p, [a, b]) => clamp((p - a) / (b - a));
  const back = t => { const c = 1.6; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };   // ease out with a small overshoot: the "pop"
  const inEase = t => t * t * (3 - 2 * t);   // the fly-out eases in and out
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
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', () => { fit(); aim(); kick(); });
  fit(); aim(); kick();
})();


// "How it works" steps: put each divider exactly halfway between the text above it (the description) and the text below (the next title)
(() => {
  const lis = [...document.querySelectorAll('.steps li')];
  if (lis.length < 2) return;
  const place = () => lis.forEach((li, i) => {
    if (!i) return;
    const a = lis[i - 1].querySelector('p').getBoundingClientRect(), b = li.querySelector('h3').getBoundingClientRect(), top = li.getBoundingClientRect().top;
    li.style.setProperty('--sep', ((a.bottom + b.top) / 2 - top - .5).toFixed(1) + 'px');
  });
  place(); addEventListener('resize', place); document.fonts && document.fonts.ready.then(place);
})();

// "Why manual" header: the purchase types itself in when it comes into view (amount, then note, then Want pops in);
// the cursor sits right after the text being typed
(() => {
  const e = document.getElementById('entry');
  if (!e || reduce) return;
  const parts = [...e.querySelectorAll('[data-t]')], sep = e.querySelector('.e-sep:not(.e-sep2)'), sep2 = e.querySelector('.e-sep2'), want = e.querySelector('.e-want'), caret = e.querySelector('.e-caret');
  parts.forEach(p => p.textContent = ''); sep.style.display = 'none'; sep2.style.display = 'none'; e.classList.add('typing');
  parts[0].after(caret);
  const type = async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    await wait(350);
    for (const [k, p] of parts.entries()) {
      if (k) { sep.style.display = ''; p.after(caret); await wait(180); }
      for (const ch of p.dataset.t) { p.textContent += ch; await wait(95 + Math.random() * 60); }
      await wait(320);
    }
    sep2.style.display = ''; sep2.after(caret); await wait(380);
    e.classList.add('done'); e.classList.remove('typing');
  };
  new IntersectionObserver(([x], ob) => { if (x.isIntersecting) { ob.disconnect(); type(); } }, { threshold: .6 }).observe(e);
})();

/* Gradient outline on .btn-grad, drawn as an SVG stroke so it antialiases evenly all the way round */
(() => {
  const NS = 'http://www.w3.org/2000/svg', W = 1.5;
  document.querySelectorAll('.btn-grad').forEach((btn, n) => {
    const svg = document.createElementNS(NS, 'svg'), id = 'g-ring' + n;
    svg.setAttribute('class', 'ring'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><linearGradient id="${id}" x1=".15" y1="0" x2="1" y2=".2"><stop offset="0" stop-color="#4FBF93"/><stop offset="1" stop-color="#B7A3EC"/></linearGradient></defs><rect fill="none" stroke="url(#${id})" stroke-width="${W}"/>`;
    btn.prepend(svg);
    const rect = svg.lastChild;
    const fit = () => {
      const w = btn.offsetWidth, h = btn.offsetHeight;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      rect.setAttribute('x', W / 2); rect.setAttribute('y', W / 2);
      rect.setAttribute('width', w - W); rect.setAttribute('height', h - W);
      rect.setAttribute('rx', (h - W) / 2);
    };
    fit(); new ResizeObserver(fit).observe(btn);
  });
})();
