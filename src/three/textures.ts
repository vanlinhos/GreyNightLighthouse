import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodFloor: THREE.CanvasTexture;
  hullWall: THREE.CanvasTexture;
  ironFloor: THREE.CanvasTexture;
  stoneDomeFloor: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  seaChart: THREE.CanvasTexture;
  skyVista: THREE.CanvasTexture;
  stormVista: THREE.CanvasTexture;
  runeRing: THREE.CanvasTexture;
  beamGradient: THREE.CanvasTexture;
  warmHalo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function configureLinearTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Deterministic hash for subtle stylized stone variation
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Stylized Beveled Carved Slate-Blue Sanctuary Stone Floor + Matching Bump Map
  const [stoneC, stoneCtx] = makeCanvas(512, 512);
  const [bumpC, bumpCtx] = makeCanvas(512, 512);

  stoneCtx.fillStyle = '#1C2536';
  stoneCtx.fillRect(0, 0, 512, 512);
  bumpCtx.fillStyle = '#181818';
  bumpCtx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const tileSize = 512 / tiles;
  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const px = tx * tileSize;
      const py = ty * tileSize;
      const h = hash2d(tx + 3, ty + 7);
      const r = Math.round(62 + h * 15);
      const g = Math.round(78 + h * 16);
      const b = Math.round(106 + h * 18);

      // Base beveled stone tile
      const grad = stoneCtx.createLinearGradient(px, py, px + tileSize, py + tileSize);
      grad.addColorStop(0, `rgb(${r + 12}, ${g + 13}, ${b + 14})`);
      grad.addColorStop(0.5, `rgb(${r}, ${g}, ${b})`);
      grad.addColorStop(1, `rgb(${r - 12}, ${g - 12}, ${b - 10})`);
      stoneCtx.fillStyle = grad;
      stoneCtx.fillRect(px + 3, py + 3, tileSize - 6, tileSize - 6);

      // Top & left crisp specular bevel edge
      stoneCtx.fillStyle = 'rgba(182, 208, 244, 0.24)';
      stoneCtx.fillRect(px + 3, py + 3, tileSize - 6, 3);
      stoneCtx.fillRect(px + 3, py + 3, 3, tileSize - 6);

      // Bottom & right recessed bevel shadow
      stoneCtx.fillStyle = 'rgba(12, 18, 30, 0.42)';
      stoneCtx.fillRect(px + 3, py + tileSize - 6, tileSize - 6, 3);
      stoneCtx.fillRect(px + tileSize - 6, py + 3, 3, tileSize - 6);

      // Subtle painted stone brush mottling
      for (let m = 0; m < 10; m++) {
        const mx = px + 10 + hash2d(tx * 17 + m, ty * 13) * (tileSize - 24);
        const my = py + 10 + hash2d(tx * 11, ty * 19 + m) * (tileSize - 24);
        const mw = 8 + hash2d(m, tx + ty) * 18;
        stoneCtx.fillStyle = m % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(10,16,28,0.06)';
        stoneCtx.fillRect(mx, my, mw, 4);
      }

      // Matching raised tile face in bump map
      bumpCtx.fillStyle = '#B8B8B8';
      bumpCtx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
      bumpCtx.strokeStyle = '#707070';
      bumpCtx.lineWidth = 3;
      bumpCtx.strokeRect(px + 4, py + 4, tileSize - 8, tileSize - 8);

      // Carved sanctuary diamond inlay on alternating tiles
      if ((tx + ty) % 2 === 1) {
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2;
        const rad = tileSize * 0.2;
        stoneCtx.strokeStyle = 'rgba(148, 178, 218, 0.22)';
        stoneCtx.lineWidth = 2;
        stoneCtx.beginPath();
        stoneCtx.moveTo(cx, cy - rad);
        stoneCtx.lineTo(cx + rad, cy);
        stoneCtx.lineTo(cx, cy + rad);
        stoneCtx.lineTo(cx - rad, cy);
        stoneCtx.closePath();
        stoneCtx.stroke();

        stoneCtx.strokeStyle = 'rgba(16, 22, 34, 0.36)';
        stoneCtx.lineWidth = 1.5;
        stoneCtx.beginPath();
        stoneCtx.moveTo(cx, cy - rad + 2);
        stoneCtx.lineTo(cx + rad - 2, cy);
        stoneCtx.lineTo(cx, cy + rad - 2);
        stoneCtx.lineTo(cx - rad + 2, cy);
        stoneCtx.closePath();
        stoneCtx.stroke();

        bumpCtx.strokeStyle = '#555555';
        bumpCtx.lineWidth = 2;
        bumpCtx.beginPath();
        bumpCtx.moveTo(cx, cy - rad);
        bumpCtx.lineTo(cx + rad, cy);
        bumpCtx.lineTo(cx, cy + rad);
        bumpCtx.lineTo(cx - rad, cy);
        bumpCtx.closePath();
        bumpCtx.stroke();
      }
    }
  }
  const stoneDomeFloor = configureColorTexture(stoneC, 3, 2.25, maxAnisotropy);
  const stoneBump = configureLinearTexture(bumpC, 3, 2.25, maxAnisotropy);

  // 2. Stylized Gilded Mahogany & Oak Ship Deck Floor
  const [woodC, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#2A2429';
  woodCtx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const h = hash2d(row, 11);
    const toneA = row % 2 === 0 ? '#4B3930' : '#40312B';
    const toneB = row % 2 === 0 ? '#3E2F28' : '#352823';
    const pGrad = woodCtx.createLinearGradient(0, y, 512, y + plankH);
    pGrad.addColorStop(0, toneA);
    pGrad.addColorStop(1, toneB);
    woodCtx.fillStyle = pGrad;
    woodCtx.fillRect(0, y + 2, 512, plankH - 4);

    // Specular plank top bevel
    woodCtx.fillStyle = 'rgba(235, 198, 152, 0.12)';
    woodCtx.fillRect(0, y + 2, 512, 2);

    // Rich wood grain lines
    for (let g = 0; g < 8; g++) {
      woodCtx.fillStyle = g % 2 === 0 ? 'rgba(22, 14, 10, 0.2)' : 'rgba(204, 158, 108, 0.05)';
      woodCtx.fillRect(0, y + 8 + g * 6, 512, 2);
    }

    // Dark plank seam
    woodCtx.fillStyle = '#18141A';
    woodCtx.fillRect(0, y, 512, 3);

    // Cross joint + brass rivets
    const jointX = Math.round(((row * 163 + h * 40) % 360) + 64);
    woodCtx.fillStyle = '#18141A';
    woodCtx.fillRect(jointX, y, 3, plankH);
    woodCtx.fillStyle = '#B88C44';
    woodCtx.fillRect(jointX - 10, y + 10, 4, 4);
    woodCtx.fillRect(jointX - 10, y + plankH - 14, 4, 4);
    woodCtx.fillRect(jointX + 9, y + 10, 4, 4);
    woodCtx.fillRect(jointX + 9, y + plankH - 14, 4, 4);
  }
  const woodFloor = configureColorTexture(woodC, 3.5, 2.8, maxAnisotropy);

  // 3. Stylized Gilded Slate-Steel Engine Deck
  const [ironC, ironCtx] = makeCanvas(512, 512);
  ironCtx.fillStyle = '#202B3D';
  ironCtx.fillRect(0, 0, 512, 512);
  for (let py = 0; py < 2; py++) {
    for (let px = 0; px < 2; px++) {
      const x = px * 256;
      const y = py * 256;
      const g = ironCtx.createLinearGradient(x, y, x + 256, y + 256);
      g.addColorStop(0, '#3C4D68');
      g.addColorStop(1, '#2D3B52');
      ironCtx.fillStyle = g;
      ironCtx.fillRect(x + 4, y + 4, 248, 248);

      ironCtx.strokeStyle = 'rgba(170, 200, 240, 0.2)';
      ironCtx.lineWidth = 3;
      ironCtx.strokeRect(x + 8, y + 8, 240, 240);

      // Corner brass bolts
      ironCtx.fillStyle = '#C99848';
      [
        [x + 20, y + 20],
        [x + 236, y + 20],
        [x + 20, y + 236],
        [x + 236, y + 236],
      ].forEach(([bx, by]) => {
        ironCtx.beginPath();
        ironCtx.arc(bx, by, 5, 0, Math.PI * 2);
        ironCtx.fill();
      });

      // Subtle diamond plate center accent
      ironCtx.strokeStyle = 'rgba(218, 174, 92, 0.16)';
      ironCtx.lineWidth = 2;
      ironCtx.beginPath();
      ironCtx.moveTo(x + 128, y + 84);
      ironCtx.lineTo(x + 172, y + 128);
      ironCtx.lineTo(x + 128, y + 172);
      ironCtx.lineTo(x + 84, y + 128);
      ironCtx.closePath();
      ironCtx.stroke();
    }
  }
  const ironFloor = configureColorTexture(ironC, 3, 2.4, maxAnisotropy);

  // 4. Sculpted Gilded Slate Sanctuary Wall Paneling
  const [wallC, wallCtx] = makeCanvas(512, 512);
  wallCtx.fillStyle = '#2B384F';
  wallCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    const wg = wallCtx.createLinearGradient(x, 0, x + 128, 0);
    wg.addColorStop(0, '#364662');
    wg.addColorStop(0.5, '#2E3C54');
    wg.addColorStop(1, '#253146');
    wallCtx.fillStyle = wg;
    wallCtx.fillRect(x + 4, 24, 120, 464);

    // Recessed architectural stone panel
    wallCtx.fillStyle = '#212C40';
    wallCtx.fillRect(x + 18, 62, 92, 180);
    wallCtx.fillRect(x + 18, 278, 92, 168);

    // Beveled highlight frame inside recessed panels
    wallCtx.strokeStyle = 'rgba(154, 184, 224, 0.22)';
    wallCtx.lineWidth = 3;
    wallCtx.strokeRect(x + 18, 62, 92, 180);
    wallCtx.strokeRect(x + 18, 278, 92, 168);

    // Subtle vertical pilaster seam
    wallCtx.fillStyle = '#172030';
    wallCtx.fillRect(x, 0, 5, 512);
  }
  // Upper & mid carved molding bands with subtle gold trim
  wallCtx.fillStyle = '#1B2538';
  wallCtx.fillRect(0, 0, 512, 24);
  wallCtx.fillRect(0, 250, 512, 18);
  wallCtx.fillRect(0, 468, 512, 44);
  wallCtx.fillStyle = '#B8893D';
  wallCtx.fillRect(0, 22, 512, 4);
  wallCtx.fillRect(0, 256, 512, 4);
  wallCtx.fillRect(0, 466, 512, 4);
  const hullWall = configureColorTexture(wallC, 3, 1, maxAnisotropy);

  // 5. Ornate Beveled Walnut & Brass Cargo Crate / Chest Wood
  const [crateC, crateCtx] = makeCanvas(256, 256);
  crateCtx.fillStyle = '#5C3B22';
  crateCtx.fillRect(0, 0, 256, 256);
  // Inner recessed panel
  const cg = crateCtx.createLinearGradient(0, 0, 256, 256);
  cg.addColorStop(0, '#7D512E');
  cg.addColorStop(1, '#58371E');
  crateCtx.fillStyle = cg;
  crateCtx.fillRect(22, 22, 212, 212);
  for (let i = 0; i < 4; i++) {
    crateCtx.fillStyle = 'rgba(30, 16, 8, 0.24)';
    crateCtx.fillRect(24, 26 + i * 52, 208, 3);
  }
  // Outer heavy border + gold inner trim
  crateCtx.strokeStyle = '#3B2312';
  crateCtx.lineWidth = 18;
  crateCtx.strokeRect(9, 9, 238, 238);
  crateCtx.strokeStyle = '#D9A546';
  crateCtx.lineWidth = 5;
  crateCtx.strokeRect(24, 24, 208, 208);
  // Subtle ornate diamond emblem in center
  crateCtx.strokeStyle = '#E5B454';
  crateCtx.lineWidth = 4;
  crateCtx.beginPath();
  crateCtx.moveTo(128, 78);
  crateCtx.lineTo(178, 128);
  crateCtx.lineTo(128, 178);
  crateCtx.lineTo(78, 128);
  crateCtx.closePath();
  crateCtx.stroke();
  const crateWood = configureColorTexture(crateC, 1, 1, maxAnisotropy);

  // 6. Nautical Sea Chart Map
  const [mapC, mapCtx] = makeCanvas(256, 128);
  mapCtx.fillStyle = '#E6D8B8';
  mapCtx.fillRect(0, 0, 256, 128);
  mapCtx.strokeStyle = 'rgba(62, 82, 108, 0.26)';
  mapCtx.lineWidth = 1;
  for (let x = 16; x < 256; x += 24) {
    mapCtx.beginPath();
    mapCtx.moveTo(x, 0);
    mapCtx.lineTo(x, 128);
    mapCtx.stroke();
  }
  for (let y = 16; y < 128; y += 24) {
    mapCtx.beginPath();
    mapCtx.moveTo(0, y);
    mapCtx.lineTo(256, y);
    mapCtx.stroke();
  }
  mapCtx.fillStyle = '#BA9F72';
  mapCtx.beginPath();
  mapCtx.arc(48, 64, 28, 0, Math.PI * 2);
  mapCtx.fill();
  mapCtx.strokeStyle = '#C6403A';
  mapCtx.lineWidth = 3;
  mapCtx.beginPath();
  mapCtx.moveTo(45, 70);
  mapCtx.lineTo(155, 52);
  mapCtx.lineTo(212, 84);
  mapCtx.stroke();
  mapCtx.strokeStyle = '#9E7328';
  mapCtx.lineWidth = 2;
  mapCtx.beginPath();
  mapCtx.arc(198, 36, 18, 0, Math.PI * 2);
  mapCtx.stroke();
  const seaChart = configureColorTexture(mapC, 1, 1, maxAnisotropy, true);

  // 7. Panoramic Luminous Azure Sky & Misty Mountain-Sea Vista (matching reference backdrop)
  const [skyC, skyCtx] = makeCanvas(1024, 512);
  const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0, '#3D84DA');
  skyGrad.addColorStop(0.38, '#6DB7F5');
  skyGrad.addColorStop(0.72, '#BBE3FF');
  skyGrad.addColorStop(1, '#E8F6FF');
  skyCtx.fillStyle = skyGrad;
  skyCtx.fillRect(0, 0, 1024, 512);

  // Soft radiant sun-haze behind clouds
  const sunGrad = skyCtx.createRadialGradient(512, 230, 20, 512, 240, 390);
  sunGrad.addColorStop(0, 'rgba(255, 253, 240, 0.72)');
  sunGrad.addColorStop(0.45, 'rgba(186, 232, 255, 0.35)');
  sunGrad.addColorStop(1, 'rgba(120, 192, 255, 0)');
  skyCtx.fillStyle = sunGrad;
  skyCtx.fillRect(0, 0, 1024, 512);

  // Distant misty mountain spires (back layer)
  const drawPeaks = (
    peaks: Array<[number, number, number]>,
    fillTop: string,
    fillBottom: string
  ) => {
    const mg = skyCtx.createLinearGradient(0, 160, 0, 512);
    mg.addColorStop(0, fillTop);
    mg.addColorStop(1, fillBottom);
    skyCtx.fillStyle = mg;
    skyCtx.beginPath();
    skyCtx.moveTo(0, 512);
    peaks.forEach(([px, py, w]) => {
      skyCtx.lineTo(px - w, 460);
      skyCtx.lineTo(px - w * 0.35, py + 40);
      skyCtx.lineTo(px, py);
      skyCtx.lineTo(px + w * 0.42, py + 52);
      skyCtx.lineTo(px + w, 460);
    });
    skyCtx.lineTo(1024, 512);
    skyCtx.closePath();
    skyCtx.fill();
  };

  drawPeaks(
    [
      [140, 200, 160],
      [340, 230, 150],
      [660, 195, 170],
      [880, 215, 165],
    ],
    '#6B9BD6',
    '#9CC6F2'
  );
  drawPeaks(
    [
      [90, 255, 130],
      [280, 285, 115],
      [740, 260, 135],
      [940, 270, 125],
    ],
    '#4A74B3',
    '#7CAAD9'
  );

  // Floating sunlit sea-cloud puffs
  const drawCloud = (cx: number, cy: number, scale: number, alpha: number) => {
    skyCtx.fillStyle = `rgba(244, 251, 255, ${alpha})`;
    [
      [0, 0, 54],
      [-46, 12, 38],
      [48, 10, 42],
      [-20, -18, 34],
      [24, -14, 32],
    ].forEach(([dx, dy, rad]) => {
      skyCtx.beginPath();
      skyCtx.arc(cx + dx * scale, cy + dy * scale, rad * scale, 0, Math.PI * 2);
      skyCtx.fill();
    });
  };
  drawCloud(190, 355, 1.35, 0.78);
  drawCloud(430, 370, 1.25, 0.82);
  drawCloud(640, 360, 1.4, 0.76);
  drawCloud(870, 355, 1.3, 0.8);
  drawCloud(250, 135, 0.9, 0.48);
  drawCloud(760, 120, 0.95, 0.46);

  // Soft lower horizon mist band
  const mistGrad = skyCtx.createLinearGradient(0, 360, 0, 512);
  mistGrad.addColorStop(0, 'rgba(218, 240, 255, 0)');
  mistGrad.addColorStop(1, 'rgba(222, 242, 255, 0.88)');
  skyCtx.fillStyle = mistGrad;
  skyCtx.fillRect(0, 360, 1024, 152);
  const skyVista = configureColorTexture(skyC, 1, 1, maxAnisotropy, true);

  // 8. Dramatic Twilight Maritime Vista (for deeper/storm chapters)
  const [stormC, stormCtx] = makeCanvas(1024, 512);
  const stGrad = stormCtx.createLinearGradient(0, 0, 0, 512);
  stGrad.addColorStop(0, '#1B345E');
  stGrad.addColorStop(0.45, '#335D94');
  stGrad.addColorStop(0.78, '#6293C8');
  stGrad.addColorStop(1, '#9CC5E8');
  stormCtx.fillStyle = stGrad;
  stormCtx.fillRect(0, 0, 1024, 512);

  const moonGlow = stormCtx.createRadialGradient(512, 210, 14, 512, 210, 300);
  moonGlow.addColorStop(0, 'rgba(232, 246, 255, 0.65)');
  moonGlow.addColorStop(0.5, 'rgba(130, 186, 240, 0.25)');
  moonGlow.addColorStop(1, 'rgba(54, 96, 150, 0)');
  stormCtx.fillStyle = moonGlow;
  stormCtx.fillRect(0, 0, 1024, 512);

  stormCtx.fillStyle = '#26446E';
  stormCtx.beginPath();
  stormCtx.moveTo(0, 512);
  stormCtx.lineTo(150, 255);
  stormCtx.lineTo(310, 340);
  stormCtx.lineTo(480, 270);
  stormCtx.lineTo(710, 250);
  stormCtx.lineTo(890, 310);
  stormCtx.lineTo(1024, 260);
  stormCtx.lineTo(1024, 512);
  stormCtx.closePath();
  stormCtx.fill();

  const stMist = stormCtx.createLinearGradient(0, 350, 0, 512);
  stMist.addColorStop(0, 'rgba(146, 196, 236, 0)');
  stMist.addColorStop(1, 'rgba(170, 214, 245, 0.62)');
  stormCtx.fillStyle = stMist;
  stormCtx.fillRect(0, 350, 1024, 162);
  const stormVista = configureColorTexture(stormC, 1, 1, maxAnisotropy, true);

  // 9. Luminous Cyan Runic Astronomical Floor Ring Texture (Hero Centerpiece)
  const [runeC, runeCtx] = makeCanvas(512, 512);
  runeCtx.clearRect(0, 0, 512, 512);
  const rc = 256;

  // Soft outer cyan floor glow
  const rGlow = runeCtx.createRadialGradient(rc, rc, 48, rc, rc, 248);
  rGlow.addColorStop(0, 'rgba(195, 248, 255, 0.55)');
  rGlow.addColorStop(0.45, 'rgba(92, 224, 255, 0.28)');
  rGlow.addColorStop(0.82, 'rgba(56, 196, 242, 0.14)');
  rGlow.addColorStop(1, 'rgba(56, 196, 242, 0)');
  runeCtx.fillStyle = rGlow;
  runeCtx.fillRect(0, 0, 512, 512);

  // 3 Concentric luminous rings
  [104, 166, 228].forEach((rad, idx) => {
    runeCtx.strokeStyle = idx === 2 ? 'rgba(220, 252, 255, 0.96)' : 'rgba(142, 236, 255, 0.9)';
    runeCtx.lineWidth = idx === 2 ? 7 : 5;
    runeCtx.beginPath();
    runeCtx.arc(rc, rc, rad, 0, Math.PI * 2);
    runeCtx.stroke();

    // Inner hairline echo
    runeCtx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    runeCtx.lineWidth = 1.5;
    runeCtx.beginPath();
    runeCtx.arc(rc, rc, rad - 9, 0, Math.PI * 2);
    runeCtx.stroke();
  });

  // Cardinal 4-point star diamonds & astronomical rune ticks
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isCardinal = i % 6 === 0;
    const r0 = isCardinal ? 110 : 172;
    const r1 = isCardinal ? 236 : 218;
    runeCtx.strokeStyle = isCardinal ? 'rgba(235, 253, 255, 0.92)' : 'rgba(140, 234, 255, 0.6)';
    runeCtx.lineWidth = isCardinal ? 3 : 2;
    runeCtx.beginPath();
    runeCtx.moveTo(rc + Math.cos(a) * r0, rc + Math.sin(a) * r0);
    runeCtx.lineTo(rc + Math.cos(a) * r1, rc + Math.sin(a) * r1);
    runeCtx.stroke();

    if (i % 3 === 0) {
      const mx = rc + Math.cos(a) * 197;
      const my = rc + Math.sin(a) * 197;
      runeCtx.fillStyle = '#E8FCFF';
      runeCtx.beginPath();
      runeCtx.arc(mx, my, isCardinal ? 6 : 3.5, 0, Math.PI * 2);
      runeCtx.fill();
    }
  }
  const runeRing = configureColorTexture(runeC, 1, 1, maxAnisotropy, true);

  // 10. Volumetric Cyan Light Beam Vertical Fade Texture
  const [beamC, beamCtx] = makeCanvas(128, 256);
  const bGrad = beamCtx.createLinearGradient(0, 256, 0, 0);
  bGrad.addColorStop(0, 'rgba(230, 253, 255, 0.95)');
  bGrad.addColorStop(0.22, 'rgba(134, 234, 255, 0.78)');
  bGrad.addColorStop(0.65, 'rgba(92, 206, 255, 0.36)');
  bGrad.addColorStop(1, 'rgba(92, 206, 255, 0.04)');
  beamCtx.fillStyle = bGrad;
  beamCtx.fillRect(0, 0, 128, 256);
  // Subtle vertical light striations inside the beam
  for (let s = 0; s < 7; s++) {
    const sx = 10 + s * 18;
    const sg = beamCtx.createLinearGradient(sx, 0, sx + 10, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    beamCtx.fillStyle = sg;
    beamCtx.fillRect(sx, 0, 10, 256);
  }
  const beamGradient = configureColorTexture(beamC, 1, 1, maxAnisotropy, true);

  // 11. Warm Golden Sconce / Lantern Halo Sprite
  const [haloC, haloCtx] = makeCanvas(128, 128);
  const hGrad = haloCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  hGrad.addColorStop(0, 'rgba(255, 245, 205, 0.95)');
  hGrad.addColorStop(0.28, 'rgba(255, 192, 78, 0.52)');
  hGrad.addColorStop(0.65, 'rgba(245, 146, 36, 0.16)');
  hGrad.addColorStop(1, 'rgba(245, 146, 36, 0)');
  haloCtx.fillStyle = hGrad;
  haloCtx.fillRect(0, 0, 128, 128);
  const warmHalo = configureColorTexture(haloC, 1, 1, maxAnisotropy, true);

  // 12. Soft Radial Contact Shadow
  const [shadC, shadCtx] = makeCanvas(128, 128);
  const grad = shadCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.65)');
  grad.addColorStop(0.55, 'rgba(6, 10, 18, 0.28)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0)');
  shadCtx.fillStyle = grad;
  shadCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadC);
  contactShadow.needsUpdate = true;

  return {
    woodFloor,
    hullWall,
    ironFloor,
    stoneDomeFloor,
    stoneBump,
    crateWood,
    seaChart,
    skyVista,
    stormVista,
    runeRing,
    beamGradient,
    warmHalo,
    contactShadow,
    dispose: () => {
      woodFloor.dispose();
      hullWall.dispose();
      ironFloor.dispose();
      stoneDomeFloor.dispose();
      stoneBump.dispose();
      crateWood.dispose();
      seaChart.dispose();
      skyVista.dispose();
      stormVista.dispose();
      runeRing.dispose();
      beamGradient.dispose();
      warmHalo.dispose();
      contactShadow.dispose();
    },
  };
}
