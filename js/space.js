// ======================================================
// Space data format + URL encoding (no server required)
// ======================================================
// Data flows:  Editor → JSON → base64 → URL hash → Portal
//
// Schema:
// {
//   t:  string   (title)
//   a:  string   (author)
//   th: string   (theme id)
//   sky:   hex color for sky
//   fog:   hex color for fog  (optional)
//   floor: hex color for floor
//   objs: [      Array of objects
//     { ty:'box', x,y,z, w,h,d, c:'#hex', m:0..1, rg:0..1, e:true/false, spin:number, rx,ry,rz, w:bool }
//     { ty:'sph', x,y,z, r, c, ...  }
//     ... see portal.js buildObject()
//   ],
//   doors: [  Portals the player can walk into
//     { x, z, ry, c, t:'label', href:'url' }
//   ]
// }

export function encodeSpace(space) {
  // Compact JSON + URL-safe base64
  const json = JSON.stringify(space);
  const b64 = btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

export function decodeSpace(b64) {
  try {
    const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
    const json = decodeURIComponent(escape(atob(norm + pad)));
    return JSON.parse(json);
  } catch (e) {
    console.warn('Failed to decode space', e);
    return null;
  }
}

export function loadSpaceFromHash() {
  const h = location.hash;
  if (!h || !h.startsWith('#s=')) return null;
  return decodeSpace(h.slice(3));
}

export function defaultSpace() {
  return {
    t: 'First Portal',
    a: 'founder',
    th: 'neon',
    sky: '#05060a',
    fog: '#05060a',
    floor: '#0d0f1a',
    objs: [
      // Neon cyber city surround
      ...genCityBlocks(),
      // Floating orbs
      { ty:'sph', x:-3, y:3, z:-5, r:0.5, c:'#ff2d55', e:true, spin:1 },
      { ty:'sph', x:3, y:2.5, z:-6, r:0.4, c:'#00d4ff', e:true, spin:-1 },
      { ty:'tknot', x:0, y:3, z:-10, c:'#ffcc00', e:true, spin:0.5 },
      // Columns
      { ty:'cyl', x:-5, y:2, z:0, rt:0.3, rb:0.3, h:4, c:'#bf5af2', e:true },
      { ty:'cyl', x:5, y:2, z:0, rt:0.3, rb:0.3, h:4, c:'#bf5af2', e:true },
    ],
    doors: [
      // Doors go to preset spaces
      { x:-2, z:-3, ry: Math.PI*0.1, c:'#ff2d55', t:'Sakura', href:'portal.html#s=' + encodeSpace(sakuraPreset()) },
      { x: 2, z:-3, ry:-Math.PI*0.1, c:'#00d4ff', t:'Ocean', href:'portal.html#s=' + encodeSpace(oceanPreset()) },
      { x: 0, z:-8, ry: 0,           c:'#bf5af2', t:'Crystal', href:'portal.html#s=' + encodeSpace(crystalPreset()) },
    ]
  };
}

function genCityBlocks() {
  const arr = [];
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    const radius = 12 + Math.random() * 8;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const h = 1 + Math.random() * 8;
    arr.push({
      ty:'box', x, y:h/2, z, w:1.6, h, d:1.6,
      c: Math.random() > 0.5 ? '#ff2d55' : '#00d4ff',
      e: Math.random() > 0.4,
      m: 0.5, rg: 0.4
    });
  }
  return arr;
}

export function sakuraPreset() {
  const objs = [];
  for (let i = 0; i < 20; i++) {
    const x = (Math.random()-0.5)*35;
    const z = (Math.random()-0.5)*35;
    if (Math.hypot(x, z) < 3) continue;
    objs.push({ ty:'cyl', x, y:1, z, rt:0.15, rb:0.2, h:2, c:'#6b4423' });
    objs.push({ ty:'sph', x, y:2.6, z, r:1.2, c:'#ff8faf' });
  }
  return {
    t:'Sakura Shrine', a:'haruka', th:'sakura',
    sky:'#ffd6e0', fog:'#ffd6e0', floor:'#ffa8c0',
    objs,
    doors: [{ x:0, z:-4, ry:0, c:'#ff2d55', t:'Home', href:'portal.html' }]
  };
}

export function oceanPreset() {
  const objs = [];
  for (let i = 0; i < 25; i++) {
    objs.push({ ty:'sph', x:(Math.random()-0.5)*25, y:Math.random()*4+0.5, z:(Math.random()-0.5)*25, r:0.2+Math.random()*0.3, c:'#88ccff', e:true });
  }
  // Whale-ish
  objs.push({ ty:'sph', x:0, y:4, z:-8, r:2.5, c:'#003366', e:false });
  return {
    t:'Ocean Deep', a:'mar', th:'ocean',
    sky:'#001a33', fog:'#001a33', floor:'#002244',
    objs,
    doors: [{ x:0, z:3, ry:Math.PI, c:'#00d4ff', t:'Home', href:'portal.html' }]
  };
}

export function crystalPreset() {
  const objs = [];
  for (let i = 0; i < 30; i++) {
    const col = ['#ff2d55','#bf5af2','#00d4ff','#ffffff','#ffcc00'][Math.floor(Math.random()*5)];
    objs.push({ ty:'cone', x:(Math.random()-0.5)*25, y:(0.5+Math.random()*2), z:(Math.random()-0.5)*25, r:0.3+Math.random()*0.4, h:1+Math.random()*1.5, c:col, e:true });
  }
  return {
    t:'Crystal Cave', a:'prism', th:'crystal',
    sky:'#0a0a1a', fog:'#0a0a1a', floor:'#1a1a2a',
    objs,
    doors: [{ x:0, z:3, ry:Math.PI, c:'#bf5af2', t:'Home', href:'portal.html' }]
  };
}

// Empty canvas for editor
export function emptySpace() {
  return {
    t:'My Space',
    a:'you',
    th:'custom',
    sky:'#0a0a18',
    fog:'#0a0a18',
    floor:'#15151f',
    objs:[],
    doors:[]
  };
}

// Theme presets (used by editor)
export const THEMES = {
  neon:    { sky:'#05060a', fog:'#05060a', floor:'#0d0f1a' },
  sakura:  { sky:'#ffd6e0', fog:'#ffd6e0', floor:'#ffa8c0' },
  void:    { sky:'#000000', fog:'#000000', floor:'#0a0a0a' },
  desert:  { sky:'#ffb56b', fog:'#ffa864', floor:'#ffc88a' },
  ocean:   { sky:'#001a33', fog:'#001a33', floor:'#002244' },
  crystal: { sky:'#0a0a1a', fog:'#0a0a1a', floor:'#1a1a2a' },
  day:     { sky:'#87ceeb', fog:'#b6dbff', floor:'#5a8a4e' },
  night:   { sky:'#0a0520', fog:'#0a0520', floor:'#1a1030' },
};
