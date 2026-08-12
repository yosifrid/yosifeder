import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ─── Constants ───────────────────────────────────────────────
const FLOOR_H = 3.2;
const NEW_FLOORS = 7;
const OLD_FLOORS = 4;
const BUILDING_W = 18;
const BUILDING_D = 12;

// ─── State ───────────────────────────────────────────────────
const state = {
  mode: 'after',       // 'before' | 'after' | 'transition'
  transitionT: 1,
  evacuating: false,
  evacSpeed: 1,
  evacTime: 0,
  showRoutes: true,
  showSukkah: true,
  showSolar: true,
  showCrane: true,
};

// ─── Scene setup ─────────────────────────────────────────────
const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0xc8dff0, 60, 120);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(28, 22, 32);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 10, 0);
controls.maxPolarAngle = Math.PI / 2.05;
controls.minDistance = 12;
controls.maxDistance = 70;

// Lighting
const ambient = new THREE.AmbientLight(0xffffff, 0.55);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff5e0, 1.4);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 100;
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
scene.add(sun);

const fill = new THREE.DirectionalLight(0x8ec8ff, 0.3);
fill.position.set(-20, 15, -10);
scene.add(fill);

// ─── Materials ───────────────────────────────────────────────
const mats = {
  oldWall: new THREE.MeshStandardMaterial({ color: 0xc8c0b0, roughness: 0.92 }),
  oldPillar: new THREE.MeshStandardMaterial({ color: 0xb0a898, roughness: 0.85 }),
  newWall: new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.35, metalness: 0.05 }),
  newStone: new THREE.MeshStandardMaterial({ color: 0xd4c8b0, roughness: 0.5, metalness: 0.1 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x88c8ff, transparent: true, opacity: 0.35,
    roughness: 0.05, metalness: 0.1, transmission: 0.6, thickness: 0.5,
  }),
  wood: new THREE.MeshStandardMaterial({ color: 0x8b6914, roughness: 0.7 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x5c3d1e, roughness: 0.65 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x606878, roughness: 0.3, metalness: 0.8 }),
  sukkah: new THREE.MeshStandardMaterial({ color: 0x2dd4a0, transparent: true, opacity: 0.25, emissive: 0x0a4030, emissiveIntensity: 0.3 }),
  sunBalcony: new THREE.MeshStandardMaterial({ color: 0x3b9eff, transparent: true, opacity: 0.2, emissive: 0x0a2040, emissiveIntensity: 0.2 }),
  route: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.6 }),
  exit: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.8 }),
  ground: new THREE.MeshStandardMaterial({ color: 0x8a9a6a, roughness: 0.95 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.9 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0xc87868, roughness: 0.85 }),
  stone: new THREE.MeshStandardMaterial({ color: 0xb8a888, roughness: 0.8 }),
  solar: new THREE.MeshStandardMaterial({ color: 0x1a2a4a, roughness: 0.2, metalness: 0.6 }),
  crane: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 }),
  person: new THREE.MeshStandardMaterial({ color: 0xff6b35 }),
  hedge: new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.9 }),
  palm: new THREE.MeshStandardMaterial({ color: 0x2d6b2d, roughness: 0.8 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x6b4c2a, roughness: 0.9 }),
};

// ─── Groups ────────────────────────────────────────────────────
const oldBuilding = new THREE.Group();
const newBuilding = new THREE.Group();
const environment = new THREE.Group();
const routesGroup = new THREE.Group();
const evacuees = new THREE.Group();
const craneGroup = new THREE.Group();

scene.add(environment, oldBuilding, newBuilding, routesGroup, evacuees, craneGroup);

// ─── Helpers ───────────────────────────────────────────────────
function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rt, rb, h, seg, mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ─── Environment ───────────────────────────────────────────────
function buildEnvironment() {
  // Ground
  const ground = box(80, 0.2, 80, mats.asphalt);
  ground.position.y = -0.1;
  environment.add(ground);

  // Sidewalk
  const sw = box(22, 0.15, 6, mats.sidewalk);
  sw.position.set(0, 0.05, BUILDING_D / 2 + 4);
  environment.add(sw);

  // Stone wall (like in video)
  for (let i = -4; i <= 4; i++) {
    const stone = box(1.8, 0.6 + Math.random() * 0.3, 0.5, mats.stone);
    stone.position.set(i * 2.2, 0.35, BUILDING_D / 2 + 7.5);
    stone.rotation.y = (Math.random() - 0.5) * 0.15;
    environment.add(stone);
  }

  // Hedge
  const hedge = box(20, 1.2, 0.8, mats.hedge);
  hedge.position.set(0, 0.7, BUILDING_D / 2 + 6.5);
  environment.add(hedge);

  // Palm trees
  [[-14, 8], [16, -6], [-10, -12], [20, 10]].forEach(([x, z]) => {
  const palm = new THREE.Group();
  const trunk = cyl(0.25, 0.35, 8, 8, mats.trunk);
  trunk.position.y = 4;
  palm.add(trunk);
  for (let i = 0; i < 7; i++) {
    const leaf = box(0.3, 3.5, 0.8, mats.palm);
    leaf.position.y = 8;
    leaf.rotation.z = (i / 7) * Math.PI * 2;
    leaf.rotation.x = 0.6;
    leaf.position.x = Math.sin(leaf.rotation.z) * 1.5;
    leaf.position.z = Math.cos(leaf.rotation.z) * 1.5;
    palm.add(leaf);
  }
  palm.position.set(x, 0, z);
  environment.add(palm);
  });

  // Street lamp
  const pole = cyl(0.08, 0.08, 6, 8, mats.metal);
  pole.position.set(-8, 3, BUILDING_D / 2 + 3);
  environment.add(pole);
  const lamp = box(0.6, 0.15, 0.3, new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 0.5 }));
  lamp.position.set(-8, 6.1, BUILDING_D / 2 + 3);
  environment.add(lamp);
}

// ─── Old Building (from video) ─────────────────────────────────
function buildOldBuilding() {
  const g = oldBuilding;
  const h = OLD_FLOORS * FLOOR_H;

  // Pilotis (columns)
  const colPositions = [[-6, -4], [6, -4], [-6, 4], [6, 4], [0, 0]];
  colPositions.forEach(([x, z]) => {
    const col = box(0.8, FLOOR_H + 0.5, 0.8, mats.oldPillar);
    col.position.set(x, (FLOOR_H + 0.5) / 2, z);
    g.add(col);
  });

  // Main body
  const body = box(BUILDING_W, h, BUILDING_D, mats.oldWall);
  body.position.y = FLOOR_H + h / 2;
  g.add(body);

  // Windows with shutters
  for (let f = 0; f < OLD_FLOORS; f++) {
    const y = FLOOR_H + f * FLOOR_H + FLOOR_H / 2;
    for (let w = -2; w <= 2; w++) {
      const win = box(2.2, 1.8, 0.15, new THREE.MeshStandardMaterial({ color: 0x8899aa }));
      win.position.set(w * 3.5, y, BUILDING_D / 2 + 0.08);
      g.add(win);
      // AC units
      if (Math.random() > 0.4) {
        const ac = box(0.6, 0.5, 0.4, mats.metal);
        ac.position.set(w * 3.5 + 1.2, y - 0.5, BUILDING_D / 2 + 0.3);
        g.add(ac);
      }
    }
    // Balconies
    const bal = box(2.5, 0.12, 1.2, mats.metal);
    bal.position.set(0, y - FLOOR_H / 2 + 0.3, BUILDING_D / 2 + 0.7);
    g.add(bal);
    const rail = box(2.5, 0.8, 0.05, mats.metal);
    rail.position.set(0, y - FLOOR_H / 2 + 0.7, BUILDING_D / 2 + 1.25);
    g.add(rail);
  }
}

// ─── New Building (2030 design) ────────────────────────────────
const sukkahBalconies = [];
const sunBalconies = [];

function buildNewBuilding() {
  const g = newBuilding;
  const totalH = NEW_FLOORS * FLOOR_H;

  // Ground floor — lobby + parking (pilotis style, modern)
  const pilotisCols = [[-7, -5], [7, -5], [-7, 5], [7, 5], [-7, 0], [7, 0]];
  pilotisCols.forEach(([x, z]) => {
    const col = box(0.5, FLOOR_H, 0.5, mats.newStone);
    col.position.set(x, FLOOR_H / 2, z);
    g.add(col);
  });

  // Main tower
  for (let f = 0; f < NEW_FLOORS; f++) {
    const y = FLOOR_H + f * FLOOR_H;
    const floorGroup = new THREE.Group();
    floorGroup.position.y = y;

    // Floor slab with slight overhang on alternating sides
    const overhang = f % 2 === 0 ? 1.2 : 0;
    const slab = box(BUILDING_W + overhang, 0.25, BUILDING_D, mats.newWall);
    slab.position.y = 0;
    floorGroup.add(slab);

    // Facade panels — stone + glass alternating
    const facadeMat = f % 2 === 0 ? mats.newStone : mats.newWall;
    const front = box(BUILDING_W, FLOOR_H - 0.3, 0.3, facadeMat);
    front.position.set(0, FLOOR_H / 2, BUILDING_D / 2);
    floorGroup.add(front);

    const back = box(BUILDING_W, FLOOR_H - 0.3, 0.3, facadeMat);
    back.position.set(0, FLOOR_H / 2, -BUILDING_D / 2);
    floorGroup.add(back);

    // Side facades
    [-BUILDING_W / 2, BUILDING_W / 2].forEach(x => {
      const side = box(0.3, FLOOR_H - 0.3, BUILDING_D, mats.newWall);
      side.position.set(x, FLOOR_H / 2, 0);
      floorGroup.add(side);
    });

    // Large windows
    for (let w = -2; w <= 2; w++) {
      const win = box(2.4, 2.2, 0.1, mats.glass);
      win.position.set(w * 3.2, FLOOR_H / 2, BUILDING_D / 2 + 0.2);
      floorGroup.add(win);
    }

    // Wood accent band
    const woodBand = box(BUILDING_W + 0.2, 0.15, 0.35, mats.woodDark);
    woodBand.position.set(0, FLOOR_H - 0.1, BUILDING_D / 2 + 0.15);
    floorGroup.add(woodBand);

    // Balconies — staggered sukkah + sun pattern
  if (f > 0) {
      const isSukkah = f % 2 === 1;
      const offsetX = isSukkah ? ((f % 4 < 2) ? -3 : 3) : ((f % 4 < 2) ? 3 : -3);
      const balW = isSukkah ? 3.5 : 2.8;
      const balD = isSukkah ? 2.0 : 1.5;

      const balFloor = box(balW, 0.12, balD, isSukkah ? mats.wood : mats.newStone);
      balFloor.position.set(offsetX, 0.15, BUILDING_D / 2 + balD / 2 + 0.2);
      floorGroup.add(balFloor);

      // Glass railing
      const railH = 1.0;
      [-1, 1].forEach(sx => {
        const railSide = box(0.05, railH, balD, mats.glass);
        railSide.position.set(offsetX + sx * balW / 2, railH / 2 + 0.2, BUILDING_D / 2 + balD / 2 + 0.2);
        floorGroup.add(railSide);
      });
      const railFront = box(balW, railH, 0.05, mats.glass);
      railFront.position.set(offsetX, railH / 2 + 0.2, BUILDING_D / 2 + balD + 0.15);
      floorGroup.add(railFront);

      // Sukkah highlight zone (open to sky)
      if (isSukkah) {
        const sukkahZone = box(balW * 0.7, 0.05, balD * 0.7, mats.sukkah);
        sukkahZone.position.set(offsetX, 0.25, BUILDING_D / 2 + balD / 2 + 0.2);
        sukkahZone.userData.isSukkah = true;
        floorGroup.add(sukkahZone);
        sukkahBalconies.push(sukkahZone);
      } else {
        const sunZone = box(balW * 0.8, 0.05, balD * 0.8, mats.sunBalcony);
        sunZone.position.set(offsetX, 0.25, BUILDING_D / 2 + balD / 2 + 0.2);
        sunZone.userData.isSun = true;
        floorGroup.add(sunZone);
        sunBalconies.push(sunZone);
      }
    }

    g.add(floorGroup);
  }

  // Roof — green roof + solar
  const roofY = FLOOR_H + NEW_FLOORS * FLOOR_H;
  const roof = box(BUILDING_W + 1, 0.3, BUILDING_D + 1, mats.newStone);
  roof.position.y = roofY;
  g.add(roof);

  // Solar panels
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const panel = box(2.8, 0.08, 1.8, mats.solar);
      panel.position.set(-7 + c * 3.2, roofY + 0.5, -3 + r * 2.2);
      panel.rotation.x = -0.3;
      panel.userData.isSolar = true;
      g.add(panel);
    }
  }

  // Rooftop garden strip
  const garden = box(BUILDING_W * 0.4, 0.4, 2, mats.hedge);
  garden.position.set(BUILDING_W * 0.25, roofY + 0.35, 0);
  g.add(garden);
}

// ─── Evacuation Routes ─────────────────────────────────────────
const evacPaths = [];

function buildRoutes() {
  routesGroup.clear();
  evacPaths.length = 0;

  const stairX = -BUILDING_W / 2 + 1.5;
  const exitZ = BUILDING_D / 2 + 3;

  // Main stairwell path (vertical)
  for (let f = 0; f < NEW_FLOORS; f++) {
    const y = FLOOR_H + f * FLOOR_H + FLOOR_H / 2;
    const marker = box(1.2, 0.08, 1.2, mats.route);
    marker.position.set(stairX, y, 0);
    routesGroup.add(marker);
  }

  // Horizontal corridors per floor
  for (let f = 0; f < NEW_FLOORS; f++) {
    const y = FLOOR_H + f * FLOOR_H + 0.15;
    const corridor = box(BUILDING_W - 3, 0.06, 1.0, mats.route);
    corridor.position.set(1, y, 0);
    routesGroup.add(corridor);
  }

  // Ground exit
  const exit = box(2, 0.1, 3, mats.exit);
  exit.position.set(stairX, 0.15, exitZ);
  routesGroup.add(exit);

  const exitSign = box(0.8, 0.6, 0.1, mats.exit);
  exitSign.position.set(stairX, 2.5, exitZ + 1.5);
  routesGroup.add(exitSign);

  // Define evacuation path waypoints
  for (let f = NEW_FLOORS - 1; f >= 0; f--) {
    const y = FLOOR_H + f * FLOOR_H + 0.5;
    evacPaths.push(new THREE.Vector3(stairX, y, 0));
    evacPaths.push(new THREE.Vector3(stairX, y, exitZ * 0.5));
  }
  evacPaths.push(new THREE.Vector3(stairX, 0.5, exitZ));
  evacPaths.push(new THREE.Vector3(stairX, 0.5, exitZ + 4));
}

// ─── Construction Crane ────────────────────────────────────────
function buildCrane() {
  craneGroup.clear();
  const base = box(2, 0.5, 2, mats.crane);
  base.position.set(BUILDING_W / 2 + 5, 0.25, -3);
  craneGroup.add(base);

  const tower = box(0.8, 25, 0.8, mats.crane);
  tower.position.set(BUILDING_W / 2 + 5, 12.5, -3);
  craneGroup.add(tower);

  const jib = box(20, 0.5, 0.5, mats.crane);
  jib.position.set(BUILDING_W / 2 - 5, 25, -3);
  craneGroup.add(jib);

  const counterJib = box(8, 0.4, 0.4, mats.crane);
  counterJib.position.set(BUILDING_W / 2 + 9, 25, -3);
  craneGroup.add(counterJib);

  const cable = cyl(0.03, 0.03, 12, 6, mats.metal);
  cable.position.set(BUILDING_W / 2 - 2, 19, -3);
  craneGroup.add(cable);
}

// ─── Evacuees (animated people) ────────────────────────────────
const people = [];

function createPerson(color) {
  const g = new THREE.Group();
  const body = cyl(0.2, 0.25, 0.8, 8, new THREE.MeshStandardMaterial({ color }));
  body.position.y = 0.6;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: 0xffccaa }));
  head.position.y = 1.2;
  head.castShadow = true;
  g.add(head);
  return g;
}

function spawnEvacuees(count) {
  evacuees.clear();
  people.length = 0;
  const colors = [0xff6b35, 0x3b9eff, 0x2dd4a0, 0xf59e0b, 0xef4444, 0xa855f7];

  for (let i = 0; i < count; i++) {
    const person = createPerson(colors[i % colors.length]);
    const startFloor = Math.floor(Math.random() * NEW_FLOORS);
    person.position.set(
      -BUILDING_W / 2 + 1.5 + (Math.random() - 0.5),
      FLOOR_H + startFloor * FLOOR_H + 0.5,
      (Math.random() - 0.5) * 2
    );
    person.userData = {
      pathIndex: 0,
      floor: startFloor,
      speed: 0.8 + Math.random() * 0.6,
      delay: i * 0.8,
      elapsed: 0,
      done: false,
    };
    evacuees.add(person);
    people.push(person);
  }
}

function updateEvacuees(dt) {
  const speed = state.evacSpeed;
  people.forEach(p => {
    if (p.userData.done) return;
    p.userData.elapsed += dt;
    if (p.userData.elapsed < p.userData.delay) return;

    const pathIdx = p.userData.pathIndex;
    if (pathIdx >= evacPaths.length - 1) {
      p.userData.done = true;
      p.visible = false;
      return;
    }

    const target = evacPaths[pathIdx + 1];
    const dir = new THREE.Vector3().subVectors(target, p.position);
    const dist = dir.length();

    if (dist < 0.15) {
      p.userData.pathIndex++;
      return;
    }

    dir.normalize();
    p.position.add(dir.multiplyScalar(p.userData.speed * speed * dt * 3));
    p.lookAt(target.x, p.position.y, target.z);
  });
}

// ─── Build everything ──────────────────────────────────────────
buildEnvironment();
buildOldBuilding();
buildNewBuilding();
buildRoutes();
buildCrane();

newBuilding.visible = true;
oldBuilding.visible = false;

// ─── UI bindings ───────────────────────────────────────────────
const $ = id => document.getElementById(id);

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('.btn-group .btn').forEach(b => b.classList.remove('active'));

  if (mode === 'before') {
    $('btn-before').classList.add('active');
    state.transitionT = 0;
    $('phase-label').textContent = 'שלב: בניין קיים (לפני פינוי בינוי)';
  } else if (mode === 'after') {
    $('btn-after').classList.add('active');
    state.transitionT = 1;
    $('phase-label').textContent = 'שלב: בניין חדש — תכנון 2030';
  } else {
    $('btn-transition').classList.add('active');
    $('phase-label').textContent = 'שלב: מעבר הדרגתי — פינוי ובנייה';
  }
  updateBuildingVisibility();
}

function updateBuildingVisibility() {
  const t = state.transitionT;
  oldBuilding.visible = t < 1;
  newBuilding.visible = t > 0;
  oldBuilding.traverse(c => { if (c.isMesh) c.material && (c.material.opacity = t < 1 ? 1 : 0); });
  newBuilding.traverse(c => {
    if (c.isMesh && c.material) {
      if (!c.material._origOpacity) c.material._origOpacity = c.material.opacity ?? 1;
      c.material.transparent = t < 1;
      c.material.opacity = t < 1 ? t : (c.material._origOpacity);
    }
  });
  newBuilding.scale.y = 0.3 + t * 0.7;
}

$('btn-before').addEventListener('click', () => setMode('before'));
$('btn-after').addEventListener('click', () => setMode('after'));
$('btn-transition').addEventListener('click', () => setMode('transition'));

$('btn-evac-start').addEventListener('click', () => {
  state.evacuating = true;
  state.evacTime = 0;
  spawnEvacuees(18);
  $('stat-time').textContent = '0:00';
});

$('btn-evac-stop').addEventListener('click', () => {
  state.evacuating = false;
  evacuees.clear();
  people.length = 0;
});

$('speed-slider').addEventListener('input', e => {
  state.evacSpeed = parseFloat(e.target.value);
});

$('layer-routes').addEventListener('change', e => {
  state.showRoutes = e.target.checked;
  routesGroup.visible = e.target.checked;
});

$('layer-sukkah').addEventListener('change', e => {
  state.showSukkah = e.target.checked;
  sukkahBalconies.forEach(b => { b.visible = e.target.checked; });
  sunBalconies.forEach(b => { b.visible = e.target.checked; });
});

$('layer-solar').addEventListener('change', e => {
  state.showSolar = e.target.checked;
  newBuilding.traverse(c => {
    if (c.userData.isSolar) c.visible = e.target.checked;
  });
});

$('layer-crane').addEventListener('change', e => {
  state.showCrane = e.target.checked;
  craneGroup.visible = e.target.checked;
});

// ─── Animation loop ────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  if (state.mode === 'transition') {
    state.transitionT = Math.min(1, state.transitionT + dt * 0.15);
    updateBuildingVisibility();
    if (state.transitionT >= 1) {
      state.mode = 'after';
      $('btn-after').classList.add('active');
      $('btn-transition').classList.remove('active');
      $('phase-label').textContent = 'שלב: בניין חדש — תכנון 2030';
    }
  }

  if (state.evacuating) {
    state.evacTime += dt;
    updateEvacuees(dt);
    const mins = Math.floor(state.evacTime / 60);
    const secs = Math.floor(state.evacTime % 60);
    $('stat-time').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;

    const allDone = people.every(p => p.userData.done);
    if (allDone && people.length > 0) {
      state.evacuating = false;
    }
  }

  // Gentle crane rotation
  if (state.showCrane) {
    craneGroup.children.forEach((c, i) => {
      if (i === 2) c.rotation.y = Math.sin(clock.elapsedTime * 0.3) * 0.15;
    });
  }

  // Sukkah balcony pulse
  sukkahBalconies.forEach((b, i) => {
    b.material.emissiveIntensity = 0.2 + Math.sin(clock.elapsedTime * 2 + i) * 0.15;
  });

  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Hide loading screen
setTimeout(() => {
  document.getElementById('loading').classList.add('hidden');
}, 800);

animate();
