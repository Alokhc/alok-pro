import gsap from 'gsap';

export function init(){

/* =========================================================================
   PROJECT LIBRARY
   Projects are spines on a wall shelf. Click one: it slides off the shelf,
   turns to show its sleeve, and the video slides out like a record.
   Videos are never filtered or overlaid: they play at full quality.
   ========================================================================= */

const DATA = JSON.parse(document.getElementById('projects-data').textContent);
const room   = document.querySelector('.room');
const shelf  = room.querySelector('.books');
const tip    = room.querySelector('.tip');
const feat   = room.querySelector('.feature');
const panel  = room.querySelector('.info');
const tv     = room.querySelector('.tv video');
const tvWrap = room.querySelector('.tv');
const player = room.querySelector('.player');
const fine   = matchMedia('(hover:hover) and (pointer:fine)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- build the shelf: projects mixed in with plain books ---------- */
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(9);
const TONES = ['#17171a','#1f1a18','#2a1413','#3a0f0c','#5c1611','#9e231a','#cfc6b8','#8b847c','#242a33','#3b3027','#121212','#6d6259','#b8ad9c','#40221d'];
const items = [];
const fillersBetween = [3, 4, 3, 4, 3];
let pi = 0;
items.push({ lean:true });
for(let g=0; g<fillersBetween.length; g++){
  for(let k=0; k<fillersBetween[g]; k++) items.push({ filler:true });
  if(pi < DATA.length) items.push({ p: DATA[pi], idx: pi++ });
}
while(pi < DATA.length) items.push({ p: DATA[pi], idx: pi++ });
items.push({ filler:true }, { filler:true }, { stack:true }, { end:true });

shelf.innerHTML = items.map(it => {
  if(it.lean) return `<i class="lean" style="--c:${TONES[3]}"></i>`;
  if(it.end)  return `<i class="bookend"></i>`;
  if(it.stack) return `<i class="stack"><b style="--c:${TONES[6]}"></b><b style="--c:${TONES[4]}"></b><b style="--c:${TONES[0]}"></b></i>`;
  if(it.filler){
    const w = 18 + Math.round(R()*22), h = 62 + Math.round(R()*26), c = TONES[Math.floor(R()*TONES.length)];
    const band = R() > .55 ? ` band${R()>.5?' b2':''}` : '';
    return `<i class="book${band}" style="--w:${w}px;--h:${h}%;--c:${c}"></i>`;
  }
  const p = it.p;
  return `<button class="spine" data-i="${it.idx}" data-cat="${esc(p.filter)}" style="--c:${p.color};--w:${p.thick||50}px${p.ink?`;--tc:${p.ink}`:''}" aria-label="Open ${esc(p.title)}">
      <span class="cap"></span>${p.status==='building'?'<span class="wip">WIP</span>':''}<span class="t">${esc(p.title)}</span><span class="n">${String(it.idx+1).padStart(2,'0')}</span></button>`;
}).join('');
const spines = [...shelf.querySelectorAll('.spine')];

/* ---------- filters ---------- */
const pills = [...room.querySelectorAll('.filters button')];
pills.forEach(b => b.addEventListener('click', () => {
  pills.forEach(x => x.classList.toggle('on', x === b));
  const f = b.dataset.f;
  spines.forEach(s => s.classList.toggle('out-of-filter', f !== 'all' && s.dataset.cat !== f));
}));

/* ---------- clock ---------- */
const clk = room.querySelector('.clock b'), dte = room.querySelector('.clock span');
function clock(){
  const d = new Date();
  clk.textContent = d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  dte.textContent = d.toLocaleDateString([], {weekday:'long', day:'numeric', month:'short'});
}
clock(); setInterval(clock, 15000);

/* ---------- hover: lift, tooltip, TV preview ---------- */
let tvFor = -1;
function preview(i){
  const p = DATA[i];
  feat.querySelector('.k').textContent = [p.category, p.year].filter(Boolean).join(' · ');
  feat.querySelector('h2').textContent = p.title;
  feat.classList.add('lit');
  if(!p.sources.length){ tvWrap.classList.remove('on'); tvFor = -1; return; }
  if(tvFor !== i){
    tvFor = i;
    tv.innerHTML = p.sources.map(s => `<source src="${esc(s.src)}" type="${esc(s.type)}">`).join('');
    tv.load(); tv.play().catch(()=>{});
  }
  tvWrap.classList.add('on');
}
spines.forEach(s => {
  const i = +s.dataset.i;
  s.addEventListener('pointerenter', () => {
    if(isOpen) return;
    const r = s.getBoundingClientRect(), rr = room.getBoundingClientRect();
    tip.querySelector('b').textContent = DATA[i].title;
    tip.querySelector('span').textContent = DATA[i].category;
    tip.style.left = (r.left - rr.left + r.width/2) + 'px';
    tip.style.top  = (r.top - rr.top - 18) + 'px';
    tip.classList.add('on');
    preview(i);
  });
  s.addEventListener('pointerleave', () => { tip.classList.remove('on'); });
  s.addEventListener('focus', () => preview(i));
  s.addEventListener('click', () => open(i));
});

/* ---------- open / close ---------- */
let isOpen = false, busy = false, tl = null, cur = -1, sleeve = null, screen = null;

function layout(){
  const W = room.clientWidth, H = room.clientHeight;
  const narrow = W < 900;
  if(narrow){
    const pad = 20, Vw = W - pad*2, Vh = Vw*9/16, top = 150;
    const S = Math.min(120, W*0.28);
    return { narrow, S, fx: pad, fy: top + Vh + 22, Vw, Vh, vx: pad, vy: top };
  }
  const S  = Math.min(H*0.34, 320);
  const Vw = Math.min(W*0.47, 800), Vh = Vw*9/16;
  const fx = Math.max(W*0.27, 330);
  const fy = Math.max(150, H*0.42 - S/2);
  return { narrow, S, fx, fy, Vw, Vh, vx: fx + S*0.58, vy: fy + S/2 - Vh/2 };
}

function sleeveHTML(p){
  const L = p.title.length, ts = L<=6 ? .17 : L<=10 ? .12 : .09;
  return `<div class="sleeve" style="--c:${p.color};--ts:${ts}${p.ink?`;--tc:${p.ink}`:''}">
    <div class="front">
      <div class="art">${p.poster ? `<img src="${esc(p.poster)}" alt="">` : ''}</div>
      <div class="ttl">${esc(p.title)}</div>
      <div class="by">ALOK${p.year ? ` · ${esc(p.year)}` : ''}</div>
      <div class="cat">${esc(p.category)}</div>
    </div>
    <div class="side"><span>${esc(p.title)}</span></div>
  </div>`;
}

function open(i){
  if(busy) return;
  if(isOpen){ close(() => open(i)); return; }
  busy = true; isOpen = true; cur = i;
  const p = DATA[i], spine = spines[i];
  tip.classList.remove('on');
  // bring the whole room into view first
  const rr0 = room.getBoundingClientRect();
  if(Math.abs(rr0.top) > 4){ window.__lenis ? window.__lenis.scrollTo(room, { duration: 1 }) : window.scrollTo({ top: scrollY + rr0.top, behavior: reduce ? 'auto' : 'smooth' }); }
  window.__veinsSurge && window.__veinsSurge();

  const L = layout();
  room.classList.add('is-open');
  if(L.narrow) room.classList.add('narrow-open');

  // sleeve (3D box: front cover + spine face)
  const holder = document.createElement('div');
  holder.innerHTML = sleeveHTML(p);
  sleeve = holder.firstElementChild;
  room.appendChild(sleeve);

  // screen (the "record": a clean, unfiltered video)
  screen = document.createElement('div');
  screen.className = 'screen';
  screen.innerHTML = (p.sources.length
    ? `<video playsinline loop preload="auto"${p.poster ? ` poster="${esc(p.poster)}"` : ''}>${p.sources.map(s => `<source src="${esc(s.src)}" type="${esc(s.type)}">`).join('')}</video>`
    : `<div class="novid"><div><b>${esc(p.title)}</b>${p.status === 'building' ? 'In progress · video soon' : 'Video coming soon'}</div></div>`) + `
    <button class="x" aria-label="Close project"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
  room.appendChild(screen);
  const v = screen.querySelector('video');
  screen.querySelector('.x').addEventListener('click', e => { e.stopPropagation(); close(); });
  if(v){
    v.addEventListener('click', () => toggleMute());
    v.addEventListener('timeupdate', progress);
    v.addEventListener('play', syncPlayer); v.addEventListener('pause', syncPlayer); v.addEventListener('volumechange', syncPlayer);
  }

  // geometry from the spine
  const rr = room.getBoundingClientRect(), r = spine.getBoundingClientRect();
  const S = L.S, sc = r.height / S, T = Math.max(14, r.width / sc);
  sleeve.style.setProperty('--S', S + 'px');
  sleeve.style.setProperty('--T', T + 'px');
  const sx = r.left - rr.left + r.width/2, sy = r.top - rr.top + r.height/2;
  const origin = `0% 50% ${T/2}`;
  gsap.set(sleeve, { x: sx, y: sy - S/2, rotationY: 90, scale: sc, transformOrigin: origin, transformPerspective: 1800 });
  gsap.set(screen, { x: L.fx + S*0.08, y: L.vy, width: L.Vw, height: L.Vh, opacity: 0, scale: .92, rotationY: -6, transformPerspective: 1800 });
  spine.classList.add('taken');

  // video starts now: this click is a user gesture, so it may play with sound
  if(v){
    v.muted = false; v.volume = 0;
    v.play().catch(() => { v.muted = true; v.play().catch(()=>{}); });
    gsap.to(v, { volume: 1, duration: 1.2, delay: 1.1 });
  }

  // copy for the left column
  panel.querySelector('.k').textContent = [p.category, p.year, p.status === 'building' ? 'In progress' : ''].filter(Boolean).join(' · ');
  panel.querySelector('h2').textContent = p.title;
  panel.querySelector('p').textContent = p.desc;
  panel.querySelector('.tags').innerHTML = p.tags.map(t => `<span>${esc(t)}</span>`).join('');
  const L2 = [[`/projects/${p.slug}`, 'Full project →', 'main'], [p.live, 'Live preview ↗'], [p.github, 'GitHub ↗'], [p.docs, 'Docs ↗']].filter(x => x[0]);
  panel.querySelector('.plinks').innerHTML = L2.map(([h, t, c]) => `<a href="${esc(h)}"${c ? ` class="${c}"` : ''}${h.startsWith('/') ? '' : ' target="_blank" rel="noopener"'}>${esc(t)}</a>`).join('');
  fillPlayer(p);
  player.classList.toggle('novideo', !p.sources.length);

  const D = reduce ? 0.01 : 1;
  tl = gsap.timeline({ onComplete: () => { busy = false; }, onReverseComplete: cleanup });
  tl.to(sleeve, { y: `-=${70*D}`, duration: .35*D, ease: 'power2.out' })                                   // slide up off the shelf
    .to(sleeve, { x: L.fx, y: L.fy, rotationY: 0, scale: 1, duration: 1.0*D, ease: 'expo.inOut' })        // fly out & turn to the cover
    .to(feat, { opacity: 0, y: -20, duration: .4*D }, '<')
    .to(screen, { opacity: 1, duration: .25*D }, '-=.15')
    .to(screen, { x: L.vx, scale: 1, rotationY: 0, duration: .95*D, ease: 'expo.out' }, '<')                 // record slides out of the sleeve
    .to(sleeve, { x: L.fx - (L.narrow ? 0 : 26), rotationY: L.narrow ? 0 : 14, duration: .95*D, ease: 'expo.out' }, '<')
    .fromTo(panel, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6*D, ease: 'power3.out' }, '-=.6')
    .fromTo(player, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6*D, ease: 'power3.out', onStart: () => player.classList.add('on') }, '<');
}

function close(after){
  if(!isOpen || !tl) { after && after(); return; }
  busy = true;
  const v = screen.querySelector('video');
  if(v) gsap.to(v, { volume: 0, duration: .35 });
  closeAfter = after || null;
  tl.timeScale(1.6).reverse();
}
let closeAfter = null;
function cleanup(){
  spines[cur]?.classList.remove('taken');
  screen?.querySelector('video')?.pause();
  sleeve?.remove(); screen?.remove(); sleeve = screen = null;
  room.classList.remove('is-open','narrow-open');
  player.classList.remove('on');
  gsap.set(feat, { opacity: 1, y: 0 });
  isOpen = false; busy = false; tl = null;
  const f = closeAfter; closeAfter = null; f && f();
}

room.querySelector('.backdrop').addEventListener('click', () => close());
addEventListener('keydown', e => {
  if(!isOpen) return;
  if(e.key === 'Escape') close();
  if(e.key === 'ArrowRight') step(1);
  if(e.key === 'ArrowLeft') step(-1);
});
addEventListener('resize', () => { if(isOpen && !busy){ const i = cur; close(() => open(i)); } });

/* ---------- now-playing player ---------- */
const pThumb = player.querySelector('img'), pTitle = player.querySelector('.pt b'), pSub = player.querySelector('.pt span');
const bPlay = player.querySelector('[data-a=play]'), bMute = player.querySelector('[data-a=mute]');
const bar = player.querySelector('.pbar i'), time = player.querySelector('.ptime');
function fillPlayer(p){ pThumb.src = p.poster || '/media/apex-poster.jpg'; pThumb.style.visibility = p.poster ? '' : 'hidden'; pTitle.textContent = p.title; pSub.textContent = p.category + ' · Alok'; bar.style.transform = 'scaleX(0)'; }
function vid(){ return screen && screen.querySelector('video'); }
function toggleMute(){ const v = vid(); if(!v) return; v.muted = !v.muted; if(!v.muted && v.volume < .1) v.volume = 1; }
function step(d){ if(busy) return; open((cur + d + DATA.length) % DATA.length); }
function fmt(t){ t = Math.max(0, t|0); return `${(t/60)|0}:${String(t%60).padStart(2,'0')}`; }
function progress(){ const v = vid(); if(!v || !v.duration) return; bar.style.transform = `scaleX(${v.currentTime/v.duration})`; time.textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`; }
function syncPlayer(){ const v = vid(); if(!v) return; player.classList.toggle('paused', v.paused); player.classList.toggle('muted', v.muted); screen.classList.toggle('muted', v.muted); }
player.addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.a; const v = vid(); if(!a || !v) return;
  if(a === 'play') v.paused ? v.play() : v.pause();
  if(a === 'mute') toggleMute();
  if(a === 'next') step(1);
  if(a === 'prev') step(-1);
});
player.querySelector('.pbar').addEventListener('click', e => {
  const v = vid(); if(!v || !v.duration) return;
  const b = e.currentTarget.getBoundingClientRect(); v.currentTime = (e.clientX - b.left)/b.width * v.duration;
});

/* shelf entrance: books drop in once */
new IntersectionObserver(([e], o) => {
  if(!e.isIntersecting) return; o.disconnect();
  room.classList.add('seen');
  if(!reduce) gsap.from(shelf.children, { y: -40, opacity: 0, duration: .8, ease: 'back.out(1.6)', stagger: .025, clearProps: 'transform,opacity' });
}, { threshold: .3 }).observe(room);

}
