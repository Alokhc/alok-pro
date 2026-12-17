import gsap from 'gsap';

export function init(){

/* =========================================================================
   REVIEWS — zero gravity.
   Cards float at different depths. Hover pulls one to the front and plays
   that card's own animation. Mouse + scroll parallax is scaled by depth.
   ========================================================================= */

const sec = document.getElementById('reviews');
const field = sec.querySelector('.field');
const cards = [...sec.querySelectorAll('.rv')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => innerWidth > 900;

cards.forEach(rv => {
  const d = parseFloat(rv.dataset.d || '.7');
  rv.style.setProperty('--s', String(.72 + d * .36));
  rv.style.setProperty('--b', ((1 - d) * 2.6).toFixed(2) + 'px');
  rv.style.zIndex = String(Math.round(d * 10));
  rv.d = d;
  rv.mx = 0; rv.my = 0;
  // zero-gravity drift: each card on its own slow, looping path
  if(!reduce){
    const fl = rv.querySelector('.fl');
    const r = gsap.utils.random;
    gsap.to(fl, { y: r(-26, 26), x: r(-14, 14), rotation: r(-4, 4), duration: r(4, 7), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: r(0, 2) });
  }
  rv.addEventListener('pointerenter', () => { rv.classList.add('front'); });
  rv.addEventListener('pointerleave', () => { rv.classList.remove('front'); });
  rv.addEventListener('click', () => rv.classList.toggle('front'));   // touch screens
});

/* entrance: cards drift in from all directions the first time */
new IntersectionObserver(([e], o) => {
  if(!e.isIntersecting) return; o.disconnect();
  if(reduce) return;
  cards.forEach((rv, i) => {
    const fl = rv.querySelector('.card');
    gsap.from(fl, { x: gsap.utils.random(-300, 300), y: gsap.utils.random(150, 420), rotation: gsap.utils.random(-30, 30),
      opacity: 0, duration: 1.6, ease: 'expo.out', delay: i * .07, clearProps: 'x,y,rotation,opacity' });
  });
  gsap.from('.rv-head > *', { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: .1 });
}, { threshold: .2 }).observe(field);

/* parallax by depth: mouse and scroll */
let mx = 0, my = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
function loop(){
  const r = sec.getBoundingClientRect();
  if(r.bottom > 0 && r.top < innerHeight && wide()){
    const sp = (r.top + r.height/2 - innerHeight/2) / innerHeight;     // -1..1 around centre
    cards.forEach(rv => {
      const k = rv.d;
      rv.mx += (mx - rv.mx) * .06; rv.my += (my - rv.my) * .06;
      const tx = rv.mx * k * 60, ty = rv.my * k * 40 + sp * (k - .6) * 220;
      rv.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    });
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* dial: the score counts up to 10 while the needle sweeps */
const dial = sec.querySelector('.c-dial');
if(dial){
  const sc = dial.querySelector('.score'), o = { v: 7 };
  const run = to => gsap.to(o, { v: to, duration: 1.1, ease: 'power3.out', overwrite: true, onUpdate: () => { sc.textContent = Math.round(o.v); } });
  dial.addEventListener('pointerenter', () => run(10));
  dial.addEventListener('pointerleave', () => run(7));
}

}
