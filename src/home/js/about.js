import gsap from 'gsap';

export function init(){

/* =========================================================================
   ABOUT — the page turns white.
   A paused GSAP timeline is scrubbed by how far you've scrolled through
   the section (measured from the real layout every frame).
   ========================================================================= */

const sec   = document.getElementById('about');
const stage = sec.querySelector('.about-stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* split the intro into words; inline pictures stay as single units */
const intro = sec.querySelector('.intro-text');
const units = [];
[...intro.childNodes].forEach(n => {
  if(n.nodeType === 3){
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(part => {
      if(!part) return;
      if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(' ')); return; }
      const w = document.createElement('span'); w.className = 'wd'; w.textContent = part;
      frag.appendChild(w); units.push(w);
    });
    n.replaceWith(frag);
  } else if(n.nodeType === 1){
    if(!n.classList.contains('pic')){ n.classList.add('wd'); }
    units.push(n);
  }
});

/* split the big names into letters */
function letters(el){
  const t = el.textContent; el.textContent = '';
  return [...t].map(c => { const s = document.createElement('span'); s.className = 'lt'; s.textContent = c; el.appendChild(s); return s; });
}
const giant = letters(sec.querySelector('.giant'));
const title = letters(sec.querySelector('.about-title h2'));

/* ---------- the timeline (duration 1 = whole scroll through the section) ---------- */
const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });

tl.fromTo('.about-inner', { autoAlpha: 0 }, { autoAlpha: 1, duration: .01 }, 0);

// 2. giant, blurred ALOK rises behind everything
tl.fromTo(giant, { yPercent: 70, opacity: 0, filter: 'blur(30px)', scale: 1.25 },
                 { yPercent: 0, opacity: 1, filter: 'blur(9px)', scale: 1, duration: .16, stagger: .02, ease: 'power3.out' }, .0);

// 3. title lands top-centre
tl.fromTo('.about-title .k', { opacity: 0, y: 20, letterSpacing: '.6em' }, { opacity: 1, y: 0, letterSpacing: '.24em', duration: .08, ease: 'power3.out' }, .08)
  .fromTo(title, { yPercent: 110, rotate: 6 }, { yPercent: 0, rotate: 0, duration: .1, stagger: .012, ease: 'expo.out' }, .1)
  .fromTo('.about-title .rule', { scaleX: 0 }, { scaleX: 1, duration: .08, ease: 'power3.inOut' }, .16);

// 4. the introduction, word by word: out of blur, up into place
const start = .2, span = .62, step = span / units.length;
units.forEach((u, i) => {
  const at = start + i * step;
  if(u.classList.contains('pic')){
    tl.fromTo(u, { width: '0em', opacity: 0, rotate: -8 }, { width: '2.3em', opacity: 1, rotate: 0, duration: step*5, ease: 'expo.out' }, at)
      .fromTo(u.querySelector('img'), { scale: 1.8 }, { scale: 1, duration: step*7, ease: 'power3.out' }, at);
  } else {
    tl.fromTo(u, { opacity: .06, yPercent: 60, filter: 'blur(10px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: step*5, ease: 'power3.out' }, at);
  }
});

// 5. hold, then a slow drift so the last screen keeps breathing
tl.to('.giant', { yPercent: -8, duration: .16 }, .84)
  .fromTo('.about-foot', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .06 }, .86)
  .to({}, { duration: .02 }, .98);

/* ---------- the pop-out document ----------
   When the library has fully played out (its end reaches the bottom of the screen), a document
   POPS up from below: springy rise, 3D tilt settling, dots bouncing in. Keep scrolling and it rises
   and widens until it is the whole white page; then the About stage takes over seamlessly. */
const pop = document.querySelector('.docpop'), card = pop.querySelector('.card'), inner = pop.querySelector('.inner');
const st = { pop: 0 };
const popIn = gsap.timeline({ paused: true })
  .to(st, { pop: 1, duration: 1.0, ease: 'back.out(1.5)' }, 0)
  .fromTo(card, { rotateX: 24, scale: .9 }, { rotateX: 0, scale: 1, duration: 1.1, ease: 'elastic.out(1, .75)' }, 0)
  .to(pop.querySelectorAll('.docbar i'), { scale: 1, duration: .6, ease: 'back.out(3)', stagger: .08 }, .35)
  .to(pop.querySelector('.docbar span'), { opacity: 1, duration: .4 }, .5)
  .fromTo(pop.querySelector('.peek'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }, .45);
let popped = false;

const white = sec.querySelector('.whiteout');
let shown = 0;
function frame(){
  const vh = innerHeight || 1;
  const r = sec.getBoundingClientRect();

  // pop when the library is over (section top reaches the bottom of the screen); un-pop when scrolling back
  const want = r.top <= vh * 0.8;
  if(want !== popped){
    popped = want;
    if(want){ popIn.timeScale(1).play(); }
    else    { popIn.timeScale(1.8).reverse(); }
  }

  // after the pop, scrolling carries it up to full screen
  const a = Math.min(1, Math.max(0, 1 - r.top / (vh * 0.8)));      // 0 → 1 over the stretch after the pop
  const e = a * a * (3 - 2 * a);
  const rest = 70;                                                   // card top (in % of screen) once popped
  const startY = 112;
  const topPct = (startY + (rest - startY) * st.pop) * (1 - e);
  const side = 2.2 * (1 - e), rad = 34 * (1 - e);
  const done = a >= .999;
  pop.style.visibility = (st.pop > .001 && !done) ? 'visible' : 'hidden';
  card.style.clipPath = `inset(${topPct}% ${side}% 0% ${side}% round ${rad}px ${rad}px 0px 0px)`;
  inner.style.transform = `translateY(${topPct * vh / 100}px)`;
  inner.style.opacity = String(Math.max(0, 1 - e * 1.6));
  white.style.opacity = done ? '1' : '0';

  // About timeline once pinned
  const total = sec.offsetHeight - vh;
  const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  shown = reduce ? p : shown + (p - shown) * 0.14;
  if(r.top < vh && r.bottom > 0) tl.progress(shown);
  document.body.classList.toggle('light', e > .85 && !window.__darkZone);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

}
