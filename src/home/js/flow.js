import gsap from 'gsap';
import Lenis from 'lenis';

export function init(){

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- smooth scroll (Lenis on GSAP's ticker) ---------- */
let lenis = null;
try{
  if(!reduce){
    lenis = new Lenis({ duration: 1.1, easing: t => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}catch(e){ lenis = null; }
window.__lenis = lenis;
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); const el = id.length > 1 && document.querySelector(id);
  if(!el) return; e.preventDefault();
  lenis ? lenis.scrollTo(el, { duration: 1.5 }) : el.scrollIntoView({ behavior: 'smooth' });
}));

/* ---------- hero -> library blend ----------
   Measured from the real layout every frame (no precomputed scroll triggers),
   so nothing can get stuck faded out. No zoom on the chip. */
const lib = document.getElementById('work');
const top = document.getElementById('top');
function blend(){
  const vh = innerHeight || 1;
  const r = lib.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, 1 - r.top / vh));       // 0 = library below the fold, 1 = library at the top
  top.style.setProperty('--fade', String(1 - Math.min(1, p * 1.35)));
  top.style.setProperty('--lift', (-p * 50) + 'px');
  window.__heroHidden = r.top <= 0;
  document.body.classList.toggle('scrolled', r.top < vh * 0.5);
  requestAnimationFrame(blend);
}
requestAnimationFrame(blend);

/* library pieces rise in once, when the room actually comes into view */
const pieces = ['.lib-bar', '.feature > *', '.shelf-in', '.cab-in'];
new IntersectionObserver(([e], o) => {
  if(!e.isIntersecting) return; o.disconnect();
  if(reduce) return;
  pieces.forEach((sel, k) => gsap.from(sel, { y: 50, opacity: 0, duration: 1.1, ease: 'power3.out', delay: k * .08, stagger: .05, clearProps: 'transform,opacity' }));
}, { threshold: .25 }).observe(document.querySelector('.room'));

/* ---------- veins: circuit traces with travelling pulses ---------- */
const cv = document.querySelector('.veins');
const ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1, paths = [], staticLayer = null, boost = 0, visible = true;

function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const DIRS = [[1,0],[.7071,.7071],[0,1],[-.7071,.7071],[-1,0],[-.7071,-.7071],[0,-1],[.7071,-.7071]];

function walk(R, x, y, d0, len, g){
  // long straight runs in the main direction, with short 45° jogs between them
  const pts = [[x,y]]; let run = 0, jog = false;
  while(run < len){
    const d = jog ? (d0 + (R() < .5 ? 1 : 7)) % 8 : d0;
    const seg = g * (jog ? 1 + Math.floor(R()*3) : 2 + Math.floor(R()*8));
    x += DIRS[d][0] * seg; y += DIRS[d][1] * seg; run += seg; pts.push([x,y]);
    jog = !jog;
  }
  let total = 0; const cum = [0];
  for(let i=1;i<pts.length;i++){ total += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); cum.push(total); }
  return { pts, cum, total, speed: 35 + R()*55, off: R()*4000, gap: 300 + R()*900 };
}

function build(){
  dpr = Math.min(devicePixelRatio || 1, 1.5);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const R = rng(21), g = 22; paths = [];
  const nTop = Math.max(5, Math.round(W / 170));
  for(let i=0;i<nTop;i++) paths.push(walk(R, Math.round(R()*W/g)*g, -4, 2, H*(.3 + R()*.75), g));          // falling from the hero
  const nSide = Math.max(2, Math.round(H / 320));
  for(let i=0;i<nSide;i++){
    paths.push(walk(R, -4, Math.round((H*.25 + R()*H*.7)/g)*g, 0, W*(.15 + R()*.3), g));                   // from the left
    paths.push(walk(R, W+4, Math.round((H*.25 + R()*H*.7)/g)*g, 4, W*(.15 + R()*.3), g));                  // from the right
  }
  // static copper layer, drawn once
  staticLayer = document.createElement('canvas'); staticLayer.width = cv.width; staticLayer.height = cv.height;
  const s = staticLayer.getContext('2d'); s.scale(dpr,dpr);
  s.lineJoin = 'round'; s.lineCap = 'round';
  for(const p of paths){
    s.beginPath(); p.pts.forEach(([x,y],i) => i ? s.lineTo(x,y) : s.moveTo(x,y));
    s.strokeStyle = 'rgba(255,45,30,.07)'; s.lineWidth = 2; s.stroke();
    const [ex,ey] = p.pts[p.pts.length-1];
    s.beginPath(); s.arc(ex,ey,3.2,0,Math.PI*2); s.strokeStyle = 'rgba(255,70,50,.22)'; s.lineWidth = 1.2; s.stroke();
  }
}

function pointAt(p, d){
  d = Math.max(0, Math.min(p.total, d));
  let i = 1; while(i < p.cum.length-1 && p.cum[i] < d) i++;
  const a = p.pts[i-1], b = p.pts[i], seg = (p.cum[i]-p.cum[i-1]) || 1, k = (d - p.cum[i-1]) / seg;
  return [a[0] + (b[0]-a[0])*k, a[1] + (b[1]-a[1])*k];
}

let last = performance.now(), clock = 0;
function draw(now){
  requestAnimationFrame(draw);
  const dt = Math.min(.05, (now - last)/1000); last = now;
  if(!visible || !staticLayer) return;
  boost = Math.max(0, boost - dt*.6);
  clock += dt * (1 + boost*2.5);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.drawImage(staticLayer,0,0);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for(const p of paths){
    const cyc = p.total + p.gap;
    const head = ((clock * p.speed + p.off) % cyc);
    if(head > p.total + 140) continue;
    const tail = 200;
    for(let k=0;k<7;k++){
      const d1 = head - tail*(k/7), d2 = head - tail*((k+1)/7);
      if(d1 < 0 || d2 > p.total) continue;
      const [x1,y1] = pointAt(p, d1), [x2,y2] = pointAt(p, d2);
      ctx.strokeStyle = `rgba(255,${50+k*4},35,${(1-k/7)*.4})`;
      ctx.lineWidth = 3 - k*.2;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    }
    if(head <= p.total){
      const [hx,hy] = pointAt(p, head);
      ctx.fillStyle = 'rgba(255,60,40,.16)'; ctx.beginPath(); ctx.arc(hx,hy,9,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(255,170,140,.9)'; ctx.beginPath(); ctx.arc(hx,hy,1.8,0,Math.PI*2); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
build(); requestAnimationFrame(draw);
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);

// veins drift slightly with the cursor and surge when a project opens
const vx = gsap.quickTo(cv, 'x', { duration: 1.2, ease: 'power3.out' });
const vy = gsap.quickTo(cv, 'y', { duration: 1.2, ease: 'power3.out' });
addEventListener('pointermove', e => { if(reduce) return; vx((e.clientX/innerWidth - .5) * -14); vy((e.clientY/innerHeight - .5) * -10); });
window.__veinsSurge = () => { boost = 1; };

}
