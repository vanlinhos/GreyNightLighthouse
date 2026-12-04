import * as THREE from 'three';

export interface IslandLandmark {
  id: string;
  name: string;
  note: string;
  x: number;
  z: number;
  radius: number;
}

export const ISLAND_LANDMARKS: IslandLandmark[] = [
  {
    id: 'lm_fishing_village',
    name: 'Làng Chài Vịnh Cát',
    note: 'Những ngôi nhà gỗ mái ngói đỏ ấm áp bên bến cát, nơi đàn gà đang kiếm ăn.',
    x: -26,
    z: 28,
    radius: 12,
  },
  {
    id: 'lm_lagoon',
    name: 'Hồ Ngọc Bích & Nhà Thuyền',
    note: 'Hồ nước ngọt xanh biếc có cầu gỗ vòm, nhà thuyền ven hồ và đàn cá rực rỡ.',
    x: 24,
    z: 38,
    radius: 11,
  },
  {
    id: 'lm_windmill_farm',
    name: 'Thung Lũng Cối Xay Gió',
    note: 'Cối xay gió xoay đều giữa đồng cỏ, trang trại gỗ và đàn bò, đàn cừu thong dong.',
    x: 38,
    z: 74,
    radius: 14,
  },
  {
    id: 'lm_highland_village',
    name: 'Làng Rừng Thông Cao Nguyên',
    note: 'Xóm nhà gỗ mái đá ẩn mình giữa rừng thông bạt ngàn và ánh lửa trại bập bùng.',
    x: -42,
    z: 96,
    radius: 14,
  },
  {
    id: 'lm_watchtower',
    name: 'Chòi Canh Vách Đá Đông',
    note: 'Tháp canh gỗ cao vút nhìn ra cả bờ biển phía Đông và vùng rừng nhiệt đới.',
    x: 68,
    z: 112,
    radius: 12,
  },
  {
    id: 'lm_lighthouse',
    name: 'Hải Đăng Mũi Đá Đen & Nhà Gác Đèn',
    note: 'Ngọn hải đăng sừng sững cạnh ngôi nhà hai tầng của người giữ đèn trên mũi đá Tây Nam.',
    x: -58,
    z: 126,
    radius: 14,
  },
  {
    id: 'lm_ruins',
    name: 'Tàn Tích Đá Cổ Đỉnh Đồi',
    note: 'Cổng đá rêu phong, la bàn đồng khổng lồ và tinh thể ánh sáng lơ lửng giữa cao nguyên.',
    x: 6,
    z: 128,
    radius: 13,
  },
  {
    id: 'lm_south_shrine',
    name: 'Đình Cổ Đỉnh Nam Hải',
    note: 'Ngôi đình mái cong trên đỉnh núi phía Nam, nơi sói núi tuần tra và thu trọn cả hòn đảo.',
    x: 2,
    z: 174,
    radius: 13,
  },
];

// 5x Surface-Area Island (~210 x 210 units walkable land, north boat cove anchored at z ~ 2.2)
export const ISLAND_CENTER_X = 0;
export const ISLAND_CENTER_Z = 98;
export const ISLAND_RADIUS = 104;

// Building solid footprint circles (x, z, radius) so player & props never clip inside walls
const BUILDING_COLLIDERS: { x: number; z: number; r: number }[] = [
  // Làng Chài Vịnh Cát (-26, 28)
  { x: -31, z: 24, r: 3.6 },
  { x: -21, z: 22, r: 3.4 },
  { x: -30, z: 34, r: 3.5 },
  { x: -19, z: 33, r: 3.4 },
  // Nhà Thuyền Hồ Ngọc Bích
  { x: 35, z: 36, r: 3.4 },
  // Thung Lũng Cối Xay Gió (38, 74)
  { x: 38, z: 74, r: 4.2 }, // Windmill tower
  { x: 26, z: 68, r: 3.8 },
  { x: 48, z: 66, r: 3.6 },
  { x: 47, z: 83, r: 4.4 }, // Barn
  { x: 29, z: 84, r: 3.5 },
  // Làng Rừng Thông Cao Nguyên (-42, 96)
  { x: -49, z: 91, r: 3.6 },
  { x: -35, z: 89, r: 3.5 },
  { x: -50, z: 103, r: 3.6 },
  { x: -34, z: 104, r: 3.5 },
  // Chòi Canh Vách Đá Đông (68, 112)
  { x: 68, z: 112, r: 3.4 },
  { x: 60, z: 105, r: 3.4 },
  { x: 74, z: 121, r: 3.4 },
  // Hải Đăng & Nhà Gác Đèn (-58, 126)
  { x: -58, z: 126, r: 3.8 },
  { x: -49, z: 122, r: 3.8 },
  // Đình Cổ Đỉnh Nam Hải (2, 174)
  { x: 2, z: 174, r: 3.4 },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic heightfield for the massive 5x-expanded Chapter 2 island.
 * - Northern boat harbor cove sits gently around (0, 2.2) at y ~ 0.28 for the stranded boat.
 * - Spans lush fishing villages, two turquoise lagoons, windmill meadows, pine highlands,
 *   eastern lookout cliffs, lighthouse bluff, ancient hilltop ruins, and southern mountain peak.
 */
export function getIslandGroundHeight(x: number, z: number): number {
  const dx = x - ISLAND_CENTER_X;
  const dz = z - ISLAND_CENTER_Z;
  const angle = Math.atan2(dz, dx);

  // Natural multi-octave organic peninsula & bay coastline
  const coastWarp =
    Math.sin(angle * 3 + 0.5) * 9.5 +
    Math.cos(angle * 5 - 0.8) * 5.8 +
    Math.sin(angle * 2 - 1.1) * 7.2 +
    Math.cos(angle * 7 + 1.4) * 2.8;

  // Welcoming curved northern harbor cove around (0, -3)
  const coveCarve = Math.exp(-((x * x) / 360 + ((z + 6) * (z + 6)) / 140)) * 14.5;

  const dist = Math.hypot(dx * 0.94, dz * 1.0) + coveCarve;
  const effectiveR = ISLAND_RADIUS + coastWarp;

  const shoreMask = 1 - smoothstep(effectiveR - 22, effectiveR + 6, dist);
  if (shoreMask <= 0.001) return -2.6;

  // Gentle sandy beach rising into verdant terrain
  let h = -2.2 + shoreMask * 2.75;

  // Flatten northern boat-repair beach apron
  const beachFlatten = Math.exp(-((x * x) / 180 + ((z - 4.5) * (z - 4.5)) / 75));
  const inlandMask = smoothstep(0.22, 0.72, shoreMask) * (1 - beachFlatten * 0.94);

  // Rolling hills, valleys & mountain ridges across the 5x island
  const hills =
    (Math.sin(x * 0.042 + 0.4) * Math.cos(z * 0.038 - 0.3) * 2.4 +
      Math.sin((x + z) * 0.028) * 1.65 +
      Math.cos((x - z * 0.8) * 0.055) * 0.85 +
      2.1) *
    inlandMask;
  h += hills;

  // Flat village terraces for clean house foundations
  const fvFlat = Math.exp(-(((x + 26) * (x + 26)) / 240 + ((z - 28) * (z - 28)) / 220));
  h = THREE.MathUtils.lerp(h, 1.55, fvFlat * 0.82);

  const farmFlat = Math.exp(-(((x - 38) * (x - 38)) / 380 + ((z - 74) * (z - 74)) / 360));
  h = THREE.MathUtils.lerp(h, 2.85, farmFlat * 0.82);

  const highFlat = Math.exp(-(((x + 42) * (x + 42)) / 340 + ((z - 96) * (z - 96)) / 320));
  h = THREE.MathUtils.lerp(h, 3.65, highFlat * 0.82);

  // Ancient Hilltop Ruin Plateau (6, 128)
  const ruinDist = Math.hypot(x - 6, z - 128);
  h += (1 - smoothstep(7, 28, ruinDist)) * 3.6 * shoreMask;

  // Black Rock Lighthouse Bluff (-58, 126)
  const lhDist = Math.hypot(x + 58, z - 126);
  h += (1 - smoothstep(8, 26, lhDist)) * 4.4 * shoreMask;

  // Eastern Watchtower Cliff (68, 112)
  const watchDist = Math.hypot(x - 68, z - 112);
  h += (1 - smoothstep(7, 25, watchDist)) * 4.1 * shoreMask;

  // Southern Grand Mountain Peak (2, 174)
  const southDist = Math.hypot(x - 2, z - 174);
  h += (1 - smoothstep(7, 30, southDist)) * 5.6 * shoreMask;

  // Carve Emerald Lagoon #1 at (24, 38)
  const lag1Dist = Math.hypot((x - 24) * 0.82, (z - 38) * 1.0);
  h -= (1 - smoothstep(4.0, 12.5, lag1Dist)) * 2.75;

  // Carve Mirror Mountain Pond #2 at (-10, 152)
  const lag2Dist = Math.hypot((x + 10) * 0.9, (z - 152) * 0.95);
  h -= (1 - smoothstep(3.5, 11.5, lag2Dist)) * 3.1;

  // Keep boat repair zone clean & level around (0, 2.2)
  const boatZone = Math.exp(-((x * x) / 52 + ((z - 3.5) * (z - 3.5)) / 42));
  h = THREE.MathUtils.lerp(h, 0.28, boatZone * 0.88);

  return h;
}

export function isWalkableIslandPoint(x: number, z: number): boolean {
  // Arched wooden footbridge spanning Emerald Lagoon at x in [22.2..25.8], z in [29..47]
  if (Math.abs(x - 24) < 1.8 && z >= 29 && z <= 47) return true;
  // Wooden repair pier at north cove
  if (x >= -7.1 && x <= -4.5 && z >= -3.4 && z <= 4.4) return true;
  // Fishing Village mini-pier
  if (x >= -31.5 && x <= -28.5 && z >= 9.5 && z <= 17.5) return true;

  // Respect 3D house wall footprints so player walks neatly around buildings
  for (let i = 0; i < BUILDING_COLLIDERS.length; i++) {
    const b = BUILDING_COLLIDERS[i];
    if (Math.hypot(x - b.x, z - b.z) < b.r) return false;
  }

  const h = getIslandGroundHeight(x, z);
  return h >= 0.08;
}

export function getWalkableSurfaceY(x: number, z: number): number {
  if (x >= -7.1 && x <= -4.5 && z >= -3.4 && z <= 4.4) return 0.52;
  if (x >= -31.5 && x <= -28.5 && z >= 9.5 && z <= 17.5) return 0.58;
  if (Math.abs(x - 24) < 1.8 && z >= 29 && z <= 47) {
    const bridgeArch = Math.cos(((z - 38) / 9) * (Math.PI / 2)) * 0.55;
    return Math.max(getIslandGroundHeight(x, z), 0.72 + bridgeArch);
  }
  return Math.max(0.08, getIslandGroundHeight(x, z));
}

/* ==================== DETERMINISTIC RNG & TEXTURES ==================== */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createTerrainDetailTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 0, 256, 256);
  const rand = makeRng(701);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(40,45,35,0.11)';
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(38, 38);
  tex.anisotropy = maxAniso;
  return tex;
}

/* ==================== 3D HOUSE & ARCHITECTURE BUILDERS ==================== */

interface HousePalette {
  plasterMat: THREE.Material;
  timberMat: THREE.Material;
  roofRedMat: THREE.Material;
  roofSlateMat: THREE.Material;
  roofThatchMat: THREE.Material;
  stoneMat: THREE.Material;
  windowGlowMat: THREE.Material;
  doorMat: THREE.Material;
  woodDeckMat: THREE.Material;
}

function buildCottage3D(
  pal: HousePalette,
  opts: {
    width?: number;
    depth?: number;
    height?: number;
    roofStyle?: 'red' | 'slate' | 'thatch';
    twoStory?: boolean;
    hasPorch?: boolean;
    hasChimney?: boolean;
    castShadow: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  const w = opts.width ?? 4.2;
  const d = opts.depth ?? 3.6;
  const h = opts.height ?? (opts.twoStory ? 4.4 : 2.6);
  const roofMat =
    opts.roofStyle === 'slate'
      ? pal.roofSlateMat
      : opts.roofStyle === 'thatch'
      ? pal.roofThatchMat
      : pal.roofRedMat;

  // Stone foundation plinth (extends downward so house never floats on sloped hills!)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 1.4, d + 0.35), pal.stoneMat);
  plinth.position.y = -0.3;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main house wall body
  const wallMat = opts.roofStyle === 'slate' ? pal.doorMat : pal.plasterMat;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.4 + h / 2;
  body.castShadow = opts.castShadow;
  body.receiveShadow = true;
  g.add(body);

  // Corner timber framing posts
  const postGeo = new THREE.BoxGeometry(0.22, h + 0.08, 0.22);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const post = new THREE.Mesh(postGeo, pal.timberMat);
      post.position.set(sx * (w / 2 - 0.04), 0.4 + h / 2, sz * (d / 2 - 0.04));
      g.add(post);
    });
  });

  // Mid-beam for two-story cottage
  if (opts.twoStory) {
    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.18, d + 0.14), pal.timberMat);
    midBeam.position.y = 0.4 + h * 0.52;
    g.add(midBeam);
  }

  // Pitched 4-sided hip roof using scaled ConeGeometry
  const roofH = 1.85;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.82, roofH, 4),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.y = 0.4 + h + roofH / 2 - 0.06;
  roof.castShadow = opts.castShadow;
  g.add(roof);

  // Front wooden door + step
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.75, 0.12), pal.doorMat);
  door.position.set(0, 1.28, d / 2 + 0.04);
  g.add(door);

  // Glowing warm windows on front, sides & second floor
  const winGeo = new THREE.BoxGeometry(0.76, 0.78, 0.12);
  const frameGeo = new THREE.BoxGeometry(0.9, 0.92, 0.09);
  const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    wg.add(new THREE.Mesh(frameGeo, pal.timberMat));
    const pane = new THREE.Mesh(winGeo, pal.windowGlowMat);
    pane.position.z = 0.03;
    wg.add(pane);
    g.add(wg);
  };

  addWindow(-w * 0.29, 1.68, d / 2 + 0.03, 0);
  addWindow(w * 0.29, 1.68, d / 2 + 0.03, 0);
  addWindow(w / 2 + 0.03, 1.68, 0, Math.PI / 2);
  addWindow(-w / 2 - 0.03, 1.68, 0, -Math.PI / 2);
  if (opts.twoStory) {
    addWindow(-w * 0.26, 3.55, d / 2 + 0.03, 0);
    addWindow(w * 0.26, 3.55, d / 2 + 0.03, 0);
  }

  // Optional wooden front porch + overhang
  if (opts.hasPorch) {
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.22, 1.25), pal.woodDeckMat);
    porchDeck.position.set(0, 0.42, d / 2 + 0.62);
    g.add(porchDeck);
    [-1, 1].forEach((sx) => {
      const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.1, 7), pal.timberMat);
      pPost.position.set(sx * (w * 0.34), 1.48, d / 2 + 1.12);
      g.add(pPost);
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.14, 1.4), roofMat);
    awning.position.set(0, 2.55, d / 2 + 0.65);
    awning.rotation.x = 0.24;
    g.add(awning);
  }

  // Stone chimney
  if (opts.hasChimney !== false) {
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.2, 0.68), pal.stoneMat);
    chimney.position.set(w * 0.28, 0.4 + h + 0.95, -d * 0.2);
    g.add(chimney);
  }

  return g;
}

function buildWindmill3D(
  pal: HousePalette,
  castShadow: boolean
): { group: THREE.Group; bladesPivot: THREE.Group } {
  const g = new THREE.Group();

  // Tall tapered stone & timber windmill tower
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.3, 3.4, 12), pal.stoneMat);
  base.position.y = 1.2;
  base.castShadow = castShadow;
  g.add(base);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.6, 7.2, 12), pal.plasterMat);
  upper.position.y = 6.4;
  upper.castShadow = castShadow;
  g.add(upper);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.25, 2.6, 12), pal.roofRedMat);
  cap.position.y = 11.2;
  g.add(cap);

  // Door & glowing circular windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.3), pal.doorMat);
  door.position.set(0, 1.2, 3.0);
  g.add(door);
  [4.8, 7.6].forEach((wy) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 0.25), pal.windowGlowMat);
    win.position.set(0, wy, 2.35 - (wy - 4.8) * 0.11);
    g.add(win);
  });

  // Spinning 4-sail windmill rotor
  const bladesPivot = new THREE.Group();
  bladesPivot.position.set(0, 9.2, 2.15);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.8, 10), pal.timberMat);
  hub.rotation.x = Math.PI / 2;
  bladesPivot.add(hub);

  const sailClothMat = new THREE.MeshStandardMaterial({
    color: 0xf4ead3,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < 4; i++) {
    const armGroup = new THREE.Group();
    armGroup.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.4, 0.14), pal.timberMat);
    spar.position.y = 2.7;
    armGroup.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.1, 0.05), sailClothMat);
    sail.position.set(0.62, 3.1, 0.04);
    sail.rotation.y = 0.18;
    armGroup.add(sail);
    bladesPivot.add(armGroup);
  }
  g.add(bladesPivot);

  return { group: g, bladesPivot };
}

function buildWatchtower3D(pal: HousePalette, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 4.2), pal.stoneMat);
  plinth.position.y = -0.25;
  g.add(plinth);

  // 4 tall corner support stilts
  [-1.35, 1.35].forEach((sx) => {
    [-1.35, 1.35].forEach((sz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.2, 8), pal.timberMat);
      leg.position.set(sx, 4.6, sz);
      leg.castShadow = castShadow;
      g.add(leg);
    });
  });

  // Cross braces
  [2.5, 5.5].forEach((by) => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 0.18), pal.timberMat);
    b1.position.set(0, by, 1.35);
    g.add(b1);
    const b2 = b1.clone();
    b2.position.z = -1.35;
    g.add(b2);
  });

  // Lookout deck + railing + cabin roof
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 4.2), pal.woodDeckMat);
  deck.position.y = 8.4;
  g.add(deck);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.8), pal.doorMat);
  cab.position.y = 9.6;
  g.add(cab);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.9, 2.92), pal.windowGlowMat);
  lantern.position.y = 9.8;
  g.add(lantern);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.1, 4), pal.roofRedMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 11.75;
  g.add(roof);
  return g;
}

function buildShrinePavilion3D(pal: HousePalette, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 1.4, 8), pal.stoneMat);
  base.position.y = 0.2;
  base.receiveShadow = true;
  g.add(base);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x8e2c24, roughness: 0.58 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8), pillarMat);
    p.position.set(Math.cos(a) * 2.9, 2.6, Math.sin(a) * 2.9);
    p.castShadow = castShadow;
    g.add(p);
  }
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.7, 6), pal.roofSlateMat);
  lowerRoof.position.y = 4.9;
  g.add(lowerRoof);
  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.6, 6), pal.roofSlateMat);
  upperRoof.position.y = 6.25;
  g.add(upperRoof);

  const shrineOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xffa834,
      emissiveIntensity: 1.8,
    })
  );
  shrineOrb.position.y = 2.05;
  g.add(shrineOrb);
  return g;
}

/* ==================== 11 ANIMATED WILDLIFE SPECIES ==================== */

type AnimalKind =
  | 'deer'
  | 'fox'
  | 'rabbit'
  | 'cow'
  | 'sheep'
  | 'chicken'
  | 'boar'
  | 'wolf'
  | 'crab'
  | 'turtle';

interface RoamingAnimal {
  kind: AnimalKind;
  group: THREE.Group;
  legs: THREE.Object3D[];
  tail?: THREE.Object3D;
  head?: THREE.Object3D;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  speed: number;
  pauseTimer: number;
  phase: number;
}

interface SoaringBird {
  kind: 'seagull' | 'parrot';
  group: THREE.Group;
  leftWing: THREE.Object3D;
  rightWing: THREE.Object3D;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  altitude: number;
  angularSpeed: number;
  phase: number;
}

interface LagoonFish {
  group: THREE.Group;
  tail: THREE.Object3D;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
  depth: number;
}

export interface IslandWorldHandle {
  group: THREE.Group;
  update: (delta: number, elapsed: number) => void;
  dispose: () => void;
}

function buildDeerMesh(
  bodyMat: THREE.Material,
  bellyMat: THREE.Material,
  antlerMat: THREE.Material,
  darkMat: THREE.Material,
  hasAntlers: boolean,
  castShadow: boolean
) {
  const group = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.62, 5, 8), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.78, 0);
  torso.castShadow = castShadow;
  group.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 6), bellyMat);
  belly.scale.set(0.95, 0.75, 1.5);
  belly.position.set(0, 0.69, 0.02);
  group.add(belly);

  const spotGeo = new THREE.SphereGeometry(0.04, 5, 5);
  [
    [-0.14, 0.94, -0.14],
    [0.14, 0.94, -0.05],
    [-0.13, 0.93, 0.14],
    [0.12, 0.92, 0.2],
  ].forEach(([sx, sy, sz]) => {
    const sp = new THREE.Mesh(spotGeo, bellyMat);
    sp.scale.set(1, 0.4, 1);
    sp.position.set(sx, sy, sz);
    group.add(sp);
  });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.92, 0.34);
  group.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.42, 7), bodyMat);
  neck.position.set(0, 0.18, 0.06);
  neck.rotation.x = 0.28;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.17, 0.3), bodyMat);
  head.position.set(0, 0.38, 0.18);
  headPivot.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), darkMat);
  nose.position.set(0, 0.36, 0.33);
  headPivot.add(nose);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 5), bodyMat);
    ear.position.set(s * 0.11, 0.48, 0.08);
    ear.rotation.z = -s * 0.55;
    headPivot.add(ear);
    if (hasAntlers) {
      const antMain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.34, 5), antlerMat);
      antMain.position.set(s * 0.09, 0.6, 0.1);
      antMain.rotation.z = -s * 0.36;
      antMain.rotation.x = -0.2;
      headPivot.add(antMain);
      const antFork = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.18, 5), antlerMat);
      antFork.position.set(s * 0.15, 0.67, 0.14);
      antFork.rotation.z = -s * 0.8;
      headPivot.add(antFork);
    }
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 5), bellyMat);
  tail.position.set(0, 0.85, -0.46);
  tail.rotation.x = -0.8;
  group.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.045, 0.032, 0.64, 6);
  [
    [-0.13, 0.25],
    [0.13, 0.25],
    [-0.13, -0.25],
    [0.13, -0.25],
  ].forEach(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.64, lz);
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.y = -0.32;
    pivot.add(leg);
    group.add(pivot);
    legs.push(pivot);
  });

  return { group, legs, head: headPivot, tail };
}

function buildFoxMesh(
  furMat: THREE.Material,
  whiteMat: THREE.Material,
  darkMat: THREE.Material,
  castShadow: boolean
) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 5, 8), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.42, 0);
  body.castShadow = castShadow;
  group.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), whiteMat);
  chest.position.set(0, 0.39, 0.2);
  group.add(chest);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.49, 0.28);
  group.add(headPivot);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), furMat);
  skull.scale.set(0.95, 0.88, 1.15);
  skull.position.set(0, 0.05, 0.06);
  headPivot.add(skull);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), furMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.02, 0.22);
  headPivot.add(snout);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 5, 5), darkMat);
  noseTip.position.set(0, 0.02, 0.33);
  headPivot.add(noseTip);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 5), furMat);
    ear.position.set(s * 0.085, 0.19, 0.02);
    ear.rotation.z = -s * 0.15;
    headPivot.add(ear);
  });

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.44, -0.28);
  const tailBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 5, 7), furMat);
  tailBody.rotation.x = Math.PI / 2 + 0.32;
  tailBody.position.set(0, 0.05, -0.2);
  tailPivot.add(tailBody);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.082, 6, 6), whiteMat);
  tailTip.position.set(0, 0.12, -0.39);
  tailPivot.add(tailTip);
  group.add(tailPivot);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.036, 0.026, 0.34, 5);
  [
    [-0.1, 0.18],
    [0.1, 0.18],
    [-0.1, -0.18],
    [0.1, -0.18],
  ].forEach(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.34, lz);
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.y = -0.17;
    pivot.add(leg);
    group.add(pivot);
    legs.push(pivot);
  });
  return { group, legs, head: headPivot, tail: tailPivot };
}

function buildRabbitMesh(furMat: THREE.Material, tailMat: THREE.Material, pinkMat: THREE.Material) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 7), furMat);
  body.scale.set(0.95, 0.85, 1.25);
  body.position.set(0, 0.18, 0);
  group.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.27, 0.18);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), furMat);
  headPivot.add(head);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 5, 5), pinkMat);
  nose.position.set(0, -0.01, 0.11);
  headPivot.add(nose);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.18, 4, 5), furMat);
    ear.position.set(s * 0.055, 0.16, -0.02);
    ear.rotation.z = -s * 0.14;
    headPivot.add(ear);
  });
  group.add(headPivot);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), tailMat);
  tail.position.set(0, 0.19, -0.2);
  group.add(tail);

  const legs: THREE.Object3D[] = [];
  const footGeo = new THREE.BoxGeometry(0.065, 0.06, 0.12);
  [
    [-0.08, 0.1],
    [0.08, 0.1],
    [-0.09, -0.11],
    [0.09, -0.11],
  ].forEach(([lx, lz]) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.05, lz);
    p.add(new THREE.Mesh(footGeo, furMat));
    group.add(p);
    legs.push(p);
  });
  return { group, legs, head: headPivot, tail };
}

function buildCowMesh(
  whiteMat: THREE.Material,
  patchMat: THREE.Material,
  pinkMat: THREE.Material,
  hornMat: THREE.Material,
  castShadow: boolean
) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.68, 1.38), whiteMat);
  body.position.set(0, 0.94, 0);
  body.castShadow = castShadow;
  group.add(body);

  // Iconic cow spots
  [
    [-0.38, 1.02, 0.2, 0.06, 0.34, 0.42],
    [0.38, 0.92, -0.25, 0.06, 0.38, 0.48],
    [0, 1.29, -0.1, 0.42, 0.05, 0.45],
  ].forEach(([x, y, z, sx, sy, sz]) => {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), patchMat);
    patch.position.set(x, y, z);
    group.add(patch);
  });

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.06, 0.72);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.48), whiteMat);
  head.position.set(0, 0.02, 0.16);
  headPivot.add(head);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.18), pinkMat);
  muzzle.position.set(0, -0.08, 0.44);
  headPivot.add(muzzle);
  [-1, 1].forEach((s) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 5), hornMat);
    horn.position.set(s * 0.22, 0.25, 0.12);
    horn.rotation.z = -s * 0.45;
    headPivot.add(horn);
  });
  group.add(headPivot);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.56, 5), patchMat);
  tail.position.set(0, 0.85, -0.74);
  tail.rotation.x = 0.28;
  group.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.BoxGeometry(0.16, 0.66, 0.16);
  [
    [-0.24, 0.48],
    [0.24, 0.48],
    [-0.24, -0.48],
    [0.24, -0.48],
  ].forEach(([lx, lz]) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.64, lz);
    const l = new THREE.Mesh(legGeo, whiteMat);
    l.position.y = -0.32;
    p.add(l);
    group.add(p);
    legs.push(p);
  });
  return { group, legs, head: headPivot, tail };
}

function buildSheepMesh(woolMat: THREE.Material, darkMat: THREE.Material, castShadow: boolean) {
  const group = new THREE.Group();
  const wool = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 1), woolMat);
  wool.scale.set(0.92, 0.88, 1.24);
  wool.position.set(0, 0.64, 0);
  wool.castShadow = castShadow;
  group.add(wool);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, 0.48);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), darkMat);
  head.scale.set(0.85, 0.9, 1.25);
  head.position.set(0, 0, 0.08);
  headPivot.add(head);
  const crownWool = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), woolMat);
  crownWool.position.set(0, 0.14, 0.02);
  headPivot.add(crownWool);
  group.add(headPivot);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.42, 6);
  [
    [-0.18, 0.26],
    [0.18, 0.26],
    [-0.18, -0.26],
    [0.18, -0.26],
  ].forEach(([lx, lz]) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.42, lz);
    const l = new THREE.Mesh(legGeo, darkMat);
    l.position.y = -0.21;
    p.add(l);
    group.add(p);
    legs.push(p);
  });
  return { group, legs, head: headPivot };
}

function buildChickenMesh(
  featherMat: THREE.Material,
  combMat: THREE.Material,
  beakMat: THREE.Material
) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 7), featherMat);
  body.scale.set(0.88, 0.92, 1.22);
  body.position.set(0, 0.26, 0);
  group.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.38, 0.15);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), featherMat);
  headPivot.add(head);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.09), combMat);
  comb.position.set(0, 0.1, 0.01);
  headPivot.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.01, 0.11);
  headPivot.add(beak);
  group.add(headPivot);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 5), featherMat);
  tail.position.set(0, 0.34, -0.2);
  tail.rotation.x = -0.6;
  group.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.16, 5);
  [-0.06, 0.06].forEach((lx) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.16, 0);
    const l = new THREE.Mesh(legGeo, beakMat);
    l.position.y = -0.08;
    p.add(l);
    group.add(p);
    legs.push(p);
  });
  return { group, legs, head: headPivot, tail };
}

function buildBoarMesh(
  coatMat: THREE.Material,
  tuskMat: THREE.Material,
  darkMat: THREE.Material,
  castShadow: boolean
) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.56, 5, 8), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.52, 0);
  body.castShadow = castShadow;
  group.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0.44);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.36), coatMat);
  head.position.set(0, 0, 0.12);
  headPivot.add(head);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 7), darkMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.34);
  headPivot.add(snout);
  [-1, 1].forEach((s) => {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 5), tuskMat);
    tusk.position.set(s * 0.12, -0.03, 0.36);
    tusk.rotation.z = -s * 0.45;
    tusk.rotation.x = 0.4;
    headPivot.add(tusk);
  });
  group.add(headPivot);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.06, 0.045, 0.38, 6);
  [
    [-0.17, 0.28],
    [0.17, 0.28],
    [-0.17, -0.28],
    [0.17, -0.28],
  ].forEach(([lx, lz]) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.38, lz);
    const l = new THREE.Mesh(legGeo, darkMat);
    l.position.y = -0.19;
    p.add(l);
    group.add(p);
    legs.push(p);
  });
  return { group, legs, head: headPivot };
}

function buildWolfMesh(
  furMat: THREE.Material,
  bellyMat: THREE.Material,
  darkMat: THREE.Material,
  castShadow: boolean
) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.58, 5, 8), furMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.58, 0);
  body.castShadow = castShadow;
  group.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 6), bellyMat);
  chest.position.set(0, 0.55, 0.26);
  group.add(chest);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.68, 0.38);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.21, 0.28), furMat);
  skull.position.set(0, 0.04, 0.1);
  headPivot.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.22), bellyMat);
  snout.position.set(0, 0.0, 0.28);
  headPivot.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), darkMat);
  nose.position.set(0, 0.02, 0.4);
  headPivot.add(nose);
  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 5), furMat);
    ear.position.set(s * 0.09, 0.2, 0.04);
    headPivot.add(ear);
  });
  group.add(headPivot);

  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.38, 4, 6), furMat);
  tail.rotation.x = Math.PI / 2 + 0.5;
  tail.position.set(0, 0.52, -0.5);
  group.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.045, 0.032, 0.48, 6);
  [
    [-0.12, 0.25],
    [0.12, 0.25],
    [-0.12, -0.25],
    [0.12, -0.25],
  ].forEach(([lx, lz]) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.48, lz);
    const l = new THREE.Mesh(legGeo, furMat);
    l.position.y = -0.24;
    p.add(l);
    group.add(p);
    legs.push(p);
  });
  return { group, legs, head: headPivot, tail };
}

function buildCrabMesh(shellMat: THREE.Material, clawMat: THREE.Material) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), shellMat);
  shell.scale.set(1.25, 0.48, 0.92);
  shell.position.y = 0.13;
  group.add(shell);
  [-1, 1].forEach((s) => {
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), clawMat);
    claw.scale.set(1.3, 0.7, 0.9);
    claw.position.set(s * 0.22, 0.14, 0.17);
    group.add(claw);
  });
  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.015, 0.012, 0.18, 5);
  [-1, 1].forEach((side) => {
    [-0.08, 0, 0.08].forEach((oz) => {
      const lp = new THREE.Group();
      lp.position.set(side * 0.18, 0.1, oz);
      const leg = new THREE.Mesh(legGeo, shellMat);
      leg.rotation.z = side * 0.85;
      leg.position.set(side * 0.07, -0.05, 0);
      lp.add(leg);
      group.add(lp);
      legs.push(lp);
    });
  });
  return { group, legs };
}

function buildTurtleMesh(shellMat: THREE.Material, skinMat: THREE.Material, castShadow: boolean) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 7), shellMat);
  shell.scale.set(0.95, 0.45, 1.2);
  shell.position.y = 0.16;
  shell.castShadow = castShadow;
  group.add(shell);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), skinMat);
  head.scale.set(0.85, 0.85, 1.2);
  head.position.set(0, 0.16, 0.42);
  group.add(head);

  const legs: THREE.Object3D[] = [];
  const flipGeo = new THREE.BoxGeometry(0.24, 0.05, 0.14);
  [
    [-0.28, 0.2],
    [0.28, 0.2],
    [-0.24, -0.22],
    [0.24, -0.22],
  ].forEach(([lx, lz]) => {
    const p = new THREE.Group();
    p.position.set(lx, 0.09, lz);
    p.add(new THREE.Mesh(flipGeo, skinMat));
    group.add(p);
    legs.push(p);
  });
  return { group, legs };
}

function buildBirdMesh(bodyMat: THREE.Material, wingTipMat: THREE.Material, beakMat: THREE.Material) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 5, 6), bodyMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.12, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0, 0.24);
  group.add(beak);

  const makeWing = (side: number) => {
    const pivot = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.18), bodyMat);
    inner.position.set(side * 0.23, 0, 0);
    pivot.add(inner);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.13), wingTipMat);
    tip.position.set(side * 0.56, 0, -0.02);
    pivot.add(tip);
    group.add(pivot);
    return pivot;
  };
  return { group, leftWing: makeWing(-1), rightWing: makeWing(1) };
}

/* ==================== MAIN 5X EXPANDED ISLAND WORLD BUILDER ==================== */

export function buildExpandedChapter2Island(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  maxAniso: number,
  oakDeckTex: THREE.CanvasTexture
): IslandWorldHandle {
  const root = new THREE.Group();
  scene.add(root);

  const rand = makeRng(202605);
  const ownedTextures: THREE.Texture[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  const detailTex = createTerrainDetailTex(maxAniso);
  ownedTextures.push(detailTex);

  /* ---------- 1. MASSIVE 5X VERTEX-COLORED ISLAND TERRAIN (256 x 256) ---------- */
  const terrainGeo = new THREE.PlaneGeometry(256, 256, 118, 118);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cWetSand = new THREE.Color(0x9a825a);
  const cSand = new THREE.Color(0xd7ba88);
  const cGrassLow = new THREE.Color(0x528246);
  const cGrassHigh = new THREE.Color(0x386437);
  const cRock = new THREE.Color(0x616970);
  const cPeak = new THREE.Color(0x7c848a);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i) + ISLAND_CENTER_Z;
    posAttr.setZ(i, vz);
    const vy = getIslandGroundHeight(vx, vz);
    posAttr.setY(i, vy);

    if (vy < 0.25) {
      cTmp.copy(cWetSand);
    } else if (vy < 1.05) {
      cTmp.copy(cWetSand).lerp(cSand, smoothstep(0.25, 0.85, vy));
    } else if (vy < 1.85) {
      cTmp.copy(cSand).lerp(cGrassLow, smoothstep(1.05, 1.85, vy));
    } else if (vy < 5.2) {
      cTmp.copy(cGrassLow).lerp(cGrassHigh, smoothstep(1.85, 5.2, vy));
    } else if (vy < 8.4) {
      cTmp.copy(cGrassHigh).lerp(cRock, smoothstep(5.2, 8.4, vy));
    } else {
      cTmp.copy(cRock).lerp(cPeak, smoothstep(8.4, 11.5, vy));
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: detailTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  /* ---------- 2. TWO FRESHWATER LAGOONS, ARCHED BRIDGE & PIERS ---------- */
  const lagoonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2496ab,
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.86,
    })
  );
  const lagoon1 = new THREE.Mesh(new THREE.CircleGeometry(11.8, 32), lagoonMat);
  lagoon1.rotation.x = -Math.PI / 2;
  lagoon1.position.set(24, 0.48, 38);
  root.add(lagoon1);

  const lagoon2 = new THREE.Mesh(new THREE.CircleGeometry(10.8, 32), lagoonMat);
  lagoon2.rotation.x = -Math.PI / 2;
  lagoon2.position.set(-10, 1.95, 152);
  root.add(lagoon2);

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ map: oakDeckTex, roughness: 0.72, metalness: 0.04 })
  );
  const postWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4f3622, roughness: 0.84 })
  );

  // Arched wooden footbridge crossing Emerald Lagoon (x=24, z=29..47)
  const bridgeGroup = new THREE.Group();
  for (let bz = 29.5; bz <= 46.5; bz += 1.0) {
    const arch = Math.cos(((bz - 38) / 9) * (Math.PI / 2)) * 0.55;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.88), woodMat);
    plank.position.set(24, 0.66 + arch, bz);
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
  }
  for (let bz = 30; bz <= 46; bz += 4.0) {
    const arch = Math.cos(((bz - 38) / 9) * (Math.PI / 2)) * 0.55;
    [-1.35, 1.35].forEach((ox) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.4, 7), postWoodMat);
      post.position.set(24 + ox, 0.52 + arch, bz);
      bridgeGroup.add(post);
    });
  }
  root.add(bridgeGroup);

  // North Cove Boat Repair Pier
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 7.6), woodMat);
  pierDeck.position.set(-5.8, 0.42, 0.5);
  pierDeck.receiveShadow = true;
  root.add(pierDeck);
  for (let pz = -2.8; pz <= 3.6; pz += 2.1) {
    [-1.05, 1.05].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.4, 7), postWoodMat);
      post.position.set(-5.8 + px, 0.0, 0.5 + pz);
      root.add(post);
    });
  }

  // Fishing Village Wooden Dock (-30, 13.5)
  const villageDock = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 8.2), woodMat);
  villageDock.position.set(-30, 0.48, 13.5);
  root.add(villageDock);
  for (let pz = 10; pz <= 17; pz += 2.3) {
    [-1.1, 1.1].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 6), postWoodMat);
      post.position.set(-30 + px, 0.0, pz);
      root.add(post);
    });
  }

  /* ---------- 3. SCULPTED 3D HOUSES, VILLAGES, WINDMILL, WATCHTOWER & LANDMARKS ---------- */
  const housePal: HousePalette = {
    plasterMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.85 })),
    timberMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x4c331f, roughness: 0.84 })),
    roofRedMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x9c3c2b, roughness: 0.72 })),
    roofSlateMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x334154, roughness: 0.68 })),
    roofThatchMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xb8964c, roughness: 0.88 })),
    stoneMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x626a73, roughness: 0.9 })),
    windowGlowMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0xffa630,
        emissiveIntensity: 1.35,
        roughness: 0.25,
      })
    ),
    doorMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.82 })),
    woodDeckMat: woodMat,
  };

  const placeHouse = (
    x: number,
    z: number,
    rotY: number,
    opts: Parameters<typeof buildCottage3D>[1]
  ) => {
    const h = buildCottage3D(housePal, opts);
    h.position.set(x, getIslandGroundHeight(x, z), z);
    h.rotation.y = rotY;
    root.add(h);
  };

  // A. Làng Chài Vịnh Cát (4 Coastal Cottages + Barrels)
  placeHouse(-31, 24, 0.4, { width: 4.4, depth: 3.6, roofStyle: 'red', hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(-21, 22, -0.5, { width: 3.8, depth: 3.4, roofStyle: 'thatch', hasPorch: false, castShadow: !isSoftwareGl });
  placeHouse(-30, 34, 1.1, { width: 4.6, depth: 3.8, roofStyle: 'red', twoStory: true, hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(-19, 33, -1.2, { width: 4.0, depth: 3.5, roofStyle: 'thatch', hasPorch: true, castShadow: !isSoftwareGl });

  // B. Nhà Thuyền Hồ Ngọc Bích (Lakeside Boathouse)
  placeHouse(35, 36, -Math.PI / 2, { width: 4.2, depth: 3.6, roofStyle: 'slate', hasPorch: true, castShadow: !isSoftwareGl });

  // C. Thung Lũng Cối Xay Gió (Spinning Windmill + 3 Farmhouses + Wooden Barn + Hay Bales)
  const wm = buildWindmill3D(housePal, !isSoftwareGl);
  wm.group.position.set(38, getIslandGroundHeight(38, 74), 74);
  wm.group.rotation.y = -0.35;
  root.add(wm.group);

  placeHouse(26, 68, 0.55, { width: 4.8, depth: 3.8, roofStyle: 'red', twoStory: true, hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(48, 66, -0.7, { width: 4.2, depth: 3.5, roofStyle: 'thatch', hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(47, 83, -2.1, { width: 6.2, depth: 4.4, height: 3.4, roofStyle: 'red', hasChimney: false, castShadow: !isSoftwareGl }); // Barn
  placeHouse(29, 84, 2.3, { width: 4.1, depth: 3.4, roofStyle: 'thatch', hasPorch: false, castShadow: !isSoftwareGl });

  // Golden hay bales near the barn
  const hayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4ae4e, roughness: 0.9 }));
  [
    [42, 85],
    [43.4, 86.2],
    [41.5, 87.1],
    [52, 79],
    [53.2, 80.5],
  ].forEach(([hx, hz]) => {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 10), hayMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.set(hx, getIslandGroundHeight(hx, hz) + 0.5, hz);
    root.add(bale);
  });

  // D. Làng Rừng Thông Cao Nguyên (4 Alpine Timber Log Cabins + Central Campfire)
  placeHouse(-49, 91, 0.65, { width: 4.5, depth: 3.8, roofStyle: 'slate', hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(-35, 89, -0.75, { width: 4.2, depth: 3.6, roofStyle: 'slate', twoStory: true, hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(-50, 103, 1.9, { width: 4.4, depth: 3.7, roofStyle: 'slate', hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(-34, 104, -2.2, { width: 4.1, depth: 3.5, roofStyle: 'slate', hasPorch: false, castShadow: !isSoftwareGl });

  // Central Highland Village Crackling Campfire (-42, 96)
  const campGroup = new THREE.Group();
  campGroup.position.set(-42, getIslandGroundHeight(-42, 96), 96);
  root.add(campGroup);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), housePal.stoneMat);
    st.position.set(Math.cos(a) * 0.9, 0.16, Math.sin(a) * 0.9);
    campGroup.add(st);
  }
  const fireCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.48, 1.15, 7),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd27a,
        emissive: 0xff7b24,
        emissiveIntensity: 2.3,
        roughness: 0.25,
      })
    )
  );
  fireCore.position.y = 0.56;
  campGroup.add(fireCore);
  const campLight = new THREE.PointLight(0xff9b3d, 4.2, 18, 1.7);
  campLight.position.set(0, 1.4, 0);
  campGroup.add(campLight);

  // E. Chòi Canh Vách Đá Đông (Watchtower + 2 Ranger Lodges)
  const watchtower = buildWatchtower3D(housePal, !isSoftwareGl);
  watchtower.position.set(68, getIslandGroundHeight(68, 112), 112);
  root.add(watchtower);
  placeHouse(60, 105, 0.5, { width: 3.9, depth: 3.3, roofStyle: 'red', hasPorch: true, castShadow: !isSoftwareGl });
  placeHouse(74, 121, -2.4, { width: 4.0, depth: 3.4, roofStyle: 'slate', hasPorch: false, castShadow: !isSoftwareGl });

  // F. Hải Đăng Mũi Đá Đen (-58, 126) + Nhà Người Gác Đèn (-49, 122)
  const lhY = getIslandGroundHeight(-58, 126);
  const lhGroup = new THREE.Group();
  lhGroup.position.set(-58, lhY - 0.15, 126);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.6, 1.8, 16), housePal.stoneMat);
  lhBase.position.y = 0.7;
  lhGroup.add(lhBase);
  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 2.5, 18.0, 16),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe2dacb, roughness: 0.72 }))
  );
  lhTower.position.y = 10.2;
  lhTower.castShadow = !isSoftwareGl;
  lhGroup.add(lhTower);
  const lhStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(1.68, 2.0, 3.8, 16),
    housePal.roofRedMat
  );
  lhStripe.position.y = 11.2;
  lhGroup.add(lhStripe);
  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 1.8, 14),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffefc2,
        emissive: 0x4ae8ca,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      })
    )
  );
  lhLantern.position.y = 19.8;
  lhGroup.add(lhLantern);
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.5, 16), housePal.roofSlateMat);
  lhCap.position.y = 21.8;
  lhGroup.add(lhCap);
  root.add(lhGroup);

  placeHouse(-49, 122, -0.3, { width: 4.8, depth: 4.0, roofStyle: 'red', twoStory: true, hasPorch: true, castShadow: !isSoftwareGl });

  // G. Tàn Tích Đá Cổ Đỉnh Đồi (6, 128)
  const ruinGroup = new THREE.Group();
  ruinGroup.position.set(6, getIslandGroundHeight(6, 128), 128);
  root.add(ruinGroup);
  const mossStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x67746a, roughness: 0.88 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdca94b, roughness: 0.3, metalness: 0.82 }));
  const ruinDais = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 0.55, 16), mossStoneMat);
  ruinDais.position.y = 0.22;
  ruinGroup.add(ruinDais);
  [-2.8, 2.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.8, 0.9), mossStoneMat);
    pillar.position.set(px, 2.6, -1.6);
    ruinGroup.add(pillar);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.78, 1.15), mossStoneMat);
  lintel.position.set(0, 5.2, -1.6);
  ruinGroup.add(lintel);
  const compassRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 10, 24), brassMat);
  compassRing.rotation.x = Math.PI / 2;
  compassRing.position.set(0, 0.56, 0.5);
  ruinGroup.add(compassRing);
  const ruinCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6fff6,
        emissive: 0x4ae8ca,
        emissiveIntensity: 1.7,
        roughness: 0.2,
      })
    )
  );
  ruinCrystal.position.set(0, 1.9, 0.5);
  ruinGroup.add(ruinCrystal);

  // H. Đình Cổ Đỉnh Nam Hải (2, 174)
  const shrine = buildShrinePavilion3D(housePal, !isSoftwareGl);
  shrine.position.set(2, getIslandGroundHeight(2, 174), 174);
  root.add(shrine);

  /* ---------- 4. MASSIVE BATCHED FLORA (450+ TREES, 340 BUSHES/FLOWERS, 110 ROCKS) ---------- */
  const isClearForProp = (x: number, z: number): boolean => {
    if (Math.abs(x) < 8.5 && z < 14) return false; // Boat beach cove & pier
    if (Math.hypot(x - 24, z - 38) < 13.0) return false; // Emerald Lagoon
    if (Math.hypot(x + 10, z - 152) < 12.2) return false; // Mirror Pond
    if (Math.hypot(x - 6, z - 128) < 8.5) return false; // Ancient Ruins
    if (Math.hypot(x + 42, z - 96) < 4.5) return false; // Campfire square
    for (let i = 0; i < BUILDING_COLLIDERS.length; i++) {
      const b = BUILDING_COLLIDERS[i];
      if (Math.hypot(x - b.x, z - b.z) < b.r + 2.8) return false;
    }
    return true;
  };

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  // 4A. 140 Instanced Coconut Palm Trees (Trunk + 6-frond Crown)
  const PALM_TARGET = 140;
  const palmPoints: { x: number; y: number; z: number; s: number; rot: number }[] = [];
  for (let tries = 0; tries < 1400 && palmPoints.length < PALM_TARGET; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 46 + rand() * 58;
    const px = ISLAND_CENTER_X + Math.cos(a) * r;
    const pz = ISLAND_CENTER_Z + Math.sin(a) * r;
    const h = getIslandGroundHeight(px, pz);
    if (h > 0.35 && h < 2.65 && isClearForProp(px, pz)) {
      palmPoints.push({ x: px, y: h, z: pz, s: 0.85 + rand() * 0.55, rot: rand() * Math.PI * 2 });
    }
  }
  const palmTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x76573b, roughness: 0.88 }));
  const palmLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide })
  );
  const palmTrunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.24, 5.2, 7),
    palmTrunkMat,
    palmPoints.length
  );
  const palmFrondInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.62, 0.06, 2.55),
    palmLeafMat,
    palmPoints.length * 6
  );

  palmPoints.forEach((p, idx) => {
    const lean = 0.16;
    dummy.position.set(p.x, p.y + 2.45 * p.s, p.z);
    dummy.rotation.set(Math.cos(p.rot) * lean, p.rot, Math.sin(p.rot) * lean);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(idx, dummy.matrix);

    const topX = p.x + Math.sin(p.rot) * 0.65 * p.s;
    const topY = p.y + 4.95 * p.s;
    const topZ = p.z + Math.cos(p.rot) * 0.65 * p.s;
    colorTmp.setHSL(0.32 + (idx % 5) * 0.012, 0.45, 0.32 + (idx % 3) * 0.04);

    for (let f = 0; f < 6; f++) {
      const fa = p.rot + (f / 6) * Math.PI * 2;
      dummy.position.set(
        topX + Math.sin(fa) * 1.15 * p.s,
        topY - 0.12 * p.s,
        topZ + Math.cos(fa) * 1.15 * p.s
      );
      dummy.rotation.set(0.32, fa, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      const fIdx = idx * 6 + f;
      palmFrondInst.setMatrixAt(fIdx, dummy.matrix);
      palmFrondInst.setColorAt(fIdx, colorTmp);
    }
  });
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmFrondInst.instanceMatrix.needsUpdate = true;
  if (palmFrondInst.instanceColor) palmFrondInst.instanceColor.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  palmFrondInst.computeBoundingSphere();
  root.add(palmTrunkInst);
  root.add(palmFrondInst);

  // 4B. 185 Instanced Multi-tiered Coastal Pine Trees
  const PINE_TARGET = 185;
  const pinePoints: { x: number; y: number; z: number; s: number }[] = [];
  for (let tries = 0; tries < 1600 && pinePoints.length < PINE_TARGET; tries++) {
    const px = (rand() - 0.5) * 204;
    const pz = 14 + rand() * 184;
    const h = getIslandGroundHeight(px, pz);
    if (h >= 1.75 && h < 8.6 && isClearForProp(px, pz)) {
      pinePoints.push({ x: px, y: h, z: pz, s: 0.85 + rand() * 0.72 });
    }
  }
  const pineTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x553b27, roughness: 0.9 }));
  const pineConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
  const pineTrunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.3, 2.4, 7),
    pineTrunkMat,
    pinePoints.length
  );
  const pineLowInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.7, 2.7, 7),
    pineConeMat,
    pinePoints.length
  );
  const pineMidInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.3, 2.3, 7),
    pineConeMat,
    pinePoints.length
  );
  const pineTopInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.85, 1.8, 7),
    pineConeMat,
    pinePoints.length
  );

  pinePoints.forEach((p, idx) => {
    const rotY = rand() * Math.PI * 2;
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.setScalar(p.s);

    dummy.position.set(p.x, p.y + 1.15 * p.s, p.z);
    dummy.updateMatrix();
    pineTrunkInst.setMatrixAt(idx, dummy.matrix);

    colorTmp.setHSL(0.36 + (idx % 4) * 0.014, 0.42, 0.21 + (idx % 3) * 0.035);
    dummy.position.set(p.x, p.y + 2.95 * p.s, p.z);
    dummy.updateMatrix();
    pineLowInst.setMatrixAt(idx, dummy.matrix);
    pineLowInst.setColorAt(idx, colorTmp);

    colorTmp.offsetHSL(0, 0.03, 0.04);
    dummy.position.set(p.x, p.y + 4.35 * p.s, p.z);
    dummy.updateMatrix();
    pineMidInst.setMatrixAt(idx, dummy.matrix);
    pineMidInst.setColorAt(idx, colorTmp);

    colorTmp.offsetHSL(0, 0.02, 0.04);
    dummy.position.set(p.x, p.y + 5.55 * p.s, p.z);
    dummy.updateMatrix();
    pineTopInst.setMatrixAt(idx, dummy.matrix);
    pineTopInst.setColorAt(idx, colorTmp);
  });
  [pineTrunkInst, pineLowInst, pineMidInst, pineTopInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  });

  // 4C. 135 Instanced Broadleaf Oak, Maple & Blossom Canopy Trees (around villages & meadows!)
  const OAK_TARGET = 135;
  const oakPoints: { x: number; y: number; z: number; s: number }[] = [];
  for (let tries = 0; tries < 1400 && oakPoints.length < OAK_TARGET; tries++) {
    const px = (rand() - 0.5) * 195;
    const pz = 16 + rand() * 175;
    const h = getIslandGroundHeight(px, pz);
    if (h >= 1.1 && h < 5.6 && isClearForProp(px, pz)) {
      oakPoints.push({ x: px, y: h, z: pz, s: 0.85 + rand() * 0.65 });
    }
  }
  const oakTrunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.34, 2.7, 7),
    pineTrunkMat,
    oakPoints.length
  );
  const oakCrownInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.75, 1),
    pineConeMat,
    oakPoints.length
  );
  oakPoints.forEach((p, idx) => {
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(p.s);
    dummy.position.set(p.x, p.y + 1.3 * p.s, p.z);
    dummy.updateMatrix();
    oakTrunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 3.45 * p.s, p.z);
    dummy.scale.set(p.s * 1.15, p.s * 0.86, p.s * 1.15);
    dummy.updateMatrix();
    oakCrownInst.setMatrixAt(idx, dummy.matrix);

    // Rich emerald, warm autumn gold, and occasional sakura-blossom accents
    const roll = idx % 10;
    if (roll === 0) colorTmp.setHex(0xe5a4b4); // Blossom
    else if (roll === 1 || roll === 2) colorTmp.setHex(0xc99238); // Golden autumn
    else colorTmp.setHSL(0.29 + (idx % 5) * 0.018, 0.46, 0.27 + (idx % 4) * 0.04);
    oakCrownInst.setColorAt(idx, colorTmp);
  });
  [oakTrunkInst, oakCrownInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  });

  // 4D. 320 Instanced Bushes, Ferns & Colorful Wildflowers
  const bushGeo = new THREE.DodecahedronGeometry(0.68, 1);
  const bushMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }));
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, 320);
  let bushCount = 0;
  for (let tries = 0; tries < 1400 && bushCount < 320; tries++) {
    const bx = (rand() - 0.5) * 204;
    const bz = 8 + rand() * 188;
    const h = getIslandGroundHeight(bx, bz);
    if (h > 0.7 && isClearForProp(bx, bz)) {
      dummy.position.set(bx, h + 0.16, bz);
      dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
      const isFlower = bushCount % 6 === 0;
      const s = isFlower ? 0.36 + rand() * 0.28 : 0.65 + rand() * 0.9;
      dummy.scale.set(s * 1.25, s * 0.7, s * 1.15);
      dummy.updateMatrix();
      bushInst.setMatrixAt(bushCount, dummy.matrix);
      if (isFlower) {
        const flowerPalette = [0xf4c652, 0xe86b7a, 0x8cc8f5, 0xf28d4b];
        colorTmp.setHex(flowerPalette[bushCount % flowerPalette.length]);
      } else {
        colorTmp.setHSL(0.32 + rand() * 0.08, 0.42 + rand() * 0.12, 0.24 + rand() * 0.14);
      }
      bushInst.setColorAt(bushCount, colorTmp);
      bushCount++;
    }
  }
  bushInst.count = bushCount;
  bushInst.instanceMatrix.needsUpdate = true;
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  bushInst.computeBoundingSphere();
  root.add(bushInst);

  // 4E. 110 Instanced Coastal Boulders & Distant Sea Rock Islands
  const boulderGeo = new THREE.DodecahedronGeometry(1.1, 1);
  const boulderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.05 })
  );
  const boulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, 110);
  let rockCount = 0;
  const oceanRocks: [number, number, number, number][] = [
    [-54, 1.5, -48, 8.2],
    [62, 1.8, -56, 9.5],
    [-12, 2.2, -108, 12.0],
    [-135, 1.4, 62, 10.5],
    [138, 1.8, 88, 11.2],
    [-112, 2.0, 185, 9.8],
    [104, 1.6, 194, 10.4],
    [14, 2.4, 244, 11.8],
  ];
  oceanRocks.forEach(([ox, oy, oz, os]) => {
    dummy.position.set(ox, oy, oz);
    dummy.rotation.set(0.2, ox * 0.4, 0.1);
    dummy.scale.set(os * 1.25, os * 0.62, os);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(rockCount, dummy.matrix);
    boulderInst.setColorAt(rockCount, cTmp.setHex(0x3e4752));
    rockCount++;
  });
  for (let tries = 0; tries < 700 && rockCount < 110; tries++) {
    const rx = (rand() - 0.5) * 212;
    const rz = 4 + rand() * 198;
    const h = getIslandGroundHeight(rx, rz);
    if (h > 0.12 && isClearForProp(rx, rz)) {
      dummy.position.set(rx, h + 0.18, rz);
      dummy.rotation.set(rand(), rand() * 6.28, rand());
      const s = 0.65 + rand() * 1.45;
      dummy.scale.set(s * 1.25, s * 0.68, s);
      dummy.updateMatrix();
      boulderInst.setMatrixAt(rockCount, dummy.matrix);
      boulderInst.setColorAt(rockCount, cTmp.setHSL(0.58, 0.08, 0.28 + rand() * 0.14));
      rockCount++;
    }
  }
  boulderInst.count = rockCount;
  boulderInst.instanceMatrix.needsUpdate = true;
  if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  root.add(boulderInst);

  /* ---------- 5. LIVING ANIMATED ISLAND WILDLIFE (11 SPECIES · 100+ CREATURES!) ---------- */
  const animals: RoamingAnimal[] = [];
  const birds: SoaringBird[] = [];
  const fishes: LagoonFish[] = [];

  const deerBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa66d3e, roughness: 0.78 }));
  const whiteCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeee5d5, roughness: 0.85 }));
  const antlerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.65 }));
  const foxFurMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc95826, roughness: 0.75 }));
  const darkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x221f1e, roughness: 0.65 }));
  const rabbitBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa88f75, roughness: 0.86 }));
  const pinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8a5a8, roughness: 0.75 }));
  const woolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.94 }));
  const chickenRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb83a2b, roughness: 0.68 }));
  const chickenGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd69a42, roughness: 0.75 }));
  const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe69f2c, roughness: 0.5 }));
  const boarCoatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.9 }));
  const wolfGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a838c, roughness: 0.8 }));
  const crabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc4432b, roughness: 0.48 }));
  const clawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdf5f3b, roughness: 0.42 }));
  const turtleShellMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b593c, roughness: 0.62 }));
  const turtleSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b8554, roughness: 0.72 }));
  const gullWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.65 }));
  const gullTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a3542, roughness: 0.65 }));
  const parrotRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd63c32, roughness: 0.55 }));
  const parrotBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c82c9, roughness: 0.55 }));
  const parrotGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x33a64b, roughness: 0.55 }));
  const fishOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59d3d, emissive: 0x5c2e08, emissiveIntensity: 0.4, roughness: 0.35 })
  );
  const fishGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7d75c, emissive: 0x5c4408, emissiveIntensity: 0.4, roughness: 0.35 })
  );

  const registerAnimal = (
    kind: AnimalKind,
    built: { group: THREE.Group; legs: THREE.Object3D[]; head?: THREE.Object3D; tail?: THREE.Object3D },
    x: number,
    z: number,
    roamRadius: number,
    speed: number,
    idx: number
  ) => {
    built.group.position.set(x, Math.max(0.08, getIslandGroundHeight(x, z)), z);
    root.add(built.group);
    animals.push({
      kind,
      group: built.group,
      legs: built.legs,
      head: built.head,
      tail: built.tail,
      x,
      z,
      homeX: x,
      homeZ: z,
      roamRadius,
      targetX: x + 2.5,
      targetZ: z + 2.0,
      yaw: idx * 1.37,
      speed,
      pauseTimer: (idx % 4) * 0.75,
      phase: idx * 1.9,
    });
  };

  // 1. 12 Spotted Coastal Deer across meadows & highlands
  const deerSpawns: [number, number, boolean][] = [
    [-4, 34, true],
    [-12, 46, false],
    [12, 58, true],
    [22, 92, false],
    [-20, 74, true],
    [-14, 112, false],
    [24, 122, true],
    [48, 128, false],
    [-36, 134, true],
    [18, 152, false],
    [-26, 162, true],
    [40, 48, false],
  ];
  deerSpawns.forEach(([x, z, ant], i) => {
    registerAnimal('deer', buildDeerMesh(deerBodyMat, whiteCreamMat, antlerMat, darkMat, ant, false), x, z, 14, 1.75, i);
  });

  // 2. 9 Red Island Foxes trotting near forests & trails
  const foxSpawns: [number, number][] = [
    [-14, 24],
    [-34, 48],
    [8, 42],
    [52, 46],
    [-24, 88],
    [16, 106],
    [-54, 112],
    [56, 102],
    [-4, 142],
  ];
  foxSpawns.forEach(([x, z], i) => {
    registerAnimal('fox', buildFoxMesh(foxFurMat, whiteCreamMat, darkMat, false), x, z, 11, 2.5, i + 20);
  });

  // 3. 12 Wild Rabbits hopping through flower meadows
  const rabbitSpawns: [number, number][] = [
    [-8, 22],
    [10, 26],
    [18, 52],
    [32, 60],
    [-18, 62],
    [-30, 82],
    [2, 86],
    [26, 104],
    [54, 92],
    [-18, 126],
    [14, 138],
    [-8, 164],
  ];
  rabbitSpawns.forEach(([x, z], i) => {
    registerAnimal('rabbit', buildRabbitMesh(i % 2 === 0 ? whiteCreamMat : rabbitBrownMat, whiteCreamMat, pinkMat), x, z, 7.5, 2.2, i + 40);
  });

  // 4. 7 Grazing Dairy Cows around Windmill Farmstead
  const cowSpawns: [number, number][] = [
    [32, 62],
    [44, 58],
    [56, 74],
    [36, 90],
    [22, 78],
    [52, 88],
    [28, 54],
  ];
  cowSpawns.forEach(([x, z], i) => {
    registerAnimal('cow', buildCowMesh(whiteCreamMat, darkMat, pinkMat, antlerMat, false), x, z, 10, 1.05, i + 60);
  });

  // 5. 9 Fluffy Grazing Sheep on green rolling pastures
  const sheepSpawns: [number, number][] = [
    [16, 70],
    [19, 76],
    [14, 82],
    [42, 96],
    [46, 100],
    [-12, 64],
    [-16, 70],
    [2, 102],
    [6, 108],
  ];
  sheepSpawns.forEach(([x, z], i) => {
    registerAnimal('sheep', buildSheepMesh(woolMat, darkMat, false), x, z, 9.5, 1.2, i + 80);
  });

  // 6. 10 Village Chickens pecking around Fishing Village & Windmill Farm
  const chickenSpawns: [number, number][] = [
    [-26, 26],
    [-24, 29],
    [-28, 30],
    [-22, 26],
    [-25, 33],
    [34, 72],
    [36, 78],
    [42, 70],
    [43, 80],
    [-40, 94],
  ];
  chickenSpawns.forEach(([x, z], i) => {
    registerAnimal(
      'chicken',
      buildChickenMesh(i % 2 === 0 ? whiteCreamMat : chickenGoldMat, chickenRedMat, beakMat),
      x,
      z,
      5.2,
      1.35,
      i + 100
    );
  });

  // 7. 6 Wild Boars roaming deep pine forests
  const boarSpawns: [number, number][] = [
    [-58, 76],
    [-64, 96],
    [-48, 114],
    [60, 126],
    [44, 146],
    [-34, 148],
  ];
  boarSpawns.forEach(([x, z], i) => {
    registerAnimal('boar', buildBoarMesh(boarCoatMat, whiteCreamMat, darkMat, false), x, z, 12, 1.9, i + 120);
  });

  // 8. 5 Mountain Wolves patrolling the high southern ridges & ruins
  const wolfSpawns: [number, number][] = [
    [-10, 134],
    [18, 136],
    [-16, 168],
    [18, 168],
    [32, 158],
  ];
  wolfSpawns.forEach(([x, z], i) => {
    registerAnimal('wolf', buildWolfMesh(wolfGreyMat, whiteCreamMat, darkMat, false), x, z, 15, 2.75, i + 140);
  });

  // 9. 10 Beach Crabs scuttling on beaches around the island
  const crabSpawns: [number, number][] = [
    [7, 4.5],
    [10, 8],
    [-9, 7.5],
    [-18, 12],
    [22, 14],
    [62, 34],
    [-68, 44],
    [82, 86],
    [-82, 92],
    [28, 186],
  ];
  crabSpawns.forEach(([x, z], i) => {
    registerAnimal('crab', buildCrabMesh(crabMat, clawMat), x, z, 4.8, 1.25, i + 160);
  });

  // 10. 7 Coastal Sea Turtles crawling along sandy coves
  const turtleSpawns: [number, number][] = [
    [12, 6],
    [-14, 11],
    [48, 22],
    [-56, 32],
    [84, 68],
    [-84, 118],
    [-22, 188],
  ];
  turtleSpawns.forEach(([x, z], i) => {
    registerAnimal('turtle', buildTurtleMesh(turtleShellMat, turtleSkinMat, false), x, z, 6.2, 0.58, i + 180);
  });

  // 11A. 12 Soaring Seagulls + 8 Colorful Tropical Parrots overhead
  for (let i = 0; i < 20; i++) {
    const isParrot = i >= 12;
    const pMat = i % 3 === 0 ? parrotRedMat : i % 3 === 1 ? parrotBlueMat : parrotGreenMat;
    const built = buildBirdMesh(
      isParrot ? pMat : gullWhiteMat,
      isParrot ? chickenGoldMat : gullTipMat,
      beakMat
    );
    if (isParrot) built.group.scale.setScalar(0.75);
    root.add(built.group);
    birds.push({
      kind: isParrot ? 'parrot' : 'seagull',
      group: built.group,
      leftWing: built.leftWing,
      rightWing: built.rightWing,
      centerX: (rand() - 0.5) * 145,
      centerZ: 18 + rand() * 165,
      radiusX: isParrot ? 12 + (i % 4) * 5 : 22 + (i % 4) * 10,
      radiusZ: isParrot ? 11 + ((i + 1) % 4) * 5 : 18 + ((i + 2) % 4) * 9,
      altitude: isParrot ? 8.5 + (i % 4) * 2.2 : 16 + (i % 5) * 3.8,
      angularSpeed: (i % 2 === 0 ? 1 : -1) * (isParrot ? 0.42 : 0.24 + (i % 3) * 0.06),
      phase: i * 1.15,
    });
  }

  // 11B. 14 Swimming Koi & Golden Fish across both freshwater lagoons
  for (let i = 0; i < 14; i++) {
    const inSecondLagoon = i >= 8;
    const fMat = i % 2 === 0 ? fishOrangeMat : fishGoldMat;
    const fg = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 6), fMat);
    fBody.rotation.x = Math.PI / 2;
    fg.add(fBody);
    const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), fMat);
    fTail.rotation.x = -Math.PI / 2;
    fTail.position.z = -0.22;
    fg.add(fTail);
    root.add(fg);
    fishes.push({
      group: fg,
      tail: fTail,
      centerX: inSecondLagoon ? -10 : 24,
      centerZ: inSecondLagoon ? 152 : 38,
      radius: 2.4 + (i % 4) * 1.85,
      speed: (i % 2 === 0 ? 1 : -1) * (0.48 + (i % 3) * 0.18),
      phase: i * 0.95,
      depth: inSecondLagoon ? 1.78 : 0.3,
    });
  }

  /* ---------- UPDATE LOOP (ZERO GC) ---------- */
  const update = (delta: number, elapsed: number) => {
    // Rotate Windmill sails smoothly
    wm.bladesPivot.rotation.z = -elapsed * 0.65;

    // Flicker Highland Village campfire & levitate hilltop crystal
    fireCore.scale.set(
      1 + Math.sin(elapsed * 11) * 0.1,
      1 + Math.cos(elapsed * 13) * 0.16,
      1 + Math.sin(elapsed * 9) * 0.1
    );
    campLight.intensity = 3.8 + Math.sin(elapsed * 12) * 0.6;
    ruinCrystal.rotation.y = elapsed * 1.4;
    ruinCrystal.position.y = 1.9 + Math.sin(elapsed * 2.5) * 0.18;

    // Update all roaming land wildlife
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      let hopY = 0;

      if (a.pauseTimer > 0) {
        a.pauseTimer -= delta;
        if (a.head && (a.kind === 'deer' || a.kind === 'cow' || a.kind === 'sheep' || a.kind === 'chicken')) {
          const targetNod =
            a.kind === 'chicken'
              ? 0.62 + Math.sin(elapsed * 9 + a.phase) * 0.25
              : 0.45 + Math.sin(elapsed * 2.4 + a.phase) * 0.08;
          a.head.rotation.x = THREE.MathUtils.damp(a.head.rotation.x, targetNod, 6, delta);
        }
        if (a.tail) {
          a.tail.rotation.y = Math.sin(elapsed * 4.5 + a.phase) * 0.25;
        }
        for (let l = 0; l < a.legs.length; l++) {
          a.legs[l].rotation.x = THREE.MathUtils.damp(a.legs[l].rotation.x, 0, 8, delta);
        }
        if (a.pauseTimer <= 0) {
          for (let attempt = 0; attempt < 6; attempt++) {
            const ang = (elapsed * 3.1 + i * 2.3 + attempt * 1.1) % (Math.PI * 2);
            const dist = a.roamRadius * (0.32 + ((i * 17 + attempt * 13) % 10) / 14);
            const nx = a.homeX + Math.cos(ang) * dist;
            const nz = a.homeZ + Math.sin(ang) * dist;
            const nh = getIslandGroundHeight(nx, nz);
            if (nh > 0.2 && isClearForProp(nx, nz)) {
              a.targetX = nx;
              a.targetZ = nz;
              break;
            }
          }
        }
      } else {
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.4) {
          a.pauseTimer = a.kind === 'crab' || a.kind === 'rabbit' ? 1.0 : 2.1 + (i % 3) * 1.1;
        } else {
          const step = Math.min(dist, a.speed * delta);
          a.x += (dx / dist) * step;
          a.z += (dz / dist) * step;
          const desiredYaw =
            a.kind === 'crab' ? Math.atan2(dx, dz) + Math.PI / 2 : Math.atan2(dx, dz);
          let diff = desiredYaw - a.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a.yaw += diff * (1 - Math.exp(-6 * delta));

          if (a.head) {
            a.head.rotation.x = THREE.MathUtils.damp(a.head.rotation.x, 0, 6, delta);
          }

          if (a.kind === 'rabbit') {
            hopY = Math.abs(Math.sin(elapsed * 8.5 + a.phase)) * 0.24;
          }

          const strideFreq =
            a.kind === 'crab'
              ? 18
              : a.kind === 'fox' || a.kind === 'wolf'
              ? 11
              : a.kind === 'chicken'
              ? 14
              : 7.2;
          const strideAmp = a.kind === 'turtle' ? 0.25 : 0.42;
          for (let l = 0; l < a.legs.length; l++) {
            const sign = l % 2 === 0 ? 1 : -1;
            a.legs[l].rotation.x = Math.sin(elapsed * strideFreq + a.phase) * strideAmp * sign;
          }
        }
      }

      const gy = Math.max(0.08, getIslandGroundHeight(a.x, a.z));
      a.group.position.set(a.x, gy + hopY, a.z);
      a.group.rotation.y = a.yaw;
    }

    // Update soaring seagulls & colorful tropical parrots
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const ang = elapsed * b.angularSpeed + b.phase;
      const bx = b.centerX + Math.cos(ang) * b.radiusX;
      const bz = b.centerZ + Math.sin(ang) * b.radiusZ;
      const by = b.altitude + Math.sin(elapsed * 1.4 + b.phase) * 0.9;
      const vx = -Math.sin(ang) * b.radiusX * b.angularSpeed;
      const vz = Math.cos(ang) * b.radiusZ * b.angularSpeed;
      b.group.position.set(bx, by, bz);
      b.group.rotation.y = Math.atan2(vx, vz);
      b.group.rotation.z = b.angularSpeed > 0 ? 0.16 : -0.16;

      const flapFreq = b.kind === 'parrot' ? 11 : 6.2;
      const flap = Math.sin(elapsed * flapFreq + b.phase) * 0.48;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Update swimming fish in both freshwater lagoons
    for (let i = 0; i < fishes.length; i++) {
      const f = fishes[i];
      const ang = elapsed * f.speed + f.phase;
      const fx = f.centerX + Math.cos(ang) * f.radius;
      const fz = f.centerZ + Math.sin(ang) * f.radius * 0.85;
      const vx = -Math.sin(ang) * f.speed;
      const vz = Math.cos(ang) * f.speed * 0.85;
      f.group.position.set(fx, f.depth, fz);
      f.group.rotation.y = Math.atan2(vx, vz);
      f.tail.rotation.y = Math.sin(elapsed * 14 + f.phase) * 0.45;
    }
  };

  const dispose = () => {
    scene.remove(root);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    ownedMaterials.forEach((m) => m.dispose());
    ownedTextures.forEach((t) => t.dispose());
  };

  return { group: root, update, dispose };
}
