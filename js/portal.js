import * as THREE from 'three';
import { loadSpaceFromHash, defaultSpace, encodeSpace } from './space.js';

// ======================================================
// Portal — 3D space viewer / walker
// ======================================================

const container = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth/window.innerHeight, 0.05, 500);
camera.position.set(0, 1.6, 5);

// Load space from URL hash, or default
let space = loadSpaceFromHash() || defaultSpace();
// (applySpace called later, after all helpers and `doors` are declared)

function applySpace(s) {
  while (scene.children.length) scene.remove(scene.children[0]);

  scene.background = new THREE.Color(s.sky || '#05060a');
  if (s.fog) scene.fog = new THREE.FogExp2(new THREE.Color(s.fog), 0.025);

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 15, 5);
  scene.add(dir);
  const fill = new THREE.HemisphereLight(new THREE.Color(s.sky || '#ffffff'), new THREE.Color(s.floor || '#000000'), 0.5);
  scene.add(fill);

  // Floor
  const floorGeo = new THREE.PlaneGeometry(200, 200);
  const floorMat = new THREE.MeshStandardMaterial({ color: s.floor || '#111', roughness: 0.9 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI/2;
  scene.add(floor);

  // Grid (subtle)
  const grid = new THREE.GridHelper(200, 100, 0xffffff, 0xffffff);
  grid.material.opacity = 0.08;
  grid.material.transparent = true;
  scene.add(grid);

  // Objects
  (s.objs || []).forEach(o => scene.add(buildObject(o)));

  // Portal doors
  (s.doors || []).forEach(d => scene.add(buildDoor(d)));

  // Welcome text floating
  if (s.t) {
    // A big 3D plane with space title
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0,0,c.width,c.height);
    ctx.font = 'bold 110px Space Grotesk, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const grad = ctx.createLinearGradient(0,0,c.width,0);
    grad.addColorStop(0, '#ff2d55');
    grad.addColorStop(0.5, '#ff9500');
    grad.addColorStop(1, '#ffcc00');
    ctx.fillStyle = grad;
    ctx.fillText(s.t, c.width/2, c.height/2);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    plane.position.set(0, 4, -8);
    scene.add(plane);
    plane.userData.billboard = true;
    floatingTitle = plane;
  }

  document.getElementById('space-name').firstChild.textContent = s.t || 'Untitled Space';
  document.getElementById('space-author').textContent = '— ' + (s.a || 'anon');
}

let floatingTitle = null;

function buildObject(o) {
  let geo, mat;
  const color = new THREE.Color(o.c || '#ffffff');
  switch (o.ty) {
    case 'box': geo = new THREE.BoxGeometry(o.w||1, o.h||1, o.d||1); break;
    case 'sph': geo = new THREE.SphereGeometry(o.r||0.5, 24, 16); break;
    case 'cyl': geo = new THREE.CylinderGeometry(o.rt||0.5, o.rb||0.5, o.h||1, 24); break;
    case 'cone': geo = new THREE.ConeGeometry(o.r||0.5, o.h||1, o.seg||16); break;
    case 'tknot': geo = new THREE.TorusKnotGeometry(0.6, 0.2, 64, 8); break;
    case 'ico': geo = new THREE.IcosahedronGeometry(0.7, 0); break;
    case 'oct': geo = new THREE.OctahedronGeometry(0.7); break;
    case 'torus': geo = new THREE.TorusGeometry(o.r||0.6, 0.18, 16, 32); break;
    case 'tetra': geo = new THREE.TetrahedronGeometry(0.7); break;
    default: geo = new THREE.BoxGeometry(1,1,1);
  }
  mat = new THREE.MeshStandardMaterial({
    color,
    metalness: o.m ?? 0.2,
    roughness: o.rg ?? 0.6,
    emissive: o.e ? color : 0x000000,
    emissiveIntensity: o.e ? 0.5 : 0,
    wireframe: !!o.w
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(o.x||0, o.y||0, o.z||0);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx||0, o.ry||0, o.rz||0);
  m.userData.spin = o.spin || 0;
  return m;
}

// Collection of portal doors for interaction
const doors = [];

// Now that helpers and `doors` are declared, apply the space
applySpace(space);
function buildDoor(d) {
  const group = new THREE.Group();
  const color = new THREE.Color(d.c || '#ff2d55');
  // Frame
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.2, 0.08),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4 })
  );
  group.add(frame);
  // Portal swirl surface
  const swirl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  swirl.position.z = 0.05;
  group.add(swirl);
  // Knob
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06),
    new THREE.MeshStandardMaterial({ color: 0xffcc00, emissive: 0xffcc00, emissiveIntensity: 0.6 })
  );
  knob.position.set(0.38, 0, 0.06);
  group.add(knob);
  // Label
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = 'bold 64px Space Grotesk, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(d.t || 'Portal', 256, 80);
  const tex = new THREE.CanvasTexture(c);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.4),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  label.position.y = 1.4;
  group.add(label);

  group.position.set(d.x||0, 1.1, d.z||0);
  if (d.ry) group.rotation.y = d.ry;
  group.userData = { door: true, target: d.href, swirl, color, label };
  doors.push(group);
  return group;
}

// ======================================================
// First-person controls
// ======================================================
const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

let yaw = 0, pitch = 0;
let pointerLocked = false;
renderer.domElement.addEventListener('click', () => {
  if (!('ontouchstart' in window)) renderer.domElement.requestPointerLock?.();
});
document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === renderer.domElement;
});
document.addEventListener('mousemove', e => {
  if (!pointerLocked) return;
  yaw -= e.movementX * 0.0025;
  pitch -= e.movementY * 0.0025;
  pitch = Math.max(-Math.PI/2 + 0.01, Math.min(Math.PI/2 - 0.01, pitch));
});

// Mobile joystick & look
let touchMove = { x: 0, y: 0, active: false };
let touchLook = { lastX: 0, lastY: 0, active: false, id: null };
const isTouch = 'ontouchstart' in window;
if (isTouch) {
  document.body.classList.add('is-touch');
  const joy = document.getElementById('joystick');
  const knob = document.getElementById('joystick-knob');
  let joyId = null;
  const startJoy = (x, y) => {
    const r = joy.getBoundingClientRect();
    const dx = x - (r.left + r.width/2);
    const dy = y - (r.top + r.height/2);
    const len = Math.hypot(dx, dy);
    const max = r.width/2 - 25;
    const nx = len > max ? dx/len * max : dx;
    const ny = len > max ? dy/len * max : dy;
    knob.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
    touchMove.x = nx / max;
    touchMove.y = ny / max;
    touchMove.active = true;
  };
  joy.addEventListener('touchstart', e => {
    joyId = e.changedTouches[0].identifier;
    startJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
  }, {passive: true});
  document.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        startJoy(t.clientX, t.clientY);
      } else if (touchLook.active && t.identifier === touchLook.id) {
        yaw -= (t.clientX - touchLook.lastX) * 0.005;
        pitch -= (t.clientY - touchLook.lastY) * 0.005;
        pitch = Math.max(-Math.PI/2 + 0.01, Math.min(Math.PI/2 - 0.01, pitch));
        touchLook.lastX = t.clientX; touchLook.lastY = t.clientY;
      }
    }
  }, {passive: true});
  document.addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        touchMove.x = 0; touchMove.y = 0; touchMove.active = false; joyId = null;
        knob.style.transform = `translate(-50%, -50%)`;
      }
      if (t.identifier === touchLook.id) {
        touchLook.active = false; touchLook.id = null;
      }
    }
  });
  // Look via touch on right side of screen
  document.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      if (t.target.closest('#joystick') || t.target.closest('.hud-btn') || t.target.closest('#hud') || t.target.closest('#share-modal')) continue;
      if (touchLook.active) continue;
      touchLook.id = t.identifier;
      touchLook.lastX = t.clientX; touchLook.lastY = t.clientY;
      touchLook.active = true;
    }
  }, {passive: true});
}

// Player physics
const velocity = new THREE.Vector3();
const playerY = 1.6;
let playerPos = new THREE.Vector3(0, playerY, 5);

// Interaction prompt
let nearestDoor = null;
const prompt = document.createElement('div');
prompt.style.cssText = `
  position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
  padding:10px 18px; background:rgba(0,0,0,0.75); border:1px solid rgba(255,255,255,0.2);
  border-radius:100px; font-family:'JetBrains Mono',monospace; font-size:13px;
  pointer-events:none; z-index:25; display:none;
`;
document.body.appendChild(prompt);

window.addEventListener('keydown', e => {
  if (e.code === 'KeyE' && nearestDoor) {
    enterDoor(nearestDoor);
  }
});

function enterDoor(door) {
  const target = door.userData.target;
  // Warp effect
  const warp = document.getElementById('warp');
  document.getElementById('warp-title').textContent = 'Warping…';
  document.getElementById('warp-sub').textContent = 'Opening a door in spacetime';
  warp.classList.remove('gone');
  setTimeout(() => {
    if (target) location.href = target;
    else location.reload();
  }, 900);
}

// ======================================================
// Animation loop
// ======================================================
const clock = new THREE.Clock();
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  // Camera orientation
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const forward = new THREE.Vector3(-sin, 0, -cos);
  const right   = new THREE.Vector3(cos, 0, -sin);

  // Movement input
  let mx = 0, mz = 0;
  if (keys['KeyW'] || keys['ArrowUp']) mz += 1;
  if (keys['KeyS'] || keys['ArrowDown']) mz -= 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
  if (touchMove.active) { mx = touchMove.x; mz = -touchMove.y; }
  const speed = (keys['ShiftLeft'] || keys['ShiftRight']) ? 10 : 5;
  const dir = new THREE.Vector3();
  dir.addScaledVector(forward, mz).addScaledVector(right, mx);
  if (dir.lengthSq() > 0) dir.normalize().multiplyScalar(speed);
  velocity.x += (dir.x - velocity.x) * 0.25;
  velocity.z += (dir.z - velocity.z) * 0.25;
  playerPos.x += velocity.x * dt;
  playerPos.z += velocity.z * dt;
  playerPos.y = playerY + Math.sin(t * 6) * 0.03 * Math.min(1, dir.length()/5); // head bob

  camera.position.copy(playerPos);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  // Update objects (spinning)
  scene.traverse(obj => {
    if (obj.userData?.spin) obj.rotation.y += obj.userData.spin * dt;
    if (obj.userData?.billboard) obj.lookAt(camera.position.x, obj.position.y, camera.position.z);
  });

  // Doors: find nearest, swirl animation
  let bestDoor = null; let bestDist = 3.5;
  doors.forEach(d => {
    d.userData.swirl.material.opacity = 0.4 + Math.sin(t * 3) * 0.2;
    d.userData.swirl.material.color.setHSL((t * 0.1 + d.userData.color.getHSL({}).h) % 1, 0.9, 0.6);
    // Billboard label
    d.userData.label.lookAt(camera.position.x, d.userData.label.getWorldPosition(new THREE.Vector3()).y, camera.position.z);
    const dist = d.position.distanceTo(playerPos);
    if (dist < bestDist) { bestDist = dist; bestDoor = d; }
  });
  nearestDoor = bestDoor;
  if (nearestDoor) {
    prompt.textContent = `⟶  Press E to enter "${nearestDoor.userData.target ? 'linked space' : 'this portal'}"`;
    prompt.style.display = 'block';
  } else {
    prompt.style.display = 'none';
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// ======================================================
// UI
// ======================================================
// Dismiss warp overlay after a moment
setTimeout(() => {
  document.getElementById('warp-title').textContent = space.t || 'Welcome';
  document.getElementById('warp-sub').textContent = 'Entering…';
}, 700);
setTimeout(() => {
  document.getElementById('warp').classList.add('gone');
}, 1400);

// Share
const shareBtn = document.getElementById('share-btn');
const modal = document.getElementById('share-modal');
const shareUrlEl = document.getElementById('share-url');
const copyBtn = document.getElementById('copy-url');
const closeBtn = document.getElementById('close-share');
shareBtn.addEventListener('click', () => {
  const url = location.origin + location.pathname + '#s=' + encodeSpace(space);
  shareUrlEl.textContent = url;
  modal.classList.add('on');
});
closeBtn.addEventListener('click', () => modal.classList.remove('on'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('on'); });
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareUrlEl.textContent);
    copyBtn.textContent = 'Copied!';
    setTimeout(() => copyBtn.textContent = 'URLをコピー', 1500);
  } catch (e) {
    copyBtn.textContent = 'コピー失敗 手動で';
  }
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
