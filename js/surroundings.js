// Bekobod Avenue — majmua va uning atrofi (shahar, daraxtlar, tog'lar, bulutlar, osmon).
// xonadon.html derazadan ko'rinadigan manzara uchun ishlatadi.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const BLD = [
  { id: 'A', floors: 16, rects: [[-12.5, 18.5, -70, 36.5], [-34.5, -12.5, 11.5, 33]] },
  { id: 'B', floors: 12, rects: [[61.5, 84.5, -26.5, 32.5], [43.5, 61.5, 11.5, 32.5]] },
  { id: 'C', floors: 12, rects: [[39.5, 82.5, -60.5, -37.5]] },
];
export const floorY = n => n === 1 ? [1.6, 6] : [6 + 3 * (n - 2), 9 + 3 * (n - 2)];

let seed = 11; const RND = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// model materiallari (asosiy sahifadagi bilan bir xil ranglar)
const P = {
  stucco:[0xdcd6cc,.85],stuccoW:[0xe9e5dd,.8],brick:[0x6c5a4d,.9],podium:[0x47433f,.7],band:[0x8d847a,.8],pier:[0x77716a,.85],
  beige:[0xd5c9b5,.85],taupe:[0x8c7e70,.8],roof:[0x9e9b96,.9],parapet:[0xb9b4ac,.85],slab:[0xd2ccc2,.85],
  grass:[0x5f7a3c,1],asph:[0x56585b,.95],pave:[0xb3afa7,.9],paveL:[0xc8c3b9,.9],stone:[0x8f8a82,.85],curb:[0xd9b13e,.7],mark:[0xe9e7e1,.7],
  frame:[0x34322f,.5],rail:[0x2f2d2b,.45],lattice:[0x4b4540,.6],door:[0x4b3a2d,.6],sand:[0xdcc89c,1],burg:[0x7d3b34,.8],grey:[0x8e8e8c,.8],
  playB:[0x2f5fa8,.5],playR:[0xb8413a,.5],playY:[0xe0b33a,.5],wood:[0x9b6a3d,.7],dark:[0x2b2b2c,.5],metal:[0x9aa3ab,.35],detail:[0x5f5c58,.7],
};
const MAP = {
  50:'grass',52:'asph',20:'pave',51:'paveL',49:'paveL',53:'mark',28:'mark',10:'curb',29:'stone',27:'stone',6:'slab',30:'slab',173:'slab',208:'stone',
  1:'stucco',2:'stuccoW',0:'brick',7:'podium',4:'band',9:'rail',45:'rail',147:'rail',217:'roof',215:'parapet',216:'parapet',
  172:'beige',171:'stuccoW',32:'beige',194:'lattice',149:'frame',150:'taupe',193:'parapet',168:'parapet',192:'stuccoW',
  55:'frame',47:'frame',177:'frame',152:'frame',24:'frame',22:'frame',23:'frame',25:'frame',21:'frame',157:'frame',156:'frame',184:'frame',185:'frame',
  56:'lattice',57:'lattice',31:'lattice',169:'lattice',170:'lattice',153:'lattice',
  127:'stone',174:'stone',175:'stone',11:'stone',154:'door',178:'door',
  210:'sand',211:'burg',209:'grey',212:'wood',196:'wood',203:'playB',48:'dark',195:'playR',198:'playY',199:'playB',200:'playR',201:'playY',202:'playR',204:'playY',214:'wood',
  17:'dark',12:'dark',68:'metal',
};
const GLASS = new Set([54,26,46,176,148,151,139,182,158,159,183,186,167,125]);
const cache = {};
function matFor(k) {
  if (cache[k]) return cache[k];
  const m = GLASS.has(k)
    ? new THREE.MeshStandardMaterial({ color: 0x1c2530, metalness: .9, roughness: .06, envMapIntensity: .9 })
    : new THREE.MeshStandardMaterial({ color: P[MAP[k] || 'detail'][0], roughness: P[MAP[k] || 'detail'][1], envMapIntensity: .55 });
  return cache[k] = m;
}
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export const SUN_DIR = new THREE.Vector3(-0.35, 0.55, 0.76).normalize(); // janubi-g'arbdan, kunduzi

// osmon: gradient + quyosh
export function makeSky() {
  const U = { top:{value:new THREE.Vector3(.20,.37,.62)}, mid:{value:new THREE.Vector3(.56,.68,.82)}, hor:{value:new THREE.Vector3(.93,.86,.76)}, sunC:{value:new THREE.Vector3(1,.93,.8)}, sunDir:{value:SUN_DIR} };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: U,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP;uniform vec3 top,mid,hor,sunC,sunDir;void main(){vec3 d=normalize(vP);float h=d.y;
      vec3 c=mix(hor,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.22,.85,h));c=mix(c,hor*.85,smoothstep(0.,-.12,h));
      float s=max(dot(d,sunDir),0.);c+=sunC*(pow(s,12.)*.25+pow(s,900.)*1.4);gl_FragColor=vec4(c,1.);}` }));
  sky.renderOrder = -1; return sky;
}

// atrof: yer, shahar, tog'lar, bulutlar. Qaytaradi: guruh (ko'rsatish/yashirish uchun)
export function makeContext({ mobile }) {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(4200, 64), new THREE.MeshStandardMaterial({ color: 0x6f7d4c, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = .55; g.add(ground);

  // shahar: past uylar, ko'p qavatlilar, ko'chalar bo'ylab daraxtzorlar
  const facade = ctex(128, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { x.fillStyle = Math.random() < .5 ? 'rgba(40,52,66,.55)' : 'rgba(60,70,80,.38)'; x.fillRect(8 + c * 20, 6 + r * 16, 12, 9); } });
  facade.wrapS = facade.wrapT = THREE.RepeatWrapping;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const list = [];
  for (let i = 0; i < (mobile ? 900 : 1800); i++) {
    const a = RND() * Math.PI * 2, r = 230 + Math.pow(RND(), .8) * 1900;
    const x = Math.cos(a) * r + 22, z = Math.sin(a) * r - 16;
    const tall = RND() < .08; const h = tall ? 24 + RND() * 30 : 4 + RND() * (r < 600 ? 10 : 14);
    list.push([x, z, tall ? 16 + RND() * 14 : 10 + RND() * 22, h, tall ? 12 + RND() * 10 : 9 + RND() * 18, RND() * Math.PI, tall]);
  }
  const im = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0xffffff, map: facade, roughness: .9 }), list.length);
  const o = new THREE.Object3D(), col = new THREE.Color();
  list.forEach(([x, z, w, h, d, a, tall], i) => { o.position.set(x, h / 2 + .55, z); o.scale.set(w, h, d); o.rotation.y = a; o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    col.setHSL(.07 + RND() * .05, tall ? .05 : .1 + RND() * .1, tall ? .62 + RND() * .15 : .55 + RND() * .2); im.setColorAt(i, col); });
  g.add(im);
  // shahar daraxtlari (yashil massivlar)
  const crownG = new THREE.IcosahedronGeometry(1, 1);
  const tn = mobile ? 1400 : 3200; const trees = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), tn);
  for (let i = 0; i < tn; i++) { const a = RND() * Math.PI * 2, r = 200 + Math.pow(RND(), .7) * 1600; const s = 3 + RND() * 4;
    o.position.set(Math.cos(a) * r + 22, s * .9, Math.sin(a) * r - 16); o.rotation.set(0, 0, 0); o.scale.set(s, s * 1.2, s); o.updateMatrix(); trees.setMatrixAt(i, o.matrix);
    col.setHSL(.22 + RND() * .07, .35 + RND() * .15, .2 + RND() * .1); trees.setColorAt(i, col); }
  g.add(trees);

  // tog'lar: shimol va sharqda (Namangan ufqi), ikki qatlam
  const ridge = (R, base, amp, c1, c2, from, to, n) => {
    const pos = [], colA = [], idx = []; const A = new THREE.Color(c1), B = new THREE.Color(c2);
    const nz = a => Math.sin(a * 3.1) * .5 + Math.sin(a * 7.3 + 1.7) * .3 + Math.sin(a * 17.9 + .4) * .15 + Math.sin(a * 41 + 2) * .06;
    for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; const env = Math.sin(Math.PI * i / n);
      const h = base + amp * env * (.55 + .45 * nz(a * 2.3 + R * .001));
      const x = Math.cos(a) * R + 22, z = Math.sin(a) * R - 16;
      pos.push(x, 0, z, x, h, z); colA.push(A.r, A.g, A.b, B.r, B.g, B.b);
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true })); return m;
  };
  g.add(ridge(3300, 60, 520, 0x8b98a6, 0xc9d2dc, -3.9, .6, 300));   // uzoq, ko'kimtir
  g.add(ridge(2700, 20, 260, 0x7a8466, 0xa2a68e, -3.6, -1.2, 220)); // yaqinroq tepaliklar

  // bulutlar
  const puff = ctex(256, 256, (x, w, h) => { for (let i = 0; i < 18; i++) { const px = w * (.22 + RND() * .56), py = h * (.36 + RND() * .3), r = w * (.1 + RND() * .2); const gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } });
  for (let i = 0; i < (mobile ? 60 : 120); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: new THREE.Color().setHSL(.08, .35, .92 + RND() * .06), transparent: true, depthWrite: false, opacity: .8, fog: false }));
    const sc = 180 + RND() * 300; s.scale.set(sc, sc * .5, 1); const a = RND() * 6.28, r = 500 + RND() * 1800; s.position.set(Math.cos(a) * r, 320 + RND() * 260, Math.sin(a) * r); g.add(s); }
  return g;
}

// majmua modeli (rangli) + hovli daraxtlari
export function loadSite(renderer, onProgress) {
  return new Promise(res => {
    const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
    ld.load('assets/model/site.glb', async gl => {
      gl.scene.traverse(o => { if (!o.isMesh) return; const k = +((o.material && o.material.name) || 'M-1').slice(1); o.userData.k = k; o.material = matFor(k); o.castShadow = false; o.receiveShadow = false; });
      const grp = new THREE.Group(); grp.add(gl.scene);
      try { const pts = await (await fetch('assets/model/groundpts.json')).json(); const lawn = lawnMap(renderer, gl.scene); grp.add(plantTrees(pts, lawn)); } catch (e) { }
      res(grp);
    }, e => { if (e.total && onProgress) onProgress(e.loaded / e.total); }, () => res(new THREE.Group()));
  });
}
function lawnMap(renderer, root) {
  const S = 512, half = 240; const rt = new THREE.WebGLRenderTarget(S, S); const cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 400);
  cam.position.set(22, 300, -16); cam.up.set(0, 0, -1); cam.lookAt(22, 0, -16);
  const sc = new THREE.Scene(); const keep = []; const idm = new THREE.MeshBasicMaterial({ color: 0 }); const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const parent = root.parent; sc.add(root);
  root.traverse(o => { if (o.isMesh) { keep.push([o, o.material]); o.material = MAP[o.userData.k] === 'grass' ? lm : idm; } });
  renderer.setRenderTarget(rt); renderer.render(sc, cam); const px = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); renderer.setRenderTarget(null);
  keep.forEach(([o, m]) => o.material = m); sc.remove(root); if (parent) parent.add(root); rt.dispose();
  return (x, z) => { const u = Math.floor((x - 22 + half) / (2 * half) * S), v = Math.floor((-(z + 16) + half) / (2 * half) * S); if (u < 1 || v < 1 || u >= S - 1 || v >= S - 1) return false;
    for (const [du, dv] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { if (px[((v + dv) * S + (u + du)) * 4] < 128) return false; } return true; };
}
function plantTrees(pts, isLawn) {
  const g = new THREE.Group();
  const ok = pts.filter(([x, y, z], i) => i % 3 === 0 && Math.hypot(x - 22, z + 16) < 190 && isLawn(x, z) && !BLD.some(b => b.rects.some(r => x > r[0] - 4 && x < r[1] + 4 && z > r[2] - 4 && z < r[3] + 4)));
  const n = ok.length; if (!n) return g;
  const trunkG = new THREE.CylinderGeometry(.16, .24, 2.6, 6); trunkG.translate(0, 1.3, 0);
  const crownG = new THREE.IcosahedronGeometry(1, 2);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 1 }), n);
  const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, flatShading: true }), n * 2);
  const o = new THREE.Object3D(), col = new THREE.Color(); let ci = 0;
  ok.forEach(([x, y, z], i) => { const s = .8 + RND() * .7; o.position.set(x, y, z); o.rotation.set(0, RND() * 6, 0); o.scale.set(s, s, s); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let j = 0; j < 2; j++) { const cs = s * (j ? 1.6 : 2.1); o.position.set(x + (RND() - .5) * .8 * s, y + s * (j ? 4.6 : 3.6), z + (RND() - .5) * .8 * s); o.scale.set(cs, cs * (1.05 + RND() * .2), cs); o.updateMatrix(); crowns.setMatrixAt(ci, o.matrix);
      col.setHSL(.23 + RND() * .06, .38 + RND() * .15, .16 + RND() * .08); crowns.setColorAt(ci++, col); } });
  g.add(trunks, crowns); return g;
}
