import gsap from 'gsap';

export function init(){

/* =========================================================================
   FAQ + FOOTER
   ========================================================================= */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- FAQ: black wave rises over the white page ---------- */
const faq = document.getElementById('faq');
const wave = faq.querySelector('.wave');
function waveLoop(){
  const vh = innerHeight || 1, r = faq.getBoundingClientRect();
  const t = Math.min(1, Math.max(0, 1 - r.top / vh));            // 0 at the bottom of the screen, 1 at the top
  const e = t * t * (3 - 2 * t);
  wave.style.setProperty('--curve', ((1 - e) * 26).toFixed(2) + 'vw');
  wave.style.setProperty('--side', ((1 - e) * 4).toFixed(2) + '%');
  window.__darkZone = r.top <= 40;                                  // nav goes light again over the dark part
  requestAnimationFrame(waveLoop);
}
requestAnimationFrame(waveLoop);

/* rotating "ask me anything" ring follows scroll a bit */
const ring = faq.querySelector('.ring svg');
let ringRot = 0, lastY = scrollY;
(function spin(){
  const dy = scrollY - lastY; lastY = scrollY;
  ringRot += .25 + dy * .15;
  if(ring) ring.style.transform = `rotate(${ringRot}deg)`;
  requestAnimationFrame(spin);
})();

/* questions: letters wave, answer decodes out of glyph noise */
const GLY = '!<>-_/[]{}=+*^?#01ALOK';
function decode(el, text){
  cancelAnimationFrame(el._raf);
  if(reduce){ el.textContent = text; return; }
  const q = [...text].map((c, i) => ({ c, s: Math.floor(Math.random() * 12 + i * .35), e: Math.floor(Math.random() * 14 + 10 + i * .55) }));
  let f = 0;
  const step = () => {
    let out = '', done = 0;
    for(const { c, s, e } of q){
      if(f >= e){ out += esc(c); done++; }
      else if(f >= s){ out += c === ' ' ? ' ' : `<i>${GLY[(Math.random() * GLY.length) | 0]}</i>`; }
    }
    el.innerHTML = out;
    if(done < q.length){ f++; el._raf = requestAnimationFrame(step); }
  };
  step();
}
const items = [...faq.querySelectorAll('.qa')];
items.forEach(it => {
  const h = it.querySelector('h3');
  h.innerHTML = [...h.textContent].map((c, i) => c === ' ' ? ' ' : `<span style="--i:${i}">${esc(c)}</span>`).join('');
  const ans = it.querySelector('.a p'), text = it.dataset.a;
  ans.textContent = text;
  const open = () => { items.forEach(o => o !== it && o.classList.remove('open')); it.classList.add('open'); decode(ans, text); };
  const close = () => { it.classList.remove('open'); };
  if(fine){ it.addEventListener('pointerenter', open); it.addEventListener('pointerleave', close); }
  it.addEventListener('click', () => it.classList.contains('open') ? close() : open());
  it.addEventListener('focus', open); it.addEventListener('blur', close);
});

/* red glow that trails the cursor inside the FAQ */
const glow = faq.querySelector('.cursor-glow');
if(fine && glow){
  const gx = gsap.quickTo(glow, 'x', { duration: .8, ease: 'power3.out' });
  const gy = gsap.quickTo(glow, 'y', { duration: .8, ease: 'power3.out' });
  faq.addEventListener('pointermove', e => { const b = faq.getBoundingClientRect(); gx(e.clientX - b.left); gy(e.clientY - b.top); });
}

/* entrance */
new IntersectionObserver(([e], o) => {
  if(!e.isIntersecting) return; o.disconnect(); if(reduce) return;
  gsap.from(faq.querySelectorAll('.faq-head > *'), { y: 60, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .1 });
  gsap.from(items, { x: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, clearProps: 'transform,opacity' });
}, { threshold: .25 }).observe(faq.querySelector('.faq-in'));

/* ---------- FOOTER ---------- */
const foot = document.getElementById('contact');

// marquee: always moving, speeds up and flips direction with your scroll
const tracks = [...foot.querySelectorAll('.marq .track')];
let mq = 0, speed = 1, target = 1, dir = 1;
const lenis = window.__lenis;
function velocityHook(v){ if(Math.abs(v) > .3) dir = v > 0 ? 1 : -1; target = 1 + Math.min(7, Math.abs(v) * .4); }
if(lenis) lenis.on('scroll', e => velocityHook(e.velocity));
else { let ly = scrollY; addEventListener('scroll', () => { velocityHook((scrollY - ly) * .2); ly = scrollY; }, { passive: true }); }
let lt = performance.now();
(function marq(now){
  const dt = Math.min(.05, (now - lt) / 1000); lt = now;
  target += (1 - target) * .03;
  speed += (target - speed) * .1;
  if(!reduce) mq += dt * 3.2 * speed * dir;                    // % per second
  tracks.forEach((t, i) => {
    const p = (((i % 2 ? -mq : mq) % 50) + 50) % 50;
    t.style.transform = `translateX(${-p}%)`;
  });
  requestAnimationFrame(marq);
})(lt);

// magnetic button with a fill that pours in from where you enter
const mag = foot.querySelector('.magnet');
if(mag && fine){
  const mx = gsap.quickTo(mag, 'x', { duration: .5, ease: 'power3.out' }), my = gsap.quickTo(mag, 'y', { duration: .5, ease: 'power3.out' });
  const lbl = mag.querySelector('span');
  const lx = gsap.quickTo(lbl, 'x', { duration: .5, ease: 'power3.out' }), ly = gsap.quickTo(lbl, 'y', { duration: .5, ease: 'power3.out' });
  mag.addEventListener('pointermove', e => {
    const b = mag.getBoundingClientRect(), dx = e.clientX - (b.left + b.width/2), dy = e.clientY - (b.top + b.height/2);
    mx(dx * .35); my(dy * .35); lx(dx * .15); ly(dy * .15);
  });
  mag.addEventListener('pointerenter', e => {
    const b = mag.getBoundingClientRect();
    mag.style.setProperty('--fx', (e.clientX - b.left) + 'px'); mag.style.setProperty('--fy', (e.clientY - b.top) + 'px');
  });
  mag.addEventListener('pointerleave', () => { mx(0); my(0); lx(0); ly(0); });
}

// wordmark letters rise in, then jump when hovered
const letters = [...foot.querySelectorAll('.wordmark span')];
new IntersectionObserver(([e], o) => {
  if(!e.isIntersecting) return; o.disconnect(); if(reduce) return;
  gsap.from(letters, { yPercent: 110, rotate: 12, duration: 1.3, ease: 'expo.out', stagger: .08 });
  gsap.from(foot.querySelectorAll('.cta > *, .cols > div'), { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: .07 });
}, { threshold: .15 }).observe(foot);
letters.forEach(l => l.addEventListener('pointerenter', () => {
  if(reduce) return;
  gsap.fromTo(l, { yPercent: 0 }, { yPercent: -18, duration: .25, ease: 'power2.out', yoyo: true, repeat: 1 });
}));

// back to top
foot.querySelectorAll('[data-top]').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); lenis ? lenis.scrollTo(0, { duration: 2.2 }) : scrollTo({ top: 0, behavior: 'smooth' });
}));

// live clock in the footer
const clk = foot.querySelector('.fclock');
function tick(){ if(clk) clk.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
tick(); setInterval(tick, 15000);

}
