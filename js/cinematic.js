import * as THREE from 'three';

// ─── Building spec ───────────────────────────────────────────
const FLOOR_H = 3.3;
const RES_FLOORS = 7;
const BUILDING_W = 26;
const BUILDING_D = 14;
const TOTAL_UNITS = 32; // 2 ground + 28 + 2 penthouse

// ─── Renderer ────────────────────────────────────────────────
const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const skyColor = new THREE.Color(0x5eb0e8);
scene.background = skyColor;
scene.fog = new THREE.Fog(0xb8d4ec, 55, 130);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 250);

// ─── Materials ───────────────────────────────────────────────
const M = {
  oldWall: new THREE.MeshStandardMaterial({ color: 0xc4baa8, roughness: 0.93 }),
  oldPillar: new THREE.MeshStandardMaterial({ color: 0xa89e8c, roughness: 0.88 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.32 }),
  stone: new THREE.MeshStandardMaterial({ color: 0xc8b898, roughness: 0.48, metalness: 0.08 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x9a8870, roughness: 0.55 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xa8d4f0, transparent: true, opacity: 0.4, roughness: 0.04, metalness: 0.15, transmission: 0.55 }),
  glassDark: new THREE.MeshPhysicalMaterial({ color: 0x334455, transparent: true, opacity: 0.7, roughness: 0.05, metalness: 0.3 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5520, roughness: 0.65 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x555e6a, roughness: 0.25, metalness: 0.85 }),
  metalDark: new THREE.MeshStandardMaterial({ color: 0x2a2e34, roughness: 0.3, metalness: 0.9 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x2e2e2e, roughness: 0.92 }),
  paverA: new THREE.MeshStandardMaterial({ color: 0xc07060, roughness: 0.88 }),
  paverB: new THREE.MeshStandardMaterial({ color: 0x989898, roughness: 0.88 }),
  curbRed: new THREE.MeshStandardMaterial({ color: 0xcc3333 }),
  curbWhite: new THREE.MeshStandardMaterial({ color: 0xeeeeee }),
  hedge: new THREE.MeshStandardMaterial({ color: 0x2d6b30, roughness: 0.9 }),
  palm: new THREE.MeshStandardMaterial({ color: 0x2a6830, roughness: 0.8 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.9 }),
  solar: new THREE.MeshStandardMaterial({ color: 0x152238, roughness: 0.15, metalness: 0.7 }),
  crane: new THREE.MeshStandardMaterial({ color: 0xf0a020, roughness: 0.35, metalness: 0.5 }),
  carSilver: new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.2, metalness: 0.7 }),
  carDark: new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.25, metalness: 0.6 }),
  carBlue: new THREE.MeshStandardMaterial({ color: 0x6ab0d8, roughness: 0.2, metalness: 0.65 }),
  sign: new THREE.MeshStandardMaterial({ color: 0x2266cc }),
  crosswalk: new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.9 }),
  ramp: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.7 }),
  lobby: new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.2, metalness: 0.3 }),
  penthouse: new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.25, metalness: 0.1 }),
};

function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, s, mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function addAt(parent, mesh, x, y, z) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// ─── Groups ──────────────────────────────────────────────────
const env = new THREE.Group();
const oldBld = new THREE.Group();
const newBld = new THREE.Group();
const crane = new THREE.Group();
const dust = new THREE.Group();
scene.add(env, oldBld, newBld, crane, dust);

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.5);
sun.position.set(25, 45, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 100;
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
const fill = new THREE.DirectionalLight(0x88b8ff, 0.25);
fill.position.set(-15, 10, -8);
scene.add(fill);

// ─── Environment (matching video) ────────────────────────────
function buildEnv() {
  // Road
  const road = box(60, 0.15, 30, M.asphalt);
  road.position.set(0, -0.05, 18);
  env.add(road);

  // Crosswalk
  for (let i = -3; i <= 3; i++) {
    const stripe = box(0.8, 0.16, 4, M.crosswalk);
    stripe.position.set(i * 1.1, 0.01, 14);
    env.add(stripe);
  }

  // Sidewalk pavers (red/grey interlocking)
  for (let x = -12; x <= 12; x++) {
    for (let z = 0; z < 5; z++) {
      const mat = (x + z) % 2 === 0 ? M.paverA : M.paverB;
      const p = box(1.0, 0.12, 1.0, mat);
      p.position.set(x * 1.05, 0.06, BUILDING_D / 2 + 2.5 + z * 1.05);
      env.add(p);
    }
  }

  // Red-white curb
  for (let i = -10; i <= 10; i++) {
    const c = box(0.9, 0.15, 0.3, i % 2 === 0 ? M.curbRed : M.curbWhite);
    c.position.set(i * 1.0, 0.1, BUILDING_D / 2 + 7.8);
    env.add(c);
  }

  // Stone wall (irregular, like video)
  const wallZ = BUILDING_D / 2 + 8.5;
  for (let i = -5; i <= 5; i++) {
    const h = 0.5 + Math.abs(Math.sin(i * 1.7)) * 0.4;
    const s = box(1.6, h, 0.45, M.stoneDark);
    s.position.set(i * 2.0, h / 2 + 0.1, wallZ);
    s.rotation.y = Math.sin(i) * 0.12;
    env.add(s);
  }

  // Hedge
  addAt(env, box(22, 1.3, 0.7, M.hedge), 0, 0.75, BUILDING_D / 2 + 7.8);

  // Palm trees (tall, like video)
  [[14, 6, 10], [-12, 4, 9], [18, -4, 11], [-16, -8, 8]].forEach(([x, z, h]) => {
    const palm = new THREE.Group();
    const trunk = cyl(0.2, 0.3, h, 8, M.trunk);
    trunk.position.y = h / 2;
    palm.add(trunk);
    for (let i = 0; i < 8; i++) {
      const leaf = box(0.25, 4, 0.7, M.palm);
      const a = (i / 8) * Math.PI * 2;
      leaf.position.set(Math.sin(a) * 1.8, h, Math.cos(a) * 1.8);
      leaf.rotation.x = 0.5;
      leaf.rotation.y = a;
      palm.add(leaf);
    }
    palm.position.set(x, 0, z);
    env.add(palm);
  });

  // Utility pole + wires
  const pole = cyl(0.1, 0.12, 7, 8, M.trunk);
  pole.position.set(-10, 3.5, BUILDING_D / 2 + 5);
  env.add(pole);
  for (let w = 0; w < 3; w++) {
    const wire = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-10, 6.5 - w * 0.3, BUILDING_D / 2 + 5),
        new THREE.Vector3(12, 7 - w * 0.2, BUILDING_D / 2 + 3),
      ]),
      new THREE.LineBasicMaterial({ color: 0x333333 })
    );
    env.add(wire);
  }

  // Street lamp (modern black)
  const lp = cyl(0.06, 0.06, 5.5, 8, M.metalDark);
  lp.position.set(-6, 2.75, BUILDING_D / 2 + 4);
  env.add(lp);
  const lampHead = box(0.5, 0.1, 0.25, new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 0.4 }));
  lampHead.position.set(-6, 5.6, BUILDING_D / 2 + 4);
  env.add(lampHead);

  // Pedestrian sign
  const signPole = cyl(0.04, 0.04, 2.5, 6, M.metal);
  signPole.position.set(5, 1.25, 16);
  env.add(signPole);
  const signBoard = box(0.6, 0.6, 0.05, M.sign);
  signBoard.position.set(5, 2.8, 16);
  env.add(signBoard);

  // Parked cars (like video)
  addCar(-8, 12, 0, M.carSilver);  // silver SUV
  addCar(6, 15, 0.3, M.carDark);   // dark sedan
  addCar(-3, 20, -0.2, M.carBlue); // light blue (Chery from video)

  // Background buildings
  buildBgBuilding(-28, -6, 4, 0xc0b8a8);
  buildBgBuilding(30, -8, 5, 0xb8b0a0);
  buildBgBuilding(-22, 14, 3, 0xc8c0b0);
}

function addCar(x, z, rot, mat) {
  const car = new THREE.Group();
  const body = box(4.2, 1.3, 1.9, mat);
  body.position.y = 0.85;
  car.add(body);
  const cabin = box(2.4, 0.9, 1.7, mat);
  cabin.position.set(-0.3, 1.7, 0);
  car.add(cabin);
  [[-1.3, 0.4], [1.3, 0.4], [-1.3, -0.4], [1.3, -0.4]].forEach(([wx, wz]) => {
    const wheel = cyl(0.35, 0.35, 0.2, 12, M.metalDark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.35, wz);
    car.add(wheel);
  });
  car.position.set(x, 0, z);
  car.rotation.y = rot;
  env.add(car);
}

function buildBgBuilding(x, z, floors, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const h = floors * 3;
  addAt(g, box(14, h, 10, mat), 0, h / 2, 0);
  g.position.set(x, 0, z);
  env.add(g);
}

// ─── Old building (from video) ─────────────────────────────────
function buildOld() {
  const h = 4 * FLOOR_H;
  // Pilotis
  [[-5, -3], [5, -3], [-5, 3], [5, 3], [0, 0]].forEach(([x, z]) => {
    addAt(oldBld, box(0.7, FLOOR_H, 0.7, M.oldPillar), x, FLOOR_H / 2, z);
  });
  addAt(oldBld, box(BUILDING_W - 2, h, BUILDING_D - 1, M.oldWall), 0, FLOOR_H + h / 2, 0);
  for (let f = 0; f < 4; f++) {
    const y = FLOOR_H + f * FLOOR_H + FLOOR_H / 2;
    for (let w = -2; w <= 2; w++) {
      addAt(oldBld, box(2, 1.6, 0.12, new THREE.MeshStandardMaterial({ color: 0x99aabb })), w * 3.8, y, BUILDING_D / 2 + 0.06);
      if (w % 2 === 0) {
        const ac = box(0.55, 0.45, 0.35, M.metal);
        ac.position.set(w * 3.8 + 1.1, y - 0.6, BUILDING_D / 2 + 0.25);
        oldBld.add(ac);
      }
    }
    const bal = box(2.2, 0.1, 1, M.metal);
    bal.position.set(0, y - FLOOR_H / 2 + 0.2, BUILDING_D / 2 + 0.6);
    oldBld.add(bal);
  }
}

// ─── New building ──────────────────────────────────────────────
let newBuildProgress = 0;

function buildNew() {
  const g = newBld;

  // Underground parking entrance (ramp on left side)
  const rampGroup = new THREE.Group();
  const ramp = box(4, 0.2, 8, M.ramp);
  ramp.rotation.x = -0.18;
  ramp.position.set(-BUILDING_W / 2 - 1, 0.5, -2);
  rampGroup.add(ramp);
  const rampWalls = box(0.3, 2, 8, M.stone);
  rampWalls.position.set(-BUILDING_W / 2 - 2.8, 1, -2);
  rampGroup.add(rampWalls);
  const parkingSign = box(2, 0.8, 0.1, new THREE.MeshStandardMaterial({ color: 0x2266cc, emissive: 0x113366, emissiveIntensity: 0.3 }));
  parkingSign.position.set(-BUILDING_W / 2 - 2, 2.5, 1.5);
  rampGroup.add(parkingSign);
  g.add(rampGroup);

  // Ground floor
  buildGroundFloor(g);

  // Residential floors 1-7 (4 apartments each)
  for (let f = 0; f < RES_FLOORS; f++) {
    buildResidentialFloor(g, f + 1, f);
  }

  // Penthouse floor (2 units on roof)
  buildPenthouse(g);
}

function buildGroundFloor(g) {
  const y = 0;
  const gf = new THREE.Group();
  gf.position.y = y;

  addAt(gf, box(BUILDING_W - 0.5, FLOOR_H - 0.2, BUILDING_D - 0.5, M.stone), 0, FLOOR_H / 2, 0);
  addAt(gf, box(BUILDING_W, 0.3, BUILDING_D, M.stone), 0, 0, 0);
  addAt(gf, box(BUILDING_W, FLOOR_H, 0.4, M.stone), 0, FLOOR_H / 2, BUILDING_D / 2);
  addAt(gf, box(BUILDING_W, FLOOR_H, 0.4, M.stone), 0, FLOOR_H / 2, -BUILDING_D / 2);
  addAt(gf, box(0.4, FLOOR_H, BUILDING_D, M.stone), -BUILDING_W / 2, FLOOR_H / 2, 0);
  addAt(gf, box(0.4, FLOOR_H, BUILDING_D, M.stone), BUILDING_W / 2, FLOOR_H / 2, 0);

  // Glass lobby entrance (center)
  const lobbyW = 6;
  const lobbyGlass = box(lobbyW, FLOOR_H * 0.85, 0.15, M.glassDark);
  lobbyGlass.position.set(0, FLOOR_H / 2, BUILDING_D / 2 + 0.2);
  gf.add(lobbyGlass);

  // Canopy
  const canopy = box(lobbyW + 2, 0.15, 2.5, M.metalDark);
  canopy.position.set(0, FLOOR_H * 0.9, BUILDING_D / 2 + 1.2);
  gf.add(canopy);

  // Accessible ramp (right side of entrance)
  const accessRamp = box(1.8, 0.12, 5, M.ramp);
  accessRamp.rotation.x = -0.1;
  accessRamp.position.set(4.5, 0.3, BUILDING_D / 2 + 3);
  gf.add(accessRamp);
  const handrail = box(0.05, 0.9, 5, M.metal);
  handrail.position.set(5.4, 0.7, BUILDING_D / 2 + 3);
  gf.add(handrail);

  // 2 ground floor apartments (left and right)
  [-7, 7].forEach(x => {
    const apt = box(5, FLOOR_H * 0.8, 0.12, M.wall);
    apt.position.set(x, FLOOR_H / 2, BUILDING_D / 2 + 0.15);
    gf.add(apt);
    const win = box(3.5, 2, 0.1, M.glass);
    win.position.set(x, FLOOR_H / 2, BUILDING_D / 2 + 0.22);
    gf.add(win);
  });

  // Columns (open ground / lobby)
  [[-8, -5], [8, -5], [-8, 5], [8, 5]].forEach(([x, z]) => {
    addAt(gf, box(0.45, FLOOR_H, 0.45, M.stone), x, FLOOR_H / 2, z);
  });

  // Parking recess under building
  addAt(gf, box(4, 2.2, 5, M.lobby), -BUILDING_W / 2 + 2, 1, -1);

  g.add(gf);
}

function buildResidentialFloor(g, floorNum, idx) {
  const y = FLOOR_H + idx * FLOOR_H;
  const fg = new THREE.Group();
  fg.position.y = y;

  const facadeMat = idx % 2 === 0 ? M.stone : M.wall;
  // Solid floor volume
  addAt(fg, box(BUILDING_W - 0.5, FLOOR_H - 0.2, BUILDING_D - 0.5, facadeMat), 0, FLOOR_H / 2, 0);
  addAt(fg, box(BUILDING_W, FLOOR_H, 0.4, facadeMat), 0, FLOOR_H / 2, BUILDING_D / 2);
  addAt(fg, box(BUILDING_W, FLOOR_H, 0.4, facadeMat), 0, FLOOR_H / 2, -BUILDING_D / 2);
  addAt(fg, box(0.4, FLOOR_H, BUILDING_D, facadeMat), -BUILDING_W / 2, FLOOR_H / 2, 0);
  addAt(fg, box(0.4, FLOOR_H, BUILDING_D, facadeMat), BUILDING_W / 2, FLOOR_H / 2, 0);
  addAt(fg, box(BUILDING_W, 0.25, BUILDING_D, M.wall), 0, 0, 0);

  // 4 apartments — 4 window bays
  const positions = [-9, -3, 3, 9];
  positions.forEach((x, i) => {
    const win = box(4.5, 2.4, 0.12, M.glass);
    win.position.set(x, FLOOR_H / 2, BUILDING_D / 2 + 0.18);
    fg.add(win);

    // Balconies — staggered sukkah pattern
    const isSukkah = (idx + i) % 2 === 0;
    const balW = isSukkah ? 3.8 : 3.2;
    const balD = isSukkah ? 1.8 : 1.4;
    const offsetZ = BUILDING_D / 2 + balD / 2 + 0.15;

    const balFloor = box(balW, 0.1, balD, isSukkah ? M.wood : M.stone);
    balFloor.position.set(x, 0.1, offsetZ);
    fg.add(balFloor);

    // Glass railing
    const rh = 1.0;
    [-1, 1].forEach(s => {
      const rail = box(0.04, rh, balD, M.glass);
      rail.position.set(x + s * balW / 2, rh / 2 + 0.15, offsetZ);
      fg.add(rail);
    });
    const frontRail = box(balW, rh, 0.04, M.glass);
    frontRail.position.set(x, rh / 2 + 0.15, offsetZ + balD / 2);
    fg.add(frontRail);

    // Sukkah open zone highlight
    if (isSukkah) {
      const sz = box(balW * 0.65, 0.04, balD * 0.65, new THREE.MeshStandardMaterial({
        color: 0x2dd4a0, transparent: true, opacity: 0.2, emissive: 0x0a4030, emissiveIntensity: 0.3
      }));
      sz.position.set(x, 0.18, offsetZ);
      fg.add(sz);
    }
  });

  // Wood accent
  const band = box(BUILDING_W + 0.2, 0.12, 0.3, M.wood);
  band.position.set(0, FLOOR_H - 0.08, BUILDING_D / 2 + 0.12);
  fg.add(band);

  g.add(fg);
}

function buildPenthouse(g) {
  const y = FLOOR_H + RES_FLOORS * FLOOR_H;
  const ph = new THREE.Group();
  ph.position.y = y;

  // Roof slab
  addAt(ph, box(BUILDING_W + 1, 0.35, BUILDING_D + 1, M.penthouse), 0, 0, 0);

  // 2 penthouse units — raised volumes
  [-6, 6].forEach(x => {
    addAt(ph, box(10, FLOOR_H * 1.4, 8, M.penthouse), x, FLOOR_H * 0.7, 0);
    addAt(ph, box(11, 0.15, 5, M.stone), x, 0.2, BUILDING_D / 2 + 2);
    addAt(ph, box(10, 3, 0.12, M.glass), x, FLOOR_H * 0.5, BUILDING_D / 2 + 0.1);
    addAt(ph, box(11, 1.2, 0.06, M.glass), x, 0.8, BUILDING_D / 2 + 4.5);
  });

  // Solar panels
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const panel = box(3, 0.06, 2, M.solar);
      panel.position.set(-8 + c * 4.5, 0.6, -4 + r * 2.5);
      panel.rotation.x = -0.35;
      ph.add(panel);
    }
  }

  // Green roof strip
  addAt(ph, box(8, 0.3, 2, M.hedge), 0, 0.4, -2);

  g.add(ph);
}

// ─── Crane ─────────────────────────────────────────────────────
function buildCrane() {
  const bx = BUILDING_W / 2 + 6;
  addAt(crane, box(2, 0.5, 2, M.crane), bx, 0.25, -2);
  addAt(crane, box(0.7, 30, 0.7, M.crane), bx, 15, -2);
  const jib = box(22, 0.45, 0.45, M.crane);
  jib.position.set(bx - 10, 30, -2);
  jib.name = 'jib';
  crane.add(jib);
  addAt(crane, box(7, 0.35, 0.35, M.crane), bx + 8, 30, -2);
  crane.visible = false;
}

// ─── Build scene ───────────────────────────────────────────────
buildEnv();
buildOld();
buildNew();
buildCrane();

newBld.visible = false;
newBld.scale.y = 0.01;

// ─── Camera timeline ───────────────────────────────────────────
const DURATION = 78;
let elapsed = 0;
let transitionT = 0;

const subtitles = [
  { t: 0, text: 'הבניין הקיים — שכונת מגורים', detail: '4 קומות על עמודים, זקוק לשדרוג' },
  { t: 8, text: 'מבט מהרחוב — הסביבה כפי שהיא היום', detail: 'רחוב, מדרכה, עצי דקל, חניה' },
  { t: 18, text: 'פינוי בינוי — תחילת הבנייה', detail: 'הריסת הבניין הישן, הקמת שלד חדש' },
  { t: 30, text: 'בניין חדש — 7 קומות + גג', detail: '32 יחידות דיור · עיצוב 2030' },
  { t: 42, text: '4 דירות בכל קומה · מרפסות סוכה ושמש', detail: 'פריסה מדורגת — פתוחה לשמיים' },
  { t: 52, text: 'קומת קרקע — כניסה מודרנית ונגישה', detail: '2 דירות · לובי · רמפת נגישות' },
  { t: 62, text: 'חניון תת-קרקעי', detail: 'כניסה מוסדרת מצד הבניין' },
  { t: 70, text: 'קומת גג — 2 פנטהאוזים', detail: 'מרפסות גג · פאנלים סולאריים' },
];

function getSubtitle(t) {
  let current = subtitles[0];
  for (const s of subtitles) { if (t >= s.t) current = s; }
  return current;
}

// ─── Camera keyframes ──────────────────────────────────────────
const CAM = [
  { t: 0,  pos: [20, 4, 28],  look: [0, 7, 0] },
  { t: 8,  pos: [16, 7, 22],  look: [0, 8, 2] },
  { t: 18, pos: [26, 14, 24], look: [0, 10, 0] },
  { t: 30, pos: [32, 22, 30], look: [0, 16, 0] },
  { t: 42, pos: [-30, 20, 24], look: [0, 14, 3] },
  { t: 52, pos: [4, 6, 24],   look: [0, 4, 9] },
  { t: 62, pos: [-24, 5, 10],  look: [-12, 2, 0] },
  { t: 70, pos: [10, 34, 22],  look: [0, 28, 0] },
  { t: 78, pos: [32, 24, 32],  look: [0, 16, 0] },
];

const _camPos = new THREE.Vector3();
const _lookPos = new THREE.Vector3();

function setCamera(t) {
  let i = 0;
  while (i < CAM.length - 2 && CAM[i + 1].t <= t) i++;
  const a = CAM[i], b = CAM[Math.min(i + 1, CAM.length - 1)];
  const span = b.t - a.t || 1;
  const f = Math.min(1, Math.max(0, (t - a.t) / span));
  const ease = f * f * (3 - 2 * f);

  _camPos.set(
    THREE.MathUtils.lerp(a.pos[0], b.pos[0], ease),
    THREE.MathUtils.lerp(a.pos[1], b.pos[1], ease),
    THREE.MathUtils.lerp(a.pos[2], b.pos[2], ease),
  );
  _lookPos.set(
    THREE.MathUtils.lerp(a.look[0], b.look[0], ease),
    THREE.MathUtils.lerp(a.look[1], b.look[1], ease),
    THREE.MathUtils.lerp(a.look[2], b.look[2], ease),
  );
  camera.position.copy(_camPos);
  camera.lookAt(_lookPos);
}

function updateTransition(t) {
  if (t < 18) {
    oldBld.visible = true;
    newBld.visible = false;
    crane.visible = false;
    transitionT = 0;
  } else if (t < 30) {
    const a = (t - 18) / 12;
    oldBld.visible = true;
    oldBld.scale.y = 1 - a;
    oldBld.position.y = -a * 2;
    crane.visible = true;
    crane.children.find(c => c.name === 'jib').rotation.y = Math.sin(t * 2) * 0.2;
    newBld.visible = true;
    newBld.scale.y = Math.max(0.01, a);
    transitionT = a;
  } else {
    oldBld.visible = false;
    newBld.visible = true;
    newBld.scale.y = 1;
    crane.visible = t < 35;
  }
}

// ─── UI ────────────────────────────────────────────────────────
const $sub = document.getElementById('subtitle-text');
const $detail = document.getElementById('subtitle-detail');
const $progress = document.getElementById('progress');
const $title = document.getElementById('title-card');
const $specs = document.getElementById('specs');

// ─── Animation ─────────────────────────────────────────────────
const clock = new THREE.Clock();
let finished = false;

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  elapsed += dt;

  if (elapsed > DURATION + 2 && !finished) {
    finished = true;
    window.__CINEMATIC_DONE__ = true;
  }

  setCamera(elapsed);
  updateTransition(elapsed);

  const sub = getSubtitle(elapsed);
  $sub.textContent = sub.text;
  $detail.textContent = sub.detail;
  $progress.style.width = `${Math.min(100, (elapsed / DURATION) * 100)}%`;

  $title.classList.toggle('show', elapsed < 4 || elapsed > DURATION - 3);
  $specs.classList.toggle('show', elapsed > 30 && elapsed < 68);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(() => {
  document.getElementById('loading').classList.add('hidden');
});
animate();

// Expose for recording script
window.__CINEMATIC__ = { duration: DURATION, renderer, scene, camera };
