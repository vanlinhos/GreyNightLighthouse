import * as THREE from 'three';
import {
  AccessoryId,
  CharacterAppearance,
  CoatId,
} from '../game/characterConfig';

export interface SculptedPlayerRig {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  lanternLight: THREE.PointLight;
  dispose: () => void;
}

interface LoftSection {
  y: number;
  rx: number;
  rz: number;
  cx?: number;
  cz?: number;
  frontSquash?: number;
  backSquash?: number;
}

/* ==================== CACHED PROCEDURAL PBR TEXTURES ==================== */

interface CharTextureCache {
  fabrics: Map<string, THREE.CanvasTexture>;
  leather: THREE.CanvasTexture | null;
  faceMale: THREE.CanvasTexture | null;
  faceFemale: THREE.CanvasTexture | null;
}

const texCache: CharTextureCache = {
  fabrics: new Map(),
  leather: null,
  faceMale: null,
  faceFemale: null,
};

function getFabricTexture(baseHex: string, stainHex: string, hasBottomMud: boolean): THREE.CanvasTexture {
  const key = `${baseHex}|${stainHex}|${hasBottomMud ? 1 : 0}`;
  const cached = texCache.fabrics.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven fabric grain (deterministic pseudo-random so textures look crisp & consistent)
  let seed = 0;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const a = rand() * 0.065;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 24; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 12 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, stainHex);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  if (hasBottomMud) {
    const grad = ctx.createLinearGradient(0, 256, 0, 155);
    grad.addColorStop(0, 'rgba(66, 52, 36, 0.72)');
    grad.addColorStop(0.45, 'rgba(66, 52, 36, 0.24)');
    grad.addColorStop(1, 'rgba(66, 52, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 150, 256, 106);

    for (let i = 0; i < 110; i++) {
      const x = rand() * 256;
      const y = 185 + rand() * 71;
      const r = 1 + rand() * 3.2;
      ctx.fillStyle = `rgba(74, 58, 40, ${0.25 + rand() * 0.42})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  texCache.fabrics.set(key, tex);
  return tex;
}

function getLeatherTexture(): THREE.CanvasTexture {
  if (texCache.leather) return texCache.leather;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4f3321';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 918273;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 36; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 12 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(115, 76, 46, 0.28)' : 'rgba(26, 15, 9, 0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = 'rgba(148, 108, 72, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 20; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 24, y + (rand() - 0.5) * 24);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.leather = tex;
  return tex;
}

function getFaceTexture(isFemale: boolean): THREE.CanvasTexture {
  if (isFemale && texCache.faceFemale) return texCache.faceFemale;
  if (!isFemale && texCache.faceMale) return texCache.faceMale;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isFemale ? '#e2b798' : '#d8a581';
  ctx.fillRect(0, 0, 256, 256);

  const addGlow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  addGlow(128, 145, 52, isFemale ? 'rgba(220, 130, 120, 0.24)' : 'rgba(195, 128, 92, 0.20)');
  addGlow(128, 184, 30, 'rgba(120, 75, 52, 0.14)');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (isFemale) texCache.faceFemale = tex;
  else texCache.faceMale = tex;
  return tex;
}

/* ==================== SCULPTED LOFT & STRAP GEOMETRY HELPERS ==================== */

function createLoft(
  sections: LoftSection[],
  radialSegs = 22,
  capBottom = true,
  capTop = true
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = radialSegs + 1;

  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const v = i / (sections.length - 1);
    const cx = s.cx ?? 0;
    const cz = s.cz ?? 0;
    const fSq = s.frontSquash ?? 1;
    const bSq = s.backSquash ?? 1;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const x = cx + cosT * s.rx;
      const z = cz + sinT * s.rz * (sinT >= 0 ? fSq : bSq);
      positions.push(x, s.y, z);
      uvs.push(u, 1 - v);
    }
  }

  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  if (capBottom) {
    const s0 = sections[0];
    const centerIdx = positions.length / 3;
    positions.push(s0.cx ?? 0, s0.y, s0.cz ?? 0);
    uvs.push(0.5, 1);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(centerIdx, j + 1, j);
    }
  }

  if (capTop) {
    const sN = sections[sections.length - 1];
    const base = (sections.length - 1) * stride;
    const centerIdx = positions.length / 3;
    positions.push(sN.cx ?? 0, sN.y, sN.cz ?? 0);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegs; j++) {
      indices.push(centerIdx, base + j, base + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createFlatStrap(
  points: THREE.Vector3[],
  width = 0.036,
  thickness = 0.008,
  segs = 38
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const pts = curve.getPoints(segs);
  const frames = curve.computeFrenetFrames(segs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const hw = width / 2;
  const ht = thickness / 2;

  for (let i = 0; i <= segs; i++) {
    const p = pts[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const corners = [
      p.clone().addScaledVector(B, -hw).addScaledVector(N, -ht),
      p.clone().addScaledVector(B, hw).addScaledVector(N, -ht),
      p.clone().addScaledVector(B, hw).addScaledVector(N, ht),
      p.clone().addScaledVector(B, -hw).addScaledVector(N, ht),
    ];
    corners.forEach((c, k) => {
      positions.push(c.x, c.y, c.z);
      uvs.push(k / 4, i / segs);
    });
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      indices.push(a + k, b + k, b + kn, a + k, b + kn, a + kn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/* ==================== PALETTE CONFIGS ==================== */

const COAT_STYLES: Record<
  CoatId,
  {
    baseHex: string;
    stainHex: string;
    darkHex: number;
    hasMud: boolean;
    hasSkirt: boolean;
    doubleBreasted?: boolean;
    isVest?: boolean;
  }
> = {
  trench_teal: {
    baseHex: '#2c5c61',
    stainHex: 'rgba(20, 42, 46, 0.22)',
    darkHex: 0x21484d,
    hasMud: true,
    hasSkirt: true,
  },
  trench_brown: {
    baseHex: '#734f34',
    stainHex: 'rgba(42, 26, 14, 0.24)',
    darkHex: 0x523622,
    hasMud: true,
    hasSkirt: true,
  },
  naval_peacoat: {
    baseHex: '#1f3047',
    stainHex: 'rgba(12, 20, 34, 0.24)',
    darkHex: 0x152233,
    hasMud: false,
    hasSkirt: true,
    doubleBreasted: true,
  },
  storm_yellow: {
    baseHex: '#c88c28',
    stainHex: 'rgba(110, 68, 12, 0.22)',
    darkHex: 0x996818,
    hasMud: true,
    hasSkirt: true,
  },
  vest_shirt: {
    baseHex: '#52443b',
    stainHex: 'rgba(28, 22, 18, 0.20)',
    darkHex: 0x3b302a,
    hasMud: false,
    hasSkirt: false,
    isVest: true,
  },
};

/* ==================== MAIN SCULPTED CHARACTER BUILDER ==================== */

export function buildSculptedCharacter(
  appearance: CharacterAppearance,
  options: {
    castShadow?: boolean;
    scale?: number;
    contactShadowTex?: THREE.CanvasTexture;
    haloTex?: THREE.CanvasTexture;
  } = {}
): SculptedPlayerRig {
  const { castShadow = true, scale = 1.0, contactShadowTex, haloTex } = options;
  const isFemale = appearance.gender === 'female';
  const hasAcc = (id: AccessoryId) => appearance.accessories.includes(id);

  const root = new THREE.Group();
  const model = new THREE.Group();
  model.scale.setScalar(scale);
  root.add(model);

  const ownedMaterials: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  if (contactShadowTex) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.05),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.52,
        })
      )
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    root.add(shadow);
  }

  // Materials
  const coatStyle = COAT_STYLES[appearance.coat];
  const texCoat = getFabricTexture(coatStyle.baseHex, coatStyle.stainHex, coatStyle.hasMud);
  const texLeather = getLeatherTexture();
  const texFace = getFaceTexture(isFemale);

  const bottomColors = {
    dark_trousers: '#2a2c30',
    khaki_pants: '#7a654d',
    navy_pants: '#21324a',
    pleated_skirt: '#3d2a34',
  };
  const texBottom = getFabricTexture(bottomColors[appearance.bottom], 'rgba(15,15,20,0.22)', false);

  const bootStyles = {
    rain_boots: { hex: '#213638', rough: 0.44, sole: 0x2c241d, mud: true, height: 0.37 },
    leather_boots: { hex: '#5c3821', rough: 0.52, sole: 0x24170f, mud: false, height: 0.36 },
    oxford_shoes: { hex: '#1c1d22', rough: 0.34, sole: 0x161414, mud: false, height: 0.14 },
    naval_boots: { hex: '#242e3b', rough: 0.42, sole: 0x1a1e24, mud: true, height: 0.34 },
  }[appearance.footwear];
  const texBoots = getFabricTexture(bootStyles.hex, 'rgba(10,16,18,0.25)', bootStyles.mud);

  const mats = {
    skin: trackMat(new THREE.MeshStandardMaterial({ map: texFace, roughness: 0.58, metalness: 0.02 })),
    anatomyBody: trackMat(
      new THREE.MeshStandardMaterial({
        color: isFemale ? 0xd9ad8e : 0xc89a7a,
        roughness: 0.62,
        metalness: 0.02,
      })
    ),
    hair: trackMat(
      new THREE.MeshStandardMaterial({
        color: isFemale ? 0x1d1716 : 0x16161a,
        roughness: 0.52,
      })
    ),
    eyeWhite: trackMat(new THREE.MeshStandardMaterial({ color: 0xebe8e1, roughness: 0.2 })),
    iris: trackMat(new THREE.MeshStandardMaterial({ color: 0x261b14, roughness: 0.12 })),
    lips: trackMat(
      new THREE.MeshStandardMaterial({
        color: isFemale ? 0xc26e68 : 0xb6775e,
        roughness: 0.46,
      })
    ),
    shirt: trackMat(new THREE.MeshStandardMaterial({ color: 0xdfdace, roughness: 0.8 })),
    trousers: trackMat(new THREE.MeshStandardMaterial({ map: texBottom, roughness: 0.84, side: THREE.DoubleSide })),
    tights: trackMat(new THREE.MeshStandardMaterial({ color: 0x23242b, roughness: 0.88 })),
    coat: trackMat(
      new THREE.MeshStandardMaterial({
        map: texCoat,
        roughness: appearance.coat === 'storm_yellow' ? 0.5 : 0.72,
        side: THREE.DoubleSide,
      })
    ),
    coatDark: trackMat(new THREE.MeshStandardMaterial({ color: coatStyle.darkHex, roughness: 0.78 })),
    leather: trackMat(new THREE.MeshStandardMaterial({ map: texLeather, roughness: 0.58 })),
    paper: trackMat(new THREE.MeshStandardMaterial({ color: 0xdfd8c5, roughness: 0.9 })),
    notebookCover: trackMat(new THREE.MeshStandardMaterial({ color: 0x212429, roughness: 0.75 })),
    boots: trackMat(new THREE.MeshStandardMaterial({ map: texBoots, roughness: bootStyles.rough, metalness: 0.06 })),
    sole: trackMat(new THREE.MeshStandardMaterial({ color: bootStyles.sole, roughness: 0.92 })),
    brass: trackMat(new THREE.MeshStandardMaterial({ color: 0xb08a46, roughness: 0.3, metalness: 0.86 })),
    scarf: trackMat(new THREE.MeshStandardMaterial({ color: 0x8c2d34, roughness: 0.88 })),
    glassLens: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8f0ff,
        roughness: 0.12,
        metalness: 0.25,
        transparent: true,
        opacity: 0.42,
      })
    ),
    lanternGlass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0xffb338,
        emissiveIntensity: 2.8,
        roughness: 0.15,
        transparent: true,
        opacity: 0.94,
      })
    ),
  };

  const addShadowMesh = (parent: THREE.Object3D, mesh: THREE.Mesh) => {
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  /* ==================== 1. SCULPTED ANATOMY (GENDER PROPORTIONS) ==================== */
  const wShoulder = isFemale ? 0.168 : 0.195;
  const wChest = isFemale ? 0.156 : 0.168;
  const wWaist = isFemale ? 0.118 : 0.142;
  const wHip = isFemale ? 0.158 : 0.155;
  const zChest = isFemale ? 0.126 : 0.118;

  const torsoGeo = createLoft(
    [
      { y: 0.84, rx: wHip * 0.94, rz: 0.104, cz: -0.005 },
      { y: 0.92, rx: wHip, rz: 0.114, cz: 0.0 },
      { y: 1.03, rx: wWaist, rz: 0.098, cz: 0.004 },
      { y: 1.16, rx: wChest, rz: zChest, cz: 0.012, frontSquash: isFemale ? 1.18 : 1.08 },
      { y: 1.28, rx: wShoulder, rz: 0.114, cz: 0.008, frontSquash: 1.08 },
      { y: 1.36, rx: wShoulder * 0.88, rz: 0.092, cz: 0.0 },
      { y: 1.40, rx: isFemale ? 0.056 : 0.066, rz: isFemale ? 0.056 : 0.066, cz: 0.0 },
      { y: 1.47, rx: isFemale ? 0.048 : 0.055, rz: isFemale ? 0.050 : 0.057, cz: 0.004 },
    ],
    24
  );
  addShadowMesh(model, new THREE.Mesh(torsoGeo, mats.anatomyBody));

  // Head & Sculpted Face
  const headScaleX = isFemale ? 0.94 : 1.0;
  const headGeo = createLoft(
    [
      { y: 1.448, rx: (isFemale ? 0.030 : 0.036) * headScaleX, rz: 0.038, cz: 0.040 },
      { y: 1.478, rx: (isFemale ? 0.060 : 0.068) * headScaleX, rz: 0.075, cz: 0.022, frontSquash: 1.12 },
      { y: 1.525, rx: 0.082 * headScaleX, rz: 0.096, cz: 0.012, frontSquash: 1.08 },
      { y: 1.575, rx: 0.086 * headScaleX, rz: 0.104, cz: 0.005 },
      { y: 1.625, rx: 0.087 * headScaleX, rz: 0.106, cz: -0.004 },
      { y: 1.665, rx: 0.070 * headScaleX, rz: 0.086, cz: -0.008 },
      { y: 1.685, rx: 0.034 * headScaleX, rz: 0.044, cz: -0.008 },
    ],
    24
  );
  addShadowMesh(model, new THREE.Mesh(headGeo, mats.skin));

  // Nose
  const noseGeo = createLoft(
    [
      { y: 1.524, rx: isFemale ? 0.013 : 0.016, rz: 0.016, cz: 0.108 },
      { y: 1.536, rx: isFemale ? 0.010 : 0.013, rz: 0.018, cz: 0.112 },
      { y: 1.566, rx: 0.008, rz: 0.010, cz: 0.104 },
    ],
    10
  );
  addShadowMesh(model, new THREE.Mesh(noseGeo, mats.skin));

  // Eyes, Eyebrows, Eyelashes (for female), Ears
  [-1, 1].forEach((side) => {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.014 : 0.013, 12, 10), mats.eyeWhite);
    eyeW.position.set(side * 0.031, 1.562, 0.093);
    eyeW.scale.set(1.15, isFemale ? 0.82 : 0.72, 0.7);
    model.add(eyeW);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.008 : 0.007, 10, 10), mats.iris);
    iris.position.set(side * 0.031, 1.562, 0.101);
    iris.scale.set(1, 1, 0.5);
    model.add(iris);

    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.003 : 0.0042, 0.026, 4, 8),
      mats.hair
    );
    brow.position.set(side * 0.032, isFemale ? 1.584 : 1.581, 0.100);
    brow.rotation.set(0, side * -0.18, Math.PI / 2 - side * (isFemale ? 0.08 : 0.12));
    model.add(brow);

    if (isFemale) {
      const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.0022, 0.022, 4, 6), mats.hair);
      lash.position.set(side * 0.033, 1.569, 0.101);
      lash.rotation.set(0, side * -0.22, Math.PI / 2 + side * 0.15);
      model.add(lash);
    }

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mats.skin);
    ear.position.set(side * (0.086 * headScaleX), 1.545, -0.002);
    ear.scale.set(0.42, 1.12, 0.74);
    ear.rotation.y = side * -0.25;
    model.add(ear);
  });

  // Lips
  const lipUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, isFemale ? 0.022 : 0.025, 4, 8), mats.lips);
  lipUpper.position.set(0, 1.500, 0.100);
  lipUpper.rotation.z = Math.PI / 2;
  model.add(lipUpper);

  const lipLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, isFemale ? 0.019 : 0.021, 4, 8), mats.lips);
  lipLower.position.set(0, 1.492, 0.099);
  lipLower.rotation.z = Math.PI / 2;
  model.add(lipLower);

  /* ==================== 2. ARTICULATED LEGS + PANTS + FOOTWEAR ==================== */
  // Pivot at hip height (y = 0.86) so legs swing naturally when walking!
  const buildLegPivot = (side: -1 | 1): THREE.Group => {
    const hipY = 0.86;
    const legX = side * (isFemale ? 0.095 : 0.106);
    const pivot = new THREE.Group();
    pivot.position.set(legX, hipY, 0);
    model.add(pivot);

    const isSkirt = appearance.bottom === 'pleated_skirt';
    const isLowShoe = appearance.footwear === 'oxford_shoes';

    // Upper leg / trouser (or tights under pleated skirt)
    const pantMat = isSkirt ? mats.tights : mats.trousers;
    const topR = isSkirt ? (isFemale ? 0.068 : 0.074) : isFemale ? 0.084 : 0.095;
    const kneeR = isSkirt ? 0.048 : isFemale ? 0.076 : 0.086;
    const ankleR = isLowShoe ? (isSkirt ? 0.040 : 0.056) : isSkirt ? 0.042 : 0.066;

    const legGeo = createLoft(
      [
        { y: (isLowShoe ? 0.10 : 0.30) - hipY, rx: ankleR, rz: ankleR + 0.004, cz: 0 },
        { y: 0.44 - hipY, rx: isSkirt ? 0.052 : kneeR + 0.005, rz: isSkirt ? 0.056 : kneeR + 0.008, cz: 0.004 },
        { y: 0.64 - hipY, rx: kneeR, rz: kneeR + 0.004, cz: 0.003 },
        { y: 0.86 - hipY, rx: topR, rz: topR + 0.004, cz: 0 },
      ],
      18
    );
    addShadowMesh(pivot, new THREE.Mesh(legGeo, pantMat));

    // Footwear shaft (tall boots or ankle collar for oxfords)
    if (!isLowShoe) {
      const shaftGeo = createLoft(
        [
          { y: 0.08 - hipY, rx: 0.054, rz: 0.060, cz: -0.005 },
          { y: 0.22 - hipY, rx: 0.064, rz: 0.070, cz: -0.008 },
          { y: (bootStyles.height - 0.015) - hipY, rx: 0.072, rz: 0.076, cz: -0.004 },
          { y: bootStyles.height - hipY, rx: 0.076, rz: 0.080, cz: -0.004 },
        ],
        18
      );
      addShadowMesh(pivot, new THREE.Mesh(shaftGeo, mats.boots));

      // Brass trim/laces accent on leather or naval boots
      if (appearance.footwear === 'leather_boots' || appearance.footwear === 'naval_boots') {
        const cuffRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.007, 6, 16),
          appearance.footwear === 'naval_boots' ? mats.brass : mats.leather
        );
        cuffRing.rotation.x = Math.PI / 2;
        cuffRing.position.y = bootStyles.height - 0.015 - hipY;
        pivot.add(cuffRing);
      }
    } else {
      // Low-cut oxford collar
      const collarGeo = createLoft(
        [
          { y: 0.07 - hipY, rx: 0.052, rz: 0.060, cz: 0.002 },
          { y: 0.125 - hipY, rx: 0.048, rz: 0.056, cz: 0.000 },
        ],
        16
      );
      addShadowMesh(pivot, new THREE.Mesh(collarGeo, mats.boots));
    }

    // Boot/shoe toe box
    const footGeo = createLoft(
      [
        { y: 0.018 - hipY, rx: 0.054, rz: 0.114, cz: 0.042, frontSquash: 1.05 },
        { y: 0.056 - hipY, rx: 0.052, rz: 0.108, cz: 0.038, frontSquash: 0.96 },
        { y: 0.092 - hipY, rx: 0.050, rz: 0.072, cz: 0.008 },
      ],
      18
    );
    addShadowMesh(pivot, new THREE.Mesh(footGeo, mats.boots));

    // Sole grounded flush at y = 0
    const soleGeo = createLoft(
      [
        { y: 0.0 - hipY, rx: 0.056, rz: 0.118, cz: 0.044 },
        { y: 0.020 - hipY, rx: 0.057, rz: 0.119, cz: 0.044 },
      ],
      18
    );
    addShadowMesh(pivot, new THREE.Mesh(soleGeo, mats.sole));

    return pivot;
  };

  // Remember: in character local space, character faces +Z, so +X is Left, -X is Right!
  const rightLegPivot = buildLegPivot(-1);
  const leftLegPivot = buildLegPivot(1);

  // Pleated Detective Skirt (if selected)
  if (appearance.bottom === 'pleated_skirt') {
    const skirtSegs = 28;
    const sections: LoftSection[] = [
      { y: 0.48, rx: 0.235, rz: 0.185, cz: 0.0 },
      { y: 0.68, rx: 0.195, rz: 0.148, cz: 0.002 },
      { y: 0.88, rx: wHip + 0.012, rz: 0.122, cz: 0.004 },
      { y: 0.96, rx: wWaist + 0.014, rz: 0.106, cz: 0.005 },
    ];
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const stride = skirtSegs + 1;
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      const v = i / (sections.length - 1);
      for (let j = 0; j <= skirtSegs; j++) {
        const u = j / skirtSegs;
        const a = u * Math.PI * 2;
        const pleat = (1 - v) * Math.sin(u * Math.PI * 16) * 0.011;
        pos.push(Math.cos(a) * (s.rx + pleat), s.y, (s.cz ?? 0) + Math.sin(a) * (s.rz + pleat));
        uvs.push(u, 1 - v);
      }
    }
    for (let i = 0; i < sections.length - 1; i++) {
      for (let j = 0; j < skirtSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + j + 1;
        const d = i * stride + j + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    skirtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    skirtGeo.setIndex(idx);
    skirtGeo.computeVertexNormals();
    addShadowMesh(model, new THREE.Mesh(skirtGeo, mats.trousers));
  }

  /* ==================== 3. SHIRT + OUTER COAT / VEST + BELT ==================== */
  const shirtGeo = createLoft(
    [
      { y: 0.96, rx: wWaist + 0.016, rz: 0.110, cz: 0.008 },
      { y: 1.18, rx: wChest + 0.006, rz: zChest, cz: 0.012 },
      { y: 1.36, rx: 0.112, rz: 0.092, cz: 0.010 },
      { y: 1.425, rx: 0.064, rz: 0.064, cz: 0.007 },
    ],
    20
  );
  addShadowMesh(model, new THREE.Mesh(shirtGeo, mats.shirt));

  [-1, 1].forEach((side) => {
    const collarLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.046, 0.009), mats.shirt);
    collarLeaf.position.set(side * 0.027, 1.398, 0.070);
    collarLeaf.rotation.set(0.22, side * 0.42, side * -0.25);
    model.add(collarLeaf);
  });

  // Coat Upper Torso (or tailored vest)
  const coatUpperGeo = createLoft(
    [
      { y: 0.95, rx: wWaist + 0.024, rz: 0.122, cz: 0.006 },
      { y: 1.08, rx: wWaist + 0.040, rz: 0.132, cz: 0.010, frontSquash: 1.06 },
      { y: 1.24, rx: wShoulder + 0.016, rz: zChest + 0.020, cz: 0.010, frontSquash: isFemale ? 1.14 : 1.06 },
      { y: 1.35, rx: wShoulder + 0.018, rz: 0.120, cz: 0.002 },
      { y: 1.39, rx: wShoulder * 0.74, rz: 0.098, cz: -0.002 },
    ],
    26
  );
  addShadowMesh(model, new THREE.Mesh(coatUpperGeo, mats.coat));

  // Coat Flared A-Line Split Skirt (for all long coats)
  if (coatStyle.hasSkirt) {
    const buildCoatSkirtPanel = (startAngle: number, endAngle: number) => {
      const segsU = 14;
      const skirtBottomY = appearance.coat === 'naval_peacoat' ? 0.64 : 0.50;
      const bottomSpread = appearance.coat === 'naval_peacoat' ? 0.235 : isFemale ? 0.285 : 0.270;
      const sections: LoftSection[] = [
        { y: skirtBottomY, rx: bottomSpread, rz: bottomSpread * 0.75, cz: -0.005 },
        { y: (skirtBottomY + 0.96) * 0.46, rx: bottomSpread * 0.86, rz: bottomSpread * 0.64, cz: 0.0 },
        { y: (skirtBottomY + 0.96) * 0.74, rx: wHip + 0.042, rz: 0.146, cz: 0.004 },
        { y: 0.96, rx: wWaist + 0.026, rz: 0.124, cz: 0.006 },
      ];
      const pos: number[] = [];
      const uvs: number[] = [];
      const idx: number[] = [];
      const stride = segsU + 1;
      for (let i = 0; i < sections.length; i++) {
        const s = sections[i];
        const v = i / (sections.length - 1);
        for (let j = 0; j <= segsU; j++) {
          const t = j / segsU;
          const a = startAngle + (endAngle - startAngle) * t;
          const wave = (1 - v) * Math.sin(t * Math.PI * 5) * 0.009;
          pos.push(Math.cos(a) * (s.rx + wave), s.y, (s.cz ?? 0) + Math.sin(a) * (s.rz + wave));
          uvs.push(t, 1 - v);
        }
      }
      for (let i = 0; i < sections.length - 1; i++) {
        for (let j = 0; j < segsU; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + j + 1;
          const d = i * stride + j + 1;
          idx.push(a, b, c, a, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      addShadowMesh(model, new THREE.Mesh(geo, mats.coat));
    };
    buildCoatSkirtPanel(-Math.PI * 0.47, Math.PI * 0.45);
    buildCoatSkirtPanel(Math.PI * 0.55, Math.PI * 1.47);

    // Tall Upturned Detective Collar
    const collarSegs = 20;
    const colStart = -Math.PI * 1.32;
    const colEnd = Math.PI * 0.32;
    const colSecs: LoftSection[] = [
      { y: 1.36, rx: 0.110, rz: 0.096, cz: -0.002 },
      { y: 1.42, rx: 0.122, rz: 0.104, cz: -0.008 },
      { y: 1.472, rx: 0.135, rz: 0.114, cz: -0.014 },
    ];
    const cPos: number[] = [];
    const cUv: number[] = [];
    const cIdx: number[] = [];
    for (let i = 0; i < colSecs.length; i++) {
      const s = colSecs[i];
      for (let j = 0; j <= collarSegs; j++) {
        const t = j / collarSegs;
        const a = colStart + (colEnd - colStart) * t;
        cPos.push(Math.cos(a) * s.rx, s.y, (s.cz ?? 0) + Math.sin(a) * s.rz);
        cUv.push(t, i / (colSecs.length - 1));
      }
    }
    for (let i = 0; i < colSecs.length - 1; i++) {
      for (let j = 0; j < collarSegs; j++) {
        const a = i * (collarSegs + 1) + j;
        const b = (i + 1) * (collarSegs + 1) + j;
        cIdx.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    const collarGeo = new THREE.BufferGeometry();
    collarGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    collarGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    collarGeo.setIndex(cIdx);
    collarGeo.computeVertexNormals();
    addShadowMesh(model, new THREE.Mesh(collarGeo, mats.coat));
  }

  // Placket, Buttons, Chest Pocket
  const frontZ = isFemale ? 0.146 : 0.140;
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.39, 0.012), mats.coatDark);
  placket.position.set(0.004, 1.15, frontZ);
  placket.rotation.x = -0.04;
  model.add(placket);

  const btnMat = coatStyle.doubleBreasted ? mats.brass : mats.coatDark;
  [1.29, 1.19, 1.09, 0.99].forEach((by) => {
    if (coatStyle.doubleBreasted) {
      [-0.042, 0.042].forEach((bx) => {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.007, 10), btnMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(bx, by, frontZ + 0.006);
        model.add(btn);
      });
    } else {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 10), btnMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0.005, by, frontZ + 0.006);
      model.add(btn);
    }
  });

  if (!coatStyle.isVest) {
    const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.088, 0.015), mats.coat);
    chestPocket.position.set(0.088, 1.21, frontZ - 0.008);
    chestPocket.rotation.y = 0.25;
    model.add(chestPocket);

    const chestFlap = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.025, 0.018), mats.coatDark);
    chestFlap.position.set(0.089, 1.242, frontZ - 0.005);
    chestFlap.rotation.y = 0.25;
    model.add(chestFlap);
  }

  // Leather Waist Belt & Brass Buckle
  const beltGeo = createLoft(
    [
      { y: 0.942, rx: wWaist + 0.032, rz: 0.130, cz: 0.006 },
      { y: 0.988, rx: wWaist + 0.032, rz: 0.130, cz: 0.006 },
    ],
    24,
    false,
    false
  );
  addShadowMesh(model, new THREE.Mesh(beltGeo, mats.leather));

  const buckleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.054, 0.018), mats.brass);
  buckleFrame.position.set(-0.008, 0.965, 0.138);
  model.add(buckleFrame);

  /* ==================== 4. ARTICULATED ARMS, HANDS & STORM LANTERN ==================== */
  const sleeveMat = coatStyle.isVest ? mats.shirt : mats.coat;
  const cuffMat = coatStyle.isVest ? mats.shirt : mats.coatDark;
  const shoulderY = 1.32;
  const shoulderX = isFemale ? 0.165 : 0.188;

  const buildHandGroup = (isHoldingLantern: boolean) => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), mats.skin);
    palm.scale.set(0.85, 1.05, 0.48);
    hand.add(palm);

    const curl = isHoldingLantern ? 1.15 : 0.22;
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.015;
      const len = f === 1 || f === 2 ? 0.048 : 0.040;
      const finger = new THREE.Group();
      finger.position.set(fx, -0.032, 0.002);
      finger.rotation.x = curl;
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, len * 0.72, 4, 6), mats.skin);
      seg.position.y = -len * 0.36;
      finger.add(seg);
      hand.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.032, 4, 6), mats.skin);
    thumb.position.set(isHoldingLantern ? 0.030 : -0.030, -0.010, 0.014);
    thumb.rotation.set(isHoldingLantern ? 0.8 : 0.2, 0, isHoldingLantern ? -0.5 : 0.5);
    hand.add(thumb);
    return hand;
  };

  // RIGHT ARM (-X): Holds Brass Storm Lantern forward-outward (or rests naturally if lantern hidden)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-shoulderX, shoulderY, 0);
  model.add(rightArmPivot);

  const hasLantern = hasAcc('lantern');
  const rArmPoints = hasLantern
    ? [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.115, -0.165, 0.04),
        new THREE.Vector3(-0.215, -0.295, 0.115),
      ]
    : [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.055, -0.23, -0.01),
        new THREE.Vector3(-0.075, -0.44, 0.025),
      ];
  const rSleeveR = isFemale ? 0.052 : 0.060;
  addShadowMesh(
    rightArmPivot,
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rArmPoints), 16, rSleeveR, 14, false), sleeveMat)
  );

  const rEnd = rArmPoints[2];
  const rCuff = new THREE.Mesh(new THREE.CylinderGeometry(rSleeveR + 0.004, rSleeveR + 0.004, 0.038, 14), cuffMat);
  rCuff.position.copy(rEnd);
  rCuff.rotation.set(hasLantern ? 0.42 : 0.14, 0.1, hasLantern ? -0.62 : -0.10);
  rightArmPivot.add(rCuff);

  const rightHand = buildHandGroup(hasLantern);
  rightHand.position.set(
    rEnd.x + (hasLantern ? -0.032 : -0.008),
    rEnd.y + (hasLantern ? -0.032 : -0.052),
    rEnd.z + (hasLantern ? 0.024 : 0.008)
  );
  rightHand.rotation.set(hasLantern ? -0.35 : 0.08, hasLantern ? 0.55 : 0.22, hasLantern ? -0.52 : -0.10);
  rightArmPivot.add(rightHand);

  // Brass Storm Lantern attached cleanly to Right Arm Pivot
  const lanternLight = new THREE.PointLight(0xffb84a, hasLantern ? 4.0 : 1.4, 8.2, 1.65);
  if (hasLantern) {
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(rEnd.x - 0.042, rEnd.y - 0.295, rEnd.z + 0.034);
    rightArmPivot.add(lanternGroup);

    const baseProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.076, 0.0),
      new THREE.Vector2(0.080, 0.015),
      new THREE.Vector2(0.070, 0.032),
      new THREE.Vector2(0.066, 0.064),
      new THREE.Vector2(0.050, 0.080),
      new THREE.Vector2(0.044, 0.094),
    ];
    const lBase = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 18), mats.brass);
    lBase.position.y = -0.14;
    addShadowMesh(lanternGroup, lBase);

    const glassProfile = [
      new THREE.Vector2(0.042, 0.0),
      new THREE.Vector2(0.054, 0.035),
      new THREE.Vector2(0.058, 0.070),
      new THREE.Vector2(0.050, 0.110),
      new THREE.Vector2(0.038, 0.134),
    ];
    const lGlass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 18), mats.lanternGlass);
    lGlass.position.y = -0.045;
    lanternGroup.add(lGlass);

    const capProfile = [
      new THREE.Vector2(0.040, 0.0),
      new THREE.Vector2(0.064, 0.012),
      new THREE.Vector2(0.048, 0.035),
      new THREE.Vector2(0.031, 0.055),
      new THREE.Vector2(0.036, 0.070),
      new THREE.Vector2(0.021, 0.082),
      new THREE.Vector2(0.0, 0.085),
    ];
    const lTop = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 18), mats.brass);
    lTop.position.y = 0.090;
    addShadowMesh(lanternGroup, lTop);

    [-1, 1].forEach((side) => {
      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.062, -0.08, 0),
        new THREE.Vector3(side * 0.092, -0.02, 0),
        new THREE.Vector3(side * 0.088, 0.08, 0),
        new THREE.Vector3(side * 0.044, 0.144, 0),
      ]);
      lanternGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 14, 0.007, 8, false), mats.brass));
    });

    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const wireBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.136, 5), mats.brass);
      wireBar.position.set(Math.cos(ang) * 0.062, 0.022, Math.sin(ang) * 0.062);
      lanternGroup.add(wireBar);
    }

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.104, 0),
      new THREE.Vector3(-0.068, 0.212, 0),
      new THREE.Vector3(0.0, 0.255, 0),
      new THREE.Vector3(0.068, 0.212, 0),
      new THREE.Vector3(0.072, 0.104, 0),
    ]);
    lanternGroup.add(new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 16, 0.004, 6, false), mats.brass));

    if (haloTex) {
      const halo = new THREE.Sprite(
        trackMat(
          new THREE.SpriteMaterial({
            map: haloTex,
            color: 0xffd27a,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      halo.scale.set(0.62, 0.62, 1);
      halo.position.set(0, 0.02, 0);
      lanternGroup.add(halo);
    }

    lanternLight.position.set(0, 0.02, 0);
    lanternGroup.add(lanternLight);
  } else {
    lanternLight.position.set(0, 1.05, 0.35);
    model.add(lanternLight);
  }

  // LEFT ARM (+X): Relaxed along hip, swings during walk
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(shoulderX, shoulderY, 0);
  model.add(leftArmPivot);

  const lArmPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.056, -0.23, -0.01),
    new THREE.Vector3(0.078, -0.445, 0.022),
  ];
  addShadowMesh(
    leftArmPivot,
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lArmPoints), 16, rSleeveR, 14, false), sleeveMat)
  );
  const lCuff = new THREE.Mesh(new THREE.CylinderGeometry(rSleeveR + 0.004, rSleeveR + 0.004, 0.038, 14), cuffMat);
  lCuff.position.copy(lArmPoints[2]);
  lCuff.rotation.set(0.14, 0, 0.10);
  leftArmPivot.add(lCuff);

  const leftHand = buildHandGroup(false);
  leftHand.position.set(lArmPoints[2].x + 0.006, lArmPoints[2].y - 0.068, lArmPoints[2].z + 0.010);
  leftHand.rotation.set(0.08, -0.25, 0.12);
  leftArmPivot.add(leftHand);

  /* ==================== 5. HAIR & HEADGEAR ==================== */
  if (isFemale) {
    // Graceful sculpted crown + cascading waves along back & shoulders
    const hairCrownGeo = createLoft(
      [
        { y: 1.47, rx: 0.086, rz: 0.102, cz: -0.028 },
        { y: 1.54, rx: 0.095, rz: 0.112, cz: -0.016 },
        { y: 1.62, rx: 0.094, rz: 0.112, cz: -0.010 },
        { y: 1.678, rx: 0.072, rz: 0.088, cz: -0.008 },
        { y: 1.698, rx: 0.032, rz: 0.042, cz: -0.008 },
      ],
      22
    );
    addShadowMesh(model, new THREE.Mesh(hairCrownGeo, mats.hair));

    // Flowing back hair cascade over upper back
    const backCascade = createLoft(
      [
        { y: 1.24, rx: 0.095, rz: 0.032, cz: -0.132 },
        { y: 1.34, rx: 0.106, rz: 0.042, cz: -0.122 },
        { y: 1.44, rx: 0.096, rz: 0.052, cz: -0.098 },
        { y: 1.52, rx: 0.088, rz: 0.064, cz: -0.072 },
      ],
      18
    );
    addShadowMesh(model, new THREE.Mesh(backCascade, mats.hair));

    // Face-framing side locks + bangs
    [-1, 1].forEach((side) => {
      const lockCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.072, 1.615, 0.036),
        new THREE.Vector3(side * 0.088, 1.535, 0.048),
        new THREE.Vector3(side * 0.082, 1.435, 0.052),
      ]);
      addShadowMesh(
        model,
        new THREE.Mesh(new THREE.TubeGeometry(lockCurve, 12, 0.018, 8, false), mats.hair)
      );
    });
    const fBangs = [
      { x: -0.046, y: 1.608, z: 0.086, rx: 0.24, rz: 0.34, len: 0.048 },
      { x: -0.012, y: 1.614, z: 0.096, rx: 0.20, rz: 0.16, len: 0.045 },
      { x: 0.028, y: 1.612, z: 0.095, rx: 0.20, rz: -0.22, len: 0.048 },
      { x: 0.052, y: 1.602, z: 0.085, rx: 0.25, rz: -0.38, len: 0.046 },
    ];
    fBangs.forEach((st) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.015, st.len, 7), mats.hair);
      cone.position.set(st.x, st.y, st.z);
      cone.rotation.set(st.rx + Math.PI, 0, st.rz);
      model.add(cone);
    });
  } else {
    // Masculine 90s layered detective hair (from nv3d_8931aa21.html)
    const hairBackGeo = createLoft(
      [
        { y: 1.485, rx: 0.078, rz: 0.095, cz: -0.024 },
        { y: 1.545, rx: 0.094, rz: 0.112, cz: -0.016 },
        { y: 1.615, rx: 0.095, rz: 0.114, cz: -0.012 },
        { y: 1.672, rx: 0.076, rz: 0.092, cz: -0.008 },
        { y: 1.695, rx: 0.038, rz: 0.048, cz: -0.006 },
      ],
      20
    );
    addShadowMesh(model, new THREE.Mesh(hairBackGeo, mats.hair));

    const mStrands = [
      { x: -0.054, y: 1.602, z: 0.088, rx: 0.25, rz: 0.35, len: 0.044 },
      { x: -0.020, y: 1.608, z: 0.097, rx: 0.22, rz: 0.12, len: 0.042 },
      { x: 0.016, y: 1.608, z: 0.098, rx: 0.20, rz: -0.15, len: 0.045 },
      { x: 0.050, y: 1.600, z: 0.088, rx: 0.25, rz: -0.35, len: 0.044 },
      { x: -0.085, y: 1.565, z: 0.024, rx: 0.08, rz: 0.10, len: 0.046 },
      { x: 0.085, y: 1.565, z: 0.024, rx: 0.08, rz: -0.10, len: 0.046 },
      { x: -0.044, y: 1.515, z: -0.100, rx: -0.32, rz: 0.24, len: 0.052 },
      { x: 0.0, y: 1.508, z: -0.106, rx: -0.38, rz: 0.0, len: 0.055 },
      { x: 0.044, y: 1.515, z: -0.100, rx: -0.32, rz: -0.24, len: 0.052 },
    ];
    mStrands.forEach((st) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.014, st.len, 7), mats.hair);
      cone.position.set(st.x, st.y, st.z);
      cone.rotation.set(st.rx + Math.PI, 0, st.rz);
      model.add(cone);
    });
  }

  // HATS
  if (appearance.hat === 'flat_cap') {
    const capTex = getFabricTexture('#3b3f42', 'rgba(18, 20, 22, 0.26)', false);
    const capMat = trackMat(new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.86 }));
    const capCrownGeo = createLoft(
      [
        { y: 1.610, rx: 0.095, rz: 0.115, cz: -0.004 },
        { y: 1.648, rx: 0.116, rz: 0.132, cz: 0.008, frontSquash: 1.08 },
        { y: 1.692, rx: 0.104, rz: 0.122, cz: 0.005 },
        { y: 1.718, rx: 0.058, rz: 0.072, cz: -0.002 },
      ],
      24
    );
    addShadowMesh(model, new THREE.Mesh(capCrownGeo, capMat));

    const brimShape = new THREE.Shape();
    brimShape.absellipse(0, 0, 0.090, 0.066, 0, Math.PI, false, 0);
    const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.003,
    });
    brimGeo.rotateX(Math.PI / 2 + 0.16);
    const brimMesh = new THREE.Mesh(brimGeo, capMat);
    brimMesh.position.set(0, 1.630, 0.078);
    addShadowMesh(model, brimMesh);
  } else if (appearance.hat === 'captain') {
    const navyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b2b42, roughness: 0.65 }));
    const visorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.25, metalness: 0.2 }));
    const bandGeo = createLoft(
      [
        { y: 1.612, rx: 0.096, rz: 0.115, cz: -0.004 },
        { y: 1.652, rx: 0.098, rz: 0.118, cz: -0.002 },
        { y: 1.705, rx: 0.124, rz: 0.138, cz: 0.006 },
        { y: 1.724, rx: 0.088, rz: 0.102, cz: 0.004 },
      ],
      24
    );
    addShadowMesh(model, new THREE.Mesh(bandGeo, navyMat));

    const goldCord = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.008, 8, 22), mats.brass);
    goldCord.rotation.x = Math.PI / 2;
    goldCord.scale.set(0.95, 1.12, 1);
    goldCord.position.set(0, 1.640, -0.002);
    model.add(goldCord);

    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.020, 0), mats.brass);
    emblem.position.set(0, 1.678, 0.126);
    emblem.scale.set(1.1, 1.2, 0.45);
    model.add(emblem);

    const visorShape = new THREE.Shape();
    visorShape.absellipse(0, 0, 0.092, 0.064, 0, Math.PI, false, 0);
    const visorGeo = new THREE.ExtrudeGeometry(visorShape, { depth: 0.007, bevelEnabled: false });
    visorGeo.rotateX(Math.PI / 2 + 0.22);
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    visorMesh.position.set(0, 1.628, 0.080);
    addShadowMesh(model, visorMesh);
  } else if (appearance.hat === 'fedora') {
    const fedTex = getFabricTexture('#5a3e2c', 'rgba(26, 16, 10, 0.25)', false);
    const fedMat = trackMat(new THREE.MeshStandardMaterial({ map: fedTex, roughness: 0.85 }));
    const brimMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.168, 0.010, 26), fedMat);
    brimMesh.position.set(0, 1.628, 0.002);
    brimMesh.scale.set(0.96, 1, 1.12);
    brimMesh.rotation.x = 0.06;
    addShadowMesh(model, brimMesh);

    const crownGeo = createLoft(
      [
        { y: 1.628, rx: 0.098, rz: 0.116, cz: -0.002 },
        { y: 1.678, rx: 0.094, rz: 0.112, cz: -0.002 },
        { y: 1.732, rx: 0.076, rz: 0.095, cz: -0.004 },
      ],
      22
    );
    addShadowMesh(model, new THREE.Mesh(crownGeo, fedMat));

    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.099, 0.100, 0.024, 24), mats.leather);
    ribbon.scale.set(1, 1, 1.16);
    ribbon.position.set(0, 1.644, -0.002);
    model.add(ribbon);
  }

  /* ==================== 6. ACCESSORIES ==================== */
  // 6A. Crossbody Leather Satchel + Clue Notebook (Left Hip +X)
  if (hasAcc('satchel')) {
    const strapPoints = [
      new THREE.Vector3(0.205, 0.90, 0.03),
      new THREE.Vector3(0.145, 1.00, 0.145),
      new THREE.Vector3(0.032, 1.15, 0.154),
      new THREE.Vector3(-0.085, 1.31, 0.115),
      new THREE.Vector3(-0.118, 1.385, 0.005),
      new THREE.Vector3(-0.088, 1.31, -0.118),
      new THREE.Vector3(0.042, 1.14, -0.145),
      new THREE.Vector3(0.158, 0.98, -0.115),
      new THREE.Vector3(0.205, 0.90, -0.04),
    ];
    addShadowMesh(model, new THREE.Mesh(createFlatStrap(strapPoints, 0.036, 0.008, 42), mats.leather));

    const satchelGroup = new THREE.Group();
    satchelGroup.position.set(isFemale ? 0.215 : 0.228, 0.815, 0.015);
    satchelGroup.rotation.set(0.05, 0.12, 0.16);
    model.add(satchelGroup);

    addShadowMesh(satchelGroup, new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.192, 0.232), mats.leather));
    const bagFlap = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.122, 0.240), mats.leather);
    bagFlap.position.set(0.008, 0.042, 0);
    bagFlap.rotation.z = -0.05;
    addShadowMesh(satchelGroup, bagFlap);

    const bagBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.034, 0.026), mats.brass);
    bagBuckle.position.set(0.050, -0.018, 0);
    satchelGroup.add(bagBuckle);

    const nbCover = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.108, 0.082), mats.notebookCover);
    nbCover.position.set(-0.016, 0.106, 0.044);
    nbCover.rotation.set(0.18, 0, 0.14);
    satchelGroup.add(nbCover);

    const nbPages = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.104, 0.079), mats.paper);
    nbPages.position.set(-0.012, 0.110, 0.045);
    nbPages.rotation.set(0.18, 0, 0.14);
    satchelGroup.add(nbPages);
  }

  // 6B. Warm Sea-Breeze Scarf (Crimson Wool)
  if (hasAcc('scarf')) {
    const scarfWrap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.034, 10, 22), mats.scarf);
    scarfWrap.rotation.x = Math.PI / 2 + 0.08;
    scarfWrap.position.set(0, 1.388, 0.008);
    addShadowMesh(model, scarfWrap);

    const scarfTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.042, 1.375, 0.088),
      new THREE.Vector3(-0.058, 1.24, 0.148),
      new THREE.Vector3(-0.045, 1.09, 0.146),
    ]);
    addShadowMesh(model, new THREE.Mesh(createFlatStrap(scarfTailCurve.getPoints(10), 0.068, 0.014, 16), mats.scarf));
  }

  // 6C. Vintage Brass Round Glasses
  if (hasAcc('glasses')) {
    const glassesGroup = new THREE.Group();
    glassesGroup.position.set(0, 1.562, 0.108);
    model.add(glassesGroup);

    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0026, 8, 18), mats.brass);
      rim.position.x = side * 0.031;
      glassesGroup.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.019, 16), mats.glassLens);
      lens.position.set(side * 0.031, 0, 0.001);
      glassesGroup.add(lens);

      const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.105, 6), mats.brass);
      temple.rotation.x = Math.PI / 2;
      temple.position.set(side * 0.052, 0, -0.052);
      glassesGroup.add(temple);
    });
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.022, 6), mats.brass);
    bridge.rotation.z = Math.PI / 2;
    glassesGroup.add(bridge);
  }

  // 6D. Brass Pocket Compass & Maritime Spyglass on Right Belt (-X)
  if (hasAcc('spyglass')) {
    const gearGroup = new THREE.Group();
    gearGroup.position.set(-(wWaist + 0.052), 0.915, 0.045);
    gearGroup.rotation.set(0.22, 0.35, -0.18);
    model.add(gearGroup);

    const spy = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.145, 12), mats.brass);
    addShadowMesh(gearGroup, spy);

    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.024, 0.068, 12), mats.leather);
    wrap.position.y = -0.012;
    gearGroup.add(wrap);

    const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 14), mats.brass);
    compass.rotation.z = Math.PI / 2;
    compass.position.set(-0.012, 0.035, 0.042);
    gearGroup.add(compass);
  }

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    ownedMaterials.forEach((m) => m.dispose());
  };

  return {
    group: root,
    leftLeg: leftLegPivot,
    rightLeg: rightLegPivot,
    leftArm: leftArmPivot,
    rightArm: rightArmPivot,
    lanternLight,
    dispose,
  };
}
