import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CH1_PLATES,
  CH2_STEAM_COORDS,
  CH5_PLATES,
  CH7_GAS_COORDS,
  CH8_LASER_X,
  CH10_ARC_X,
  CH11_BRIDGE_TILES,
  CHAPTERS,
  computeCh4LightBeam,
  getActiveObjectiveTargetIds,
  getDoorIdForChapter,
  GRID_COLS,
  GRID_ROWS,
  isDoorUnlockedForChapter,
  RaySegment,
} from '../game/storyData';
import {
  getMegaSideQuest,
  getMegaSideState,
  isMegaSideQuestDone,
} from '../game/megaSideQuests';
import { CharacterAppearance } from '../game/characterConfig';
import { Direction, GameProgress, RoomObject } from '../game/types';
import {
  createCrateModel,
  createPlayerModel,
  createRoomPropModel,
  PlayerRig,
  PropVisualRefs,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

export type CameraMode = 'chase' | 'overview' | 'first_person';

interface ProjectedPrompt {
  id: string;
  label: string;
  x: number;
  y: number;
  isDoorOpen?: boolean;
}

interface SpatialTag {
  key: string;
  text: string;
  x: number;
  y: number;
  tone: 'amber' | 'teal' | 'slate';
}

interface Room3DViewportProps {
  progress: GameProgress;
  characterAppearance: CharacterAppearance;
  nearbyObject: RoomObject | null;
  cameraMode: CameraMode;
  disabled: boolean;
  onTileClick: (x: number, y: number) => void;
  onInteractObject: (obj: RoomObject) => void;
}

function tileToWorldX(tx: number): number {
  return tx - (GRID_COLS - 1) / 2;
}
function tileToWorldZ(ty: number): number {
  return ty - (GRID_ROWS - 1) / 2;
}
function worldToTileX(wx: number): number {
  return Math.round(wx + (GRID_COLS - 1) / 2);
}
function worldToTileZ(wz: number): number {
  return Math.round(wz + (GRID_ROWS - 1) / 2);
}

function dirToYaw(dir: Direction): number {
  if (dir === 'down') return 0;
  if (dir === 'up') return Math.PI;
  if (dir === 'right') return Math.PI / 2;
  return -Math.PI / 2;
}

// Pre-allocated math helpers outside render loop (zero GC churn)
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCur = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _beamMid = new THREE.Vector3();
const _beamDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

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

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

export const Room3DViewport: React.FC<Room3DViewportProps> = ({
  progress,
  characterAppearance,
  nearbyObject,
  cameraMode,
  disabled,
  onTileClick,
  onInteractObject,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hoveredPrompt, setHoveredPrompt] = useState<ProjectedPrompt | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<ProjectedPrompt | null>(null);
  const [spatialTags, setSpatialTags] = useState<SpatialTag[]>([]);

  const progressRef = useRef(progress);
  const appearanceRef = useRef(characterAppearance);
  const appearanceKeyRef = useRef('');
  const nearbyRef = useRef(nearbyObject);
  const cameraModeRef = useRef(cameraMode);
  const disabledRef = useRef(disabled);
  const onTileClickRef = useRef(onTileClick);
  const onInteractRef = useRef(onInteractObject);

  progressRef.current = progress;
  appearanceRef.current = characterAppearance;
  appearanceKeyRef.current = [
    characterAppearance.gender,
    characterAppearance.hat,
    characterAppearance.coat,
    characterAppearance.bottom,
    characterAppearance.footwear,
    [...characterAppearance.accessories].sort().join(','),
  ].join('|');
  nearbyRef.current = nearbyObject;
  cameraModeRef.current = cameraMode;
  disabledRef.current = disabled;
  onTileClickRef.current = onTileClick;
  onInteractRef.current = onInteractObject;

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
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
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
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1a2d);
    scene.fog = new THREE.FogExp2(0x0f1a2d, 0.011);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.72;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 65);
    camera.position.set(0, 8.2, 8.8);
    _lookCur.set(0, 0.7, 0);

    const hemiLight = new THREE.HemisphereLight(0xaad2ff, 0x2c2436, 1.28);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe1b5, 1.52);
    keyLight.position.set(4.5, 12.5, 6.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -9.5;
    keyLight.shadow.camera.right = 9.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const skyFillLight = new THREE.DirectionalLight(0x7cc8ff, 0.95);
    skyFillLight.position.set(-4, 7.5, -8.5);
    scene.add(skyFillLight);

    // Left & right warm golden sconce bounce lights (casts signature warm rim along floor sides)
    const leftSconceLight = new THREE.PointLight(0xffb045, 3.6, 11.5, 1.6);
    leftSconceLight.position.set(-6.1, 2.2, -1.2);
    scene.add(leftSconceLight);

    const rightSconceLight = new THREE.PointLight(0xffb045, 3.6, 11.5, 1.6);
    rightSconceLight.position.set(6.1, 2.2, -1.2);
    scene.add(rightSconceLight);

    const textures: ProceduralTextureSet = createProceduralTextures(
      renderer.capabilities.getMaxAnisotropy()
    );

    let builtAppearanceKey = appearanceKeyRef.current;
    let playerRig: PlayerRig = createPlayerModel(
      textures,
      !isSoftwareGl,
      appearanceRef.current
    );
    playerRig.group.position.set(
      tileToWorldX(progressRef.current.playerPos.x),
      0,
      tileToWorldZ(progressRef.current.playerPos.y)
    );
    scene.add(playerRig.group);

    // Subtle handheld lantern bounce light active when player rig is hidden in first-person
    const fpLanternLight = new THREE.PointLight(0xffcb78, 0, 8.0, 1.7);
    scene.add(fpLanternLight);

    const hoverTileMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.43, 4),
      new THREE.MeshBasicMaterial({
        color: 0xe5a93c,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    hoverTileMesh.rotation.x = -Math.PI / 2;
    hoverTileMesh.rotation.z = Math.PI / 4;
    hoverTileMesh.position.y = 0.028;
    hoverTileMesh.visible = false;
    scene.add(hoverTileMesh);

    // Dynamic Room State
    let builtChapter = -1;
    let roomGroup: THREE.Group | null = null;
    let propMap = new Map<string, PropVisualRefs>();
    let clickableProxies: THREE.Object3D[] = [];
    let crateModels: { group: THREE.Group; statusStrip: THREE.Mesh; hitProxy: THREE.Mesh }[] = [];
    let plateMeshes: THREE.Mesh[] = [];
    let plateBeacons: THREE.Mesh[] = [];
    let ch1WireMesh: THREE.Mesh | null = null;
    let steamGroups: THREE.Group[] = [];
    let toxicGasGroups: THREE.Group[] = [];
    let laserBeamGroup: THREE.Group | null = null;
    let ch10ArcGroup: THREE.Group | null = null;
    let ch11StoneTiles = new Map<string, { slab: THREE.Mesh; rim: THREE.Mesh }>();
    let megaRuneTiles = new Map<string, { slab: THREE.Mesh; rim: THREE.Mesh }>();
    let clockFloorGear: THREE.Mesh | null = null;
    let beamGroup: THREE.Group | null = null;
    let lastBeamKey = '';
    let hoveredObjId: string | null = null;
    let valveAngles = [0, 0, 0];
    let lastSteamState = '';

    const addCabinDecor = (parent: THREE.Group, chapterId: number) => {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe6b44c,
        roughness: 0.25,
        metalness: 0.88,
      });
      const slateStoneMat = new THREE.MeshStandardMaterial({
        color: 0x34435c,
        roughness: 0.56,
        metalness: 0.22,
      });
      const bannerClothMat = new THREE.MeshStandardMaterial({
        color: 0x1d346b,
        roughness: 0.78,
        metalness: 0.08,
      });
      const glowStripMat = new THREE.MeshStandardMaterial({
        color: 0xffe4a3,
        emissive: 0xffac38,
        emissiveIntensity: 2.35,
        roughness: 0.2,
      });
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0xfff6d6,
        emissive: 0xffb338,
        emissiveIntensity: 3.1,
        roughness: 0.15,
      });

      const addWallSconce = (sx: number, sy: number, sz: number, scale = 1) => {
        const g = new THREE.Group();
        g.position.set(sx, sy, sz);
        g.scale.setScalar(scale);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 6), goldMat);
        cap.position.y = 0.22;
        g.add(cap);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.12, 6), goldMat);
        base.position.y = -0.18;
        g.add(base);

        const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.28, 6), flameMat);
        lanternCore.position.y = 0.02;
        g.add(lanternCore);

        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: textures.warmHalo,
            color: 0xffcc6b,
            transparent: true,
            opacity: 0.82,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        halo.scale.set(1.5, 1.5, 1);
        halo.position.y = 0.04;
        g.add(halo);
        parent.add(g);
      };

      // 1. Continuous Warm Glowing Golden Perimeter Base Light Strips (left, right, lower front corners)
      const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 8.1), glowStripMat);
      leftStrip.position.set(tileToWorldX(0.6), 0.12, tileToWorldZ(5.5));
      parent.add(leftStrip);

      const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 8.1), glowStripMat);
      rightStrip.position.set(tileToWorldX(14.4), 0.12, tileToWorldZ(5.5));
      parent.add(rightStrip);

      const frontLeftStrip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), glowStripMat);
      frontLeftStrip.position.set(tileToWorldX(2.6), 0.12, tileToWorldZ(9.45));
      parent.add(frontLeftStrip);

      const frontRightStrip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), glowStripMat);
      frontRightStrip.position.set(tileToWorldX(12.4), 0.12, tileToWorldZ(9.45));
      parent.add(frontRightStrip);

      // 2. Sculpted Royal-Blue & Gold Sanctuary Banners on Back Pilasters
      const bannerPositions = [-6.35, -3.1, 0, 3.1, 6.35];
      bannerPositions.forEach((bx, idx) => {
        const isEdge = idx === 0 || idx === bannerPositions.length - 1;
        // Stone pilaster shaft + golden base & capital
        const pilaster = new THREE.Mesh(
          new THREE.BoxGeometry(isEdge ? 0.62 : 0.56, 3.7, 0.44),
          slateStoneMat
        );
        pilaster.position.set(bx, 1.85, tileToWorldZ(1.55));
        parent.add(pilaster);

        const capGold = new THREE.Mesh(
          new THREE.BoxGeometry(isEdge ? 0.72 : 0.66, 0.16, 0.52),
          goldMat
        );
        capGold.position.set(bx, 3.65, tileToWorldZ(1.55));
        parent.add(capGold);

        const baseGold = new THREE.Mesh(
          new THREE.BoxGeometry(isEdge ? 0.7 : 0.64, 0.14, 0.5),
          goldMat
        );
        baseGold.position.set(bx, 0.14, tileToWorldZ(1.55));
        parent.add(baseGold);

        if (!isEdge) {
          // Royal sapphire-blue banner with gold border & central gold diamond
          const bCloth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.25, 0.05), bannerClothMat);
          bCloth.position.set(bx, 2.15, tileToWorldZ(1.8));
          parent.add(bCloth);

          const bTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.28, 0.06), goldMat);
          bTrimL.position.set(bx - 0.22, 2.15, tileToWorldZ(1.81));
          parent.add(bTrimL);

          const bTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.28, 0.06), goldMat);
          bTrimR.position.set(bx + 0.22, 2.15, tileToWorldZ(1.81));
          parent.add(bTrimR);

          const bTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 4), bannerClothMat);
          bTip.rotation.z = Math.PI;
          bTip.rotation.y = Math.PI / 4;
          bTip.position.set(bx, 0.88, tileToWorldZ(1.8));
          parent.add(bTip);

          const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
          emblem.scale.set(0.75, 1.35, 0.35);
          emblem.position.set(bx, 2.22, tileToWorldZ(1.84));
          parent.add(emblem);
        }
      });

      // 3. Sculpted Side-Wall Gold-Capped Pillars & Wall Sconce Lanterns
      [tileToWorldZ(2.2), tileToWorldZ(5.5), tileToWorldZ(8.8)].forEach((sz, idx) => {
        [tileToWorldX(0.42), tileToWorldX(14.58)].forEach((sx) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.44, 3.25, 0.44), slateStoneMat);
          post.position.set(sx, 1.62, sz);
          parent.add(post);

          const goldCap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.52), goldMat);
          goldCap.position.set(sx, 3.28, sz);
          parent.add(goldCap);
        });

        // Glowing warm sconce lanterns on back corner posts
        if (idx === 0) {
          addWallSconce(tileToWorldX(0.82), 2.15, sz, 1.05);
          addWallSconce(tileToWorldX(14.18), 2.15, sz, 1.05);
        }
      });

      // 4. Low Front Stone Balustrade, Entrance Steps & Glowing Corner Floor Lanterns
      const frontZ = tileToWorldZ(9.72);
      const leftBal = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.58, 0.42), slateStoneMat);
      leftBal.position.set(tileToWorldX(3.0), 0.29, frontZ);
      parent.add(leftBal);

      const rightBal = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.58, 0.42), slateStoneMat);
      rightBal.position.set(tileToWorldX(12.0), 0.29, frontZ);
      parent.add(rightBal);

      // Central sanctuary entrance steps + twin gold-capped newel posts
      const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.55), slateStoneMat);
      step1.position.set(tileToWorldX(7.5), 0.09, frontZ);
      parent.add(step1);

      [tileToWorldX(5.6), tileToWorldX(9.4)].forEach((nx) => {
        const newel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.46), slateStoneMat);
        newel.position.set(nx, 0.41, frontZ);
        parent.add(newel);
        const newelGold = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.52), goldMat);
        newelGold.position.set(nx, 0.84, frontZ);
        parent.add(newelGold);
      });

      // Front corner glowing floor lanterns (matching bottom-left & bottom-right lanterns in screenshot)
      addWallSconce(tileToWorldX(1.05), 0.42, tileToWorldZ(9.3), 0.92);
      addWallSconce(tileToWorldX(13.95), 0.42, tileToWorldZ(9.3), 0.92);

      // Optional thematic cargo barrel accents on ship hold floors (1, 5)
      if (chapterId === 1 || chapterId === 5) {
        const barrelMat = new THREE.MeshStandardMaterial({
          color: 0x5d3d25,
          roughness: 0.72,
          metalness: 0.08,
        });
        [
          [tileToWorldX(1.15), tileToWorldZ(8.4)],
          [tileToWorldX(13.85), tileToWorldZ(8.4)],
        ].forEach(([bx, bz]) => {
          const bGroup = new THREE.Group();
          bGroup.position.set(bx, 0, bz);
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.68, 12), barrelMat);
          body.position.y = 0.34;
          bGroup.add(body);
          [0.16, 0.5].forEach((hy) => {
            const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 6, 14), goldMat);
            hoop.rotation.x = Math.PI / 2;
            hoop.position.y = hy;
            bGroup.add(hoop);
          });
          parent.add(bGroup);
        });
      }
    };

    const rebuildRoom = (chapterId: number) => {
      if (roomGroup) {
        scene.remove(roomGroup);
        disposeObject3D(roomGroup);
      }

      const nextRoom = new THREE.Group();
      roomGroup = nextRoom;
      propMap = new Map();
      clickableProxies = [];
      crateModels = [];
      plateMeshes = [];
      plateBeacons = [];
      ch1WireMesh = null;
      steamGroups = [];
      toxicGasGroups = [];
      laserBeamGroup = null;
      ch10ArcGroup = null;
      ch11StoneTiles = new Map();
      megaRuneTiles = new Map();
      clockFloorGear = null;
      beamGroup = null;
      lastBeamKey = '';
      builtChapter = chapterId;

      const ch = CHAPTERS[chapterId];
      const castShadow = !isSoftwareGl;

      // 1. Stylized Beveled Stone / Deck Floor with subtle bump catch-edges
      const isStoneLike =
        ch.floorTheme === 'dome' ||
        ch.floorTheme === 'stone' ||
        ch.floorTheme === 'crypt' ||
        ch.floorTheme === 'prism' ||
        ch.floorTheme === 'storm';

      const floorTex =
        ch.floorTheme === 'oak' || ch.floorTheme === 'brass'
          ? textures.woodFloor
          : ch.floorTheme === 'iron' ||
            ch.floorTheme === 'vault' ||
            ch.floorTheme === 'lab' ||
            ch.floorTheme === 'radar'
          ? textures.ironFloor
          : textures.stoneDomeFloor;

      const floorTint =
        ch.floorTheme === 'oak'
          ? 0xdccab8
          : ch.floorTheme === 'stone'
          ? 0xdce6f5
          : ch.floorTheme === 'lab'
          ? 0xc2dfd8
          : ch.floorTheme === 'vault'
          ? 0xb8c6de
          : ch.floorTheme === 'brass'
          ? 0xead5b4
          : ch.floorTheme === 'crypt'
          ? 0xb6c4db
          : ch.floorTheme === 'prism'
          ? 0xcfcce8
          : ch.floorTheme === 'radar'
          ? 0xb2d8d2
          : ch.floorTheme === 'storm'
          ? 0xc4d6ef
          : 0xe6effa;

      const isMetallicFloor =
        ch.floorTheme === 'iron' || ch.floorTheme === 'vault' || ch.floorTheme === 'radar';
      const floorMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        bumpMap: isStoneLike ? textures.stoneBump : undefined,
        bumpScale: isStoneLike ? 0.045 : 0,
        color: floorTint,
        roughness: isStoneLike ? 0.46 : isMetallicFloor ? 0.44 : 0.62,
        metalness: isMetallicFloor ? 0.34 : 0.14,
      });

      if (chapterId === 2) {
        const leftDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 8.4), floorMat);
        leftDeck.position.set(tileToWorldX(4), -0.15, tileToWorldZ(5.5));
        leftDeck.receiveShadow = true;
        nextRoom.add(leftDeck);

        const rightDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 8.4), floorMat);
        rightDeck.position.set(tileToWorldX(12.6), -0.15, tileToWorldZ(5.5));
        rightDeck.receiveShadow = true;
        nextRoom.add(rightDeck);

        const bridgeMat = new THREE.MeshStandardMaterial({
          color: 0x576f87,
          roughness: 0.38,
          metalness: 0.75,
        });
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.05), bridgeMat);
        bridge.position.set(tileToWorldX(9), -0.06, tileToWorldZ(5));
        bridge.receiveShadow = true;
        nextRoom.add(bridge);

        const railMat = new THREE.MeshStandardMaterial({
          color: 0xd49c3d,
          roughness: 0.32,
          metalness: 0.82,
        });
        [-0.5, 0.5].forEach((rz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 0.06), railMat);
          rail.position.set(tileToWorldX(9), 0.36, tileToWorldZ(5) + rz);
          nextRoom.add(rail);
        });

        const pitFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2, 9),
          new THREE.MeshStandardMaterial({ color: 0x060a10, roughness: 0.9 })
        );
        pitFloor.rotation.x = -Math.PI / 2;
        pitFloor.position.set(tileToWorldX(9), -2.0, tileToWorldZ(5.5));
        nextRoom.add(pitFloor);

        const pipeMat = new THREE.MeshStandardMaterial({
          color: 0x7b563c,
          roughness: 0.45,
          metalness: 0.65,
        });
        const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.2, 8), pipeMat);
        mainPipe.rotation.z = Math.PI / 2;
        mainPipe.position.set(tileToWorldX(6.2), 0.06, tileToWorldZ(5));
        nextRoom.add(mainPipe);

        const steamMat = new THREE.MeshStandardMaterial({
          color: 0xe6f2fc,
          transparent: true,
          opacity: 0.72,
          roughness: 0.88,
          depthWrite: false,
        });
        CH2_STEAM_COORDS.forEach((coord) => {
          const sg = new THREE.Group();
          sg.position.set(tileToWorldX(coord.x), 0.05, tileToWorldZ(coord.y));
          for (let i = 0; i < 4; i++) {
            const puff = new THREE.Mesh(
              new THREE.SphereGeometry(0.24 + (i % 2) * 0.08, 8, 8),
              steamMat
            );
            puff.position.y = i * 0.35;
            sg.add(puff);
          }
          nextRoom.add(sg);
          steamGroups.push(sg);
        });
      } else if (chapterId === 11) {
        // Floor 11: Left Bank + Right Bank + Deep Chasm + 12 Floating Ancient Stone Bridge Slabs
        const leftBank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 8.6), floorMat);
        leftBank.position.set(tileToWorldX(2.5), -0.15, tileToWorldZ(5.5));
        leftBank.receiveShadow = true;
        nextRoom.add(leftBank);

        const rightBank = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 8.6), floorMat);
        rightBank.position.set(tileToWorldX(11.6), -0.15, tileToWorldZ(5.5));
        rightBank.receiveShadow = true;
        nextRoom.add(rightBank);

        const chasmFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(5.2, 9.2),
          new THREE.MeshStandardMaterial({ color: 0x050912, roughness: 0.95 })
        );
        chasmFloor.rotation.x = -Math.PI / 2;
        chasmFloor.position.set(tileToWorldX(6.5), -2.4, tileToWorldZ(5.5));
        nextRoom.add(chasmFloor);

        CH11_BRIDGE_TILES.forEach((tile) => {
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.22, 0.92),
            new THREE.MeshStandardMaterial({
              color: 0x5d6e82,
              emissive: 0x172536,
              emissiveIntensity: 0.45,
              roughness: 0.52,
              metalness: 0.25,
            })
          );
          slab.position.set(tileToWorldX(tile.x), -0.09, tileToWorldZ(tile.y));
          slab.receiveShadow = true;
          nextRoom.add(slab);

          const rim = new THREE.Mesh(
            new THREE.RingGeometry(0.28, 0.38, 4),
            new THREE.MeshBasicMaterial({
              color: 0xe5a93c,
              transparent: true,
              opacity: 0.55,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          rim.rotation.x = -Math.PI / 2;
          rim.rotation.z = Math.PI / 4;
          rim.position.set(tileToWorldX(tile.x), 0.03, tileToWorldZ(tile.y));
          nextRoom.add(rim);

          ch11StoneTiles.set(`${tile.x},${tile.y}`, { slab, rim });
        });
      } else {
        const floor = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.3, 8.6), floorMat);
        floor.position.set(tileToWorldX(7.5), -0.15, tileToWorldZ(5.5));
        floor.receiveShadow = true;
        nextRoom.add(floor);
      }

      // 2. Sculpted Sanctuary Walls, Gold Cornices & Open Panoramic Vista Windows
      const wallTint =
        ch.floorTheme === 'oak'
          ? 0xb49f92
          : ch.floorTheme === 'iron'
          ? 0x9eb4cc
          : ch.floorTheme === 'lab'
          ? 0x8fbab3
          : ch.floorTheme === 'vault'
          ? 0x93a4c2
          : ch.floorTheme === 'brass'
          ? 0xc8b294
          : ch.floorTheme === 'crypt'
          ? 0x8c9bb8
          : ch.floorTheme === 'prism'
          ? 0xa7a4d1
          : ch.floorTheme === 'radar'
          ? 0x88b4b5
          : 0xb0c2dd;

      const wallMat = new THREE.MeshStandardMaterial({
        map: textures.hullWall,
        color: wallTint,
        roughness: 0.62,
        metalness: 0.24,
      });

      const corniceStoneMat = new THREE.MeshStandardMaterial({
        color: 0x3b4d69,
        roughness: 0.48,
        metalness: 0.25,
      });

      const brassTrim = new THREE.MeshStandardMaterial({
        color: 0xe6b44c,
        roughness: 0.24,
        metalness: 0.88,
      });

      // Back lower parapet sill + upper lintel framing the panoramic vista windows
      const backLowerSill = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.78, 0.48), wallMat);
      backLowerSill.position.set(0, 0.39, tileToWorldZ(1.38));
      backLowerSill.receiveShadow = true;
      nextRoom.add(backLowerSill);

      const backSillCap = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.1, 0.56), corniceStoneMat);
      backSillCap.position.set(0, 0.8, tileToWorldZ(1.38));
      nextRoom.add(backSillCap);

      const backTopLintel = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.62, 0.56), corniceStoneMat);
      backTopLintel.position.set(0, 3.55, tileToWorldZ(1.38));
      nextRoom.add(backTopLintel);

      const backTopGold = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.08, 0.6), brassTrim);
      backTopGold.position.set(0, 3.24, tileToWorldZ(1.38));
      nextRoom.add(backTopGold);

      // Panoramic painted sky / ocean-mountain backdrop right behind the arched back windows
      const useBrightSky = chapterId >= 10 || chapterId === 4 || chapterId === 9;
      const vistaPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(16.6, 5.4),
        new THREE.MeshBasicMaterial({
          map: useBrightSky ? textures.skyVista : textures.stormVista,
          fog: false,
        })
      );
      vistaPlane.position.set(0, 2.35, tileToWorldZ(0.75));
      nextRoom.add(vistaPlane);

      // Sculpted Left & Right Side Walls with stone coping & warm gold molding
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.15, 9.0), wallMat);
      leftWall.position.set(tileToWorldX(0.35), 1.575, tileToWorldZ(5.5));
      leftWall.receiveShadow = true;
      nextRoom.add(leftWall);

      const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 9.1), corniceStoneMat);
      leftCap.position.set(tileToWorldX(0.35), 3.18, tileToWorldZ(5.5));
      nextRoom.add(leftCap);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.15, 9.0), wallMat);
      rightWall.position.set(tileToWorldX(14.65), 1.575, tileToWorldZ(5.5));
      rightWall.receiveShadow = true;
      nextRoom.add(rightWall);

      const rightCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 9.1), corniceStoneMat);
      rightCap.position.set(tileToWorldX(14.65), 3.18, tileToWorldZ(5.5));
      nextRoom.add(rightCap);

      addCabinDecor(nextRoom, chapterId);

      // 3. Floor-Specific Spatial Puzzle Elements
      if (chapterId === 1 || chapterId === 5) {
        const plates = chapterId === 1 ? CH1_PLATES : CH5_PLATES;
        const crates = chapterId === 1 ? progressRef.current.ch1Crates : progressRef.current.ch5Crates;

        plates.forEach((pl) => {
          const plate = new THREE.Mesh(
            new THREE.BoxGeometry(0.88, 0.07, 0.88),
            new THREE.MeshStandardMaterial({
              color: 0xd49c3d,
              emissive: 0x6b4a14,
              emissiveIntensity: 0.7,
              roughness: 0.3,
              metalness: 0.82,
            })
          );
          plate.position.set(tileToWorldX(pl.x), 0.035, tileToWorldZ(pl.y));
          plate.receiveShadow = true;
          nextRoom.add(plate);
          plateMeshes.push(plate);

          const pBeacon = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.14, 0),
            new THREE.MeshStandardMaterial({
              color: 0xf7d06b,
              emissive: 0xe5a93c,
              emissiveIntensity: 1.4,
            })
          );
          pBeacon.position.set(tileToWorldX(pl.x), 1.15, tileToWorldZ(pl.y));
          nextRoom.add(pBeacon);
          plateBeacons.push(pBeacon);
        });

        ch1WireMesh = new THREE.Mesh(
          new THREE.BoxGeometry(6.2, 0.035, 0.14),
          new THREE.MeshStandardMaterial({
            color: 0x415266,
            emissive: 0x000000,
            roughness: 0.4,
            metalness: 0.7,
          })
        );
        ch1WireMesh.position.set(
          tileToWorldX(chapterId === 1 ? 8 : 7),
          0.02,
          tileToWorldZ(chapterId === 1 ? 3.2 : 2.5)
        );
        nextRoom.add(ch1WireMesh);

        crates.forEach((c, idx) => {
          const { group: cGroup, statusStrip } = createCrateModel(textures, castShadow);
          cGroup.position.set(tileToWorldX(c.x), 0, tileToWorldZ(c.y));
          const hitProxy = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 0.92, 0.9),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hitProxy.position.y = 0.46;
          hitProxy.userData = { crateIndex: idx };
          cGroup.add(hitProxy);
          nextRoom.add(cGroup);
          clickableProxies.push(hitProxy);
          crateModels.push({ group: cGroup, statusStrip, hitProxy });
        });
      }

      if (chapterId === 3) {
        const compassMat = new THREE.MeshStandardMaterial({
          color: 0xd49c3d,
          roughness: 0.32,
          metalness: 0.85,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.3, 36), compassMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(tileToWorldX(7.5), 0.02, tileToWorldZ(5.5));
        nextRoom.add(ring);
      }

      if (chapterId === 4) {
        beamGroup = new THREE.Group();
        nextRoom.add(beamGroup);
      }

      if (chapterId === 7) {
        // Billowing Sulfur-Green Toxic Gas Wall along x = 8
        const gasMat = new THREE.MeshStandardMaterial({
          color: 0x73e86f,
          emissive: 0x359e32,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.65,
          roughness: 0.9,
          depthWrite: false,
        });
        CH7_GAS_COORDS.forEach((coord) => {
          const gg = new THREE.Group();
          gg.position.set(tileToWorldX(coord.x), 0.08, tileToWorldZ(coord.y));
          for (let i = 0; i < 4; i++) {
            const cloud = new THREE.Mesh(
              new THREE.SphereGeometry(0.38 + (i % 2) * 0.12, 8, 8),
              gasMat
            );
            cloud.position.y = i * 0.42;
            gg.add(cloud);
          }
          nextRoom.add(gg);
          toxicGasGroups.push(gg);
        });
      }

      if (chapterId === 8) {
        // High-Voltage Red Laser Security Fence along x = CH8_LASER_X
        const pylonMat = new THREE.MeshStandardMaterial({
          color: 0x3a495c,
          roughness: 0.35,
          metalness: 0.85,
        });
        [2, 9].forEach((py) => {
          const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.85, 10), pylonMat);
          pylon.position.set(tileToWorldX(CH8_LASER_X), 0.92, tileToWorldZ(py));
          nextRoom.add(pylon);
        });

        laserBeamGroup = new THREE.Group();
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xff4040,
          transparent: true,
          opacity: 0.85,
        });
        [0.45, 0.95, 1.45].forEach((ly) => {
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 7.2, 8), beamMat);
          beam.rotation.x = Math.PI / 2;
          beam.position.set(tileToWorldX(CH8_LASER_X), ly, tileToWorldZ(5.5));
          laserBeamGroup!.add(beam);
        });
        nextRoom.add(laserBeamGroup);
      }

      if (chapterId === 9) {
        // Giant Rotating Golden Clockwork Gear Inlaid in Floor
        clockFloorGear = new THREE.Mesh(
          new THREE.TorusGeometry(2.85, 0.14, 8, 24),
          new THREE.MeshStandardMaterial({
            color: 0xd49c3d,
            roughness: 0.28,
            metalness: 0.88,
          })
        );
        clockFloorGear.rotation.x = -Math.PI / 2;
        clockFloorGear.position.set(tileToWorldX(7), 0.04, tileToWorldZ(5));
        nextRoom.add(clockFloorGear);
      }

      if (chapterId === 10) {
        // High-Voltage Cyan Electric Arc Wall along x = CH10_ARC_X
        const pylonMat = new THREE.MeshStandardMaterial({
          color: 0x3b4e63,
          roughness: 0.32,
          metalness: 0.86,
        });
        [2, 9].forEach((py) => {
          const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.95, 10), pylonMat);
          pylon.position.set(tileToWorldX(CH10_ARC_X), 0.98, tileToWorldZ(py));
          nextRoom.add(pylon);
          const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 10, 10),
            new THREE.MeshStandardMaterial({
              color: 0x64f0ff,
              emissive: 0x26b8e0,
              emissiveIntensity: 1.5,
            })
          );
          cap.position.set(tileToWorldX(CH10_ARC_X), 1.98, tileToWorldZ(py));
          nextRoom.add(cap);
        });

        ch10ArcGroup = new THREE.Group();
        const arcMat = new THREE.MeshBasicMaterial({
          color: 0x5ce8ff,
          transparent: true,
          opacity: 0.85,
        });
        [0.45, 0.95, 1.45, 1.85].forEach((ly) => {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 7.2, 8), arcMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(tileToWorldX(CH10_ARC_X), ly, tileToWorldZ(5.5));
          ch10ArcGroup!.add(bolt);
        });
        nextRoom.add(ch10ArcGroup);
      }

      if (chapterId >= 21 && chapterId <= 50) {
        const sq = getMegaSideQuest(chapterId);
        if (sq?.type === 'crates' && sq.plates) {
          const st = getMegaSideState(progressRef.current, chapterId);
          const crates = st.crates ?? sq.initialCrates ?? [];

          sq.plates.forEach((pl) => {
            const plate = new THREE.Mesh(
              new THREE.BoxGeometry(0.88, 0.07, 0.88),
              new THREE.MeshStandardMaterial({
                color: 0xd49c3d,
                emissive: 0x6b4a14,
                emissiveIntensity: 0.75,
                roughness: 0.3,
                metalness: 0.82,
              })
            );
            plate.position.set(tileToWorldX(pl.x), 0.035, tileToWorldZ(pl.y));
            plate.receiveShadow = true;
            nextRoom.add(plate);
            plateMeshes.push(plate);

            const pBeacon = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.14, 0),
              new THREE.MeshStandardMaterial({
                color: 0xf7d06b,
                emissive: 0xe5a93c,
                emissiveIntensity: 1.4,
              })
            );
            pBeacon.position.set(tileToWorldX(pl.x), 1.15, tileToWorldZ(pl.y));
            nextRoom.add(pBeacon);
            plateBeacons.push(pBeacon);
          });

          crates.forEach((c, idx) => {
            const { group: cGroup, statusStrip } = createCrateModel(textures, castShadow);
            cGroup.position.set(tileToWorldX(c.x), 0, tileToWorldZ(c.y));
            const hitProxy = new THREE.Mesh(
              new THREE.BoxGeometry(0.9, 0.92, 0.9),
              new THREE.MeshBasicMaterial({ visible: false })
            );
            hitProxy.position.y = 0.46;
            hitProxy.userData = { crateIndex: idx };
            cGroup.add(hitProxy);
            nextRoom.add(cGroup);
            clickableProxies.push(hitProxy);
            crateModels.push({ group: cGroup, statusStrip, hitProxy });
          });
        } else if (sq?.type === 'floor_runes' && sq.runes) {
          sq.runes.forEach((rt) => {
            const slab = new THREE.Mesh(
              new THREE.BoxGeometry(0.88, 0.07, 0.88),
              new THREE.MeshStandardMaterial({
                color: 0x455873,
                emissive: 0x5c3c10,
                emissiveIntensity: 0.55,
                roughness: 0.35,
                metalness: 0.45,
              })
            );
            slab.position.set(tileToWorldX(rt.x), 0.038, tileToWorldZ(rt.y));
            slab.receiveShadow = true;
            nextRoom.add(slab);

            const rim = new THREE.Mesh(
              new THREE.BoxGeometry(0.94, 0.03, 0.94),
              new THREE.MeshStandardMaterial({
                color: 0xe6b44c,
                emissive: 0x996518,
                emissiveIntensity: 0.7,
                roughness: 0.25,
                metalness: 0.85,
              })
            );
            rim.position.set(tileToWorldX(rt.x), 0.018, tileToWorldZ(rt.y));
            nextRoom.add(rim);

            megaRuneTiles.set(`${rt.x},${rt.y}`, { slab, rim });
          });
        }
      }

      // 4. Build All Interactive 3D Room Props
      ch.objects.forEach((obj) => {
        const w = obj.w ?? 1;
        const prop = createRoomPropModel(
          obj.kind,
          obj.id,
          w,
          textures,
          castShadow,
          isSoftwareGl
        );
        const cx = tileToWorldX(obj.x + (w - 1) / 2);
        const cz = tileToWorldZ(obj.y);
        prop.group.position.set(cx, 0, cz);
        nextRoom.add(prop.group);
        propMap.set(obj.id, prop);
        clickableProxies.push(prop.hitProxy);
      });

      scene.add(nextRoom);

      playerRig.group.position.set(
        tileToWorldX(progressRef.current.playerPos.x),
        0,
        tileToWorldZ(progressRef.current.playerPos.y)
      );
      playerRig.group.rotation.y = dirToYaw(progressRef.current.playerDir);
    };

    const rebuildBeam = (segments: RaySegment[], isCyan: boolean) => {
      if (!beamGroup) return;
      while (beamGroup.children.length > 0) {
        const child = beamGroup.children[0];
        beamGroup.remove(child);
        disposeObject3D(child);
      }
      const coreColor = isCyan ? 0x8ef7e6 : 0xffe48f;
      const glowColor = isCyan ? 0x3ecfb8 : 0xe5a93c;

      segments.forEach((seg) => {
        const p1 = new THREE.Vector3(tileToWorldX(seg.x1), 1.05, tileToWorldZ(seg.y1));
        const p2 = new THREE.Vector3(tileToWorldX(seg.x2), 1.05, tileToWorldZ(seg.y2));
        const dist = p1.distanceTo(p2);
        if (dist < 0.05) return;

        _beamMid.addVectors(p1, p2).multiplyScalar(0.5);
        _beamDir.subVectors(p2, p1).normalize();

        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, dist, 8),
          new THREE.MeshBasicMaterial({ color: coreColor })
        );
        core.position.copy(_beamMid);
        core.quaternion.setFromUnitVectors(_upAxis, _beamDir);
        beamGroup!.add(core);

        const glow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, dist, 8),
          new THREE.MeshBasicMaterial({
            color: glowColor,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          })
        );
        glow.position.copy(_beamMid);
        glow.quaternion.setFromUnitVectors(_upAxis, _beamDir);
        beamGroup!.add(glow);
      });
    };

    rebuildRoom(progressRef.current.chapter);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastMoveCheck = 0;
    let fpYaw = dirToYaw(progressRef.current.playerDir);
    let fpPitch = -0.12;
    let fpLastDir: Direction = progressRef.current.playerDir;
    let wasFirstPerson = cameraModeRef.current === 'first_person';
    let fpKeys = { q: false, r: false };

    let isDraggingFp = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragLastX = 0;
    let dragLastY = 0;
    let dragMovedDist = 0;

    let fpHoverInitialized = false;
    let fpHoverLastX = 0;
    let fpHoverLastY = 0;
    let fpHoverInside = false;
    let fpHoverNdcX = 0;

    const onFpKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'q') fpKeys.q = true;
      if (k === 'r') fpKeys.r = true;
    };
    const onFpKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'q') fpKeys.q = false;
      if (k === 'r') fpKeys.r = false;
    };

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const applyFpDelta = (rawDx: number, rawDy: number, sensYaw: number, sensPitch: number) => {
      const dx = THREE.MathUtils.clamp(rawDx, -120, 120);
      const dy = THREE.MathUtils.clamp(rawDy, -120, 120);
      fpYaw -= dx * sensYaw;
      fpPitch = THREE.MathUtils.clamp(fpPitch - dy * sensPitch, -0.62, 0.58);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (disabledRef.current) {
        hoverTileMesh.visible = false;
        hoveredObjId = null;
        fpHoverInitialized = false;
        fpHoverInside = false;
        return;
      }

      if (cameraModeRef.current === 'first_person') {
        const isLocked = document.pointerLockElement === renderer.domElement;
        if (isLocked) return;
        if (isDraggingFp) {
          const dx = e.clientX - dragLastX;
          const dy = e.clientY - dragLastY;
          dragLastX = e.clientX;
          dragLastY = e.clientY;
          dragMovedDist += Math.hypot(dx, dy);
          fpHoverLastX = e.clientX;
          fpHoverLastY = e.clientY;
          fpHoverInitialized = true;
          if (dragMovedDist > 4) {
            applyFpDelta(dx, dy, 0.0052, 0.0042);
            renderer.domElement.style.cursor = 'grabbing';
            return;
          }
        } else if (e.pointerType === 'mouse') {
          const rect = renderer.domElement.getBoundingClientRect();
          fpHoverInside = true;
          fpHoverNdcX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
          if (!fpHoverInitialized) {
            fpHoverInitialized = true;
            fpHoverLastX = e.clientX;
            fpHoverLastY = e.clientY;
          } else {
            const dx = e.clientX - fpHoverLastX;
            const dy = e.clientY - fpHoverLastY;
            fpHoverLastX = e.clientX;
            fpHoverLastY = e.clientY;
            applyFpDelta(dx, dy, 0.0044, 0.0032);
          }
        }
      }

      const now = performance.now();
      if (now - lastMoveCheck < 45) return;
      lastMoveCheck = now;

      updateNdc(e);
      _raycaster.setFromCamera(_mouseNdc, camera);

      const hits = _raycaster.intersectObjects(clickableProxies, false);
      if (hits.length > 0 && hits[0].object.userData.objId) {
        hoveredObjId = hits[0].object.userData.objId as string;
        renderer.domElement.style.cursor = 'pointer';
        hoverTileMesh.visible = false;
      } else {
        hoveredObjId = null;
        if (_raycaster.ray.intersectPlane(_floorPlane, _hitPoint)) {
          const tx = worldToTileX(_hitPoint.x);
          const tz = worldToTileZ(_hitPoint.z);
          if (tx > 0 && tx < GRID_COLS - 1 && tz > 1 && tz < GRID_ROWS - 1) {
            hoverTileMesh.position.set(tileToWorldX(tx), 0.028, tileToWorldZ(tz));
            hoverTileMesh.visible = true;
            renderer.domElement.style.cursor = 'pointer';
            return;
          }
        }
        hoverTileMesh.visible = false;
        renderer.domElement.style.cursor = 'default';
      }
    };

    const onWindowLockedMove = (e: MouseEvent) => {
      if (
        !disabledRef.current &&
        cameraModeRef.current === 'first_person' &&
        document.pointerLockElement === renderer.domElement
      ) {
        applyFpDelta(e.movementX, e.movementY, 0.0028, 0.0022);
      }
    };

    const onPointerLeave = () => {
      fpHoverInside = false;
      fpHoverInitialized = false;
      fpHoverNdcX = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.button !== 0 && e.button !== 2) || disabledRef.current) return;
      if (cameraModeRef.current === 'first_person') {
        isDraggingFp = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
        dragMovedDist = 0;
        return;
      }
      if (e.button !== 0) return;
      handleCanvasClick(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDraggingFp) return;
      isDraggingFp = false;
      const totalDist = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
      if (totalDist <= 7 && dragMovedDist <= 10 && e.button === 0 && !disabledRef.current) {
        handleCanvasClick(e);
      }
    };

    const handleCanvasClick = (e: PointerEvent) => {
      updateNdc(e);
      _raycaster.setFromCamera(_mouseNdc, camera);

      const hits = _raycaster.intersectObjects(clickableProxies, false);
      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.objId) {
          const ch = CHAPTERS[progressRef.current.chapter];
          const obj = ch.objects.find((o) => o.id === ud.objId);
          if (obj) {
            onTileClickRef.current(obj.x, obj.y);
            return;
          }
        }
        if (typeof ud.crateIndex === 'number') {
          const curP = progressRef.current;
          const crates =
            curP.chapter === 1
              ? curP.ch1Crates
              : curP.chapter === 5
              ? curP.ch5Crates
              : getMegaSideState(curP, curP.chapter).crates ?? [];
          const c = crates[ud.crateIndex];
          if (c) {
            onTileClickRef.current(c.x, c.y);
            return;
          }
        }
      }

      if (_raycaster.ray.intersectPlane(_floorPlane, _hitPoint)) {
        const tx = worldToTileX(_hitPoint.x);
        const tz = worldToTileZ(_hitPoint.z);
        if (tx > 0 && tx < GRID_COLS - 1 && tz > 1 && tz < GRID_ROWS - 1) {
          onTileClickRef.current(tx, tz);
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (cameraModeRef.current === 'first_person') e.preventDefault();
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('mousemove', onWindowLockedMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onFpKeyDown);
    window.addEventListener('keyup', onFpKeyUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastUiSync = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 85);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const projectWorldPoint = (
      wx: number,
      wy: number,
      wz: number
    ): { x: number; y: number } | null => {
      _projVec.set(wx, wy, wz);
      _projVec.project(camera);
      if (_projVec.z > 1 || _projVec.z < -1) return null;
      if (Math.abs(_projVec.x) > 1.05 || Math.abs(_projVec.y) > 1.05) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: ((_projVec.x + 1) / 2) * rect.width,
        y: (-(_projVec.y - 1) / 2) * rect.height,
      };
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;
      const p = progressRef.current;

      if (appearanceKeyRef.current !== builtAppearanceKey) {
        const curPos = playerRig.group.position.clone();
        const curYaw = playerRig.group.rotation.y;
        scene.remove(playerRig.group);
        if (playerRig.dispose) playerRig.dispose();
        else disposeObject3D(playerRig.group);
        builtAppearanceKey = appearanceKeyRef.current;
        playerRig = createPlayerModel(textures, !isSoftwareGl, appearanceRef.current);
        playerRig.group.position.copy(curPos);
        playerRig.group.rotation.y = curYaw;
        scene.add(playerRig.group);
      }

      if (p.chapter !== builtChapter) {
        rebuildRoom(p.chapter);
      }

      // 1. Damped Player 3D Position & Walk Animation
      const targetX = tileToWorldX(p.playerPos.x);
      const targetZ = tileToWorldZ(p.playerPos.y);
      const prevX = playerRig.group.position.x;
      const prevZ = playerRig.group.position.z;

      playerRig.group.position.x = THREE.MathUtils.damp(prevX, targetX, 13, delta);
      playerRig.group.position.z = THREE.MathUtils.damp(prevZ, targetZ, 13, delta);

      const moveSpeed =
        Math.hypot(playerRig.group.position.x - prevX, playerRig.group.position.z - prevZ) /
        Math.max(delta, 0.001);

      const targetYaw = dirToYaw(p.playerDir);
      let diff = targetYaw - playerRig.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerRig.group.rotation.y += diff * (1 - Math.exp(-14 * delta));

      const walkSwing = moveSpeed > 0.25 ? Math.sin(elapsed * 14) * 0.42 : 0;
      playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(playerRig.leftLeg.rotation.x, walkSwing, 14, delta);
      playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(playerRig.rightLeg.rotation.x, -walkSwing, 14, delta);
      playerRig.leftArm.rotation.x = THREE.MathUtils.damp(playerRig.leftArm.rotation.x, -walkSwing * 0.65, 14, delta);
      playerRig.rightArm.rotation.x = THREE.MathUtils.damp(playerRig.rightArm.rotation.x, walkSwing * 0.22, 14, delta);
      const hasLantern = appearanceRef.current.accessories.includes('lantern');
      playerRig.lanternLight.intensity = hasLantern
        ? 3.4 + Math.sin(elapsed * 9) * 0.22
        : 1.35 + Math.sin(elapsed * 6) * 0.08;

      // 2. Smooth Camera (Chase / Overview / First-Person)
      const isFirstPerson = cameraModeRef.current === 'first_person';
      playerRig.group.visible = !isFirstPerson;

      if (isFirstPerson) {
        if (!wasFirstPerson) {
          fpYaw = playerRig.group.rotation.y;
          fpPitch = -0.10;
          fpLastDir = p.playerDir;
          fpHoverInitialized = false;
        }
        if (!disabledRef.current) {
          if (fpKeys.q) fpYaw += delta * 1.85;
          if (fpKeys.r) fpYaw -= delta * 1.85;
          if (fpHoverInside && document.pointerLockElement !== renderer.domElement) {
            const edgeThreshold = 0.78;
            if (Math.abs(fpHoverNdcX) > edgeThreshold) {
              const strength = (Math.abs(fpHoverNdcX) - edgeThreshold) / (1 - edgeThreshold);
              fpYaw += (fpHoverNdcX > 0 ? -1 : 1) * strength * 1.85 * delta;
            }
          }
        } else if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        }
        if (p.playerDir !== fpLastDir) {
          fpLastDir = p.playerDir;
          fpYaw = dirToYaw(p.playerDir);
        }

        const bobY = moveSpeed > 0.25 ? Math.sin(elapsed * 13) * 0.045 : Math.sin(elapsed * 2) * 0.008;
        const eyeY = 1.44 + bobY;
        const cosP = Math.cos(fpPitch);
        const sinP = Math.sin(fpPitch);
        _camGoal.set(playerRig.group.position.x, eyeY, playerRig.group.position.z);
        _lookGoal.set(
          playerRig.group.position.x + Math.sin(fpYaw) * cosP * 8,
          eyeY + sinP * 8,
          playerRig.group.position.z + Math.cos(fpYaw) * cosP * 8
        );

        fpLanternLight.position.set(
          playerRig.group.position.x + Math.sin(fpYaw) * 0.45,
          1.35,
          playerRig.group.position.z + Math.cos(fpYaw) * 0.45
        );
        fpLanternLight.intensity = hasLantern ? 3.2 + Math.sin(elapsed * 9) * 0.2 : 1.5;
      } else {
        fpLanternLight.intensity = 0;
        if (cameraModeRef.current === 'overview') {
          _camGoal.set(0, 11.4, 9.2);
          _lookGoal.set(0, 0.35, 0.2);
        } else {
          _camGoal.set(
            THREE.MathUtils.clamp(playerRig.group.position.x * 0.58, -3.4, 3.4),
            7.4,
            playerRig.group.position.z + 7.2
          );
          _lookGoal.set(
            playerRig.group.position.x * 0.72,
            0.7,
            playerRig.group.position.z - 0.65
          );
        }
      }
      wasFirstPerson = isFirstPerson;

      const targetFov = isFirstPerson ? 66 : 44;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, delta);
        camera.updateProjectionMatrix();
      }

      const camDamp = isFirstPerson ? 16 : 5.5;
      const lookDamp = isFirstPerson ? 18 : 6.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, camDamp, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, camDamp, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, camDamp, delta);

      _lookCur.x = THREE.MathUtils.damp(_lookCur.x, _lookGoal.x, lookDamp, delta);
      _lookCur.y = THREE.MathUtils.damp(_lookCur.y, _lookGoal.y, lookDamp, delta);
      _lookCur.z = THREE.MathUtils.damp(_lookCur.z, _lookGoal.z, lookDamp, delta);
      camera.lookAt(_lookCur);

      // 3. Animate Swinging Watertight Bulkhead Door on Floors 1..9!
      const doorId = getDoorIdForChapter(p.chapter);
      const unlockedDoor = isDoorUnlockedForChapter(p);
      if (doorId) {
        const doorRef = propMap.get(doorId);
        if (doorRef) {
          const pivot = doorRef.dynamicParts.doorPivot;
          if (pivot) {
            const targetAngle = unlockedDoor ? -Math.PI * 0.46 : 0;
            pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, targetAngle, 5, delta);
          }
          const wheel = doorRef.dynamicParts.wheel;
          if (wheel && unlockedDoor) {
            wheel.rotation.z = THREE.MathUtils.damp(wheel.rotation.z, Math.PI, 4, delta);
          }
          const lamp = doorRef.dynamicParts.lamp as THREE.Mesh | undefined;
          if (lamp) {
            const lmat = lamp.material as THREE.MeshStandardMaterial;
            lmat.color.setHex(unlockedDoor ? 0x5ae6cf : 0xc94740);
            lmat.emissive.setHex(unlockedDoor ? 0x2fb39d : 0x9b2a24);
            lmat.emissiveIntensity = unlockedDoor ? 2.2 : 1.2;
          }
          const portal = doorRef.dynamicParts.portalBack as THREE.Mesh | undefined;
          if (portal) {
            const pmat = portal.material as THREE.MeshStandardMaterial;
            pmat.emissiveIntensity = unlockedDoor ? 1.5 + Math.sin(elapsed * 4) * 0.25 : 0.1;
          }
          const dLight = doorRef.dynamicParts.doorLight as THREE.PointLight | undefined;
          if (dLight) {
            dLight.intensity = unlockedDoor ? 4.2 : 0;
          }
        }
      }

      // 4. Floor-Specific 3D Animations (Floors 1..10)
      if (p.chapter === 1 || p.chapter === 5) {
        const plates = p.chapter === 1 ? CH1_PLATES : CH5_PLATES;
        const crates = p.chapter === 1 ? p.ch1Crates : p.ch5Crates;
        const powered = p.chapter === 1 ? p.ch1PowerRestored : p.ch5LiftPowered;

        crates.forEach((c, idx) => {
          const cm = crateModels[idx];
          if (!cm) return;
          cm.group.position.x = THREE.MathUtils.damp(cm.group.position.x, tileToWorldX(c.x), 12, delta);
          cm.group.position.z = THREE.MathUtils.damp(cm.group.position.z, tileToWorldZ(c.y), 12, delta);
          const onPlate = plates.some((pl) => pl.x === c.x && pl.y === c.y);
          const smat = cm.statusStrip.material as THREE.MeshStandardMaterial;
          smat.color.setHex(onPlate ? 0x48b8a0 : 0xd49c3d);
          smat.emissive.setHex(onPlate ? 0x2a7a68 : 0x000000);
        });

        plates.forEach((pl, idx) => {
          const pm = plateMeshes[idx];
          const pb = plateBeacons[idx];
          const pressed = crates.some((c) => c.x === pl.x && c.y === pl.y);
          if (pm) {
            const mat = pm.material as THREE.MeshStandardMaterial;
            mat.color.setHex(pressed ? 0x48b8a0 : 0xd49c3d);
            mat.emissive.setHex(pressed ? 0x217a68 : 0x6b4a14);
          }
          if (pb) {
            pb.visible = !pressed && !powered;
            pb.rotation.y = elapsed * 2.2;
            pb.position.y = 1.05 + Math.sin(elapsed * 4 + idx) * 0.12;
          }
        });

        if (ch1WireMesh) {
          const wmat = ch1WireMesh.material as THREE.MeshStandardMaterial;
          wmat.color.setHex(powered ? 0x48b8a0 : 0x415266);
          wmat.emissive.setHex(powered ? 0x267d6c : 0x000000);
        }

        if (p.chapter === 1) {
          const radio = propMap.get('radio_set');
          if (radio?.dynamicParts.dial) {
            const dmat = (radio.dynamicParts.dial as THREE.Mesh).material as THREE.MeshStandardMaterial;
            dmat.emissive.setHex(p.ch1PowerRestored ? 0x48b8a0 : 0x2a1010);
            dmat.emissiveIntensity = p.ch1PowerRestored ? 1.4 + Math.sin(elapsed * 8) * 0.35 : 0.3;
          }
        } else {
          const sc = propMap.get('scale_station');
          if (sc?.dynamicParts.beam) {
            const targetTilt = p.ch5ScaleSolved ? 0 : Math.sin(elapsed * 2.2) * 0.14;
            sc.dynamicParts.beam.rotation.z = THREE.MathUtils.damp(
              sc.dynamicParts.beam.rotation.z,
              targetTilt,
              6,
              delta
            );
          }
          if (sc?.dynamicParts.led) {
            const lmat = (sc.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
            lmat.color.setHex(p.ch5ScaleSolved ? 0x48b8a0 : p.ch5LiftPowered ? 0xe5a93c : 0x5c3630);
            lmat.emissive.setHex(p.ch5ScaleSolved ? 0x2a8f7b : p.ch5LiftPowered ? 0xa3701d : 0x000000);
          }
        }
      }

      if (p.chapter === 2) {
        const steamKey = p.ch3SteamJets.join(',');
        if (steamKey !== lastSteamState) {
          lastSteamState = steamKey;
          valveAngles = valveAngles.map((a) => a + Math.PI / 2);
        }
        steamGroups.forEach((sg, idx) => {
          const active = p.ch3SteamJets[idx];
          sg.visible = active;
          if (active) {
            sg.children.forEach((puff, pi) => {
              const cycle = (elapsed * 1.8 + pi * 0.25 + idx * 0.3) % 1;
              puff.position.y = cycle * 1.45;
              puff.scale.setScalar(0.6 + cycle * 0.9);
            });
          }
        });
        ['valve_a', 'valve_b', 'valve_c'].forEach((vid, i) => {
          const v = propMap.get(vid);
          if (v?.dynamicParts.wheel) {
            v.dynamicParts.wheel.rotation.y = THREE.MathUtils.damp(
              v.dynamicParts.wheel.rotation.y,
              valveAngles[i],
              8,
              delta
            );
          }
        });
        const tape = propMap.get('tape_recorder');
        if (tape?.dynamicParts.reelL && tape?.dynamicParts.reelR && p.ch3TapeHeard) {
          tape.dynamicParts.reelL.rotation.y = elapsed * 2.4;
          tape.dynamicParts.reelR.rotation.y = elapsed * 2.4;
        }
        const gbox = propMap.get('gear_box');
        if (gbox?.dynamicParts.gear1 && gbox?.dynamicParts.gear2 && p.ch3GearsSolved) {
          gbox.dynamicParts.gear1.rotation.z = elapsed * 1.6;
          gbox.dynamicParts.gear2.rotation.z = -elapsed * 2.4;
        }
      }

      if (p.chapter === 3) {
        ['lantern_north', 'lantern_east', 'lantern_south', 'lantern_west'].forEach((id) => {
          const lp = propMap.get(id);
          if (!lp) return;
          const lit = p.ch2LanternOrder.includes(id) || p.ch2LanternsSolved;
          const flame = lp.dynamicParts.flame as THREE.Mesh | undefined;
          const light = lp.dynamicParts.light as THREE.PointLight | undefined;
          if (flame) {
            flame.visible = lit;
            if (lit) {
              flame.scale.setScalar(0.9 + Math.sin(elapsed * 12 + lp.group.position.x) * 0.14);
              (flame.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2;
            }
          }
          if (light) {
            light.intensity = lit ? 2.6 + Math.sin(elapsed * 10) * 0.3 : 0;
          }
        });
        const cbox = propMap.get('circuit_box');
        if (cbox?.dynamicParts.led) {
          const lmat = (cbox.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
          lmat.color.setHex(p.ch2CircuitSolved ? 0x48b8a0 : p.ch2LanternsSolved ? 0xe5a93c : 0x553030);
          lmat.emissive.setHex(p.ch2CircuitSolved ? 0x2f9c85 : p.ch2LanternsSolved ? 0xb37e24 : 0x000000);
        }
        const dcase = propMap.get('display_case');
        if (dcase?.dynamicParts.lens) {
          dcase.dynamicParts.lens.visible = !p.ch2LensTaken;
          dcase.dynamicParts.lens.rotation.y = elapsed * 1.1;
          dcase.dynamicParts.lens.position.y = 1.02 + Math.sin(elapsed * 2.5) * 0.04;
        }
      }

      if (p.chapter === 4) {
        const beamKey = `ch4-${p.ch4Mirrors.join('')}-${p.ch4LensInstalled}`;
        if (beamKey !== lastBeamKey) {
          lastBeamKey = beamKey;
          const res = computeCh4LightBeam(p.ch4Mirrors);
          rebuildBeam(res.segments, p.ch4LensInstalled && res.hitsFresnel);
        }
        p.ch4Mirrors.forEach((angle, idx) => {
          const mp = propMap.get(`mirror_${idx}`);
          if (mp?.dynamicParts.pivot) {
            const targetRot = angle === '/' ? Math.PI / 4 : -Math.PI / 4;
            mp.dynamicParts.pivot.rotation.y = THREE.MathUtils.damp(
              mp.dynamicParts.pivot.rotation.y,
              targetRot,
              10,
              delta
            );
          }
        });
        const fresnel = propMap.get('fresnel_core');
        if (fresnel?.dynamicParts.core) {
          fresnel.dynamicParts.core.rotation.y = elapsed * (p.ch4PrismLit ? 1.8 : 0.35);
          const cmat = (fresnel.dynamicParts.core as THREE.Mesh).material as THREE.MeshStandardMaterial;
          cmat.color.setHex(p.ch4PrismLit ? 0x8ef7e6 : p.ch4LensInstalled ? 0x3bb8a4 : 0x62778c);
          cmat.emissive.setHex(p.ch4PrismLit ? 0x3ecfb8 : p.ch4LensInstalled ? 0x165e53 : 0x000000);
          cmat.emissiveIntensity = p.ch4PrismLit ? 2.2 + Math.sin(elapsed * 5) * 0.4 : 0.7;
          const pl = fresnel.dynamicParts.prismLight as THREE.PointLight | undefined;
          if (pl) {
            pl.intensity = p.ch4PrismLit ? 6.2 + Math.sin(elapsed * 4) * 1.2 : p.ch4LensInstalled ? 1.5 : 0;
          }
        }
      }

      if (p.chapter === 6) {
        ['ant_72', 'ant_88', 'ant_104', 'ant_118'].forEach((id) => {
          const ap = propMap.get(id);
          if (!ap) return;
          const active = p.ch6AntennaOrder.includes(id) || p.ch6AntennasSolved;
          if (ap.dynamicParts.coil) {
            ap.dynamicParts.coil.rotation.y = elapsed * (active ? 3.2 : 0.4);
          }
          if (ap.dynamicParts.orb) {
            const omat = (ap.dynamicParts.orb as THREE.Mesh).material as THREE.MeshStandardMaterial;
            omat.color.setHex(active ? 0x64f5dd : 0x627588);
            omat.emissive.setHex(active ? 0x2db8a0 : 0x000000);
            omat.emissiveIntensity = active ? 1.8 + Math.sin(elapsed * 6) * 0.3 : 0;
          }
        });
        const wc = propMap.get('wave_console');
        if (wc?.dynamicParts.screen) {
          const smat = (wc.dynamicParts.screen as THREE.Mesh).material as THREE.MeshStandardMaterial;
          smat.emissive.setHex(p.ch6WaveSolved ? 0x48e5cc : p.ch6AntennasSolved ? 0xd9a13b : 0x1c453e);
          smat.emissiveIntensity = p.ch6WaveSolved ? 1.6 : p.ch6AntennasSolved ? 1.1 : 0.35;
        }
      }

      if (p.chapter === 7) {
        ['fan_1', 'fan_2', 'fan_3'].forEach((fid) => {
          const fp = propMap.get(fid);
          if (!fp) return;
          const running = p.ch7FanOrder.includes(fid) || p.ch7GasCleared;
          if (fp.dynamicParts.blades && running) {
            fp.dynamicParts.blades.rotation.z = elapsed * 10;
          }
          if (fp.dynamicParts.led) {
            const lmat = (fp.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
            lmat.color.setHex(running ? 0x5ae6cf : 0x523030);
            lmat.emissive.setHex(running ? 0x2fb39d : 0x000000);
          }
        });
        toxicGasGroups.forEach((gg, idx) => {
          gg.visible = !p.ch7GasCleared;
          if (!p.ch7GasCleared) {
            gg.children.forEach((cloud, ci) => {
              const cycle = (elapsed * 1.1 + ci * 0.25 + idx * 0.2) % 1;
              cloud.position.y = 0.2 + cycle * 1.5;
              cloud.scale.setScalar(0.85 + Math.sin(elapsed * 2 + ci) * 0.16);
            });
          }
        });
      }

      if (p.chapter === 8) {
        if (laserBeamGroup) {
          laserBeamGroup.visible = !p.ch8LaserDisabled;
        }
        ['breaker_1', 'breaker_2'].forEach((bid, idx) => {
          const bp = propMap.get(bid);
          if (!bp) return;
          const flipped = p.ch8Breakers[idx];
          if (bp.dynamicParts.lever) {
            bp.dynamicParts.lever.rotation.x = THREE.MathUtils.damp(
              bp.dynamicParts.lever.rotation.x,
              flipped ? 1.3 : -0.45,
              10,
              delta
            );
          }
          if (bp.dynamicParts.led) {
            const lmat = (bp.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
            lmat.color.setHex(flipped ? 0x5ae6cf : 0xe05248);
            lmat.emissive.setHex(flipped ? 0x2da892 : 0xa62620);
          }
        });
        const vd = propMap.get('vault_door');
        if (vd?.dynamicParts.wheel && p.ch8VaultSolved) {
          vd.dynamicParts.wheel.rotation.z = THREE.MathUtils.damp(
            vd.dynamicParts.wheel.rotation.z,
            Math.PI * 1.5,
            4,
            delta
          );
        }
        if (vd?.dynamicParts.led) {
          const lmat = (vd.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
          lmat.color.setHex(p.ch8VaultSolved ? 0x5ae6cf : 0xc94740);
          lmat.emissive.setHex(p.ch8VaultSolved ? 0x2fa893 : 0x9b2a24);
        }
      }

      if (p.chapter === 9) {
        if (clockFloorGear) {
          clockFloorGear.rotation.z = elapsed * (p.ch9PlaqueSolved ? 0.55 : 0.18);
        }
        ['bell_1', 'bell_2', 'bell_3', 'bell_4', 'bell_5'].forEach((bid, idx) => {
          const bp = propMap.get(bid);
          if (!bp) return;
          const rung = p.ch9BellOrder.includes(bid) || p.ch9BellsSolved;
          if (bp.dynamicParts.bellPivot) {
            bp.dynamicParts.bellPivot.rotation.z = rung
              ? Math.sin(elapsed * 6 + idx) * 0.22
              : Math.sin(elapsed * 1.2 + idx) * 0.03;
          }
          if (bp.dynamicParts.bellBody) {
            const bmat = (bp.dynamicParts.bellBody as THREE.Mesh).material as THREE.MeshStandardMaterial;
            bmat.emissive.setHex(rung ? 0x40a894 : 0x000000);
            bmat.emissiveIntensity = rung ? 0.65 : 0;
          }
        });
        const pa = propMap.get('plaque_altar');
        if (pa?.dynamicParts.tablet) {
          const tmat = (pa.dynamicParts.tablet as THREE.Mesh).material as THREE.MeshStandardMaterial;
          tmat.emissive.setHex(p.ch9PlaqueSolved ? 0x3ecfb8 : p.ch9BellsSolved ? 0xd49c3d : 0x000000);
          tmat.emissiveIntensity = p.ch9PlaqueSolved ? 1.2 : p.ch9BellsSolved ? 0.7 : 0;
        }
      }

      if (p.chapter === 10) {
        const arcOff = p.ch10Batteries[0] && p.ch10Batteries[1];
        if (ch10ArcGroup) {
          ch10ArcGroup.visible = !arcOff;
          if (!arcOff) {
            ch10ArcGroup.children.forEach((bolt, i) => {
              bolt.scale.x = 0.8 + Math.sin(elapsed * 22 + i * 2) * 0.35;
              bolt.scale.z = 0.8 + Math.cos(elapsed * 20 + i) * 0.35;
            });
          }
        }
        ['bat_1', 'bat_2'].forEach((bid, idx) => {
          const bp = propMap.get(bid);
          if (!bp?.dynamicParts.chargeBar) return;
          const on = p.ch10Batteries[idx];
          const bmat = (bp.dynamicParts.chargeBar as THREE.Mesh).material as THREE.MeshStandardMaterial;
          bmat.color.setHex(on ? 0x5ae6cf : 0xe05548);
          bmat.emissive.setHex(on ? 0x2fb39d : 0x8f241c);
          bmat.emissiveIntensity = on ? 1.8 : 0.7;
        });
        const mc = propMap.get('morse_console');
        if (mc?.dynamicParts.lamp) {
          const lmat = (mc.dynamicParts.lamp as THREE.Mesh).material as THREE.MeshStandardMaterial;
          const blink = Math.sin(elapsed * 8) > 0;
          lmat.color.setHex(p.ch10MorseSolved ? 0x64f5dd : blink ? 0xf7d06b : 0x5c4720);
          lmat.emissive.setHex(p.ch10MorseSolved ? 0x3ecfb8 : blink ? 0xe5a93c : 0x000000);
          lmat.emissiveIntensity = p.ch10MorseSolved ? 2.0 : blink ? 1.6 : 0.1;
        }
      }

      if (p.chapter === 11) {
        ch11StoneTiles.forEach((refs, key) => {
          const visited = p.ch11BridgeSolved || p.ch11VisitedTiles.includes(key);
          const smat = refs.slab.material as THREE.MeshStandardMaterial;
          smat.color.setHex(visited ? 0x2d8a7e : 0x5d6e82);
          smat.emissive.setHex(visited ? 0x1b665d : 0x172536);
          smat.emissiveIntensity = visited ? 1.15 : 0.45;
          refs.slab.position.y = THREE.MathUtils.damp(refs.slab.position.y, visited ? -0.04 : -0.09, 10, delta);

          const rmat = refs.rim.material as THREE.MeshBasicMaterial;
          rmat.color.setHex(visited ? 0x64f5dd : 0xe5a93c);
          rmat.opacity = visited ? 0.9 : 0.45;
          refs.rim.position.y = refs.slab.position.y + 0.125;
        });
        const altar = propMap.get('stone_altar');
        if (altar?.dynamicParts.rune) {
          const rmat = (altar.dynamicParts.rune as THREE.Mesh).material as THREE.MeshStandardMaterial;
          rmat.color.setHex(p.ch11BridgeSolved ? 0x64f5dd : 0xe5a93c);
          rmat.emissive.setHex(p.ch11BridgeSolved ? 0x3ecfb8 : 0xb37e24);
          rmat.emissiveIntensity = p.ch11BridgeSolved ? 2.0 : 1.0;
        }
      }

      if (p.chapter === 12) {
        const allFiltersOk = p.ch12FiltersChecked.every(Boolean);
        ['filter_red', 'filter_green', 'filter_blue'].forEach((fid, idx) => {
          const fp = propMap.get(fid);
          if (!fp?.dynamicParts.crystal) return;
          const checked = p.ch12FiltersChecked[idx];
          fp.dynamicParts.crystal.rotation.y = elapsed * (checked ? 2.6 : 0.7) + idx;
          const cmat = (fp.dynamicParts.crystal as THREE.Mesh).material as THREE.MeshStandardMaterial;
          cmat.emissiveIntensity = checked ? 2.1 + Math.sin(elapsed * 5) * 0.3 : 0.95;
        });
        const mixer = propMap.get('rgb_mixer');
        if (mixer?.dynamicParts.orb) {
          const omat = (mixer.dynamicParts.orb as THREE.Mesh).material as THREE.MeshStandardMaterial;
          omat.color.setHex(p.ch12RgbSolved ? 0xffffff : allFiltersOk ? 0xf7d06b : 0x5c6f85);
          omat.emissive.setHex(p.ch12RgbSolved ? 0x8ef7e6 : allFiltersOk ? 0xd99b2e : 0x102030);
          omat.emissiveIntensity = p.ch12RgbSolved ? 2.4 : 0.9;
        }
      }

      if (p.chapter === 13) {
        const cp = propMap.get('cipher_pedestal');
        if (cp?.dynamicParts.innerDisc) {
          cp.dynamicParts.innerDisc.rotation.y = elapsed * (p.ch13CipherSolved ? 1.8 : 0.35);
        }
      }

      if (p.chapter === 14) {
        ['buoy_1', 'buoy_2', 'buoy_3'].forEach((bid, idx) => {
          const bp = propMap.get(bid);
          if (!bp) return;
          const checked = p.ch14BuoysChecked[idx];
          if (bp.dynamicParts.dish) {
            bp.dynamicParts.dish.rotation.y = elapsed * (checked ? 2.8 : 0.5) + idx;
          }
          if (bp.dynamicParts.led) {
            const lmat = (bp.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
            lmat.color.setHex(checked ? 0x64f5dd : 0xe5a93c);
            lmat.emissive.setHex(checked ? 0x2fb39d : 0xa6731f);
            lmat.emissiveIntensity = checked ? 2.0 : 0.9;
          }
        });
        const rt = propMap.get('radar_table');
        if (rt?.dynamicParts.sweep) {
          rt.dynamicParts.sweep.rotation.y = -elapsed * (p.ch14RadarSolved ? 3.2 : 1.5);
        }
      }

      if (p.chapter === 15) {
        const pp = propMap.get('pressure_panel');
        if (pp?.dynamicParts.led) {
          const lmat = (pp.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
          lmat.color.setHex(p.ch15PressureSolved ? 0x5ae6cf : 0xe05248);
          lmat.emissive.setHex(p.ch15PressureSolved ? 0x2fa893 : 0xa62620);
        }
      }

      if (p.chapter === 17) {
        const breakersOn = p.ch17Breakers[0] && p.ch17Breakers[1];
        ['surge_breaker_1', 'surge_breaker_2'].forEach((bid, idx) => {
          const bp = propMap.get(bid);
          if (!bp) return;
          const flipped = p.ch17Breakers[idx];
          if (bp.dynamicParts.lever) {
            bp.dynamicParts.lever.rotation.x = THREE.MathUtils.damp(
              bp.dynamicParts.lever.rotation.x,
              flipped ? 1.3 : -0.45,
              10,
              delta
            );
          }
          if (bp.dynamicParts.led) {
            const lmat = (bp.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
            lmat.color.setHex(flipped ? 0x5ae6cf : 0xe05248);
            lmat.emissive.setHex(flipped ? 0x2da892 : 0xa62620);
          }
        });
        ['coil_0', 'coil_1', 'coil_2', 'coil_3'].forEach((cid, idx) => {
          const cp = propMap.get(cid);
          if (!cp?.dynamicParts.orb) return;
          const omat = (cp.dynamicParts.orb as THREE.Mesh).material as THREE.MeshStandardMaterial;
          omat.emissiveIntensity = p.ch17PulseSolved
            ? 2.2 + Math.sin(elapsed * 6 + idx) * 0.4
            : breakersOn
            ? 1.3 + Math.sin(elapsed * 3 + idx) * 0.25
            : 0.35;
        });
        const pc = propMap.get('pulse_console');
        if (pc?.dynamicParts.orb) {
          const omat = (pc.dynamicParts.orb as THREE.Mesh).material as THREE.MeshStandardMaterial;
          omat.color.setHex(p.ch17PulseSolved ? 0x64f5dd : breakersOn ? 0xf7d06b : 0x51657a);
          omat.emissive.setHex(p.ch17PulseSolved ? 0x3ecfb8 : breakersOn ? 0xd99b2e : 0x102030);
        }
      }

      if (p.chapter === 19) {
        const gv = propMap.get('gem_vault');
        if (gv?.dynamicParts.wheel && p.ch19GemSolved) {
          gv.dynamicParts.wheel.rotation.z = THREE.MathUtils.damp(
            gv.dynamicParts.wheel.rotation.z,
            Math.PI * 1.5,
            4,
            delta
          );
        }
        if (gv?.dynamicParts.led) {
          const lmat = (gv.dynamicParts.led as THREE.Mesh).material as THREE.MeshStandardMaterial;
          lmat.color.setHex(p.ch19GemSolved ? 0x5ae6cf : 0xc94740);
          lmat.emissive.setHex(p.ch19GemSolved ? 0x2fa893 : 0x9b2a24);
        }
      }

      if (p.chapter === 20) {
        const fresnel = propMap.get('fresnel_crown');
        if (fresnel) {
          if (fresnel.dynamicParts.core) {
            fresnel.dynamicParts.core.rotation.y = elapsed * (p.ch20CrownLit ? 2.4 : 0.45);
            const cmat = (fresnel.dynamicParts.core as THREE.Mesh).material as THREE.MeshStandardMaterial;
            cmat.color.setHex(p.ch20CrownLit ? 0x9cfcf0 : 0x45a394);
            cmat.emissive.setHex(p.ch20CrownLit ? 0x48e5cc : 0x165e53);
            cmat.emissiveIntensity = p.ch20CrownLit ? 2.8 + Math.sin(elapsed * 5) * 0.4 : 0.85;
          }
          const pl = fresnel.dynamicParts.prismLight as THREE.PointLight | undefined;
          if (pl) {
            pl.intensity = p.ch20CrownLit
              ? 10.5 + Math.sin(elapsed * 4) * 1.4
              : 5.2 + Math.sin(elapsed * 2.5) * 0.6;
          }
          const runePlane = fresnel.dynamicParts.runePlane as THREE.Mesh | undefined;
          if (runePlane) {
            runePlane.rotation.z = elapsed * (p.ch20CrownLit ? 0.32 : 0.12);
          }
          // 3 Concentric 3D Astronomical Gyroscope Rings smoothly damp to ch20AstroRings[i]
          [0, 1, 2].forEach((ri) => {
            const pivot = fresnel.dynamicParts[`astroRing${ri}`];
            const torus = fresnel.dynamicParts[`astroTorus${ri}`] as THREE.Mesh | undefined;
            const step = p.ch20AstroRings[ri]; // 0 = aligned horizontal!
            if (pivot) {
              const targetTiltX = step === 0 ? 0 : (step * Math.PI) / 4;
              const targetTiltZ = step === 0 ? 0 : (ri === 1 ? -1 : 1) * (step * Math.PI) / 5;
              pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, targetTiltX, 7, delta);
              pivot.rotation.z = THREE.MathUtils.damp(pivot.rotation.z, targetTiltZ, 7, delta);
              pivot.rotation.y = elapsed * (step === 0 ? (ri % 2 === 0 ? 1.1 : -1.1) : 0.3);
            }
            if (torus) {
              const tmat = torus.material as THREE.MeshStandardMaterial;
              const aligned = step === 0;
              tmat.color.setHex(aligned ? 0xb8faff : 0xf2c664);
              tmat.emissive.setHex(aligned ? 0x45d8ff : 0x7c5418);
              tmat.emissiveIntensity = aligned ? 1.85 : 0.6;
            }
          });
          // Volumetric Cyan Sky Beacon Pillar (shimmers softly, blazes at full width when all 3 rings lock!)
          const skyBeam = fresnel.dynamicParts.skyBeam;
          if (skyBeam) {
            skyBeam.visible = true;
            const baseScale = p.ch20CrownLit ? 1.12 : 0.56;
            const pulse = baseScale + Math.sin(elapsed * (p.ch20CrownLit ? 5 : 2.5)) * 0.08;
            skyBeam.scale.set(pulse, p.ch20CrownLit ? 1.0 : 0.72, pulse);
            skyBeam.rotation.y = elapsed * 0.45;
          }
        }
        ['astro_sun', 'astro_tide', 'astro_north'].forEach((aid, idx) => {
          const ap = propMap.get(aid);
          if (ap?.dynamicParts.armillary) {
            ap.dynamicParts.armillary.rotation.y = elapsed * (p.ch20CrownLit ? 2.4 : 0.8) + idx;
          }
        });
        const tele = propMap.get('telegraph_crown');
        if (tele?.dynamicParts.beacon) {
          const bmat = (tele.dynamicParts.beacon as THREE.Mesh).material as THREE.MeshStandardMaterial;
          bmat.color.setHex(p.ch20CrownLit ? 0x48b8a0 : 0x5c6d7e);
          bmat.emissive.setHex(p.ch20CrownLit ? 0x329681 : 0x000000);
        }
      }

      if (p.chapter >= 21 && p.chapter <= 50) {
        const sq = getMegaSideQuest(p.chapter);
        if (sq) {
          const st = getMegaSideState(p, p.chapter);
          if (sq.type === 'crates' && sq.plates) {
            const crates = st.crates ?? [];
            crates.forEach((c, idx) => {
              const cm = crateModels[idx];
              if (!cm) return;
              cm.group.position.x = THREE.MathUtils.damp(
                cm.group.position.x,
                tileToWorldX(c.x),
                12,
                delta
              );
              cm.group.position.z = THREE.MathUtils.damp(
                cm.group.position.z,
                tileToWorldZ(c.y),
                12,
                delta
              );
              const onPlate = sq.plates!.some((pl) => pl.x === c.x && pl.y === c.y);
              const smat = cm.statusStrip.material as THREE.MeshStandardMaterial;
              smat.color.setHex(onPlate ? 0x48b8a0 : 0xd49c3d);
              smat.emissive.setHex(onPlate ? 0x2a7a68 : 0x000000);
            });
            sq.plates.forEach((pl, idx) => {
              const pm = plateMeshes[idx];
              const pb = plateBeacons[idx];
              const pressed = crates.some((c) => c.x === pl.x && c.y === pl.y);
              if (pm) {
                const mat = pm.material as THREE.MeshStandardMaterial;
                mat.color.setHex(pressed || st.done ? 0x48b8a0 : 0xd49c3d);
                mat.emissive.setHex(pressed || st.done ? 0x217a68 : 0x6b4a14);
              }
              if (pb) {
                pb.visible = !pressed && !st.done;
                pb.rotation.y = elapsed * 2.2;
                pb.position.y = 1.05 + Math.sin(elapsed * 4 + idx) * 0.12;
              }
            });
          } else if (sq.type === 'floor_runes' && sq.runes) {
            const visited = st.visitedRunes ?? [];
            sq.runes.forEach((rt, idx) => {
              const key = `${rt.x},${rt.y}`;
              const tileRef = megaRuneTiles.get(key);
              if (!tileRef) return;
              const lit = st.done || visited.includes(key);
              const smat = tileRef.slab.material as THREE.MeshStandardMaterial;
              const rmat = tileRef.rim.material as THREE.MeshStandardMaterial;
              smat.color.setHex(lit ? 0x5ae6cf : 0x455873);
              smat.emissive.setHex(lit ? 0x229c88 : 0x6e4a14);
              smat.emissiveIntensity = lit ? 1.35 : 0.45 + Math.sin(elapsed * 3 + idx) * 0.16;
              rmat.color.setHex(lit ? 0x8ef7e6 : 0xe6b44c);
              rmat.emissive.setHex(lit ? 0x2fb39d : 0x8c5a14);
            });
          } else if (sq.type === 'collect' && sq.items) {
            const collected = st.collected ?? [];
            sq.items.forEach((_, idx) => {
              const ref = propMap.get(`m${p.chapter}_sq_${idx}`);
              if (!ref) return;
              const got = st.done || collected.includes(idx);
              const targetScale = got ? 0.58 : 1.0;
              const curScale = THREE.MathUtils.damp(ref.group.scale.x, targetScale, 8, delta);
              ref.group.scale.setScalar(curScale);
              if (!got) {
                ref.group.rotation.y = elapsed * 1.15 + idx * 1.3;
                ref.group.position.y = 0.08 + Math.sin(elapsed * 3.4 + idx) * 0.06;
              } else {
                ref.group.position.y = THREE.MathUtils.damp(ref.group.position.y, 0, 8, delta);
              }
            });
          } else if (sq.type === 'mirrors_3d' && sq.items) {
            const angles = st.beaconAngles ?? [0, 0, 0];
            sq.items.forEach((_, idx) => {
              const ref = propMap.get(`m${p.chapter}_sq_${idx}`);
              if (!ref) return;
              const ang = angles[idx] ?? 0;
              const targetRot = ang * (Math.PI / 2);
              ref.group.rotation.y = THREE.MathUtils.damp(ref.group.rotation.y, targetRot, 9, delta);
              const aligned = st.done || ang === 0;
              if (ref.dynamicParts.armillary) {
                ref.dynamicParts.armillary.rotation.y = elapsed * (aligned ? 2.4 : 0.5) + idx;
              }
              const glowPart = (ref.dynamicParts.orb ||
                ref.dynamicParts.led ||
                ref.dynamicParts.beacon) as THREE.Mesh | undefined;
              if (glowPart && glowPart.material) {
                const gmat = glowPart.material as THREE.MeshStandardMaterial;
                if (gmat.color && gmat.emissive) {
                  gmat.color.setHex(aligned ? 0x64f5dd : 0xf7c85c);
                  gmat.emissive.setHex(aligned ? 0x2fb39d : 0xa36c14);
                  gmat.emissiveIntensity = aligned ? 1.9 : 0.8;
                }
              }
            });
          } else if (sq.type === 'sequence' && sq.items) {
            const seqProg = st.seqProgress ?? [];
            sq.items.forEach((_, idx) => {
              const ref = propMap.get(`m${p.chapter}_sq_${idx}`);
              if (!ref) return;
              const lit = st.done || seqProg.includes(idx);
              const flame = ref.dynamicParts.flame as THREE.Mesh | undefined;
              const light = ref.dynamicParts.light as THREE.PointLight | undefined;
              if (flame) {
                flame.visible = lit;
                if (lit) flame.scale.setScalar(0.95 + Math.sin(elapsed * 10 + idx) * 0.14);
              }
              if (light) light.intensity = lit ? 2.5 : 0;
              if (ref.dynamicParts.lever) {
                ref.dynamicParts.lever.rotation.x = THREE.MathUtils.damp(
                  ref.dynamicParts.lever.rotation.x,
                  lit ? 1.3 : -0.45,
                  10,
                  delta
                );
              }
              const glowPart = (ref.dynamicParts.led || ref.dynamicParts.crystal) as
                | THREE.Mesh
                | undefined;
              if (glowPart && glowPart.material) {
                const gmat = glowPart.material as THREE.MeshStandardMaterial;
                if (gmat.emissive) {
                  gmat.emissiveIntensity = lit ? 2.0 : 0.35;
                }
              }
            });
          } else if (sq.type === 'valves' && sq.items) {
            const nodes = st.valveNodes ?? [false, false, false];
            sq.items.forEach((_, idx) => {
              const ref = propMap.get(`m${p.chapter}_sq_${idx}`);
              if (!ref) return;
              const nodeOk = st.done || nodes[idx];
              if (ref.dynamicParts.lever) {
                ref.dynamicParts.lever.rotation.x = THREE.MathUtils.damp(
                  ref.dynamicParts.lever.rotation.x,
                  nodeOk ? 1.25 : -0.45,
                  10,
                  delta
                );
              }
              if (ref.dynamicParts.wheel) {
                ref.dynamicParts.wheel.rotation.y = THREE.MathUtils.damp(
                  ref.dynamicParts.wheel.rotation.y,
                  nodeOk ? Math.PI : 0,
                  8,
                  delta
                );
              }
              if (ref.dynamicParts.led) {
                const lmat = (ref.dynamicParts.led as THREE.Mesh)
                  .material as THREE.MeshStandardMaterial;
                lmat.color.setHex(nodeOk ? 0x5ae6cf : 0xe05248);
                lmat.emissive.setHex(nodeOk ? 0x2da892 : 0xa62620);
              }
            });
          }
        }
      }

      // 5. Update Interactive Highlight Rings & Floating Objective Guide Diamonds
      const activeTargets = getActiveObjectiveTargetIds(p);
      const nearbyId = nearbyRef.current?.id ?? null;

      propMap.forEach((ref, id) => {
        const isTarget = activeTargets.includes(id);
        const isDoor = id === doorId;
        const active = id === nearbyId || id === hoveredObjId || isTarget;
        const rmat = ref.ringMesh.material as THREE.MeshBasicMaterial;
        const targetOp = id === nearbyId ? 0.9 : isTarget ? 0.65 : active ? 0.45 : 0.0;
        rmat.color.setHex(isDoor && unlockedDoor ? 0x5ae6cf : 0xe5a93c);
        rmat.opacity = THREE.MathUtils.damp(rmat.opacity, targetOp, 12, delta);
        if (active) {
          ref.ringMesh.rotation.z = elapsed * 0.9;
        }

        ref.beaconMesh.visible = isTarget;
        if (isTarget) {
          const baseY = isDoor ? 2.72 : 1.82;
          ref.beaconMesh.position.y = baseY + Math.sin(elapsed * 4.2 + ref.group.position.x) * 0.12;
          ref.beaconMesh.rotation.y = elapsed * 2.2;
          const bmat = ref.beaconMesh.material as THREE.MeshStandardMaterial;
          bmat.color.setHex(isDoor && unlockedDoor ? 0x7ef7e4 : 0xf7d06b);
          bmat.emissive.setHex(isDoor && unlockedDoor ? 0x3ecfb8 : 0xe5a93c);
        }
      });

      // 6. Render Frame
      renderer.render(scene, camera);

      // 7. Project 3D Floating Prompts & Spatial Labels (~15Hz)
      const now = performance.now();
      if (now - lastUiSync > 65) {
        lastUiSync = now;
        const ch = CHAPTERS[p.chapter];

        if (!disabledRef.current && nearbyRef.current) {
          const ref = propMap.get(nearbyRef.current.id);
          if (ref) {
            const isDoor = nearbyRef.current.id === doorId;
            const pt = projectWorldPoint(
              ref.group.position.x,
              isDoor ? 2.45 : 1.68,
              ref.group.position.z
            );
            setNearbyPrompt(
              pt
                ? {
                    id: nearbyRef.current.id,
                    label:
                      isDoor && unlockedDoor
                        ? `Bước lên Tầng ${p.chapter + 1}`
                        : nearbyRef.current.label,
                    x: pt.x,
                    y: pt.y,
                    isDoorOpen: isDoor && unlockedDoor,
                  }
                : null
            );
          } else {
            setNearbyPrompt(null);
          }
        } else {
          setNearbyPrompt(null);
        }

        if (!disabledRef.current && hoveredObjId && hoveredObjId !== nearbyRef.current?.id) {
          const hObj = ch.objects.find((o) => o.id === hoveredObjId);
          const ref = hObj ? propMap.get(hObj.id) : null;
          if (hObj && ref) {
            const isDoor = hObj.id === doorId;
            const pt = projectWorldPoint(
              ref.group.position.x,
              isDoor ? 2.45 : 1.65,
              ref.group.position.z
            );
            setHoveredPrompt(pt ? { id: hObj.id, label: hObj.label, x: pt.x, y: pt.y } : null);
          } else {
            setHoveredPrompt(null);
          }
        } else {
          setHoveredPrompt(null);
        }

        const tags: SpatialTag[] = [];
        if (!disabledRef.current) {
          if (doorId && unlockedDoor && nearbyRef.current?.id !== doorId) {
            const dRef = propMap.get(doorId);
            if (dRef) {
              const pt = projectWorldPoint(dRef.group.position.x, 2.55, dRef.group.position.z);
              if (pt) {
                tags.push({
                  key: 'open-door',
                  text: `▲ Cửa mở · Lên Tầng ${p.chapter + 1}`,
                  x: pt.x,
                  y: pt.y,
                  tone: 'teal',
                });
              }
            }
          }

          if (p.chapter === 1 && !p.ch1PowerRestored) {
            CH1_PLATES.forEach((pl, i) => {
              const pressed = p.ch1Crates.some((c) => c.x === pl.x && c.y === pl.y);
              if (!pressed) {
                const pt = projectWorldPoint(tileToWorldX(pl.x), 0.72, tileToWorldZ(pl.y));
                if (pt) {
                  tags.push({ key: `p1-${i}`, text: 'Đẩy thùng vào đây', x: pt.x, y: pt.y, tone: 'amber' });
                }
              }
            });
          }

          if (p.chapter === 2 && p.ch3SteamJets.some(Boolean)) {
            [
              { id: 'valve_a', label: 'Van A (1&2)' },
              { id: 'valve_b', label: 'Van B (2&3)' },
              { id: 'valve_c', label: 'Van C (1-2-3)' },
            ].forEach((v) => {
              if (nearbyRef.current?.id === v.id) return;
              const ref = propMap.get(v.id);
              if (!ref) return;
              const pt = projectWorldPoint(ref.group.position.x, 1.45, ref.group.position.z);
              if (pt) tags.push({ key: v.id, text: v.label, x: pt.x, y: pt.y, tone: 'slate' });
            });
            CH2_STEAM_COORDS.forEach((sc, idx) => {
              const pt = projectWorldPoint(tileToWorldX(sc.x), 1.55, tileToWorldZ(sc.y));
              if (pt) {
                tags.push({
                  key: `jet-${idx}`,
                  text: p.ch3SteamJets[idx] ? `Ống ${idx + 1}: Đang phun` : `Ống ${idx + 1}: Tắt`,
                  x: pt.x,
                  y: pt.y,
                  tone: p.ch3SteamJets[idx] ? 'amber' : 'teal',
                });
              }
            });
          }

          if (p.chapter === 3 && !p.ch2LanternsSolved) {
            [
              { id: 'lantern_north', label: 'Bắc' },
              { id: 'lantern_east', label: 'Đông' },
              { id: 'lantern_south', label: 'Nam' },
              { id: 'lantern_west', label: 'Tây' },
            ].forEach((l) => {
              if (nearbyRef.current?.id === l.id) return;
              const ref = propMap.get(l.id);
              if (!ref) return;
              const lit = p.ch2LanternOrder.includes(l.id);
              const pt = projectWorldPoint(ref.group.position.x, 1.65, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: l.id,
                  text: lit ? `${l.label} · Đã thắp` : `Đèn ${l.label}`,
                  x: pt.x,
                  y: pt.y,
                  tone: lit ? 'teal' : 'amber',
                });
              }
            });
          }

          if (p.chapter === 4 && !p.ch4PrismLit) {
            [0, 1, 2, 3].forEach((mIdx) => {
              const mid = `mirror_${mIdx}`;
              if (nearbyRef.current?.id === mid) return;
              const ref = propMap.get(mid);
              if (!ref) return;
              const pt = projectWorldPoint(ref.group.position.x, 1.62, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: mid,
                  text: `Gương ${mIdx + 1} (${p.ch4Mirrors[mIdx]})`,
                  x: pt.x,
                  y: pt.y,
                  tone: 'slate',
                });
              }
            });
          }

          if (p.chapter === 5 && !p.ch5LiftPowered) {
            CH5_PLATES.forEach((pl, i) => {
              const pressed = p.ch5Crates.some((c) => c.x === pl.x && c.y === pl.y);
              if (!pressed) {
                const pt = projectWorldPoint(tileToWorldX(pl.x), 0.72, tileToWorldZ(pl.y));
                if (pt) {
                  tags.push({ key: `p5-${i}`, text: `Tấm cân ${i + 1}`, x: pt.x, y: pt.y, tone: 'amber' });
                }
              }
            });
          }

          if (p.chapter === 6 && !p.ch6AntennasSolved) {
            [
              { id: 'ant_72', label: '72 kHz' },
              { id: 'ant_88', label: '88 kHz' },
              { id: 'ant_104', label: '104 kHz' },
              { id: 'ant_118', label: '118 kHz' },
            ].forEach((a) => {
              if (nearbyRef.current?.id === a.id) return;
              const ref = propMap.get(a.id);
              if (!ref) return;
              const active = p.ch6AntennaOrder.includes(a.id);
              const pt = projectWorldPoint(ref.group.position.x, 2.0, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: a.id,
                  text: active ? `${a.label} · Bật` : a.label,
                  x: pt.x,
                  y: pt.y,
                  tone: active ? 'teal' : 'amber',
                });
              }
            });
          }

          if (p.chapter === 7 && !p.ch7GasCleared) {
            [
              { id: 'fan_1', label: 'Quạt Đỏ' },
              { id: 'fan_2', label: 'Quạt Vàng' },
              { id: 'fan_3', label: 'Quạt Xanh' },
            ].forEach((f) => {
              if (nearbyRef.current?.id === f.id) return;
              const ref = propMap.get(f.id);
              if (!ref) return;
              const on = p.ch7FanOrder.includes(f.id);
              const pt = projectWorldPoint(ref.group.position.x, 1.35, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: f.id,
                  text: on ? `${f.label} · Chạy` : f.label,
                  x: pt.x,
                  y: pt.y,
                  tone: on ? 'teal' : 'amber',
                });
              }
            });
          }

          if (p.chapter === 8 && !p.ch8LaserDisabled) {
            const pt = projectWorldPoint(tileToWorldX(CH8_LASER_X), 1.7, tileToWorldZ(5));
            if (pt) {
              tags.push({
                key: 'laser-warn',
                text: 'Hàng rào tia bảo vệ · Gạt 2 cầu dao',
                x: pt.x,
                y: pt.y,
                tone: 'amber',
              });
            }
          }

          if (p.chapter === 9 && !p.ch9BellsSolved) {
            [
              { id: 'bell_1', label: 'Chuông I' },
              { id: 'bell_2', label: 'Chuông II' },
              { id: 'bell_3', label: 'Chuông III' },
              { id: 'bell_4', label: 'Chuông IV' },
              { id: 'bell_5', label: 'Chuông V' },
            ].forEach((b) => {
              if (nearbyRef.current?.id === b.id) return;
              const ref = propMap.get(b.id);
              if (!ref) return;
              const rung = p.ch9BellOrder.includes(b.id);
              const pt = projectWorldPoint(ref.group.position.x, 1.75, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: b.id,
                  text: rung ? `${b.label} ✓` : b.label,
                  x: pt.x,
                  y: pt.y,
                  tone: rung ? 'teal' : 'amber',
                });
              }
            });
          }

          if (p.chapter === 10 && !(p.ch10Batteries[0] && p.ch10Batteries[1])) {
            const pt = projectWorldPoint(tileToWorldX(CH10_ARC_X), 1.85, tileToWorldZ(5));
            if (pt) {
              tags.push({
                key: 'arc-warn',
                text: 'Tường Hồ Quang · Bật 2 Ắc Quy bên trái',
                x: pt.x,
                y: pt.y,
                tone: 'amber',
              });
            }
          }

          if (p.chapter === 11 && !p.ch11BridgeSolved) {
            const pt = projectWorldPoint(tileToWorldX(6.5), 1.0, tileToWorldZ(3.5));
            if (pt) {
              tags.push({
                key: 'bridge-count',
                text: `Cầu đá 1 nét: ${p.ch11VisitedTiles.length} / 12 phiến`,
                x: pt.x,
                y: pt.y,
                tone: p.ch11VisitedTiles.length > 0 ? 'teal' : 'amber',
              });
            }
          }

          if (p.chapter === 12 && !p.ch12FiltersChecked.every(Boolean)) {
            (
              [
                ['filter_red', 0, 'Kính Đỏ'],
                ['filter_green', 1, 'Kính Lục'],
                ['filter_blue', 2, 'Kính Lam'],
              ] as const
            ).forEach(([id, idx, label]) => {
              if (nearbyRef.current?.id === id) return;
              const ref = propMap.get(id);
              if (!ref) return;
              const checked = p.ch12FiltersChecked[idx];
              const pt = projectWorldPoint(ref.group.position.x, 1.8, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: id,
                  text: checked ? `${label} ✓` : label,
                  x: pt.x,
                  y: pt.y,
                  tone: checked ? 'teal' : 'amber',
                });
              }
            });
          }

          if (p.chapter === 14 && !p.ch14BuoysChecked.every(Boolean)) {
            [
              { id: 'buoy_1', idx: 0, base: 'Phao Sonar A1', checked: 'Phao A1 · Cách 5 ✓' },
              { id: 'buoy_2', idx: 1, base: 'Phao Sonar F1', checked: 'Phao F1 · Cách 4 ✓' },
              { id: 'buoy_3', idx: 2, base: 'Phao Sonar A6', checked: 'Phao A6 · Cách 6 ✓' },
            ].forEach((b) => {
              if (nearbyRef.current?.id === b.id) return;
              const ref = propMap.get(b.id);
              if (!ref) return;
              const ok = p.ch14BuoysChecked[b.idx];
              const pt = projectWorldPoint(ref.group.position.x, 1.75, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: b.id,
                  text: ok ? b.checked : b.base,
                  x: pt.x,
                  y: pt.y,
                  tone: ok ? 'teal' : 'amber',
                });
              }
            });
          }

          if (p.chapter === 20 && !p.ch20CrownLit) {
            const ref = propMap.get('fresnel_crown');
            if (ref) {
              const pt = projectWorldPoint(ref.group.position.x, 2.75, ref.group.position.z);
              if (pt) {
                tags.push({
                  key: 'crown-rings',
                  text: `Vòng 1: ${p.ch20AstroRings[0] * 90}° · Vòng 2: ${p.ch20AstroRings[1] * 90}° · Vòng 3: ${p.ch20AstroRings[2] * 90}° (Mục tiêu 0°)`,
                  x: pt.x,
                  y: pt.y,
                  tone: 'amber',
                });
              }
            }
          }
          if (p.chapter >= 21 && p.chapter <= 50) {
            const sq = getMegaSideQuest(p.chapter);
            if (sq && !isMegaSideQuestDone(p, p.chapter)) {
              const st = getMegaSideState(p, p.chapter);
              if (sq.type === 'crates' && sq.plates) {
                const crates = st.crates ?? [];
                sq.plates.forEach((pl, idx) => {
                  const pressed = crates.some((c) => c.x === pl.x && c.y === pl.y);
                  const pt = projectWorldPoint(tileToWorldX(pl.x), 0.9, tileToWorldZ(pl.y));
                  if (pt) {
                    tags.push({
                      key: `mplate-${idx}`,
                      text: pressed ? `Tấm cân #${idx + 1} ✓` : `Đẩy thùng → Tấm #${idx + 1}`,
                      x: pt.x,
                      y: pt.y,
                      tone: pressed ? 'teal' : 'amber',
                    });
                  }
                });
              } else if (sq.type === 'sequence' && sq.items) {
                const seqProg = st.seqProgress ?? [];
                sq.items.forEach((item, idx) => {
                  const id = `m${p.chapter}_sq_${idx}`;
                  if (nearbyRef.current?.id === id) return;
                  const ref = propMap.get(id);
                  if (!ref) return;
                  const ok = seqProg.includes(idx);
                  const pt = projectWorldPoint(ref.group.position.x, 1.75, ref.group.position.z);
                  if (pt) {
                    tags.push({
                      key: id,
                      text: ok ? `${item.label} ✓` : item.label,
                      x: pt.x,
                      y: pt.y,
                      tone: ok ? 'teal' : 'amber',
                    });
                  }
                });
              } else if (sq.type === 'valves' && sq.items) {
                const nodes = st.valveNodes ?? [false, false, false];
                const names = sq.nodeNames ?? ['Tụ 1', 'Tụ 2', 'Tụ 3'];
                const conRef = propMap.get(`m${p.chapter}_console`);
                if (conRef) {
                  const pt = projectWorldPoint(conRef.group.position.x, 2.35, conRef.group.position.z);
                  if (pt) {
                    tags.push({
                      key: `mvalves-status`,
                      text: names.map((nm, i) => `${nm} ${nodes[i] ? '✓' : '✕'}`).join(' · '),
                      x: pt.x,
                      y: pt.y,
                      tone: 'amber',
                    });
                  }
                }
                sq.items.forEach((item, idx) => {
                  const id = `m${p.chapter}_sq_${idx}`;
                  if (nearbyRef.current?.id === id) return;
                  const ref = propMap.get(id);
                  if (!ref) return;
                  const pt = projectWorldPoint(ref.group.position.x, 1.7, ref.group.position.z);
                  if (pt) {
                    tags.push({
                      key: id,
                      text: item.label,
                      x: pt.x,
                      y: pt.y,
                      tone: 'amber',
                    });
                  }
                });
              } else if (sq.type === 'collect' && sq.items) {
                const collected = st.collected ?? [];
                sq.items.forEach((item, idx) => {
                  const id = `m${p.chapter}_sq_${idx}`;
                  if (nearbyRef.current?.id === id || collected.includes(idx)) return;
                  const ref = propMap.get(id);
                  if (!ref) return;
                  const pt = projectWorldPoint(ref.group.position.x, 1.7, ref.group.position.z);
                  if (pt) {
                    tags.push({
                      key: id,
                      text: `Thu thập: ${item.label}`,
                      x: pt.x,
                      y: pt.y,
                      tone: 'amber',
                    });
                  }
                });
              } else if (sq.type === 'floor_runes' && sq.runes && sq.runes.length > 0) {
                const visited = st.visitedRunes ?? [];
                let sumX = 0;
                let sumY = 0;
                sq.runes.forEach((r) => {
                  sumX += r.x;
                  sumY += r.y;
                });
                const cx = sumX / sq.runes.length;
                const cy = sumY / sq.runes.length;
                const pt = projectWorldPoint(tileToWorldX(cx), 0.95, tileToWorldZ(cy));
                if (pt) {
                  tags.push({
                    key: 'mrune-count',
                    text: `Sàn 1 nét: ${visited.length} / ${sq.runes.length}`,
                    x: pt.x,
                    y: pt.y,
                    tone: visited.length > 0 ? 'teal' : 'amber',
                  });
                }
              } else if (sq.type === 'mirrors_3d' && sq.items) {
                const angles = st.beaconAngles ?? [0, 0, 0];
                sq.items.forEach((item, idx) => {
                  const id = `m${p.chapter}_sq_${idx}`;
                  if (nearbyRef.current?.id === id) return;
                  const ref = propMap.get(id);
                  if (!ref) return;
                  const ang = angles[idx] ?? 0;
                  const shortName = item.label.split('(')[0].trim();
                  const pt = projectWorldPoint(ref.group.position.x, 1.85, ref.group.position.z);
                  if (pt) {
                    tags.push({
                      key: id,
                      text: ang === 0 ? `${shortName}: 0° ✓` : `${shortName}: ${ang * 90}°`,
                      x: pt.x,
                      y: pt.y,
                      tone: ang === 0 ? 'teal' : 'amber',
                    });
                  }
                });
              }
            }
          }
        }
        setSpatialTags(tags);
      }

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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('mousemove', onWindowLockedMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onFpKeyDown);
      window.removeEventListener('keyup', onFpKeyUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      if (roomGroup) disposeObject3D(roomGroup);
      if (playerRig.dispose) playerRig.dispose();
      else disposeObject3D(playerRig.group);
      hoverTileMesh.geometry.dispose();
      (hoverTileMesh.material as THREE.Material).dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#0B111A] p-6 text-center">
        <div className="max-w-md border border-[#2C3D55] bg-[#111926] p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#F5EBD6]">
            Trình duyệt không hỗ trợ WebGL 3D
          </h2>
          <p className="text-xs text-[#91A4BC]">
            Hãy bật tăng tốc phần cứng trong cài đặt trình duyệt để trải nghiệm không gian 3D.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0C1522] select-none">
      <div ref={mountRef} className="w-full h-full" />

      {!disabled && cameraMode === 'first_person' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-[#FAF2E1]/85 ring-2 ring-[#0D1729]/65 shadow" />
        </div>
      )}

      {!disabled &&
        spatialTags.map((tag) => (
          <div
            key={tag.key}
            style={{
              transform: `translate3d(${Math.round(tag.x)}px, ${Math.round(tag.y)}px, 0) translate(-50%, -100%)`,
            }}
            className={`pointer-events-none absolute top-0 left-0 z-10 px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap rounded-sm border shadow-lg ${
              tag.tone === 'teal'
                ? 'bg-[#0D232A]/94 border-[#4DE5C8]/85 text-[#C6FFF3]'
                : tag.tone === 'amber'
                ? 'bg-[#1F1A11]/94 border-[#E6B34B]/85 text-[#FCE7B2]'
                : 'bg-[#10192A]/92 border-[#8F7A52]/70 text-[#E4ECF7]'
            }`}
          >
            {tag.text}
          </div>
        ))}

      {nearbyPrompt && !disabled && nearbyObject && (
        <button
          type="button"
          onClick={() => onInteractObject(nearbyObject)}
          style={{
            transform: `translate3d(${Math.round(nearbyPrompt.x)}px, ${Math.round(nearbyPrompt.y)}px, 0) translate(-50%, -100%)`,
          }}
          className={`absolute top-0 left-0 z-15 flex items-center gap-2 px-3 py-1.5 text-xs rounded-sm shadow-2xl whitespace-nowrap cursor-pointer border transition-colors ${
            nearbyPrompt.isDoorOpen
              ? 'bg-[#0F272B]/96 border-[#4FE8CC] text-[#D2FFF6] hover:bg-[#16393F]'
              : 'bg-[#111B2E]/96 border-[#E6B34B] text-[#FDEAC0] hover:bg-[#1B2A44]'
          }`}
        >
          <span
            className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[2px] ${
              nearbyPrompt.isDoorOpen
                ? 'bg-[#4FE8CC] text-[#091618]'
                : 'bg-gradient-to-b from-[#F5CA68] to-[#C98E2C] text-[#0E1522]'
            }`}
          >
            E
          </span>
          <span className="font-semibold tracking-wide">{nearbyPrompt.label}</span>
        </button>
      )}

      {hoveredPrompt && !disabled && (
        <div
          style={{
            transform: `translate3d(${Math.round(hoveredPrompt.x)}px, ${Math.round(hoveredPrompt.y)}px, 0) translate(-50%, -100%)`,
          }}
          className="pointer-events-none absolute top-0 left-0 z-10 bg-[#101A2C]/94 border border-[#C69C4E]/75 rounded-sm px-2.5 py-1 text-[11px] text-[#EBF2FB] whitespace-nowrap shadow-xl"
        >
          Nhấp để đi tới: {hoveredPrompt.label}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#091019]/90 p-6">
          <p className="text-sm text-[#F5EBD6]">
            Đang khôi phục ngữ cảnh đồ họa 3D...
          </p>
        </div>
      )}
    </div>
  );
};
