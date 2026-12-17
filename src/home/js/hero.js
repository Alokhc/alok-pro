import gsap from 'gsap';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function init(){
(async()=>{
try{

/* ---------- fonts first, so the etched text on the chip uses them ---------- */
try{
  await Promise.race([
    Promise.all([
      document.fonts.load('700 70px "Space Grotesk"'),
      document.fonts.load('500 26px "JetBrains Mono"')
    ]),
    new Promise(r=>setTimeout(r,1500))
  ]);
}catch(e){}

/* ---------- renderer / scene / camera ---------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.Fog(0x000000, 11, 26);

const camera = new THREE.PerspectiveCamera(30, innerWidth/innerHeight, 0.1, 100);
const camBase = new THREE.Vector3(0, 8.4, 10.4);
const lookAt = new THREE.Vector3(0, 0.15, 0);

const RED = new THREE.Color(0xff1a10);
const MAXANI = renderer.capabilities.getMaxAnisotropy();

/* ---------- helpers ---------- */
function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function mkCanvas(w,h=w){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c, c.getContext('2d')]; }
function tex(c, srgb, repeat){
  const t = new THREE.CanvasTexture(c);
  if(srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = MAXANI;
  if(repeat){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat,repeat); }
  return t;
}
function brushed(ctx, size, lo, hi, R){
  const img = ctx.createImageData(size,size), d = img.data;
  for(let y=0;y<size;y++){
    const row = lo + R()*(hi-lo);
    for(let x=0;x<size;x++){
      const v = row + (R()-.5)*7, i=(y*size+x)*4;
      d[i]=d[i+1]=d[i+2]=v; d[i+3]=255;
    }
  }
  ctx.putImageData(img,0,0);
}

/* ---------- custom environment: dark studio with red panels & one white softbox ---------- */
const pmrem = new THREE.PMREMGenerator(renderer);
function makeEnv(){
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30,32,16), new THREE.MeshBasicMaterial({color:0x030303, side:THREE.BackSide})));
  const panel=(w,h,col,k,x,y,z)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k), side:THREE.DoubleSide}));
    m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m);
  };
  panel(12,1.6,0xffffff,2.2, -6,12,4);     // top softbox (white streak on metal)
  panel(16,1.0,0xffffff,2.2,  0,7,-14);    // back strip
  panel(7,9,0xff1a10,1.6,   -14,3,-3);     // red left
  panel(7,9,0xff2a16,1.2,    14,3,-6);     // red right
  panel(6,12,0xff3a24,0.6,   9,4,12);      // red front-right
  const env = pmrem.fromScene(s, 0.035).texture;
  return env;
}
scene.environment = makeEnv();

/* ---------- lights ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 0.04));

const key = new THREE.DirectionalLight(0xfff1e6, 1.25);
key.position.set(-4.5, 9, 3.5);
key.castShadow = true;
key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera, {left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:1,far:25});
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
scene.add(key);

const rim = new THREE.SpotLight(0xff1e12, 30, 22, 0.7, 1, 2);
rim.position.set(0, 4.5, -7); rim.target.position.set(0,0,0);
scene.add(rim, rim.target);

const under = new THREE.PointLight(0xff1a10, 4, 4.2, 2);
under.position.set(0, 0.14, 0);

const mouseLight = new THREE.PointLight(0xff3420, 3.2, 6, 2);
mouseLight.position.set(1.5, 1.4, 1.5);
scene.add(mouseLight);

/* ---------- rig: tilt (follows cursor) > spin (drag) ---------- */
const tilt = new THREE.Group(); scene.add(tilt);
const spin = new THREE.Group(); tilt.add(spin);
spin.add(under);

/* ---------- board (PCB) ---------- */
{
  const R = rng(3);
  const [c, x] = mkCanvas(512);
  x.fillStyle = '#0b0b0c'; x.fillRect(0,0,512,512);
  for(let i=0;i<512;i+=32) for(let j=0;j<512;j+=32){
    x.fillStyle = 'rgba(255,255,255,.055)'; x.beginPath(); x.arc(i+16,j+16,1.4,0,Math.PI*2); x.fill();
  }
  const [rc, rx] = mkCanvas(256);
  const img = rx.createImageData(256,256);
  for(let i=0;i<img.data.length;i+=4){ const v=120+R()*70; img.data[i]=img.data[i+1]=img.data[i+2]=v; img.data[i+3]=255; }
  rx.putImageData(img,0,0);

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(44,44).rotateX(-Math.PI/2),
    new THREE.MeshPhysicalMaterial({
      color:0xffffff, map:tex(c,true,11), roughness:.8, roughnessMap:tex(rc,false,22),
      metalness:.15, clearcoat:.85, clearcoatRoughness:.28, envMapIntensity:.35
    })
  );
  board.receiveShadow = true;
  spin.add(board);
}

/* ---------- glow pool under the chip ---------- */
const glowTex = (()=>{ const [c,x]=mkCanvas(256); const g=x.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,'rgba(255,60,40,1)'); g.addColorStop(.25,'rgba(255,30,20,.55)'); g.addColorStop(.6,'rgba(255,20,10,.12)'); g.addColorStop(1,'rgba(255,0,0,0)');
  x.fillStyle=g; x.fillRect(0,0,256,256); return tex(c,true); })();
const glowMat = new THREE.MeshBasicMaterial({map:glowTex, color:RED, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false, opacity:.0});
const glow = new THREE.Mesh(new THREE.PlaneGeometry(10,10).rotateX(-Math.PI/2), glowMat);
glow.position.y = 0.006; glow.renderOrder = 2;
spin.add(glow);

/* ---------- chip ---------- */
const chip = new THREE.Group(); spin.add(chip);
const BODY = 3.0, BODY_Y0 = 0.06, BODY_H = 0.34, BODY_TOP = BODY_Y0 + BODY_H;
const PINS = 14, SPAN = 2.38, PITCH = SPAN/PINS;

// epoxy body
const bodyRough = (()=>{ const R=rng(11); const [c,x]=mkCanvas(256); const img=x.createImageData(256,256);
  for(let i=0;i<img.data.length;i+=4){ const v=95+R()*45; img.data[i]=img.data[i+1]=img.data[i+2]=v; img.data[i+3]=255; }
  x.putImageData(img,0,0); return tex(c,false,3); })();
const body = new THREE.Mesh(
  new RoundedBoxGeometry(BODY, BODY_H, BODY, 5, 0.045),
  new THREE.MeshPhysicalMaterial({ color:0x0c0c0e, roughness:1, roughnessMap:bodyRough, metalness:0, clearcoat:.55, clearcoatRoughness:.35, envMapIntensity:.6 })
);
body.position.y = BODY_Y0 + BODY_H/2;
body.castShadow = body.receiveShadow = true;
chip.add(body);

// faint markings on the epoxy (pin-1 dimple, part code)
{
  const [c,x] = mkCanvas(1024);
  x.strokeStyle='rgba(255,255,255,.2)'; x.lineWidth=5; x.beginPath(); x.arc(84,84,30,0,Math.PI*2); x.stroke();
  x.fillStyle='rgba(255,255,255,.05)'; x.fill();
  x.fillStyle='rgba(225,220,215,.42)'; x.font='500 24px "JetBrains Mono", monospace'; x.textAlign='center';
  x.fillText('AK-02  ·  ALOK  ·  2026  ·  REV 2.0', 512, 958);
  x.textAlign='right'; x.fillText('B.TECH', 960, 96);
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(BODY-0.1, BODY-0.1).rotateX(-Math.PI/2),
    new THREE.MeshStandardMaterial({ map:tex(c,true), transparent:true, roughness:.7, metalness:0, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 }));
  decal.position.y = BODY_TOP + 0.001;
  chip.add(decal);
}

// sealant bead + nickel-plated lid (IHS)
const bead = new THREE.Mesh(new RoundedBoxGeometry(2.06, 0.022, 2.06, 3, 0.01),
  new THREE.MeshStandardMaterial({color:0x050505, roughness:.5}));
bead.position.y = BODY_TOP + 0.011; chip.add(bead);

const LID = 2.0, LID_H = 0.07, LID_TOP = BODY_TOP + 0.012 + LID_H;
const lidRough = (()=>{ const [c,x]=mkCanvas(1024); brushed(x,1024,78,112,rng(5)); return c; })();
const lidMat = new THREE.MeshPhysicalMaterial({
  color:0xa3a6ab, metalness:1, roughness:1, roughnessMap:tex(lidRough,false),
  envMapIntensity:1.25, clearcoat:.3, clearcoatRoughness:.15
});
const lid = new THREE.Mesh(new RoundedBoxGeometry(LID, LID_H, LID, 4, 0.03), lidMat);
lid.position.y = BODY_TOP + 0.012 + LID_H/2;
lid.castShadow = lid.receiveShadow = true;
chip.add(lid);

// etched lid face + glowing glyph
function drawGlyph(x, col){
  x.save(); x.strokeStyle=col; x.fillStyle=col; x.lineWidth=54; x.lineJoin='miter'; x.lineCap='butt';
  x.beginPath(); x.moveTo(372,668); x.lineTo(512,392); x.lineTo(652,668); x.stroke();
  x.fillRect(454,566,116,40);
  x.restore();
}
function drawEtch(x, col, glyph){
  x.fillStyle=col; x.strokeStyle=col; x.textBaseline='alphabetic';
  x.font='700 74px "Space Grotesk", sans-serif'; x.fillText('ALOK', 88, 150);
  x.font='500 25px "JetBrains Mono", monospace'; x.fillText('AK-02  ·  FULL-STACK', 92, 196);
  x.textAlign='right'; x.fillText('MMXXVI', 936, 150); x.textAlign='left';
  // brackets around glyph
  x.lineWidth=6; const c=512, b=232, L=54;
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy])=>{
    x.beginPath(); x.moveTo(c+sx*b, c+sy*(b-L)); x.lineTo(c+sx*b, c+sy*b); x.lineTo(c+sx*(b-L), c+sy*b); x.stroke();
  });
  if(glyph) drawGlyph(x, col);
  x.font='500 25px "JetBrains Mono", monospace';
  x.fillText('B.TECH · YEAR 02', 92, 900);
  x.fillText('WEB / SYS / AI-ML', 92, 940);
  // data-matrix
  const R=rng(42), s=9, ox=826, oy=826;
  x.fillRect(ox,oy,s,s*12); x.fillRect(ox,oy+s*11,s*12,s);
  for(let i=1;i<12;i++) for(let j=0;j<11;j++){ if((j===0 && i%2) || (i===11 && j%2===0) || (i<11 && j>0 && R()>.5)) x.fillRect(ox+i*s, oy+j*s, s, s); }
}
{
  const [mc,mx] = mkCanvas(1024); mx.fillStyle='#ffffff'; mx.fillRect(0,0,1024,1024); drawEtch(mx,'#3c3c3e',true);
  const [rc,rx] = mkCanvas(1024); rx.drawImage(lidRough,0,0); drawEtch(rx,'#b9b9b9',true);
  const [ec,ex] = mkCanvas(1024); ex.fillStyle='#000'; ex.fillRect(0,0,1024,1024);
  ex.shadowColor='#fff'; ex.shadowBlur=18; drawGlyph(ex,'#ffffff');
  var faceMat = new THREE.MeshPhysicalMaterial({
    color:0xa3a6ab, map:tex(mc,true), metalness:1, roughness:1, roughnessMap:tex(rc,false),
    emissive:RED, emissiveMap:tex(ec,true), emissiveIntensity:0,
    envMapIntensity:1.25, clearcoat:.3, clearcoatRoughness:.15,
    polygonOffset:true, polygonOffsetFactor:-2
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(LID-0.06, LID-0.06).rotateX(-Math.PI/2), faceMat);
  face.position.y = LID_TOP + 0.0006;
  face.receiveShadow = true;
  chip.add(face);
}

// red light seam under the package (bleeds onto the board through bloom)
const seamMat = new THREE.MeshStandardMaterial({ color:0x220000, emissive:RED, emissiveIntensity:0, roughness:.6 });
const seam = new THREE.Mesh(new RoundedBoxGeometry(BODY+0.04, 0.045, BODY+0.04, 2, 0.02), seamMat);
seam.position.y = 0.04; chip.add(seam);

// gull-wing leads
const leadGeo = (()=>{
  const s = new THREE.Shape();
  s.moveTo(-0.06,0.236); s.lineTo(0.10,0.236); s.quadraticCurveTo(0.165,0.236,0.175,0.17);
  s.lineTo(0.19,0.075); s.quadraticCurveTo(0.2,0.03,0.25,0.03); s.lineTo(0.42,0.03);
  s.lineTo(0.42,0.0); s.lineTo(0.235,0.0); s.quadraticCurveTo(0.168,0.0,0.16,0.07);
  s.lineTo(0.145,0.165); s.quadraticCurveTo(0.14,0.205,0.10,0.206); s.lineTo(-0.06,0.206); s.closePath();
  const g = new THREE.ExtrudeGeometry(s,{depth:0.068, bevelEnabled:true, bevelThickness:.006, bevelSize:.005, bevelSegments:2, curveSegments:10});
  g.translate(0,0,-0.034); return g;
})();
const leadMat = new THREE.MeshPhysicalMaterial({ color:0xd8d4cc, metalness:1, roughness:.2, envMapIntensity:1.3, clearcoat:.4 });
const leads = new THREE.InstancedMesh(leadGeo, leadMat, PINS*4);
const padGeo = new THREE.BoxGeometry(0.31, 0.012, 0.105);
const padMat = new THREE.MeshPhysicalMaterial({ color:0xc9a063, metalness:1, roughness:.32, envMapIntensity:1 });
const pads = new THREE.InstancedMesh(padGeo, padMat, PINS*4);
{
  const d = new THREE.Object3D(), Y = new THREE.Vector3(0,1,0); let k=0;
  for(let s=0;s<4;s++){ const a=s*Math.PI/2;
    for(let i=0;i<PINS;i++){
      const z = -SPAN/2 + PITCH*(i+.5);
      d.position.set(BODY/2,0.012,z).applyAxisAngle(Y,a); d.rotation.set(0,a,0); d.updateMatrix(); leads.setMatrixAt(k,d.matrix);
      d.position.set(BODY/2+0.315,0.006,z).applyAxisAngle(Y,a); d.updateMatrix(); pads.setMatrixAt(k,d.matrix);
      k++;
    }
  }
}
leads.castShadow = true; leads.receiveShadow = true; pads.receiveShadow = true;
chip.add(leads); spin.add(pads);

/* ---------- traces with travelling pulses ---------- */
const traceMat = new THREE.ShaderMaterial({
  uniforms:{ uTime:{value:0}, uPower:{value:0}, uBoost:{value:0}, uColor:{value:new THREE.Color(0xff1a10)} },
  vertexShader:`
    attribute float along; attribute float seed;
    varying float vA; varying float vS; varying vec3 vW;
    void main(){ vA=along; vS=seed; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`
    uniform float uTime, uPower, uBoost; uniform vec3 uColor;
    varying float vA; varying float vS; varying vec3 vW;
    void main(){
      float speed = 1.1 + vS*1.6;
      float period = 3.2 + vS*3.5;
      float q = fract((uTime*speed - vA)/period + vS*7.0);
      float pulse = exp(-q*period*2.6);
      float reveal = 1.0 - smoothstep(uPower*13.0-0.4, uPower*13.0, vA);
      float r = length(vW.xz);
      float fade = 1.0 - smoothstep(3.6, 8.5, r);
      vec3 col = uColor * (0.05 + 0.04*uBoost + pulse*(2.6 + uBoost*3.5)) * fade * reveal;
      gl_FragColor = vec4(col, 1.0);
    }`,
  side:THREE.DoubleSide
});
const viaPts = [];
{
  const R = rng(7), w = 0.036, y = 0.0045;
  const pos=[], along=[], seed=[], idx=[]; let vi=0;
  for(let s=0;s<4;s++){
    const a=s*Math.PI/2, ca=Math.cos(a), sa=Math.sin(a);
    const rot=(x,z)=>[x*ca + z*sa, -x*sa + z*ca];
    for(let i=0;i<PINS;i++){
      if(R()<0.2) continue;
      const z = -SPAN/2 + PITCH*(i+.5), sg = Math.sign(z)||1;
      const x0 = BODY/2 + 0.46, L1 = 0.32, dd = Math.abs(z)*1.15, L3 = 1.1 + R()*4.8;
      const pts = [[x0,z],[x0+L1,z],[x0+L1+dd,z+sg*dd],[x0+L1+dd+L3,z+sg*dd]].map(p=>rot(p[0],p[1]));
      const sd = R(); let acc = 0;
      for(let k=0;k<pts.length-1;k++){
        const [px,pz]=pts[k], [qx,qz]=pts[k+1];
        let dx=qx-px, dz=qz-pz; const len=Math.hypot(dx,dz); if(len<1e-4) continue;
        dx/=len; dz/=len;
        const nx=-dz*w/2, nz=dx*w/2, ex=dx*w/2, ez=dz*w/2;
        const ax=px-ex, az=pz-ez, bx=qx+ex, bz=qz+ez;
        pos.push(ax+nx,y,az+nz, ax-nx,y,az-nz, bx+nx,y,bz+nz, bx-nx,y,bz-nz);
        along.push(acc,acc,acc+len,acc+len); seed.push(sd,sd,sd,sd);
        idx.push(vi,vi+2,vi+1, vi+1,vi+2,vi+3); vi+=4; acc+=len;
      }
      viaPts.push(pts[pts.length-1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along,1));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed,1));
  g.setIndex(idx);
  spin.add(new THREE.Mesh(g, traceMat));

  const vias = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055,0.055,0.012,20), padMat, viaPts.length);
  const d = new THREE.Object3D();
  viaPts.forEach(([x,z],i)=>{ d.position.set(x,0.006,z); d.updateMatrix(); vias.setMatrixAt(i,d.matrix); });
  spin.add(vias);
}

/* ---------- small SMD parts on the diagonals ---------- */
const ledMat = new THREE.MeshStandardMaterial({ color:0x300000, emissive:RED, emissiveIntensity:0, roughness:.3 });
{
  const capBody = new THREE.MeshStandardMaterial({color:0x6e5a45, roughness:.65});
  const capEnd  = new THREE.MeshStandardMaterial({color:0xcfcac2, metalness:1, roughness:.3});
  const bodyG = new THREE.BoxGeometry(0.15,0.1,0.11), endG = new THREE.BoxGeometry(0.045,0.105,0.115);
  [45,135,225,315].forEach((deg,ci)=>{
    const a = deg*Math.PI/180, dir = new THREE.Vector2(Math.cos(a), Math.sin(a));
    [2.6, 3.05, 3.5, 4.1].forEach((r,j)=>{
      const g = new THREE.Group();
      const isLed = j===0;
      const b = new THREE.Mesh(isLed ? new THREE.BoxGeometry(0.14,0.06,0.1) : bodyG, isLed ? ledMat : capBody);
      b.position.y = isLed ? 0.03 : 0.05; b.castShadow = true; g.add(b);
      if(!isLed){ [-1,1].forEach(sx=>{ const e=new THREE.Mesh(endG,capEnd); e.position.set(sx*0.095,0.0525,0); e.castShadow=true; g.add(e); }); }
      const off = (j%2?0.22:-0.22);
      const px = dir.x*r - dir.y*off, pz = dir.y*r + dir.x*off;
      g.position.set(px, 0.012, pz);
      g.rotation.y = -a + (j%2 ? Math.PI/2 : 0);
      spin.add(g);
    });
  });
}

/* ---------- click ripples ---------- */
const ripples = [];
function ripple(){
  const m = new THREE.Mesh(new THREE.RingGeometry(0.985,1,160).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2a18).multiplyScalar(3), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
  m.position.y = 0.012; m.userData.t = 0; spin.add(m); ripples.push(m);
}

/* ---------- post ---------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.45, 0.62);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- layout ---------- */
let VW=innerWidth, VH=innerHeight;
function layout(){
  const w=VW=canvas.parentElement.clientWidth, h=VH=canvas.parentElement.clientHeight, asp=w/h;
  camera.aspect = asp;
  const k = asp < 0.8 ? 2.0 : asp < 1.2 ? 1.35 : 1;
  camBase.set(0, 8.4*k, 10.4*k);
  camera.updateProjectionMatrix();
  renderer.setSize(w,h); composer.setSize(w,h); bloom.setSize(w,h);
}
layout(); addEventListener('resize', layout);

/* ---------- interaction ---------- */
const mouse = new THREE.Vector2(0,0), mouseS = new THREE.Vector2(0,0);
const ray = new THREE.Raycaster();
const lightPlane = new THREE.Plane(new THREE.Vector3(0,1,0), -1.0);
const lightTarget = new THREE.Vector3(1.5,1.4,1.5), tmp = new THREE.Vector3();
let hovered=false, hoverAmt=0, boost=0, dip=0;
let dragging=false, downX=0, downY=0, lastX=0, rotY=0, velY=0, lastDrag=-10;
const hitTargets = [body, lid, leads];

addEventListener('pointermove', e=>{
  const rc=canvas.getBoundingClientRect(); mouse.set((e.clientX-rc.left)/rc.width*2-1, -((e.clientY-rc.top)/rc.height)*2+1);
  if(dragging){ const dx=e.clientX-lastX; lastX=e.clientX; velY = dx*0.006; rotY += velY; lastDrag = performance.now(); }
});
canvas.addEventListener('pointerdown', e=>{ dragging=true; downX=lastX=e.clientX; downY=e.clientY; velY=0; canvas.classList.add('drag'); canvas.setPointerCapture?.(e.pointerId); });
addEventListener('pointerup', e=>{
  if(!dragging) return;
  dragging=false; canvas.classList.remove('drag');
  if(Math.hypot(e.clientX-downX, e.clientY-downY) < 6 && hovered){ boost = 1; dip = 1; ripple(); setTimeout(ripple,140); }
});

/* ---------- callouts ---------- */
const svg = document.getElementById('leaders');
const NS='http://www.w3.org/2000/svg';
const callouts = [...document.querySelectorAll('.callout')].map((el,i)=>{
  const cfg = [
    { p:new THREE.Vector3(-0.85, LID_TOP, -0.85), off:[-120,-120] },  // lid corner
    { p:new THREE.Vector3(1.88, 0.05, -0.55),     off:[150,-95]  },   // right leads
    { p:new THREE.Vector3(-1.2, BODY_TOP, 1.35),  off:[-150,95]  },   // front-left body
  ][i];
  const line = document.createElementNS(NS,'polyline');
  line.setAttribute('fill','none'); line.setAttribute('stroke','rgba(255,60,45,.55)'); line.setAttribute('stroke-width','1');
  const dot = document.createElementNS(NS,'circle'); dot.setAttribute('r','3'); dot.setAttribute('fill','#ff2b1f');
  const ring = document.createElementNS(NS,'circle'); ring.setAttribute('r','7'); ring.setAttribute('fill','none'); ring.setAttribute('stroke','rgba(255,60,45,.5)');
  svg.append(line, ring, dot);
  return { el, line, dot, ring, ...cfg };
});
function updateCallouts(){
  if(innerWidth <= 1100) return;
  for(const c of callouts){
    tmp.copy(c.p); chip.localToWorld(tmp); tmp.project(camera);
    const x=(tmp.x*.5+.5)*VW, y=(-tmp.y*.5+.5)*VH;
    const ex=x+c.off[0], ey=y+c.off[1];
    const r = c.el.getBoundingClientRect();
    const lx = c.off[0] < 0 ? ex - r.width : ex;
    c.el.style.transform = `translate(${lx}px, ${ey - r.height/2}px)`;
    const kx = x + c.off[0]*0.45;
    c.line.setAttribute('points', `${x},${y} ${kx},${ey} ${ex},${ey}`);
    c.dot.setAttribute('cx',x); c.dot.setAttribute('cy',y);
    c.ring.setAttribute('cx',x); c.ring.setAttribute('cy',y);
  }
}

/* ---------- intro (GSAP) ---------- */
const intro = { power:0, drop:1, lines:0 };
const G = gsap;
if(G){
  G.timeline()
    .to(intro, {drop:0, duration:1.9, ease:'expo.out'}, 0.1)
    .to(intro, {power:1, duration:2.6, ease:'power2.inOut'}, 0.7)
    .to('nav.reveal, .hero .reveal', {opacity:1, y:0, duration:1.1, ease:'power3.out', stagger:.07}, 0.5)
    .to('.callout', {opacity:1, duration:.8, stagger:.12}, 1.8)
    .to(intro, {lines:1, duration:.8}, 1.8);
} else { document.documentElement.classList.add('no-anim'); intro.power=1; intro.drop=0; intro.lines=1; }
window.__heroReady = true;

/* ---------- loop ---------- */
const clock = new THREE.Clock();
function frame(){
  if(window.__heroHidden){ clock.getDelta(); requestAnimationFrame(frame); return; }
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  mouseS.lerp(mouse, 1 - Math.pow(0.002, dt));

  // cursor tilt + camera parallax
  tilt.rotation.x = -mouseS.y*0.13 + Math.sin(t*0.6)*0.012;
  tilt.rotation.z = -mouseS.x*0.13;
  camera.position.set(camBase.x + mouseS.x*0.5, camBase.y + mouseS.y*0.35, camBase.z);
  camera.lookAt(lookAt);

  // drag spin with inertia, eases home when idle
  if(!dragging){ velY *= Math.pow(0.04, dt); rotY += velY; if(performance.now()-lastDrag > 1400) rotY += (0 - rotY)*(1-Math.pow(0.35,dt)); }
  spin.rotation.y = rotY + Math.sin(t*0.25)*0.06;

  // chip drop-in / click dip
  dip = Math.max(0, dip - dt*3);
  chip.position.y = intro.drop*2.6 - Math.sin(dip*Math.PI)*0.035;
  chip.rotation.y = intro.drop*0.9;

  // hover
  ray.setFromCamera(mouseS, camera);
  hovered = !dragging && ray.intersectObjects(hitTargets, false).length > 0;
  canvas.classList.toggle('hot', hovered && !dragging);
  hoverAmt += ((hovered?1:0) - hoverAmt) * (1 - Math.pow(0.004, dt));
  boost = Math.max(0, boost - dt*0.9);

  // mouse light glides over the scene
  if(ray.ray.intersectPlane(lightPlane, tmp)){ tmp.clampLength(0, 4.5); lightTarget.set(tmp.x, 1.25, tmp.z); }
  mouseLight.position.lerp(lightTarget, 1 - Math.pow(0.01, dt));

  // glow levels
  const P = intro.power, breathe = 0.5 + 0.5*Math.sin(t*2.1);
  seamMat.emissiveIntensity = P*(2.2 + breathe*0.6 + hoverAmt*1.6 + boost*4);
  faceMat.emissiveIntensity = P*(1.4 + breathe*0.4 + hoverAmt*1.6 + boost*3);
  ledMat.emissiveIntensity  = P*(1.5 + (Math.sin(t*5)>0.6?2.0:0));
  glowMat.opacity = P*(0.16 + breathe*0.03 + hoverAmt*0.1 + boost*0.25);
  under.intensity = P*(1.6 + hoverAmt*1.8 + boost*6);
  rim.intensity = 22 + P*14;
  traceMat.uniforms.uTime.value = t;
  traceMat.uniforms.uPower.value = P;
  traceMat.uniforms.uBoost.value = boost + hoverAmt*0.35;

  // ripples
  for(let i=ripples.length-1;i>=0;i--){
    const r = ripples[i]; r.userData.t += dt;
    const k = r.userData.t/1.6, s = 1.7 + k*7.5;
    r.scale.set(s,1,s); r.material.opacity = Math.max(0, 1-k);
    if(k>=1){ spin.remove(r); r.geometry.dispose(); r.material.dispose(); ripples.splice(i,1); }
  }

  composer.render();
  if(intro.lines > 0) updateCallouts();
  svg.style.opacity = intro.lines;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

}catch(e){window.__heroErr(e)}
})();

}
