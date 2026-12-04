import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Compass,
  Eye,
  Footprints,
  Home,
  MapPin,
  Sailboat,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CharacterAppearance } from '../game/characterConfig';
import { buildSculptedCharacter, SculptedPlayerRig } from '../three/characterBuilder';
import {
  buildExpandedChapter2Island,
  getWalkableSurfaceY,
  ISLAND_LANDMARKS,
  isWalkableIslandPoint,
} from '../three/chapter2IslandBuilder';

interface Chapter2BoatWorldProps {
  characterAppearance: CharacterAppearance;
  muted: boolean;
  onToggleMute: () => void;
  onReturnTitle: () => void;
}

type RepairPartId = 'hull' | 'mast' | 'engine' | 'helm';
type BoatPlayPhase = 'beach_repair' | 'launched_shore' | 'walk_deck' | 'sail';
type Chapter2CamView = 'third_person' | 'wide' | 'first_person';

interface RepairPartSpec {
  id: RepairPartId;
  label: string;
  shortLabel: string;
  doneNote: string;
  stationPos: [number, number];
}

const REPAIR_PARTS: RepairPartSpec[] = [
  {
    id: 'hull',
    label: 'Vá Thân Vỏ Gỗ',
    shortLabel: 'Thân vỏ',
    doneNote: 'Đã đóng kín ván sồi & đinh đồng chống thấm!',
    stationPos: [3.1, 1.8],
  },
  {
    id: 'mast',
    label: 'Dựng Cột & Căng Buồm',
    shortLabel: 'Cột buồm',
    doneNote: 'Cột buồm đã dựng thẳng, cánh buồm trắng sẵn sàng đón gió!',
    stationPos: [-3.1, 1.2],
  },
  {
    id: 'engine',
    label: 'Sửa Động Cơ Hơi Nước',
    shortLabel: 'Động cơ',
    doneNote: 'Nồi hơi & ống khói đồng đã vận hành êm ái!',
    stationPos: [-2.8, 4.4],
  },
  {
    id: 'helm',
    label: 'Khôi Phục Bánh Lái',
    shortLabel: 'Bánh lái',
    doneNote: 'Bánh lái gỗ & la bàn đồng trên boong đã khớp chuẩn!',
    stationPos: [2.8, 4.4],
  },
];

const SEA_BUOYS: { id: string; name: string; x: number; z: number }[] = [
  { id: 'b1', name: 'Phao Rạn San Hô Bắc', x: -24, z: -34 },
  { id: 'b2', name: 'Phao Luồng Đông Hải', x: 76, z: -26 },
  { id: 'b3', name: 'Phao Vịnh Chài Tây', x: -124, z: 36 },
  { id: 'b4', name: 'Phao Vách Đá Đông', x: 132, z: 112 },
  { id: 'b5', name: 'Phao Mũi Hải Đăng', x: -126, z: 158 },
  { id: 'b6', name: 'Phao Chân Trời Nam Hải', x: 18, z: 234 },
];

// Pre-allocated math helpers outside render loop
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCur = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _deckPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.92);
const _hitPoint = new THREE.Vector3();
const _localPoint = new THREE.Vector3();
const _fpWorldEye = new THREE.Vector3();
const _fpBoatLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralWoodTex(hex1: string, hex2: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = hex1;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? hex1 : hex2;
    ctx.fillRect(0, i * 32, 256, 30);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, i * 32 + 30, 256, 2);
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect((i * 73) % 256, (i * 37) % 256, 28, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRadialTex(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Chapter2BoatWorld: React.FC<Chapter2BoatWorldProps> = ({
  characterAppearance,
  muted,
  onToggleMute,
  onReturnTitle,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [repaired, setRepaired] = useState<Record<RepairPartId, boolean>>({
    hull: false,
    mast: false,
    engine: false,
    helm: false,
  });
  const [phase, setPhase] = useState<BoatPlayPhase>('beach_repair');
  const [nearbyPart, setNearbyPart] = useState<RepairPartId | null>(null);
  const [camView, setCamView] = useState<Chapter2CamView>('third_person');
  const [speedKnots, setSpeedKnots] = useState(0);
  const [discoveredBuoys, setDiscoveredBuoys] = useState<string[]>([]);
  const [discoveredLandmarks, setDiscoveredLandmarks] = useState<string[]>([]);
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null);
  const [webglError, setWebglError] = useState(false);

  const repairedRef = useRef(repaired);
  const phaseRef = useRef(phase);
  const camViewRef = useRef<Chapter2CamView>(camView);
  const appearanceRef = useRef(characterAppearance);
  const discoveredBuoysRef = useRef<Set<string>>(new Set());
  const discoveredLandmarksRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef(0);

  repairedRef.current = repaired;
  phaseRef.current = phase;
  camViewRef.current = camView;
  appearanceRef.current = characterAppearance;

  // Mutable simulation state accessed inside the 3D render loop
  const keysRef = useRef<Record<string, boolean>>({});
  const touchSteerRef = useRef({ forward: false, back: false, left: false, right: false });
  const playerIslandPosRef = useRef(
    new THREE.Vector3(-4.2, getWalkableSurfaceY(-4.2, 6.4), 6.4)
  );
  const playerIslandTargetRef = useRef<THREE.Vector3 | null>(null);
  const playerYawRef = useRef(0.5);
  const islandCamAngleRef = useRef(0); // Q / R or mouse drag rotates camera horizontally
  const fpPitchRef = useRef(-0.04); // Vertical look pitch in first-person
  const fpHelmYawOffsetRef = useRef(0); // Free glance left/right while sailing at the helm

  const playerDeckPosRef = useRef(new THREE.Vector3(0, 0.92, 0.8));
  const playerDeckTargetRef = useRef<THREE.Vector3 | null>(null);
  const playerDeckYawRef = useRef(Math.PI);

  const boatPosRef = useRef(new THREE.Vector3(0, 0.28, 2.2));
  const boatYawRef = useRef(0);
  const boatSpeedRef = useRef(0);
  const boatSteerRef = useRef(0);

  const showToast = useCallback((title: string, detail: string) => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ title, detail });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const repairedCount = Object.values(repaired).filter(Boolean).length;
  const allRepaired = repairedCount === REPAIR_PARTS.length;

  const handleRepairPart = useCallback(
    (partId: RepairPartId) => {
      if (repairedRef.current[partId]) return;
      const spec = REPAIR_PARTS.find((r) => r.id === partId);
      if (!spec) return;
      soundEngine.playValveTurn();
      window.setTimeout(() => soundEngine.playSuccess(), 140);

      const next = { ...repairedRef.current, [partId]: true };
      repairedRef.current = next;
      setRepaired(next);

      const totalNow = Object.values(next).filter(Boolean).length;
      if (totalNow >= REPAIR_PARTS.length) {
        soundEngine.playFloorUp();
        setPhase('launched_shore');
        showToast(
          'Con Thuyền Đã Phục Hồi Hoàn Hảo (4/4)!',
          'Thuyền đang hạ thủy — bạn có thể đi khám phá hòn đảo rộng lớn hoặc nhấn "Lên Thuyền" ra khơi!'
        );
      } else {
        showToast(`Đã sửa: ${spec.label} (${totalNow}/4)`, spec.doneNote);
      }
    },
    [showToast]
  );

  const handleBoardBoat = useCallback(() => {
    if (!Object.values(repairedRef.current).every(Boolean)) return;
    soundEngine.playFloorUp();
    playerDeckPosRef.current.set(0, 0.92, 0.6);
    playerDeckTargetRef.current = null;
    playerDeckYawRef.current = Math.PI;
    setPhase('walk_deck');
    showToast(
      'Đã Lên Boong Con Thuyền Hải Âu!',
      'Dùng WASD / nhấp lên sàn để đi dạo trên tàu, hoặc nhấn "Cầm lái" (phím F) để lái ra khơi!'
    );
  }, [showToast]);

  const handleToggleSailMode = useCallback(() => {
    if (phaseRef.current === 'walk_deck') {
      soundEngine.playSwitchClick();
      playerDeckTargetRef.current = null;
      setPhase('sail');
      showToast(
        'Đã Cầm Bánh Lái Ra Khơi!',
        'Dùng W/S tăng giảm tốc, A/D bẻ lái khám phá biển rộng và 4 Phao Hải Trình!'
      );
    } else if (phaseRef.current === 'sail') {
      soundEngine.playSwitchClick();
      boatSpeedRef.current = 0;
      setSpeedKnots(0);
      playerDeckPosRef.current.set(0, 0.92, 1.45);
      playerDeckTargetRef.current = null;
      setPhase('walk_deck');
      showToast(
        'Đã Thả Neo · Chế Độ Đi Lại Trên Boong',
        'Bạn có thể tự do đi dạo quanh boong tàu hoặc quay lại cầm lái bất cứ lúc nào.'
      );
    }
  }, [showToast]);

  const handleReturnToShore = useCallback(() => {
    soundEngine.playSwitchClick();
    boatSpeedRef.current = 0;
    setSpeedKnots(0);
    boatPosRef.current.set(0, 0.05, -6.2);
    boatYawRef.current = 0;
    playerIslandPosRef.current.set(0, getWalkableSurfaceY(0, 5.2), 5.2);
    playerIslandTargetRef.current = null;
    setPhase('launched_shore');
    showToast(
      'Đã Về Bến Cát Hòn Đảo',
      'Bạn có thể tự do đi sâu vào rừng dừa, đồi thông, hồ nước ngọt để ngắm động vật hoang dã!'
    );
  }, [showToast]);

  const handleQuickReturnBoatCove = useCallback(() => {
    soundEngine.playSwitchClick();
    playerIslandPosRef.current.set(-3.8, getWalkableSurfaceY(-3.8, 6.2), 6.2);
    playerIslandTargetRef.current = null;
    islandCamAngleRef.current = 0;
    showToast('Đã Quay Về Bãi Thuyền', 'Con Thuyền Hải Âu đang ở ngay trước mặt bạn.');
  }, [showToast]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      if (k === 'v') {
        setCamView((cur) => {
          const next = cur === 'first_person' ? 'third_person' : 'first_person';
          if (next === 'first_person') {
            fpPitchRef.current = -0.04;
            fpHelmYawOffsetRef.current = 0;
          }
          return next;
        });
      } else if (k === 'c') {
        setCamView((cur) => {
          if (cur === 'third_person') return 'first_person';
          if (cur === 'first_person') return 'wide';
          return 'third_person';
        });
      } else if (k === 'f') {
        if (phaseRef.current === 'walk_deck' || phaseRef.current === 'sail') {
          handleToggleSailMode();
        }
      } else if (k === 'e' || k === ' ') {
        if (phaseRef.current === 'beach_repair') {
          const pos = playerIslandPosRef.current;
          let best: RepairPartSpec | null = null;
          let bestDist = 3.4;
          for (const spec of REPAIR_PARTS) {
            if (repairedRef.current[spec.id]) continue;
            const d = Math.hypot(pos.x - spec.stationPos[0], pos.z - spec.stationPos[1]);
            if (d < bestDist) {
              bestDist = d;
              best = spec;
            }
          }
          if (best) {
            e.preventDefault();
            handleRepairPart(best.id);
          }
        } else if (phaseRef.current === 'launched_shore') {
          const d = Math.hypot(
            playerIslandPosRef.current.x - 0,
            playerIslandPosRef.current.z - 2.5
          );
          if (d < 14) {
            e.preventDefault();
            handleBoardBoat();
          }
        } else if (phaseRef.current === 'walk_deck') {
          if (playerDeckPosRef.current.z > 1.35) {
            e.preventDefault();
            handleToggleSailMode();
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleBoardBoat, handleRepairPart, handleToggleSailMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x284e73);
    scene.fog = new THREE.FogExp2(0x2a5175, 0.0029);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.85;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.15, 640);
    camera.position.set(-7.5, 6.8, 13.5);
    _lookCur.set(0, 1.4, 2.2);

    // Golden-morning island lighting
    const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x4f483a, 1.32);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe4b8, 1.92);
    sunLight.position.set(58, 74, 42);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 240;
    sunLight.shadow.camera.left = -95;
    sunLight.shadow.camera.right = 95;
    sunLight.shadow.camera.top = 95;
    sunLight.shadow.camera.bottom = -95;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const seaRimLight = new THREE.DirectionalLight(0x7ac8f5, 0.7);
    seaRimLight.position.set(-48, 28, -42);
    scene.add(seaRimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const oakDeckTex = createProceduralWoodTex('#9c6e44', '#865b36');
    oakDeckTex.anisotropy = maxAniso;
    oakDeckTex.repeat.set(2, 4);
    const darkHullTex = createProceduralWoodTex('#583722', '#472b1a');
    darkHullTex.anisotropy = maxAniso;
    const contactShadowTex = createRadialTex('rgba(0,0,0,0.62)', 'rgba(0,0,0,0)');
    const warmHaloTex = createRadialTex('rgba(255,236,180,0.95)', 'rgba(255,170,50,0)');

    // 1. Vast Animated 3D Ocean Surface surrounding the 5x expanded island
    const oceanGeo = new THREE.PlaneGeometry(780, 780, 56, 56);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
    for (let i = 0; i < oceanBaseY.length; i++) {
      oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
    }
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x165f88,
      roughness: 0.22,
      metalness: 0.18,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(0, -0.06, 95);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // 2. Expanded Lush Island (terrain, palms, pines, bushes, rocks, landmarks & 5 wildlife species!)
    const islandHandle = buildExpandedChapter2Island(
      scene,
      isSoftwareGl,
      maxAniso,
      oakDeckTex
    );

    // 3. Discoverable Sea Buoys out on the open ocean
    const buoyVisuals: { id: string; group: THREE.Group; orbMat: THREE.MeshStandardMaterial }[] = [];
    SEA_BUOYS.forEach((b) => {
      const bg = new THREE.Group();
      bg.position.set(b.x, 0, b.z);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.95, 0.65, 14),
        new THREE.MeshStandardMaterial({ color: 0xb63b32, roughness: 0.55 })
      );
      base.position.y = 0.2;
      bg.add(base);
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.55, 1.8, 8),
        new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.32, metalness: 0.82 })
      );
      tower.position.y = 1.35;
      bg.add(tower);
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0xf4b942,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), orbMat);
      orb.position.y = 2.4;
      bg.add(orb);
      scene.add(bg);
      buoyVisuals.push({ id: b.id, group: bg, orbMat });
    });

    // 4. Composite 3D Stranded / Restorable Boat ("Con Thuyền Hải Âu")
    const boatGroup = new THREE.Group();
    boatGroup.position.copy(boatPosRef.current);
    scene.add(boatGroup);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xdca94b,
      roughness: 0.28,
      metalness: 0.84,
    });
    const hullFixedMat = new THREE.MeshStandardMaterial({
      map: darkHullTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    const hullDamagedMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a20,
      roughness: 0.92,
      metalness: 0.04,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      map: oakDeckTex,
      roughness: 0.68,
      metalness: 0.05,
    });
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0xf5ecd6,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const lowerKeel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.9, 6.8), hullFixedMat);
    lowerKeel.position.set(0, 0.42, 0);
    lowerKeel.castShadow = !isSoftwareGl;
    lowerKeel.receiveShadow = true;
    boatGroup.add(lowerKeel);

    const bowProw = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.6, 4), hullFixedMat);
    bowProw.rotation.set(-Math.PI / 2, Math.PI / 4, 0);
    bowProw.scale.set(1.02, 1, 0.44);
    bowProw.position.set(0, 0.56, -4.45);
    bowProw.castShadow = !isSoftwareGl;
    boatGroup.add(bowProw);

    const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.3, 10), brassMat);
    bowsprit.rotation.x = Math.PI / 2 - 0.18;
    bowsprit.position.set(0, 1.32, -5.55);
    boatGroup.add(bowsprit);

    const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 7.0), deckMat);
    deckMesh.position.set(0, 0.88, 0);
    deckMesh.receiveShadow = true;
    boatGroup.add(deckMesh);

    [-1.62, 1.62].forEach((gx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 6.9), hullFixedMat);
      rail.position.set(gx, 1.14, 0);
      rail.castShadow = !isSoftwareGl;
      boatGroup.add(rail);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 6.95), brassMat);
      trim.position.set(gx, 1.4, 0);
      boatGroup.add(trim);
    });
    const sternRail = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.52, 0.16), hullFixedMat);
    sternRail.position.set(0, 1.16, 3.45);
    boatGroup.add(sternRail);

    // Part 1: Hull
    const hullBrokenGroup = new THREE.Group();
    [-1.68, 1.68].forEach((sx) => {
      const gash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 2.2), hullDamagedMat);
      gash.position.set(sx, 0.56, -0.4);
      gash.rotation.x = 0.12;
      hullBrokenGroup.add(gash);
    });
    boatGroup.add(hullBrokenGroup);

    const hullFixedGroup = new THREE.Group();
    [-1.66, 1.66].forEach((sx) => {
      const plankBand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 6.8), brassMat);
      plankBand.position.set(sx, 0.65, 0);
      hullFixedGroup.add(plankBand);
    });
    hullFixedGroup.visible = false;
    boatGroup.add(hullFixedGroup);

    // Part 2: Mast & Sail
    const mastBrokenGroup = new THREE.Group();
    const brokenStump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 2.0, 10),
      hullDamagedMat
    );
    brokenStump.position.set(0, 1.75, -0.95);
    brokenStump.rotation.z = 0.34;
    mastBrokenGroup.add(brokenStump);
    const fallenSpar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 3.1, 10),
      hullDamagedMat
    );
    fallenSpar.position.set(0.65, 1.18, -1.6);
    fallenSpar.rotation.set(0.15, 0.3, Math.PI / 2 - 0.18);
    mastBrokenGroup.add(fallenSpar);
    boatGroup.add(mastBrokenGroup);

    const mastFixedGroup = new THREE.Group();
    const mainMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.16, 6.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x6f4729, roughness: 0.65 })
    );
    mainMast.position.set(0, 3.95, -0.95);
    mainMast.castShadow = !isSoftwareGl;
    mastFixedGroup.add(mainMast);

    const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 10), brassMat);
    yardArm.rotation.z = Math.PI / 2;
    yardArm.position.set(0, 5.75, -0.95);
    mastFixedGroup.add(yardArm);

    const lowerYard = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 10), brassMat);
    lowerYard.rotation.z = Math.PI / 2;
    lowerYard.position.set(0, 2.85, -0.95);
    mastFixedGroup.add(lowerYard);

    const sailGeo = new THREE.PlaneGeometry(3.2, 2.8, 8, 8);
    const sailPos = sailGeo.attributes.position;
    for (let i = 0; i < sailPos.count; i++) {
      const sy = sailPos.getY(i);
      const sx = sailPos.getX(i);
      const curve = Math.cos((sy / 1.4) * (Math.PI / 2)) * Math.cos((sx / 1.6) * (Math.PI / 2));
      sailPos.setZ(i, -0.45 * curve);
    }
    sailGeo.computeVertexNormals();
    const mainSail = new THREE.Mesh(sailGeo, sailMat);
    mainSail.position.set(0, 4.3, -1.06);
    mainSail.castShadow = !isSoftwareGl;
    mastFixedGroup.add(mainSail);

    const pennant = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.0, 3),
      new THREE.MeshStandardMaterial({ color: 0x3ecfb8, roughness: 0.6 })
    );
    pennant.rotation.x = Math.PI / 2;
    pennant.position.set(0, 6.95, -0.48);
    mastFixedGroup.add(pennant);

    mastFixedGroup.visible = false;
    boatGroup.add(mastFixedGroup);

    // Part 3: Steam Engine & Funnel
    const engineBrokenGroup = new THREE.Group();
    const rustyBoiler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.46, 0.95, 12),
      new THREE.MeshStandardMaterial({ color: 0x3a2e2a, roughness: 0.95, metalness: 0.25 })
    );
    rustyBoiler.position.set(-0.78, 1.35, 1.2);
    rustyBoiler.rotation.z = 0.22;
    engineBrokenGroup.add(rustyBoiler);
    boatGroup.add(engineBrokenGroup);

    const engineFixedGroup = new THREE.Group();
    const shinyBoiler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.46, 1.05, 14),
      new THREE.MeshStandardMaterial({ color: 0x26394d, roughness: 0.35, metalness: 0.72 })
    );
    shinyBoiler.position.set(-0.78, 1.42, 1.2);
    shinyBoiler.castShadow = !isSoftwareGl;
    engineFixedGroup.add(shinyBoiler);
    const brassFunnel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 1.65, 14),
      brassMat
    );
    brassFunnel.position.set(-0.78, 2.35, 1.2);
    engineFixedGroup.add(brassFunnel);
    const engineGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.22, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0xffd580,
        emissive: 0xff8a2b,
        emissiveIntensity: 1.8,
      })
    );
    engineGlow.position.set(-0.78, 1.22, 1.62);
    engineFixedGroup.add(engineGlow);
    engineFixedGroup.visible = false;
    boatGroup.add(engineFixedGroup);

    const steamPuffs: THREE.Mesh[] = [];
    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xe9f4ff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.05, 8, 8), steamMat);
      puff.position.set(-0.78, 3.25 + i * 0.4, 1.2);
      puff.visible = false;
      boatGroup.add(puff);
      steamPuffs.push(puff);
    }

    // Part 4: Stern Helm Wheel & Compass
    const helmBrokenGroup = new THREE.Group();
    const brokenPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.32), hullDamagedMat);
    brokenPost.position.set(0, 1.18, 2.55);
    brokenPost.rotation.x = -0.25;
    helmBrokenGroup.add(brokenPost);
    boatGroup.add(helmBrokenGroup);

    const helmFixedGroup = new THREE.Group();
    const helmPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 0.96, 12),
      new THREE.MeshStandardMaterial({ color: 0x5c3920, roughness: 0.55 })
    );
    helmPedestal.position.set(0, 1.38, 2.55);
    helmFixedGroup.add(helmPedestal);

    const compassDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xdffef6,
        emissive: 0x4ae8ca,
        emissiveIntensity: 1.2,
        roughness: 0.15,
      })
    );
    compassDome.position.set(0, 1.92, 2.55);
    helmFixedGroup.add(compassDome);

    const helmWheelGroup = new THREE.Group();
    helmWheelGroup.position.set(0, 1.68, 2.34);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 10, 24), brassMat);
    helmWheelGroup.add(wheelRim);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.86, 8),
        new THREE.MeshStandardMaterial({ color: 0x6f4322, roughness: 0.55 })
      );
      spoke.rotation.z = (s * Math.PI) / 4;
      helmWheelGroup.add(spoke);
    }
    helmFixedGroup.add(helmWheelGroup);
    helmFixedGroup.visible = false;
    boatGroup.add(helmFixedGroup);

    // Water Wake Foam V-trail
    const wakeGroup = new THREE.Group();
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xd9f2ff,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wakeLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 5.2), wakeMat);
    wakeLeft.rotation.x = -Math.PI / 2;
    wakeLeft.rotation.z = 0.24;
    wakeLeft.position.set(-1.35, 0.04, 5.6);
    wakeGroup.add(wakeLeft);
    const wakeRight = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 5.2), wakeMat);
    wakeRight.rotation.x = -Math.PI / 2;
    wakeRight.rotation.z = -0.24;
    wakeRight.position.set(1.35, 0.04, 5.6);
    wakeGroup.add(wakeRight);
    wakeGroup.visible = false;
    boatGroup.add(wakeGroup);

    // 5. Interactive Repair Station Beacons around the Stranded Boat
    const stationVisuals: {
      id: RepairPartId;
      group: THREE.Group;
      hitProxy: THREE.Mesh;
      ring: THREE.Mesh;
      beacon: THREE.Mesh;
    }[] = [];

    REPAIR_PARTS.forEach((spec) => {
      const sg = new THREE.Group();
      const sy = getWalkableSurfaceY(spec.stationPos[0], spec.stationPos[1]);
      sg.position.set(spec.stationPos[0], sy, spec.stationPos[1]);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.72, 24),
        new THREE.MeshBasicMaterial({
          color: 0xf4c661,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      sg.add(ring);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffdf8c,
          emissive: 0xf4b942,
          emissiveIntensity: 1.5,
          roughness: 0.2,
          metalness: 0.6,
        })
      );
      beacon.position.y = 1.25;
      sg.add(beacon);

      const hitProxy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.2, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 1.1;
      hitProxy.userData = { repairId: spec.id };
      sg.add(hitProxy);

      scene.add(sg);
      stationVisuals.push({ id: spec.id, group: sg, hitProxy, ring, beacon });
    });

    // 6. Sculpted Player 3D Character
    const playerRig: SculptedPlayerRig = buildSculptedCharacter(appearanceRef.current, {
      castShadow: !isSoftwareGl,
      scale: 0.88,
      contactShadowTex,
      haloTex: warmHaloTex,
    });
    playerRig.group.position.copy(playerIslandPosRef.current);
    scene.add(playerRig.group);
    let playerParentedToBoat = false;

    // Instant free mouse-move look in first-person + optional Pointer Lock FPS + drag orbit in 3rd-person
    let isDraggingLook = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragLastX = 0;
    let dragLastY = 0;
    let dragMovedDist = 0;

    let hoverInitialized = false;
    let hoverLastX = 0;
    let hoverLastY = 0;
    let hoverInside = false;
    let hoverNdcX = 0;

    const applyFirstPersonLookDelta = (rawDx: number, rawDy: number, sensYaw: number, sensPitch: number) => {
      const dx = THREE.MathUtils.clamp(rawDx, -120, 120);
      const dy = THREE.MathUtils.clamp(rawDy, -120, 120);
      if (phaseRef.current === 'sail') {
        fpHelmYawOffsetRef.current = THREE.MathUtils.clamp(
          fpHelmYawOffsetRef.current - dx * sensYaw,
          -1.55,
          1.55
        );
      } else {
        islandCamAngleRef.current -= dx * sensYaw;
      }
      fpPitchRef.current = THREE.MathUtils.clamp(
        fpPitchRef.current - dy * sensPitch,
        -0.7,
        0.74
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      isDraggingLook = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      dragMovedDist = 0;

      // Upgrade smoothly to native Pointer Lock FPS mouse-look on left-click in first-person if browser allows
      if (
        e.button === 0 &&
        e.pointerType === 'mouse' &&
        camViewRef.current === 'first_person' &&
        document.pointerLockElement !== renderer.domElement
      ) {
        try {
          const maybePromise = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Fallback free mouse-move look continues seamlessly
        }
      }
    };

    const onCanvasPointerMove = (e: PointerEvent) => {
      const isLocked = document.pointerLockElement === renderer.domElement;
      if (isLocked) return;
      if (camViewRef.current === 'first_person' && e.pointerType === 'mouse' && !isDraggingLook) {
        const rect = renderer.domElement.getBoundingClientRect();
        hoverInside = true;
        hoverNdcX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        if (!hoverInitialized) {
          hoverInitialized = true;
          hoverLastX = e.clientX;
          hoverLastY = e.clientY;
          return;
        }
        const dx = e.clientX - hoverLastX;
        const dy = e.clientY - hoverLastY;
        hoverLastX = e.clientX;
        hoverLastY = e.clientY;
        applyFirstPersonLookDelta(dx, dy, 0.0044, 0.0033);
      }
    };

    const onCanvasPointerLeave = () => {
      hoverInside = false;
      hoverInitialized = false;
      hoverNdcX = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const isLocked = document.pointerLockElement === renderer.domElement;
      if (isLocked && camViewRef.current === 'first_person') {
        applyFirstPersonLookDelta(e.movementX, e.movementY, 0.0028, 0.0023);
        return;
      }
      if (!isDraggingLook) return;
      const dx = e.clientX - dragLastX;
      const dy = e.clientY - dragLastY;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      dragMovedDist += Math.hypot(dx, dy);
      hoverLastX = e.clientX;
      hoverLastY = e.clientY;
      hoverInitialized = true;

      if (dragMovedDist > 4) {
        const curView = camViewRef.current;
        if (curView === 'first_person') {
          applyFirstPersonLookDelta(dx, dy, 0.0052, 0.0042);
        } else {
          islandCamAngleRef.current -= dx * 0.0045;
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDraggingLook) return;
      isDraggingLook = false;
      const totalDist = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
      if (totalDist > 7 || dragMovedDist > 10 || e.button !== 0) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNdc, camera);

      const curPhase = phaseRef.current;

      if (curPhase === 'beach_repair' || curPhase === 'launched_shore') {
        if (curPhase === 'beach_repair') {
          const activeProxies = stationVisuals
            .filter((s) => !repairedRef.current[s.id])
            .map((s) => s.hitProxy);
          const hits = _raycaster.intersectObjects(activeProxies, false);
          if (hits.length > 0) {
            const rid = hits[0].object.userData.repairId as RepairPartId;
            const spec = REPAIR_PARTS.find((r) => r.id === rid);
            if (spec) {
              const dist = Math.hypot(
                playerIslandPosRef.current.x - spec.stationPos[0],
                playerIslandPosRef.current.z - spec.stationPos[1]
              );
              if (dist < 3.6) {
                handleRepairPart(rid);
              } else {
                playerIslandTargetRef.current = new THREE.Vector3(
                  spec.stationPos[0],
                  getWalkableSurfaceY(spec.stationPos[0], spec.stationPos[1]),
                  spec.stationPos[1]
                );
                showToast(`Đang đi tới: ${spec.label}`, 'Nhấn lại hoặc phím E khi tới nơi để sửa chữa.');
              }
              return;
            }
          }
        }

        // Raycast directly against the undulating 3D island terrain mesh!
        const terrainHits = _raycaster.intersectObject(islandHandle.group, true);
        if (terrainHits.length > 0) {
          const pt = terrainHits[0].point;
          if (isWalkableIslandPoint(pt.x, pt.z)) {
            playerIslandTargetRef.current = new THREE.Vector3(
              pt.x,
              getWalkableSurfaceY(pt.x, pt.z),
              pt.z
            );
          }
        }
      } else if (curPhase === 'walk_deck') {
        _deckPlane.constant = -(boatGroup.position.y + 0.92);
        if (_raycaster.ray.intersectPlane(_deckPlane, _hitPoint)) {
          _localPoint.copy(_hitPoint);
          boatGroup.worldToLocal(_localPoint);
          if (Math.abs(_localPoint.x) < 1.95 && _localPoint.z > -3.6 && _localPoint.z < 3.4) {
            playerDeckTargetRef.current = new THREE.Vector3(
              THREE.MathUtils.clamp(_localPoint.x, -1.25, 1.25),
              0.92,
              THREE.MathUtils.clamp(_localPoint.z, -2.9, 2.7)
            );
          }
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onCanvasPointerMove);
    renderer.domElement.addEventListener('pointerleave', onCanvasPointerLeave);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastUiUpdate = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const curPhase = phaseRef.current;
      const rep = repairedRef.current;

      // Sync boat visual repairs
      hullBrokenGroup.visible = !rep.hull;
      hullFixedGroup.visible = rep.hull;
      mastBrokenGroup.visible = !rep.mast;
      mastFixedGroup.visible = rep.mast;
      engineBrokenGroup.visible = !rep.engine;
      engineFixedGroup.visible = rep.engine;
      helmBrokenGroup.visible = !rep.helm;
      helmFixedGroup.visible = rep.helm;

      // Animate island wildlife, birds, fish & campfire
      islandHandle.update(delta, elapsed);

      // Animate ocean surface gently
      const posAttr = oceanGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const ox = posAttr.getX(i);
        const oz = posAttr.getZ(i);
        const wy =
          Math.sin(ox * 0.12 + elapsed * 1.4) * 0.14 +
          Math.cos(oz * 0.11 - elapsed * 1.1) * 0.12;
        posAttr.setY(i, oceanBaseY[i] + wy);
      }
      posAttr.needsUpdate = true;

      // Animate repair station beacons
      stationVisuals.forEach((sv, idx) => {
        const show = curPhase === 'beach_repair' && !rep[sv.id];
        sv.group.visible = show;
        if (show) {
          sv.beacon.rotation.y = elapsed * 2.1 + idx;
          sv.beacon.position.y = 1.22 + Math.sin(elapsed * 3.2 + idx) * 0.16;
          sv.ring.scale.setScalar(1 + Math.sin(elapsed * 3.5 + idx) * 0.08);
        }
      });

      // Animate sea buoys
      buoyVisuals.forEach((bv, idx) => {
        bv.group.position.y = Math.sin(elapsed * 1.9 + idx * 1.4) * 0.16;
        bv.group.rotation.z = Math.sin(elapsed * 1.5 + idx) * 0.08;
        if (discoveredBuoysRef.current.has(bv.id)) {
          bv.orbMat.emissive.setHex(0x4ae8ca);
          bv.orbMat.color.setHex(0xd6fff6);
        }
      });

      // Parent player rig cleanly depending on phase
      const shouldBeOnBoat = curPhase === 'walk_deck' || curPhase === 'sail';
      if (shouldBeOnBoat && !playerParentedToBoat) {
        scene.remove(playerRig.group);
        boatGroup.add(playerRig.group);
        playerParentedToBoat = true;
      } else if (!shouldBeOnBoat && playerParentedToBoat) {
        boatGroup.remove(playerRig.group);
        scene.add(playerRig.group);
        playerParentedToBoat = false;
      }

      const keys = keysRef.current;
      const touch = touchSteerRef.current;
      const moveF =
        (keys['w'] || keys['arrowup'] || touch.forward ? 1 : 0) -
        (keys['s'] || keys['arrowdown'] || touch.back ? 1 : 0);
      const moveR =
        (keys['d'] || keys['arrowright'] || touch.right ? 1 : 0) -
        (keys['a'] || keys['arrowleft'] || touch.left ? 1 : 0);
      const isSprinting = Boolean(keys['shift']);

      // Release pointer lock automatically if user switched out of first-person
      if (camViewRef.current !== 'first_person') {
        hoverInitialized = false;
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        }
      } else if (hoverInside && document.pointerLockElement !== renderer.domElement) {
        // Gentle continuous turning near left/right screen edges so player can spin 360° effortlessly
        const edgeThreshold = 0.78;
        if (Math.abs(hoverNdcX) > edgeThreshold) {
          const strength = (Math.abs(hoverNdcX) - edgeThreshold) / (1 - edgeThreshold);
          const dir = hoverNdcX > 0 ? -1 : 1;
          const turnDelta = dir * strength * 1.9 * delta;
          if (curPhase === 'sail') {
            fpHelmYawOffsetRef.current = THREE.MathUtils.clamp(
              fpHelmYawOffsetRef.current + turnDelta,
              -1.55,
              1.55
            );
          } else {
            islandCamAngleRef.current += turnDelta;
          }
        }
      }

      let walkSpeed = 0;

      /* ----- PHASE 1 & 2: FREE EXPLORATION ON THE EXPANDED ISLAND ----- */
      if (curPhase === 'beach_repair' || curPhase === 'launched_shore') {
        if (keys['q']) islandCamAngleRef.current += delta * 1.6;
        if (keys['r']) islandCamAngleRef.current -= delta * 1.6;

        if (curPhase === 'beach_repair') {
          boatGroup.position.x = THREE.MathUtils.damp(boatGroup.position.x, 0, 4, delta);
          boatGroup.position.y = THREE.MathUtils.damp(boatGroup.position.y, 0.28, 4, delta);
          boatGroup.position.z = THREE.MathUtils.damp(boatGroup.position.z, 2.2, 4, delta);
          boatGroup.rotation.z = THREE.MathUtils.damp(boatGroup.rotation.z, -0.22, 4, delta);
          boatGroup.rotation.x = THREE.MathUtils.damp(boatGroup.rotation.x, 0.06, 4, delta);
          boatGroup.rotation.y = THREE.MathUtils.damp(boatGroup.rotation.y, 0, 4, delta);
        } else {
          boatPosRef.current.z = THREE.MathUtils.damp(boatPosRef.current.z, -6.2, 2.2, delta);
          boatPosRef.current.y = 0.04 + Math.sin(elapsed * 2.0) * 0.1;
          boatGroup.position.copy(boatPosRef.current);
          boatGroup.rotation.z = THREE.MathUtils.damp(
            boatGroup.rotation.z,
            Math.sin(elapsed * 1.4) * 0.035,
            3.5,
            delta
          );
          boatGroup.rotation.x = THREE.MathUtils.damp(
            boatGroup.rotation.x,
            Math.cos(elapsed * 1.7) * 0.025,
            3.5,
            delta
          );
          boatGroup.rotation.y = boatYawRef.current;
        }

        // Camera-relative movement across the vast 5x island (brisk sprint with Shift)
        const camYaw = islandCamAngleRef.current;
        const speedMax = isSprinting ? 13.5 : 6.8;
        if (Math.abs(moveR) > 0.01 || Math.abs(moveF) > 0.01) {
          playerIslandTargetRef.current = null;
          const sinA = Math.sin(camYaw);
          const cosA = Math.cos(camYaw);
          let vx = moveR * cosA - moveF * sinA;
          let vz = -moveR * sinA - moveF * cosA;
          const len = Math.hypot(vx, vz) || 1;
          vx /= len;
          vz /= len;

          const nx = playerIslandPosRef.current.x + vx * speedMax * delta;
          const nz = playerIslandPosRef.current.z + vz * speedMax * delta;
          if (isWalkableIslandPoint(nx, nz)) {
            playerIslandPosRef.current.x = nx;
            playerIslandPosRef.current.z = nz;
          } else if (isWalkableIslandPoint(nx, playerIslandPosRef.current.z)) {
            playerIslandPosRef.current.x = nx;
          } else if (isWalkableIslandPoint(playerIslandPosRef.current.x, nz)) {
            playerIslandPosRef.current.z = nz;
          }
          playerYawRef.current = Math.atan2(vx, vz);
          walkSpeed = speedMax;
        } else if (playerIslandTargetRef.current) {
          const dx = playerIslandTargetRef.current.x - playerIslandPosRef.current.x;
          const dz = playerIslandTargetRef.current.z - playerIslandPosRef.current.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.28) {
            playerIslandTargetRef.current = null;
          } else {
            const step = Math.min(dist, speedMax * delta);
            const nx = playerIslandPosRef.current.x + (dx / dist) * step;
            const nz = playerIslandPosRef.current.z + (dz / dist) * step;
            if (isWalkableIslandPoint(nx, nz)) {
              playerIslandPosRef.current.x = nx;
              playerIslandPosRef.current.z = nz;
              playerYawRef.current = Math.atan2(dx, dz);
              walkSpeed = speedMax;
            } else {
              playerIslandTargetRef.current = null;
            }
          }
        }

        // Prevent walking straight through beached hull
        if (curPhase === 'beach_repair') {
          const bx = playerIslandPosRef.current.x;
          const bz = playerIslandPosRef.current.z;
          if (Math.abs(bx) < 2.15 && bz > -1.8 && bz < 5.7) {
            playerIslandPosRef.current.x = bx >= 0 ? 2.15 : -2.15;
          }
        }

        // Smoothly follow undulating terrain elevation (hills, beach, wooden bridge, pier)
        const targetGroundY = getWalkableSurfaceY(
          playerIslandPosRef.current.x,
          playerIslandPosRef.current.z
        );
        playerIslandPosRef.current.y = THREE.MathUtils.damp(
          playerIslandPosRef.current.y,
          targetGroundY,
          14,
          delta
        );

        playerRig.group.position.copy(playerIslandPosRef.current);
        let yDiff = playerYawRef.current - playerRig.group.rotation.y;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        playerRig.group.rotation.y += yDiff * (1 - Math.exp(-12 * delta));

        // Discover island landmarks as player explores!
        for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
          const lm = ISLAND_LANDMARKS[i];
          if (discoveredLandmarksRef.current.has(lm.id)) continue;
          const d = Math.hypot(
            playerIslandPosRef.current.x - lm.x,
            playerIslandPosRef.current.z - lm.z
          );
          if (d < lm.radius) {
            discoveredLandmarksRef.current.add(lm.id);
            soundEngine.playClueFound();
            const arr = Array.from(discoveredLandmarksRef.current);
            setDiscoveredLandmarks(arr);
            showToast(
              `Khám Phá Địa Danh: ${lm.name} (${arr.length}/${ISLAND_LANDMARKS.length})`,
              lm.note
            );
          }
        }

        const curView = camViewRef.current;
        const isFirstPerson = curView === 'first_person';
        if (isFirstPerson) {
          const bobY = walkSpeed > 0.2 ? Math.sin(elapsed * (walkSpeed > 6 ? 14 : 10)) * 0.055 : Math.sin(elapsed * 2.0) * 0.012;
          const sinC = Math.sin(camYaw);
          const cosC = Math.cos(camYaw);
          const cosP = Math.cos(fpPitchRef.current);
          const sinP = Math.sin(fpPitchRef.current);
          const eyeY = playerIslandPosRef.current.y + 1.56 + bobY;
          _camGoal.set(playerIslandPosRef.current.x, eyeY, playerIslandPosRef.current.z);
          _lookGoal.set(
            playerIslandPosRef.current.x - sinC * cosP * 10,
            eyeY + sinP * 10,
            playerIslandPosRef.current.z - cosC * cosP * 10
          );
        } else {
          // Smooth third-person island explorer camera
          const camDist = curView === 'wide' ? 18.5 : 10.2;
          const camHeight = curView === 'wide' ? 12.2 : 6.0;
          const sinC = Math.sin(camYaw);
          const cosC = Math.cos(camYaw);
          _camGoal.set(
            playerIslandPosRef.current.x + sinC * camDist,
            playerIslandPosRef.current.y + camHeight,
            playerIslandPosRef.current.z + cosC * camDist
          );
          _lookGoal.set(
            playerIslandPosRef.current.x,
            playerIslandPosRef.current.y + 1.45,
            playerIslandPosRef.current.z
          );
        }
      }

      /* ----- PHASE 3: WALKING FREELY ON THE BOAT DECK ----- */
      else if (curPhase === 'walk_deck') {
        if (keys['q']) islandCamAngleRef.current += delta * 1.65;
        if (keys['r']) islandCamAngleRef.current -= delta * 1.65;

        boatSpeedRef.current = THREE.MathUtils.damp(boatSpeedRef.current, 0, 2.5, delta);
        boatPosRef.current.y = 0.04 + Math.sin(elapsed * 2.0) * 0.1;
        boatGroup.position.copy(boatPosRef.current);
        boatGroup.rotation.y = boatYawRef.current;
        boatGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.032;
        boatGroup.rotation.x = Math.cos(elapsed * 1.7) * 0.022;
        boatGroup.updateMatrixWorld();

        const curView = camViewRef.current;
        const isFirstPerson = curView === 'first_person';

        let vx = moveR;
        let vz = -moveF;
        if (isFirstPerson && (Math.abs(moveR) > 0.01 || Math.abs(moveF) > 0.01)) {
          const localLookYaw = islandCamAngleRef.current - boatYawRef.current;
          const sinL = Math.sin(localLookYaw);
          const cosL = Math.cos(localLookYaw);
          vx = moveR * cosL - moveF * sinL;
          vz = -moveR * sinL - moveF * cosL;
        }

        if (Math.abs(vx) > 0.01 || Math.abs(vz) > 0.01) {
          playerDeckTargetRef.current = null;
          const len = Math.hypot(vx, vz) || 1;
          vx /= len;
          vz /= len;
          playerDeckPosRef.current.x = THREE.MathUtils.clamp(
            playerDeckPosRef.current.x + vx * 2.8 * delta,
            -1.22,
            1.22
          );
          playerDeckPosRef.current.z = THREE.MathUtils.clamp(
            playerDeckPosRef.current.z + vz * 2.8 * delta,
            -2.85,
            2.65
          );
          playerDeckYawRef.current = Math.atan2(vx, vz);
          walkSpeed = 2.8;
        } else if (playerDeckTargetRef.current) {
          const dx = playerDeckTargetRef.current.x - playerDeckPosRef.current.x;
          const dz = playerDeckTargetRef.current.z - playerDeckPosRef.current.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.12) {
            playerDeckTargetRef.current = null;
          } else {
            const step = Math.min(dist, 2.8 * delta);
            playerDeckPosRef.current.x += (dx / dist) * step;
            playerDeckPosRef.current.z += (dz / dist) * step;
            playerDeckYawRef.current = Math.atan2(dx, dz);
            walkSpeed = 2.8;
          }
        }

        playerRig.group.position.copy(playerDeckPosRef.current);
        let yDiff = playerDeckYawRef.current - playerRig.group.rotation.y;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        playerRig.group.rotation.y += yDiff * (1 - Math.exp(-14 * delta));

        if (isFirstPerson) {
          const bobY = walkSpeed > 0.2 ? Math.sin(elapsed * 10) * 0.045 : 0;
          _fpWorldEye.set(
            playerDeckPosRef.current.x,
            playerDeckPosRef.current.y + 1.54 + bobY,
            playerDeckPosRef.current.z
          );
          boatGroup.localToWorld(_fpWorldEye);
          const camYaw = islandCamAngleRef.current;
          const cosP = Math.cos(fpPitchRef.current);
          const sinP = Math.sin(fpPitchRef.current);
          _camGoal.copy(_fpWorldEye);
          _lookGoal.set(
            _fpWorldEye.x - Math.sin(camYaw) * cosP * 10,
            _fpWorldEye.y + sinP * 10,
            _fpWorldEye.z - Math.cos(camYaw) * cosP * 10
          );
        } else {
          const sinY = Math.sin(boatYawRef.current);
          const cosY = Math.cos(boatYawRef.current);
          const camBack = curView === 'wide' ? 11.5 : 7.4;
          const camUp = curView === 'wide' ? 7.2 : 4.6;
          _camGoal.set(
            boatPosRef.current.x + sinY * camBack + cosY * 3.2,
            boatPosRef.current.y + camUp,
            boatPosRef.current.z + cosY * camBack - sinY * 3.2
          );
          _lookGoal.set(boatPosRef.current.x, boatPosRef.current.y + 1.65, boatPosRef.current.z);
        }
      }

      /* ----- PHASE 4: SAILING & STEERING THE BOAT ON OPEN SEA ----- */
      else if (curPhase === 'sail') {
        if (keys['q']) {
          fpHelmYawOffsetRef.current = THREE.MathUtils.clamp(
            fpHelmYawOffsetRef.current + delta * 1.4,
            -1.45,
            1.45
          );
        }
        if (keys['r']) {
          fpHelmYawOffsetRef.current = THREE.MathUtils.clamp(
            fpHelmYawOffsetRef.current - delta * 1.4,
            -1.45,
            1.45
          );
        }

        const targetSpeed = moveF > 0 ? 18.5 : moveF < 0 ? -5.5 : 0;
        boatSpeedRef.current = THREE.MathUtils.damp(boatSpeedRef.current, targetSpeed, 2.4, delta);

        const steerInput = -moveR;
        boatSteerRef.current = THREE.MathUtils.damp(boatSteerRef.current, steerInput, 6, delta);
        const turnFactor = Math.abs(boatSpeedRef.current) > 0.4 ? 1.15 : 0.65;
        boatYawRef.current += boatSteerRef.current * turnFactor * delta;

        const fwdX = -Math.sin(boatYawRef.current);
        const fwdZ = -Math.cos(boatYawRef.current);
        let nextX = boatPosRef.current.x + fwdX * boatSpeedRef.current * delta;
        let nextZ = boatPosRef.current.z + fwdZ * boatSpeedRef.current * delta;

        nextX = THREE.MathUtils.clamp(nextX, -240, 240);
        nextZ = THREE.MathUtils.clamp(nextZ, -145, 295);
        // Keep boat floating in deep water outside the 5x island coastline
        if (isWalkableIslandPoint(nextX, nextZ)) {
          nextX = boatPosRef.current.x;
          nextZ = boatPosRef.current.z;
          boatSpeedRef.current *= 0.4;
        }
        boatPosRef.current.set(nextX, 0.04 + Math.sin(elapsed * 2.4) * 0.12, nextZ);

        boatGroup.position.copy(boatPosRef.current);
        boatGroup.rotation.y = boatYawRef.current;
        boatGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.035 - boatSteerRef.current * 0.11;
        boatGroup.rotation.x =
          Math.cos(elapsed * 2.0) * 0.025 + Math.max(0, boatSpeedRef.current) * 0.006;
        boatGroup.updateMatrixWorld();

        helmWheelGroup.rotation.z = -boatSteerRef.current * 1.6;

        playerRig.group.position.set(0, 0.92, 2.82);
        playerRig.group.rotation.y = Math.PI;

        SEA_BUOYS.forEach((b) => {
          if (discoveredBuoysRef.current.has(b.id)) return;
          const d = Math.hypot(boatPosRef.current.x - b.x, boatPosRef.current.z - b.z);
          if (d < 6.0) {
            discoveredBuoysRef.current.add(b.id);
            soundEngine.playSuccess();
            const list = Array.from(discoveredBuoysRef.current);
            setDiscoveredBuoys(list);
            showToast(
              `Đã Khám Phá ${b.name} (${list.length}/${SEA_BUOYS.length})`,
              list.length === SEA_BUOYS.length
                ? 'Tuyệt vời! Bạn đã chinh phục toàn bộ hải trình quanh Đảo Mũi Đá Đen!'
                : 'Tiếp tục căng buồm khám phá các phao phát sáng tiếp theo!'
            );
          }
        });

        const curView = camViewRef.current;
        if (curView === 'first_person') {
          // Captain's first-person view right behind the brass helm wheel & compass!
          _fpWorldEye.set(0, 2.38, 2.84);
          boatGroup.localToWorld(_fpWorldEye);
          const lookYaw = boatYawRef.current + fpHelmYawOffsetRef.current;
          const cosP = Math.cos(fpPitchRef.current);
          const sinP = Math.sin(fpPitchRef.current);
          _fpBoatLook.set(
            _fpWorldEye.x - Math.sin(lookYaw) * cosP * 14,
            _fpWorldEye.y + sinP * 14 - 0.35,
            _fpWorldEye.z - Math.cos(lookYaw) * cosP * 14
          );
          _camGoal.copy(_fpWorldEye);
          _lookGoal.copy(_fpBoatLook);
        } else {
          const camBack = curView === 'wide' ? 15.5 : 10.6;
          const camUp = curView === 'wide' ? 8.8 : 5.4;
          _camGoal.set(
            boatPosRef.current.x - fwdX * camBack,
            boatPosRef.current.y + camUp,
            boatPosRef.current.z - fwdZ * camBack
          );
          _lookGoal.set(
            boatPosRef.current.x + fwdX * 4.5,
            boatPosRef.current.y + 1.8,
            boatPosRef.current.z + fwdZ * 4.5
          );
        }
      }

      // Hide player character mesh when in first-person so camera never clips head/hat
      const isFpNow = camViewRef.current === 'first_person';
      playerRig.group.visible = !isFpNow;

      // Smoothly transition FOV (wider 68° in first-person, 48° in third-person/wide)
      const targetFov = isFpNow ? 68 : 48;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, delta);
        camera.updateProjectionMatrix();
      }

      // Boat wake & steam puffs
      const absSpeed = Math.abs(boatSpeedRef.current);
      wakeGroup.visible = absSpeed > 0.7;
      if (wakeGroup.visible) {
        wakeMat.opacity = Math.min(0.55, absSpeed * 0.05);
        wakeGroup.scale.z = 0.6 + absSpeed * 0.08;
      }
      steamPuffs.forEach((puff, idx) => {
        const active = rep.engine && (curPhase === 'sail' || curPhase === 'walk_deck');
        puff.visible = active;
        if (active) {
          const cycle = (elapsed * (0.8 + absSpeed * 0.12) + idx * 0.25) % 1;
          puff.position.set(
            -0.78 + Math.sin(elapsed * 2 + idx) * 0.12,
            3.25 + cycle * 2.1,
            1.2 + cycle * (0.35 + absSpeed * 0.14)
          );
          puff.scale.setScalar(0.55 + cycle * 1.25);
        }
      });

      // Player walking limbs
      const walkSwing = walkSpeed > 0.2 ? Math.sin(elapsed * (walkSpeed > 6 ? 15 : 11)) * 0.44 : 0;
      playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(playerRig.leftLeg.rotation.x, walkSwing, 14, delta);
      playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(playerRig.rightLeg.rotation.x, -walkSwing, 14, delta);
      playerRig.leftArm.rotation.x = THREE.MathUtils.damp(playerRig.leftArm.rotation.x, -walkSwing * 0.65, 14, delta);
      playerRig.rightArm.rotation.x = THREE.MathUtils.damp(playerRig.rightArm.rotation.x, walkSwing * 0.22, 14, delta);

      // Smooth damped camera tracking (tighter & snappier in first-person for crisp look-around)
      const camDamp = isFpNow ? 18 : 4.8;
      const lookDamp = isFpNow ? 20 : 5.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, camDamp, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, camDamp, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, camDamp, delta);
      _lookCur.x = THREE.MathUtils.damp(_lookCur.x, _lookGoal.x, lookDamp, delta);
      _lookCur.y = THREE.MathUtils.damp(_lookCur.y, _lookGoal.y, lookDamp, delta);
      _lookCur.z = THREE.MathUtils.damp(_lookCur.z, _lookGoal.z, lookDamp, delta);
      camera.lookAt(_lookCur);

      if (elapsed - lastUiUpdate > 0.16) {
        lastUiUpdate = elapsed;
        if (curPhase === 'beach_repair') {
          let near: RepairPartId | null = null;
          let bestDist = 3.4;
          for (const spec of REPAIR_PARTS) {
            if (rep[spec.id]) continue;
            const d = Math.hypot(
              playerIslandPosRef.current.x - spec.stationPos[0],
              playerIslandPosRef.current.z - spec.stationPos[1]
            );
            if (d < bestDist) {
              bestDist = d;
              near = spec.id;
            }
          }
          setNearbyPart(near);
        } else {
          setNearbyPart(null);
        }
        if (curPhase === 'sail') {
          setSpeedKnots(Math.round(Math.abs(boatSpeedRef.current) * 1.6));
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onCanvasPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onCanvasPointerLeave);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      islandHandle.dispose();
      playerRig.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      oakDeckTex.dispose();
      darkHullTex.dispose();
      contactShadowTex.dispose();
      warmHaloTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [handleRepairPart, showToast]);

  const nearbySpec = nearbyPart ? REPAIR_PARTS.find((r) => r.id === nearbyPart) : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#102238] text-[#FAF2E1] select-none">
      {webglError ? (
        <div className="w-full h-full flex items-center justify-center p-6 text-center">
          <div className="max-w-sm border border-[#2C3D55] bg-[#111926] p-6 space-y-2">
            <h2 className="font-display text-lg font-bold">Không thể khởi tạo 3D WebGL</h2>
            <p className="text-xs text-[#9CB0C9]">Vui lòng bật tăng tốc phần cứng để khám phá Chương 2.</p>
          </div>
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full" />
      )}

      {/* Subtle First-Person Center Crosshair Dot */}
      {camView === 'first_person' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-[#FAF2E1]/85 ring-2 ring-[#0D1729]/65 shadow" />
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-3 pointer-events-none z-10">
        <div className="bg-[#0D1729] border border-[#C99D4A]/45 rounded-lg px-4 py-2.5 pointer-events-auto max-w-md">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#F4C661]">
            <span>CHƯƠNG 2 · ĐẢO MŨI ĐÁ ĐEN</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-[#4AE8CA]">
              Địa danh {discoveredLandmarks.length}/{ISLAND_LANDMARKS.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {phase === 'beach_repair'
                ? `Sửa thuyền ${repairedCount}/4`
                : phase === 'launched_shore'
                ? 'Thuyền sẵn sàng'
                : phase === 'walk_deck'
                ? 'Trên boong tàu'
                : `${speedKnots} hải lý · Phao ${discoveredBuoys.length}/${SEA_BUOYS.length}`}
            </span>
          </div>
          <div className="font-display text-base font-bold text-[#FAF2E1] mt-0.5">
            Đảo Hoang &amp; Con Thuyền Hải Âu
          </div>
          <p className="text-xs text-[#A8BCD6] mt-0.5 leading-snug">
            {camView === 'first_person'
              ? 'Góc nhìn thứ nhất: Di chuyển chuột trên màn hình để quay nhìn 360° (bấm vào màn hình để khóa chuột FPS, Esc thả chuột), WASD di chuyển, nhấn V về góc thứ 3.'
              : phase === 'beach_repair'
              ? 'Tự do đi khám phá rừng dừa, đồi thông, hồ ngọc bích & động vật trên đảo (giữ Shift chạy nhanh, kéo chuột hoặc Q/R xoay góc nhìn) hoặc sửa 4 bộ phận thuyền.'
              : phase === 'launched_shore'
              ? 'Thuyền đã hạ thủy! Tiếp tục khám phá hòn đảo rộng lớn hoặc nhấn "Lên Thuyền" để đi lại trên boong và ra khơi.'
              : phase === 'walk_deck'
              ? 'Bạn đang đi dạo trên boong tàu! Nhấn F hoặc nút "Cầm lái ra khơi" để lái thuyền vòng quanh hòn đảo.'
              : 'Đang lái thuyền quanh Đảo Mũi Đá Đen! W/S tiến lùi, A/D bẻ lái, F để thả neo đi dạo trên boong.'}
          </p>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          {(phase === 'beach_repair' || phase === 'launched_shore') && (
            <button
              type="button"
              onClick={handleQuickReturnBoatCove}
              className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#FCE7B3] cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-[#4AE8CA]" />
              <span className="hidden sm:inline">Về bãi thuyền</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playDialClick();
              setCamView((cur) => {
                const next = cur === 'first_person' ? 'third_person' : 'first_person';
                if (next === 'first_person') {
                  fpPitchRef.current = -0.04;
                  fpHelmYawOffsetRef.current = 0;
                }
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              camView === 'first_person' ? 'gilded-btn-primary' : 'gilded-btn-dark'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>{camView === 'first_person' ? 'Góc thứ 1 ✓ [V]' : 'Góc thứ 1 [V]'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playDialClick();
              setCamView((cur) => (cur === 'wide' ? 'third_person' : 'wide'));
            }}
            className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#F4C661]" />
            <span className="hidden sm:inline">{camView === 'wide' ? 'Góc gần' : 'Toàn cảnh'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#9CB0C9]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#F4C661]" />
            )}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-[#F4C661]" />
            <span className="hidden sm:inline">Sảnh chính</span>
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="absolute top-32 left-1/2 -translate-x-1/2 z-20 max-w-md w-[92vw] bg-[#0D1729] border border-[#F4C661] rounded-lg px-4 py-2.5 text-center shadow-2xl pointer-events-none">
          <div className="text-xs font-bold text-[#F4C661]">{toast.title}</div>
          <div className="text-xs text-[#E3ECF7] mt-0.5">{toast.detail}</div>
        </div>
      )}

      {/* Nearby Contextual Quick Repair Prompt */}
      {phase === 'beach_repair' && nearbySpec && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={() => handleRepairPart(nearbySpec.id)}
            className="gilded-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer shadow-2xl whitespace-nowrap"
          >
            <Wrench className="w-4 h-4" />
            <span>Sửa ngay: {nearbySpec.label} [E]</span>
          </button>
        </div>
      )}

      {/* Unified Compact Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[94vw] max-w-3xl bg-[#0D1729] border border-[#C99D4A]/45 rounded-xl px-4 py-3 shadow-2xl">
        {phase === 'beach_repair' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
              {REPAIR_PARTS.map((part) => {
                const isDone = repaired[part.id];
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      if (isDone) return;
                      playerIslandTargetRef.current = new THREE.Vector3(
                        part.stationPos[0],
                        getWalkableSurfaceY(part.stationPos[0], part.stationPos[1]),
                        part.stationPos[1]
                      );
                      handleRepairPart(part.id);
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      isDone
                        ? 'bg-[#13322E] border-[#4AE8CA]/60 text-[#9BF5E4]'
                        : 'bg-[#14233C] border-[#395075] text-[#FAF2E1] hover:border-[#F4C661]'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5 text-[#4AE8CA] shrink-0" />
                    ) : (
                      <Wrench className="w-3.5 h-3.5 text-[#F4C661] shrink-0" />
                    )}
                    <span className="truncate">{part.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'launched_shore' && allRepaired && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#C7D8EE]">
              Thuyền đã sẵn sàng dưới vịnh · Bạn có thể đi dạo quanh đảo hoặc lên thuyền ra khơi!
            </div>
            <button
              type="button"
              onClick={handleBoardBoat}
              className="gilded-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              <Sailboat className="w-4 h-4" />
              <span>Lên Thuyền Đi Lại &amp; Ra Khơi [E]</span>
            </button>
          </div>
        )}

        {(phase === 'walk_deck' || phase === 'sail') && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => phase === 'sail' && handleToggleSailMode()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer border whitespace-nowrap ${
                  phase === 'walk_deck'
                    ? 'bg-[#C99D4A] border-[#F4C661] text-[#0B1322]'
                    : 'bg-[#13223A] border-[#31486B] text-[#C8D7EC] hover:border-[#6C86AD]'
                }`}
              >
                <Footprints className="w-4 h-4" />
                <span>Đi lại trên boong</span>
              </button>
              <button
                type="button"
                onClick={() => phase === 'walk_deck' && handleToggleSailMode()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer border whitespace-nowrap ${
                  phase === 'sail'
                    ? 'bg-[#4AE8CA] border-[#96F7E4] text-[#081A18]'
                    : 'bg-[#13223A] border-[#31486B] text-[#C8D7EC] hover:border-[#6C86AD]'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>Cầm lái ra khơi [F]</span>
              </button>
            </div>

            {phase === 'sail' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => (touchSteerRef.current.left = true)}
                  onPointerUp={() => (touchSteerRef.current.left = false)}
                  onPointerLeave={() => (touchSteerRef.current.left = false)}
                  className="gilded-btn-dark p-2 cursor-pointer"
                  aria-label="Rẽ trái"
                >
                  <ArrowLeft className="w-4 h-4 text-[#F4C661]" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (touchSteerRef.current.forward = true)}
                  onPointerUp={() => (touchSteerRef.current.forward = false)}
                  onPointerLeave={() => (touchSteerRef.current.forward = false)}
                  className="gilded-btn-dark px-3 py-2 inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
                  aria-label="Tiến tới"
                >
                  <ArrowUp className="w-4 h-4 text-[#4AE8CA]" />
                  <span>Tiến</span>
                </button>
                <button
                  type="button"
                  onPointerDown={() => (touchSteerRef.current.back = true)}
                  onPointerUp={() => (touchSteerRef.current.back = false)}
                  onPointerLeave={() => (touchSteerRef.current.back = false)}
                  className="gilded-btn-dark p-2 cursor-pointer"
                  aria-label="Lùi lại"
                >
                  <ArrowDown className="w-4 h-4 text-[#F4C661]" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (touchSteerRef.current.right = true)}
                  onPointerUp={() => (touchSteerRef.current.right = false)}
                  onPointerLeave={() => (touchSteerRef.current.right = false)}
                  className="gilded-btn-dark p-2 cursor-pointer"
                  aria-label="Rẽ phải"
                >
                  <ArrowRight className="w-4 h-4 text-[#F4C661]" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleReturnToShore}
              className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#FCE7B3] cursor-pointer whitespace-nowrap"
            >
              <Anchor className="w-3.5 h-3.5 text-[#F4C661]" />
              <span>Lên đảo khám phá</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
