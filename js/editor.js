import * as THREE from 'three';
import { emptySpace, encodeSpace, THEMES } from './space.js';

// ======================================================
// Editor state
// ======================================================
let space = emptySpace();
let selected = null;
let currentTool = 'place';
let currentShape = 'box';
let currentColor = '#ff2d55';
let currentPlaceType = 'object'; // 'object' | 'door'

// ======================================================
// Three.js setup
// ======================================================
const canvasEl = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(space.sky);
scene.fog = new THREE.FogExp2(new THREE.Color(space.fog), 0.022);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
camera.position.set(10, 10, 14);
camera.lookAt(0, 0, 0);

// Lights
const amb = new THREE.AmbientLight(0xffffff, 0.55);
scene.add(amb);
const dir = new THREE.DirectionalLight(0xffffff, 0.9);
dir.position.set(8, 14, 6);
scene.add(dir);
let hemi = new THREE.HemisphereLight(new THREE.Color(space.sky), new THREE.Color(space.floor), 0.45);
scene.add(hemi);

// Floor
const floorGeo = new THREE.PlaneGeometry(100, 100);
const floorMat = new THREE.MeshStandardMaterial({ color: space.floor, roughness: 0.95 });
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI/2;
scene.add(floor);

// Grid
const grid = new THREE.GridHelper(100, 50, 0xffffff, 0xffffff);
grid.material.opacity = 0.15;
grid.material.transparent = true;
scene.add(grid);

// Placement indicator
const indicatorGeo = new THREE.BoxGeometry(1,1,1);
const indicatorMat = new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.4, wireframe: true });
const indicator = new THREE.Mesh(indicatorGeo, indicatorMat);
indicator.visible = false;
scene.add(indicator);

// Group for placed objects
const objectsGroup = new THREE.Group();
const doorsGroup = new THREE.Group();
scene.add(objectsGroup);
scene.add(doorsGroup);

function resize() {
  const rect = canvasEl.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvasEl);
resize();

// ======================================================
// Object builders
// ======================================================
function buildObjectMesh(o) {
  let geo;
  switch (o.ty) {
    case 'box': geo = new THREE.BoxGeometry(o.w||1, o.h||1, o.d||1); break;
    case 'sph': geo = new THREE.SphereGeometry(o.r||0.5, 24, 16); break;
    case 'cyl': geo = new THREE.CylinderGeometry(o.rt||0.5, o.rb||0.5, o.h||1, 24); break;
    case 'cone': geo = new THREE.ConeGeometry(o.r||0.5, o.h||1, 16); break;
    case 'tknot': geo = new THREE.TorusKnotGeometry(0.6, 0.2, 64, 8); break;
    case 'ico': geo = new THREE.IcosahedronGeometry(0.7, 0); break;
    case 'oct': geo = new THREE.OctahedronGeometry(0.7); break;
    case 'torus': geo = new THREE.TorusGeometry(0.6, 0.18, 16, 32); break;
    case 'tetra': geo = new THREE.TetrahedronGeometry(0.7); break;
    default: geo = new THREE.BoxGeometry(1,1,1);
  }
  const color = new THREE.Color(o.c);
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: o.m ?? 0.2,
    roughness: o.rg ?? 0.6,
    emissive: o.e ? color : 0x000000,
    emissiveIntensity: o.e ? 0.4 : 0,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(o.x, o.y, o.z);
  m.userData = { data: o };
  return m;
}

function buildDoorMesh(d) {
  const group = new THREE.Group();
  const color = new THREE.Color(d.c);
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.2, 0.08),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4 })
  );
  group.add(frame);
  const swirl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  swirl.position.z = 0.05;
  group.add(swirl);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06),
    new THREE.MeshStandardMaterial({ color: 0xffcc00, emissive: 0xffcc00, emissiveIntensity: 0.6 })
  );
  knob.position.set(0.38, 0, 0.06);
  group.add(knob);

  group.position.set(d.x, 1.1, d.z);
  if (d.ry) group.rotation.y = d.ry;
  group.userData = { data: d, door: true };
  // Make frame the pickable reference
  frame.userData = group.userData;
  return group;
}

function rebuildScene() {
  while (objectsGroup.children.length) objectsGroup.remove(objectsGroup.children[0]);
  while (doorsGroup.children.length) doorsGroup.remove(doorsGroup.children[0]);
  (space.objs||[]).forEach(o => objectsGroup.add(buildObjectMesh(o)));
  (space.doors||[]).forEach(d => doorsGroup.add(buildDoorMesh(d)));
}
rebuildScene();

function applyTheme(th) {
  const t = THEMES[th];
  if (!t) return;
  space.sky = t.sky; space.fog = t.fog; space.floor = t.floor; space.th = th;
  scene.background = new THREE.Color(space.sky);
  scene.fog.color = new THREE.Color(space.fog);
  floorMat.color = new THREE.Color(space.floor);
  hemi.color = new THREE.Color(space.sky);
  hemi.groundColor = new THREE.Color(space.floor);
  renderThemeGrid();
}

// ======================================================
// Orbit-style camera (editor view)
// ======================================================
let orbitYaw = 0.6, orbitPitch = 0.65, orbitDist = 20;
let orbitTarget = new THREE.Vector3(0, 1, 0);
let isDragging = false, dragBtn = 0, lastX, lastY;

function updateCamera() {
  const x = orbitTarget.x + orbitDist * Math.sin(orbitYaw) * Math.cos(orbitPitch);
  const y = orbitTarget.y + orbitDist * Math.sin(orbitPitch);
  const z = orbitTarget.z + orbitDist * Math.cos(orbitYaw) * Math.cos(orbitPitch);
  camera.position.set(x, y, z);
  camera.lookAt(orbitTarget);
}
updateCamera();

canvasEl.addEventListener('pointerdown', e => {
  // right button (2) or middle for orbit; left button handled by tools
  if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
    isDragging = true; dragBtn = 'orbit';
    lastX = e.clientX; lastY = e.clientY;
    canvasEl.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
});
canvasEl.addEventListener('contextmenu', e => e.preventDefault());
canvasEl.addEventListener('pointermove', e => {
  if (isDragging && dragBtn === 'orbit') {
    orbitYaw -= (e.clientX - lastX) * 0.006;
    orbitPitch = Math.max(0.05, Math.min(Math.PI/2 - 0.05, orbitPitch - (e.clientY - lastY) * 0.006));
    lastX = e.clientX; lastY = e.clientY;
    updateCamera();
  }
  updateHoverIndicator(e);
});
canvasEl.addEventListener('pointerup', e => {
  if (isDragging) { isDragging = false; canvasEl.releasePointerCapture(e.pointerId); }
});
canvasEl.addEventListener('wheel', e => {
  orbitDist = Math.max(5, Math.min(60, orbitDist + e.deltaY * 0.02));
  updateCamera();
  e.preventDefault();
}, { passive: false });

// ======================================================
// Raycasting for placement/selection
// ======================================================
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function pointerToRay(e) {
  const rect = canvasEl.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
}

function intersectFloor() {
  const floorPlane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
  const pt = new THREE.Vector3();
  raycaster.ray.intersectPlane(floorPlane, pt);
  return pt;
}

function updateHoverIndicator(e) {
  if (currentTool !== 'place') { indicator.visible = false; return; }
  if (isDragging) { indicator.visible = false; return; }
  pointerToRay(e);
  const pt = intersectFloor();
  if (!pt) { indicator.visible = false; return; }
  indicator.visible = true;
  indicator.position.copy(pt);
  if (currentPlaceType === 'door') {
    indicator.position.y = 1.1;
    indicator.scale.set(1.1, 2.2, 0.3);
  } else {
    indicator.position.y = 0.5;
    indicator.scale.set(1, 1, 1);
  }
  indicator.material.color.set(currentColor);
}

canvasEl.addEventListener('click', e => {
  if (isDragging) return;
  pointerToRay(e);

  if (currentTool === 'place') {
    const pt = intersectFloor();
    if (!pt) return;
    if (currentPlaceType === 'door') {
      const d = { x: pt.x, z: pt.z, ry: 0, c: currentColor, t: 'Portal', href: '' };
      space.doors.push(d);
    } else {
      const o = { ty: currentShape, x: pt.x, y: 0.5, z: pt.z, c: currentColor };
      // Shape-specific defaults
      if (currentShape === 'box') Object.assign(o, { w:1, h:1, d:1 });
      if (currentShape === 'sph') Object.assign(o, { r:0.5, y:0.5 });
      if (currentShape === 'cyl') Object.assign(o, { rt:0.5, rb:0.5, h:1, y:0.5 });
      if (currentShape === 'cone') Object.assign(o, { r:0.5, h:1, y:0.5 });
      if (currentShape === 'torus' || currentShape === 'tknot' || currentShape === 'ico' || currentShape === 'oct' || currentShape === 'tetra') o.y = 1;
      space.objs.push(o);
    }
    rebuildScene();
    return;
  }

  // Selection / delete / move
  const pickables = [...objectsGroup.children, ...doorsGroup.children.flatMap(g => g.children)];
  const hits = raycaster.intersectObjects(pickables, false);
  if (hits.length) {
    let obj = hits[0].object;
    while (obj.parent && !obj.userData.data && obj.parent !== scene) obj = obj.parent;
    if (currentTool === 'delete') {
      const data = obj.userData.data;
      space.objs = space.objs.filter(o => o !== data);
      space.doors = space.doors.filter(d => d !== data);
      selected = null;
      rebuildScene();
      renderInspector();
    } else {
      selected = obj.userData.data;
      renderInspector();
      highlightSelected(obj);
    }
  } else if (currentTool !== 'delete') {
    selected = null;
    renderInspector();
    highlightSelected(null);
  }
});

// Move tool — drag selected along floor
let movingTarget = null;
canvasEl.addEventListener('pointerdown', e => {
  if (currentTool !== 'move' || e.button !== 0) return;
  pointerToRay(e);
  const pickables = [...objectsGroup.children, ...doorsGroup.children.flatMap(g => g.children)];
  const hits = raycaster.intersectObjects(pickables, false);
  if (hits.length) {
    let obj = hits[0].object;
    while (obj.parent && !obj.userData.data && obj.parent !== scene) obj = obj.parent;
    movingTarget = obj;
    selected = obj.userData.data;
    renderInspector();
    highlightSelected(obj);
    e.stopPropagation();
  }
});
canvasEl.addEventListener('pointermove', e => {
  if (!movingTarget) return;
  pointerToRay(e);
  const pt = intersectFloor();
  if (!pt) return;
  const data = movingTarget.userData.data;
  data.x = pt.x; data.z = pt.z;
  if (data.ry !== undefined) { // door
    movingTarget.position.x = pt.x;
    movingTarget.position.z = pt.z;
  } else {
    movingTarget.position.x = pt.x;
    movingTarget.position.z = pt.z;
  }
  renderInspector();
});
window.addEventListener('pointerup', () => { movingTarget = null; });

let highlightBox = null;
function highlightSelected(obj) {
  if (highlightBox) { scene.remove(highlightBox); highlightBox = null; }
  if (!obj) return;
  const box = new THREE.BoxHelper(obj, 0xffffff);
  box.material.transparent = true;
  box.material.opacity = 0.9;
  scene.add(box);
  highlightBox = box;
}

// ======================================================
// UI: object library
// ======================================================
const shapes = [
  { id:'box',   name:'Cube',   icon: '<rect x="7" y="7" width="26" height="26" fill="currentColor"/>' },
  { id:'sph',   name:'Sphere', icon: '<circle cx="20" cy="20" r="12" fill="currentColor"/>' },
  { id:'cyl',   name:'Cyl',    icon: '<ellipse cx="20" cy="8" rx="10" ry="3" fill="currentColor"/><rect x="10" y="8" width="20" height="22" fill="currentColor"/><ellipse cx="20" cy="30" rx="10" ry="3" fill="currentColor"/>' },
  { id:'cone',  name:'Cone',   icon: '<polygon points="20,6 32,32 8,32" fill="currentColor"/>' },
  { id:'tknot', name:'Knot',   icon: '<circle cx="20" cy="20" r="10" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="20" r="5" fill="currentColor"/>' },
  { id:'ico',   name:'Ico',    icon: '<polygon points="20,4 34,14 30,30 10,30 6,14" fill="currentColor"/>' },
  { id:'oct',   name:'Oct',    icon: '<polygon points="20,4 34,20 20,36 6,20" fill="currentColor"/>' },
  { id:'torus', name:'Torus',  icon: '<circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" stroke-width="6"/>' },
  { id:'tetra', name:'Tetra',  icon: '<polygon points="20,4 36,32 4,32" fill="currentColor"/>' },
];
const libShapes = document.getElementById('lib-shapes');
shapes.forEach(s => {
  const el = document.createElement('div');
  el.className = 'lib-item';
  el.innerHTML = `<svg viewBox="0 0 40 40" style="color:${currentColor}">${s.icon}</svg><div class="name">${s.name}</div>`;
  el.dataset.shape = s.id;
  el.addEventListener('click', () => {
    currentShape = s.id;
    currentPlaceType = 'object';
    currentTool = 'place';
    updateToolUI();
    updateLibUI();
  });
  libShapes.appendChild(el);
});

const libDoors = document.getElementById('lib-doors');
const doorIcon = '<rect x="12" y="6" width="16" height="30" rx="2" fill="currentColor"/><circle cx="24" cy="21" r="1.5" fill="#ffcc00"/>';
const doorEl = document.createElement('div');
doorEl.className = 'lib-item';
doorEl.innerHTML = `<svg viewBox="0 0 40 40" style="color:${currentColor}">${doorIcon}</svg><div class="name">Portal</div>`;
doorEl.dataset.shape = 'door';
doorEl.addEventListener('click', () => {
  currentPlaceType = 'door';
  currentTool = 'place';
  updateToolUI();
  updateLibUI();
});
libDoors.appendChild(doorEl);

function updateLibUI() {
  document.querySelectorAll('.lib-item').forEach(el => {
    const isShape = el.dataset.shape === currentShape && currentPlaceType === 'object';
    const isDoor = el.dataset.shape === 'door' && currentPlaceType === 'door';
    el.style.borderColor = (isShape || isDoor) ? '#ff2d55' : '';
    el.style.background = (isShape || isDoor) ? 'rgba(255,45,85,0.12)' : '';
    const svg = el.querySelector('svg');
    if (svg) svg.style.color = currentColor;
  });
}

// Palette
const palette = [
  '#ffffff','#ff2d55','#ff9500','#ffcc00','#30d158','#00d4ff',
  '#007aff','#5e5ce6','#bf5af2','#ff375f','#a2845e','#000000',
];
const paletteEl = document.getElementById('palette');
palette.forEach(c => {
  const s = document.createElement('div');
  s.className = 'swatch';
  s.style.background = c;
  s.addEventListener('click', () => {
    currentColor = c;
    document.querySelectorAll('.swatch').forEach(el => el.classList.remove('active'));
    s.classList.add('active');
    updateLibUI();
  });
  if (c === currentColor) s.classList.add('active');
  paletteEl.appendChild(s);
});

// Theme
const themeGrid = document.getElementById('theme-grid');
function renderThemeGrid() {
  themeGrid.innerHTML = '';
  Object.entries(THEMES).forEach(([id, t]) => {
    const el = document.createElement('div');
    el.className = 'theme-chip' + (space.th === id ? ' active' : '');
    el.style.background = `linear-gradient(135deg, ${t.sky}, ${t.floor})`;
    el.textContent = id;
    el.addEventListener('click', () => applyTheme(id));
    themeGrid.appendChild(el);
  });
}
renderThemeGrid();

// ======================================================
// Tools
// ======================================================
document.querySelectorAll('.tool').forEach(el => {
  el.addEventListener('click', () => {
    currentTool = el.dataset.tool;
    if (currentTool === 'walk') { startWalkMode(); return; }
    updateToolUI();
  });
});

function updateToolUI() {
  document.querySelectorAll('.tool').forEach(el => {
    el.classList.toggle('active', el.dataset.tool === currentTool);
  });
  canvasEl.style.cursor = {
    place: 'crosshair',
    move: 'grab',
    delete: 'not-allowed',
    walk: 'pointer',
  }[currentTool] || 'default';
}

// ======================================================
// Inspector
// ======================================================
const inspector = document.getElementById('inspector');
function renderInspector() {
  if (!selected) {
    inspector.innerHTML = `<div class="no-selection">オブジェクトを選択して<br/>プロパティを編集</div>`;
    return;
  }
  const isDoor = selected.ry !== undefined;
  const d = selected;
  let html = `<div class="prop-group">
    <div class="prop-label">${isDoor ? 'Portal' : 'Object ('+d.ty+')'}</div>`;

  if (isDoor) {
    html += `
    <div class="prop-row"><label>L</label><input type="text" data-k="t" value="${escapeHtml(d.t||'')}" placeholder="Label"/></div>
    <div class="prop-row"><label>→</label><input type="text" data-k="href" value="${escapeHtml(d.href||'')}" placeholder="Link URL (optional)"/></div>
    `;
  }

  html += `
    <div class="prop-row">
      <label>C</label>
      <input type="color" data-k="c" value="${d.c||'#ffffff'}"/>
    </div>
  `;

  // Position
  html += `<div class="prop-label" style="margin-top:14px;">Position</div>
    <div class="prop-row"><label>X</label><input type="number" step="0.1" data-k="x" value="${num(d.x)}"/></div>
    ${!isDoor ? `<div class="prop-row"><label>Y</label><input type="number" step="0.1" data-k="y" value="${num(d.y)}"/></div>` : ''}
    <div class="prop-row"><label>Z</label><input type="number" step="0.1" data-k="z" value="${num(d.z)}"/></div>`;

  if (isDoor) {
    html += `<div class="prop-label" style="margin-top:14px;">Rotation</div>
      <div class="prop-row"><label>Y</label><input type="range" min="-3.14" max="3.14" step="0.05" data-k="ry" value="${num(d.ry)}"/></div>`;
  } else {
    // Size controls based on shape
    html += `<div class="prop-label" style="margin-top:14px;">Size</div>`;
    if (d.ty === 'box') {
      html += `
        <div class="prop-row"><label>W</label><input type="range" min="0.2" max="10" step="0.1" data-k="w" value="${num(d.w,1)}"/></div>
        <div class="prop-row"><label>H</label><input type="range" min="0.2" max="10" step="0.1" data-k="h" value="${num(d.h,1)}"/></div>
        <div class="prop-row"><label>D</label><input type="range" min="0.2" max="10" step="0.1" data-k="d" value="${num(d.d,1)}"/></div>`;
    } else if (d.ty === 'sph' || d.ty === 'cone') {
      html += `<div class="prop-row"><label>R</label><input type="range" min="0.1" max="5" step="0.1" data-k="r" value="${num(d.r,0.5)}"/></div>`;
      if (d.ty === 'cone') html += `<div class="prop-row"><label>H</label><input type="range" min="0.2" max="6" step="0.1" data-k="h" value="${num(d.h,1)}"/></div>`;
    } else if (d.ty === 'cyl') {
      html += `
        <div class="prop-row"><label>R</label><input type="range" min="0.1" max="3" step="0.1" data-k="rt" value="${num(d.rt,0.5)}"/></div>
        <div class="prop-row"><label>H</label><input type="range" min="0.2" max="6" step="0.1" data-k="h" value="${num(d.h,1)}"/></div>`;
    }
    html += `
      <div class="prop-label" style="margin-top:14px;">Material</div>
      <div class="prop-row"><label>✨</label><input type="checkbox" data-k="e" ${d.e ? 'checked' : ''}/><span style="font-size:12px; opacity:0.7;">Glow</span></div>
      <div class="prop-row"><label>M</label><input type="range" min="0" max="1" step="0.05" data-k="m" value="${num(d.m,0.2)}"/></div>
      <div class="prop-row"><label>R</label><input type="range" min="0" max="1" step="0.05" data-k="rg" value="${num(d.rg,0.6)}"/></div>
    `;
  }

  html += `<button class="btn btn-wide ghost" id="delete-obj" style="margin-top:14px;">削除</button></div>`;
  inspector.innerHTML = html;

  inspector.querySelectorAll('input[data-k]').forEach(inp => {
    const k = inp.dataset.k;
    inp.addEventListener('input', () => {
      if (inp.type === 'checkbox') d[k] = inp.checked;
      else if (inp.type === 'number' || inp.type === 'range') d[k] = parseFloat(inp.value);
      else d[k] = inp.value;
      rebuildScene();
      // Re-highlight selected by data
      const m = findMeshByData(selected);
      if (m) highlightSelected(m);
    });
  });
  document.getElementById('delete-obj')?.addEventListener('click', () => {
    space.objs = space.objs.filter(o => o !== selected);
    space.doors = space.doors.filter(x => x !== selected);
    selected = null;
    rebuildScene();
    renderInspector();
    highlightSelected(null);
  });
}

function findMeshByData(data) {
  for (const o of objectsGroup.children) if (o.userData.data === data) return o;
  for (const g of doorsGroup.children) if (g.userData.data === data) return g;
  return null;
}

function num(v, d=0) { return v !== undefined && v !== null ? v : d; }
function escapeHtml(s) { return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ======================================================
// Walk mode preview
// ======================================================
let walkMode = false;
let walkYaw = 0, walkPitch = 0, walkPos = new THREE.Vector3(0, 1.6, 8);
const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);
canvasEl.addEventListener('mousemove', e => {
  if (!walkMode || !document.pointerLockElement) return;
  walkYaw -= e.movementX * 0.0025;
  walkPitch = Math.max(-Math.PI/2+0.01, Math.min(Math.PI/2-0.01, walkPitch - e.movementY * 0.0025));
});

function startWalkMode() {
  walkMode = true;
  walkPos.set(0, 1.6, 10);
  walkYaw = 0; walkPitch = 0;
  indicator.visible = false;
  highlightSelected(null);
  canvasEl.requestPointerLock?.();
  showToast('Walk mode: WASDで移動。ESCで戻る');
}
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && walkMode) {
    walkMode = false;
    currentTool = 'place';
    updateToolUI();
  }
});

function showToast(msg) {
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.8);padding:10px 18px;border-radius:100px;font-family:JetBrains Mono,monospace;font-size:12px;z-index:100;border:1px solid rgba(255,255,255,0.15);';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 2500);
}

// ======================================================
// Animate
// ======================================================
const clock = new THREE.Clock();
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  // Animate portal doors swirl
  doorsGroup.children.forEach(g => {
    const swirl = g.children[1];
    if (swirl?.material) swirl.material.opacity = 0.4 + Math.sin(t*3)*0.15;
  });
  // Update highlight box
  if (highlightBox) highlightBox.update();

  if (walkMode) {
    // FPS walk
    const cos = Math.cos(walkYaw), sin = Math.sin(walkYaw);
    const forward = new THREE.Vector3(-sin, 0, -cos);
    const right   = new THREE.Vector3(cos, 0, -sin);
    let mx=0, mz=0;
    if (keys['KeyW']||keys['ArrowUp']) mz+=1;
    if (keys['KeyS']||keys['ArrowDown']) mz-=1;
    if (keys['KeyA']||keys['ArrowLeft']) mx-=1;
    if (keys['KeyD']||keys['ArrowRight']) mx+=1;
    const speed = (keys['ShiftLeft']||keys['ShiftRight']) ? 10 : 5;
    const dir2 = new THREE.Vector3();
    dir2.addScaledVector(forward, mz).addScaledVector(right, mx);
    if (dir2.lengthSq() > 0) dir2.normalize().multiplyScalar(speed*dt);
    walkPos.add(dir2);
    walkPos.y = 1.6 + Math.sin(t*6)*0.03*Math.min(1, dir2.length()*5);
    camera.position.copy(walkPos);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = walkYaw;
    camera.rotation.x = walkPitch;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// ======================================================
// UI actions
// ======================================================
document.getElementById('tut-start').addEventListener('click', () => {
  document.getElementById('tutorial').classList.add('gone');
  // Seed with a nice starter
  space = emptySpace();
  space.objs.push(
    { ty:'box', x:-3, y:0.5, z:-3, w:1, h:1, d:1, c:'#ff2d55', e:true },
    { ty:'sph', x:3, y:0.8, z:-3, r:0.8, c:'#00d4ff', e:true },
    { ty:'tknot', x:0, y:2, z:-6, c:'#ffcc00', e:true },
  );
  space.doors.push({ x:0, z:3, ry:Math.PI, c:'#bf5af2', t:'Home', href:'index.html' });
  rebuildScene();
  applyTheme(space.th || 'night');
});

document.getElementById('title-input').addEventListener('input', e => {
  space.t = e.target.value;
});

document.getElementById('clear-btn').addEventListener('click', () => {
  if (!confirm('この空間の全てのオブジェクトを削除します。続けますか?')) return;
  space.objs = []; space.doors = [];
  selected = null;
  rebuildScene();
  renderInspector();
  highlightSelected(null);
});

// Preview — open portal.html in a new tab with current data
document.getElementById('preview-btn').addEventListener('click', () => {
  const url = 'portal.html#s=' + encodeSpace(space);
  window.open(url, '_blank');
});

// Publish — show share modal
document.getElementById('publish-btn').addEventListener('click', () => {
  space.t = document.getElementById('title-input').value || 'Untitled';
  const url = location.origin + location.pathname.replace('editor.html', 'portal.html') + '#s=' + encodeSpace(space);
  document.getElementById('share-url').textContent = url;
  document.getElementById('open-url').href = url;
  document.getElementById('share-modal').classList.add('on');
});

document.getElementById('close-share').addEventListener('click', () => {
  document.getElementById('share-modal').classList.remove('on');
});
document.getElementById('copy-url').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(document.getElementById('share-url').textContent);
    document.getElementById('copy-url').textContent = '✓ コピーしました';
    setTimeout(()=> document.getElementById('copy-url').textContent = 'URLをコピー', 1500);
  } catch(e) {
    alert('コピーに失敗しました。手動で選択してください。');
  }
});
document.getElementById('share-modal').addEventListener('click', e => {
  if (e.target.id === 'share-modal') document.getElementById('share-modal').classList.remove('on');
});

// Initialize
updateToolUI();
updateLibUI();
applyTheme('night');
renderInspector();
