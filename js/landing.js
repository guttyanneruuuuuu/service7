import * as THREE from 'three';

// ---------- Hero background: floating portal doors in space ----------
const canvas = document.getElementById('hero-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05060a, 0.025);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 1.2, 8);

// Starfield
const starGeom = new THREE.BufferGeometry();
const starCount = 2000;
const starPos = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPos[i*3] = (Math.random() - 0.5) * 120;
  starPos[i*3+1] = (Math.random() - 0.5) * 120;
  starPos[i*3+2] = (Math.random() - 0.5) * 120;
  const t = Math.random();
  starColors[i*3] = 0.8 + t * 0.2;
  starColors[i*3+1] = 0.6 + t * 0.3;
  starColors[i*3+2] = 0.9 + t * 0.1;
}
starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
starGeom.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
const stars = new THREE.Points(
  starGeom,
  new THREE.PointsMaterial({ size: 0.08, vertexColors: true, transparent: true, opacity: 0.85 })
);
scene.add(stars);

// A few portal doors floating
function createDoor(color, x, y, z, scale = 1) {
  const group = new THREE.Group();
  const doorGeom = new THREE.BoxGeometry(1, 2, 0.08);
  const doorMat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.3,
    roughness: 0.4,
    emissive: color,
    emissiveIntensity: 0.25,
  });
  const door = new THREE.Mesh(doorGeom, doorMat);
  group.add(door);

  // Glow rim
  const rimGeom = new THREE.BoxGeometry(1.1, 2.1, 0.02);
  const rimMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3 });
  const rim = new THREE.Mesh(rimGeom, rimMat);
  rim.position.z = 0.05;
  group.add(rim);

  // Knob
  const knobGeom = new THREE.SphereGeometry(0.05, 16, 16);
  const knobMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, emissive: 0xffcc00, emissiveIntensity: 0.5 });
  const knob = new THREE.Mesh(knobGeom, knobMat);
  knob.position.set(0.35, 0, 0.06);
  group.add(knob);

  // Swirling portal inside (plane with shader-like gradient)
  const portalGeom = new THREE.PlaneGeometry(0.8, 1.8);
  const portalMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const portal = new THREE.Mesh(portalGeom, portalMat);
  portal.position.z = 0.07;
  group.add(portal);

  group.position.set(x, y, z);
  group.scale.setScalar(scale);
  group.userData = { baseY: y, offset: Math.random() * Math.PI * 2, portalMat };
  return group;
}

const doors = [
  createDoor(0xff2d55, -3.5, 0, -2, 1),
  createDoor(0xff9500, 3.5, 0.5, -3, 1.2),
  createDoor(0x00d4ff, 0, -1.5, -6, 0.9),
  createDoor(0xbf5af2, -5, 1.5, -8, 1.1),
  createDoor(0x30d158, 5, -1, -10, 1.0),
];
doors.forEach(d => scene.add(d));

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const keyLight = new THREE.DirectionalLight(0xffffff, 0.6);
keyLight.position.set(5, 10, 5);
scene.add(keyLight);
const rim = new THREE.PointLight(0xff2d55, 1.2, 30);
rim.position.set(-5, 0, 0);
scene.add(rim);
const rim2 = new THREE.PointLight(0x00d4ff, 1, 30);
rim2.position.set(5, 2, -5);
scene.add(rim2);

// Mouse parallax
let mouseX = 0, mouseY = 0;
window.addEventListener('pointermove', (e) => {
  mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

// Animate
const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();
  doors.forEach((d, i) => {
    d.position.y = d.userData.baseY + Math.sin(t * 0.8 + d.userData.offset) * 0.25;
    d.rotation.y = Math.sin(t * 0.3 + i) * 0.25;
    d.userData.portalMat.opacity = 0.3 + Math.sin(t * 2 + i) * 0.15;
  });
  stars.rotation.y = t * 0.02;
  camera.position.x += (mouseX * 0.8 - camera.position.x) * 0.04;
  camera.position.y += (1.2 + mouseY * -0.4 - camera.position.y) * 0.04;
  camera.lookAt(0, 0, -3);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


// ---------- Gallery: preview cards ----------
// Each card is a small Three.js scene showing a preview of a space
const galleryData = [
  {
    name: 'Neon Tokyo',
    author: '@k.sato',
    theme: 'neon',
    spaceData: 'eyJ0IjoibmVvbiJ9', // placeholder
    preview: makeNeonPreview,
  },
  {
    name: 'Sakura Shrine',
    author: '@haruka',
    theme: 'sakura',
    preview: makeSakuraPreview,
  },
  {
    name: 'Void Gallery',
    author: '@0xryo',
    theme: 'void',
    preview: makeVoidPreview,
  },
  {
    name: 'Desert Dawn',
    author: '@nomad',
    theme: 'desert',
    preview: makeDesertPreview,
  },
  {
    name: 'Ocean Deep',
    author: '@mar',
    theme: 'ocean',
    preview: makeOceanPreview,
  },
  {
    name: 'Crystal Cave',
    author: '@prism',
    theme: 'crystal',
    preview: makeCrystalPreview,
  },
];

const galleryGrid = document.getElementById('gallery-grid');

galleryData.forEach((data, i) => {
  const card = document.createElement('a');
  card.className = 'gallery-card';
  // Build sample space URL
  const sample = buildSampleSpace(data.theme, data.name);
  const encoded = btoa(JSON.stringify(sample));
  card.href = `portal.html#s=${encoded}`;
  card.innerHTML = `<div class="label">${data.name}<small>${data.author}</small></div>`;
  galleryGrid.appendChild(card);

  // Add preview mini-scene
  const previewCanvas = document.createElement('canvas');
  card.insertBefore(previewCanvas, card.firstChild);
  data.preview(previewCanvas);
});

function makeMiniScene(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const rect = canvas.getBoundingClientRect();
  const w = rect.width || 300, h = rect.height || 375;
  r.setSize(w, h, false);
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const s = new THREE.Scene();
  const c = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
  c.position.set(0, 1.6, 4);
  return { r, s, c };
}

function makeNeonPreview(canvas) {
  const { r, s, c } = makeMiniScene(canvas);
  s.fog = new THREE.FogExp2(0x0a0515, 0.08);
  s.background = new THREE.Color(0x0a0515);
  // Neon grid floor
  const g = new THREE.GridHelper(40, 40, 0xff2d55, 0xbf5af2);
  g.material.transparent = true;
  g.material.opacity = 0.5;
  s.add(g);
  // Buildings
  for (let i = 0; i < 12; i++) {
    const h = Math.random() * 2 + 0.5;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, h, 0.5),
      new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0xff2d55 : 0x00d4ff })
    );
    b.position.set((Math.random() - 0.5) * 10, h / 2, -Math.random() * 8 - 1);
    s.add(b);
  }
  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    c.position.x = Math.sin(t * 0.3) * 2;
    c.lookAt(0, 0.8, -3);
    r.render(s, c);
    requestAnimationFrame(loop);
  }
  loop();
}

function makeSakuraPreview(canvas) {
  const { r, s, c } = makeMiniScene(canvas);
  s.background = new THREE.Color(0xffd6e0);
  s.fog = new THREE.Fog(0xffd6e0, 3, 15);
  // Ground
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshBasicMaterial({ color: 0xffa8c0 })).rotateX(-Math.PI/2));
  // Tree trunks
  for (let i = 0; i < 5; i++) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.5), new THREE.MeshBasicMaterial({ color: 0x6b4423 }));
    trunk.position.set((Math.random()-0.5)*6, 0.75, -Math.random()*5-1);
    s.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.8), new THREE.MeshBasicMaterial({ color: 0xff8faf }));
    crown.position.copy(trunk.position).y += 1.2;
    s.add(crown);
  }
  // Petals
  const petalGeo = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 400; i++) positions.push((Math.random()-0.5)*10, Math.random()*4, -Math.random()*8);
  petalGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const petals = new THREE.Points(petalGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05 }));
  s.add(petals);
  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    const p = petals.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i+1] -= 0.01;
      if (p[i+1] < 0) p[i+1] = 4;
    }
    petals.geometry.attributes.position.needsUpdate = true;
    c.position.x = Math.sin(t * 0.2) * 1;
    c.lookAt(0, 1, -3);
    r.render(s, c);
    requestAnimationFrame(loop);
  }
  loop();
}

function makeVoidPreview(canvas) {
  const { r, s, c } = makeMiniScene(canvas);
  s.background = new THREE.Color(0x000000);
  // Art sculptures
  const geos = [
    new THREE.TorusKnotGeometry(0.5, 0.15, 64, 8),
    new THREE.IcosahedronGeometry(0.6, 0),
    new THREE.OctahedronGeometry(0.6),
  ];
  const colors = [0xffffff, 0xff2d55, 0x00d4ff];
  const objs = [];
  geos.forEach((g, i) => {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colors[i], wireframe: true }));
    m.position.set((i - 1) * 1.5, 1, -2);
    s.add(m);
    objs.push(m);
  });
  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    objs.forEach((o, i) => { o.rotation.x = t * (0.3 + i * 0.1); o.rotation.y = t * 0.4; });
    c.position.x = Math.sin(t * 0.3) * 1;
    c.lookAt(0, 1, -2);
    r.render(s, c);
    requestAnimationFrame(loop);
  }
  loop();
}

function makeDesertPreview(canvas) {
  const { r, s, c } = makeMiniScene(canvas);
  s.background = new THREE.Color(0xffb56b);
  s.fog = new THREE.Fog(0xffa864, 3, 20);
  // Sand
  const sandGeo = new THREE.PlaneGeometry(40, 40, 20, 20);
  const sp = sandGeo.attributes.position.array;
  for (let i = 0; i < sp.length; i += 3) sp[i+2] = Math.sin(sp[i]*0.3) * 0.2 + Math.cos(sp[i+1]*0.3) * 0.15;
  sandGeo.computeVertexNormals();
  const sand = new THREE.Mesh(sandGeo, new THREE.MeshBasicMaterial({ color: 0xffc88a }));
  sand.rotation.x = -Math.PI/2;
  s.add(sand);
  // Sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial({ color: 0xffe680 }));
  sun.position.set(0, 2, -8);
  s.add(sun);
  // Pyramids
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 4), new THREE.MeshBasicMaterial({ color: 0xd4935c }));
    p.position.set((i - 1) * 2.5, 0.6, -5);
    p.rotation.y = Math.PI / 4;
    s.add(p);
  }
  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    c.position.x = Math.sin(t * 0.2) * 1.5;
    c.lookAt(0, 1, -5);
    r.render(s, c);
    requestAnimationFrame(loop);
  }
  loop();
}

function makeOceanPreview(canvas) {
  const { r, s, c } = makeMiniScene(canvas);
  s.background = new THREE.Color(0x001a33);
  s.fog = new THREE.FogExp2(0x001a33, 0.1);
  const waterGeo = new THREE.PlaneGeometry(40, 40, 30, 30);
  const water = new THREE.Mesh(waterGeo, new THREE.MeshBasicMaterial({ color: 0x0066aa, wireframe: true }));
  water.rotation.x = -Math.PI/2;
  water.position.y = -0.5;
  s.add(water);
  // Bubbles
  const bubbleGeo = new THREE.BufferGeometry();
  const bp = [];
  for (let i = 0; i < 200; i++) bp.push((Math.random()-0.5)*10, Math.random()*4-0.5, -Math.random()*8);
  bubbleGeo.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  const bubbles = new THREE.Points(bubbleGeo, new THREE.PointsMaterial({ color: 0x88ccff, size: 0.08 }));
  s.add(bubbles);
  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    const wp = water.geometry.attributes.position.array;
    for (let i = 0; i < wp.length; i += 3) wp[i+2] = Math.sin(wp[i]*0.5 + t) * 0.3 + Math.cos(wp[i+1]*0.5 + t) * 0.2;
    water.geometry.attributes.position.needsUpdate = true;
    const bpa = bubbles.geometry.attributes.position.array;
    for (let i = 0; i < bpa.length; i += 3) {
      bpa[i+1] += 0.02;
      if (bpa[i+1] > 4) bpa[i+1] = -0.5;
    }
    bubbles.geometry.attributes.position.needsUpdate = true;
    c.position.x = Math.sin(t * 0.2) * 0.8;
    c.lookAt(0, 0.5, -4);
    r.render(s, c);
    requestAnimationFrame(loop);
  }
  loop();
}

function makeCrystalPreview(canvas) {
  const { r, s, c } = makeMiniScene(canvas);
  s.background = new THREE.Color(0x0a0a1a);
  for (let i = 0; i < 15; i++) {
    const g = new THREE.ConeGeometry(0.2 + Math.random()*0.3, 0.8 + Math.random()*1, 6);
    const m = new THREE.MeshBasicMaterial({ color: [0xff2d55, 0xbf5af2, 0x00d4ff, 0xffffff][Math.floor(Math.random()*4)], transparent: true, opacity: 0.7 });
    const cr = new THREE.Mesh(g, m);
    cr.position.set((Math.random()-0.5)*8, (Math.random()-0.2)*2, -Math.random()*6 -1);
    cr.rotation.z = (Math.random()-0.5)*0.5;
    s.add(cr);
  }
  const clock = new THREE.Clock();
  function loop() {
    const t = clock.getElapsedTime();
    c.position.x = Math.sin(t*0.2)*1.5;
    c.lookAt(0, 0.5, -3);
    r.render(s, c);
    requestAnimationFrame(loop);
  }
  loop();
}

// Build a sample space for linking (used by /portal.html)
function buildSampleSpace(theme, title) {
  const presets = {
    neon: {
      t: title, th: 'neon',
      sky: '#0a0515',
      fog: '#0a0515',
      floor: '#1a0a2e',
      objs: genCityObjs(),
    },
    sakura: {
      t: title, th: 'sakura',
      sky: '#ffd6e0',
      fog: '#ffd6e0',
      floor: '#ffa8c0',
      objs: genSakuraObjs(),
    },
    void: {
      t: title, th: 'void',
      sky: '#000000',
      fog: '#000000',
      floor: '#0a0a0a',
      objs: genVoidObjs(),
    },
    desert: {
      t: title, th: 'desert',
      sky: '#ffb56b',
      fog: '#ffa864',
      floor: '#ffc88a',
      objs: genDesertObjs(),
    },
    ocean: {
      t: title, th: 'ocean',
      sky: '#001a33',
      fog: '#001a33',
      floor: '#003366',
      objs: genOceanObjs(),
    },
    crystal: {
      t: title, th: 'crystal',
      sky: '#0a0a1a',
      fog: '#0a0a1a',
      floor: '#1a1a2a',
      objs: genCrystalObjs(),
    },
  };
  return presets[theme];
}
function genCityObjs() {
  const o = [];
  for (let i = 0; i < 30; i++) {
    const h = Math.random() * 6 + 1;
    o.push({ ty: 'box', x: (Math.random()-0.5)*40, y: h/2, z: (Math.random()-0.5)*40, w: 1.5, h, d: 1.5, c: Math.random()>0.5?'#ff2d55':'#00d4ff' });
  }
  return o;
}
function genSakuraObjs() {
  const o = [];
  for (let i = 0; i < 15; i++) {
    const x = (Math.random()-0.5)*30, z = (Math.random()-0.5)*30;
    o.push({ ty: 'cyl', x, y: 1, z, rt: 0.15, rb: 0.18, h: 2, c: '#6b4423' });
    o.push({ ty: 'sph', x, y: 2.5, z, r: 1.2, c: '#ff8faf' });
  }
  return o;
}
function genVoidObjs() {
  return [
    { ty: 'tknot', x: 0, y: 2, z: -5, c: '#ffffff' },
    { ty: 'ico', x: -4, y: 2, z: -4, c: '#ff2d55' },
    { ty: 'oct', x: 4, y: 2, z: -4, c: '#00d4ff' },
  ];
}
function genDesertObjs() {
  const o = [];
  for (let i = 0; i < 8; i++) {
    o.push({ ty: 'cone', x: (Math.random()-0.5)*30, y: 1.2, z: (Math.random()-0.5)*30, r: 1.5, h: 2.5, c: '#d4935c' });
  }
  return o;
}
function genOceanObjs() {
  const o = [];
  for (let i = 0; i < 20; i++) {
    o.push({ ty: 'sph', x: (Math.random()-0.5)*30, y: Math.random()*3+0.5, z: (Math.random()-0.5)*30, r: 0.3, c: '#88ccff' });
  }
  return o;
}
function genCrystalObjs() {
  const o = [];
  for (let i = 0; i < 20; i++) {
    o.push({ ty: 'cone', x: (Math.random()-0.5)*20, y: 1, z: (Math.random()-0.5)*20, r: 0.4, h: 1.5, c: ['#ff2d55','#bf5af2','#00d4ff','#ffffff'][Math.floor(Math.random()*4)] });
  }
  return o;
}
