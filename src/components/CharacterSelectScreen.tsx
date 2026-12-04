import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Check,
  Dices,
  Footprints,
  HardHat,
  Pause,
  Play,
  Shirt,
  Sparkles,
  User,
} from 'lucide-react';
import {
  ACCESSORY_OPTIONS,
  AccessoryId,
  BOTTOM_OPTIONS,
  BottomId,
  CharacterAppearance,
  CharacterGender,
  COAT_OPTIONS,
  CoatId,
  DEFAULT_FEMALE_APPEARANCE,
  DEFAULT_MALE_APPEARANCE,
  FOOTWEAR_OPTIONS,
  FootwearId,
  HAT_OPTIONS,
  HatId,
  randomizeCharacterAppearance,
  WardrobeOption,
} from '../game/characterConfig';
import { buildSculptedCharacter, SculptedPlayerRig } from '../three/characterBuilder';

interface CharacterSelectScreenProps {
  initialAppearance: CharacterAppearance;
  confirmLabel: string;
  onConfirm: (appearance: CharacterAppearance) => void;
  onBack: () => void;
}

type WardrobeTab = 'hat' | 'coat' | 'bottom' | 'footwear' | 'accessories';
type CameraPresetId = 'three_quarter' | 'front' | 'face' | 'back';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'three_quarter', label: 'Góc 3/4', pos: [1.35, 1.38, 2.55], target: [0, 0.92, 0] },
  { id: 'front', label: 'Chính diện', pos: [0, 1.18, 2.65], target: [0, 0.92, 0] },
  { id: 'face', label: 'Cận mặt', pos: [0.35, 1.56, 1.05], target: [0, 1.48, 0.04] },
  { id: 'back', label: 'Mặt lưng', pos: [-0.95, 1.28, -2.45], target: [0, 0.92, 0] },
];

const WARDROBE_TABS: { id: WardrobeTab; label: string }[] = [
  { id: 'hat', label: 'Mũ' },
  { id: 'coat', label: 'Áo' },
  { id: 'bottom', label: 'Quần / Váy' },
  { id: 'footwear', label: 'Giày / Ủng' },
  { id: 'accessories', label: 'Phụ kiện' },
];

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

function createStudioContactShadow(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStudioWarmHalo(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
  grad.addColorStop(0.4, 'rgba(255, 185, 76, 0.42)');
  grad.addColorStop(1, 'rgba(255, 160, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  initialAppearance,
  confirmLabel,
  onConfirm,
  onBack,
}) => {
  const [appearance, setAppearance] = useState<CharacterAppearance>(() => ({
    ...initialAppearance,
    accessories: [...initialAppearance.accessories],
  }));
  const [activeTab, setActiveTab] = useState<WardrobeTab>('coat');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('three_quarter');
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [webglError, setWebglError] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const appearanceRef = useRef(appearance);
  const autoSpinRef = useRef(autoSpin);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookRef = useRef<THREE.Vector3 | null>(null);
  const isUserOrbitingRef = useRef(false);

  appearanceRef.current = appearance;
  autoSpinRef.current = autoSpin;

  const appearanceKey = useMemo(
    () =>
      [
        appearance.gender,
        appearance.hat,
        appearance.coat,
        appearance.bottom,
        appearance.footwear,
        [...appearance.accessories].sort().join(','),
      ].join('|'),
    [appearance]
  );
  const appearanceKeyRef = useRef(appearanceKey);
  appearanceKeyRef.current = appearanceKey;

  const applyCameraPreset = (presetId: CameraPresetId) => {
    setCameraPreset(presetId);
    const p = CAMERA_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    targetCamPosRef.current = new THREE.Vector3(...p.pos);
    targetLookRef.current = new THREE.Vector3(...p.target);
    isUserOrbitingRef.current = false;
  };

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
    renderer.toneMappingExposure = 1.18;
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
    scene.background = new THREE.Color(0x0b1322);
    scene.fog = new THREE.FogExp2(0x0b1322, 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.78;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(1.35, 1.38, 2.55);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 0.85;
    controls.maxDistance = 4.6;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.target.set(0, 0.92, 0);
    controls.update();

    const onControlStart = () => {
      isUserOrbitingRef.current = true;
      targetCamPosRef.current = null;
      targetLookRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // 3-Point Maritime Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0x9bc4eb, 0x1b2232, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 1.75);
    keyLight.position.set(2.8, 4.6, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x63a6eb, 1.35);
    rimLight.position.set(-2.6, 2.8, -2.9);
    scene.add(rimLight);

    const warmFloorBounce = new THREE.PointLight(0xe5a93c, 1.1, 5.5, 2);
    warmFloorBounce.position.set(0.9, 0.45, 1.1);
    scene.add(warmFloorBounce);

    // Studio Ground & Sculpted Maritime Turntable Pedestal
    const studioGroup = new THREE.Group();
    scene.add(studioGroup);

    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0e182a,
        roughness: 0.88,
        metalness: 0.08,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.14;
    floorMesh.receiveShadow = true;
    studioGroup.add(floorMesh);

    const plinthTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.84, 0.14, 48),
      new THREE.MeshStandardMaterial({
        color: 0x18263b,
        roughness: 0.52,
        metalness: 0.22,
      })
    );
    plinthTop.position.y = -0.07;
    plinthTop.receiveShadow = true;
    studioGroup.add(plinthTop);

    const brassTrimUpper = new THREE.Mesh(
      new THREE.TorusGeometry(0.77, 0.016, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0xd4a44a,
        roughness: 0.28,
        metalness: 0.85,
      })
    );
    brassTrimUpper.rotation.x = Math.PI / 2;
    brassTrimUpper.position.y = -0.004;
    studioGroup.add(brassTrimUpper);

    const brassTrimLower = new THREE.Mesh(
      new THREE.TorusGeometry(0.845, 0.014, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x8a6930,
        roughness: 0.36,
        metalness: 0.78,
      })
    );
    brassTrimLower.rotation.x = Math.PI / 2;
    brassTrimLower.position.y = -0.132;
    studioGroup.add(brassTrimLower);

    // Subtle compass markings on plinth deck
    const compassRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.578, 48),
      new THREE.MeshBasicMaterial({
        color: 0xc99d4a,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      })
    );
    compassRing.rotation.x = -Math.PI / 2;
    compassRing.position.y = 0.002;
    studioGroup.add(compassRing);

    const contactShadowTex = createStudioContactShadow();
    const warmHaloTex = createStudioWarmHalo();

    const turntableGroup = new THREE.Group();
    scene.add(turntableGroup);

    let activeRig: SculptedPlayerRig | null = null;
    let builtKey = '';

    const rebuildCharacter = () => {
      if (activeRig) {
        turntableGroup.remove(activeRig.group);
        activeRig.dispose();
        activeRig = null;
      }
      builtKey = appearanceKeyRef.current;
      activeRig = buildSculptedCharacter(appearanceRef.current, {
        castShadow: !isSoftwareGl,
        scale: 1.0,
        contactShadowTex,
        haloTex: warmHaloTex,
      });
      turntableGroup.add(activeRig.group);
    };

    rebuildCharacter();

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
    const clock = new THREE.Clock();

    const afterDraw = (fn: () => void) => {
      frameId = window.setTimeout(() => {
        if (!disposed) fn();
      }, 34);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;

      if (appearanceKeyRef.current !== builtKey) {
        rebuildCharacter();
      }

      if (autoSpinRef.current && !isUserOrbitingRef.current) {
        turntableGroup.rotation.y += delta * 0.42;
      }

      if (activeRig) {
        // Gentle lifelike idle breathing & storm-lantern flicker
        activeRig.group.position.y = Math.sin(elapsed * 2.1) * 0.004;
        activeRig.leftArm.rotation.x = Math.sin(elapsed * 1.6) * 0.025;
        activeRig.rightArm.rotation.x = Math.sin(elapsed * 1.6 + 0.8) * 0.02;
        if (activeRig.lanternLight.intensity > 0.05) {
          activeRig.lanternLight.intensity = 3.2 + Math.sin(elapsed * 8.5) * 0.25;
        }
      }

      if (targetCamPosRef.current && targetLookRef.current) {
        const lerpAlpha = 1 - Math.exp(-7 * delta);
        camera.position.lerp(targetCamPosRef.current, lerpAlpha);
        controls.target.lerp(targetLookRef.current, lerpAlpha);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.015) {
          targetCamPosRef.current = null;
          targetLookRef.current = null;
        }
      }

      controls.update();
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
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      if (activeRig) {
        turntableGroup.remove(activeRig.group);
        activeRig.dispose();
      }
      studioGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      contactShadowTex.dispose();
      warmHaloTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleGenderChange = (nextGender: CharacterGender) => {
    if (nextGender === appearance.gender) return;
    setAppearance((prev) => {
      const isDefaultName =
        prev.name.trim() === '' ||
        prev.name.trim() === DEFAULT_MALE_APPEARANCE.name ||
        prev.name.trim() === DEFAULT_FEMALE_APPEARANCE.name;
      const nextName = isDefaultName
        ? nextGender === 'female'
          ? DEFAULT_FEMALE_APPEARANCE.name
          : DEFAULT_MALE_APPEARANCE.name
        : prev.name;

      let nextBottom: BottomId = prev.bottom;
      if (nextGender === 'male' && prev.bottom === 'pleated_skirt') {
        nextBottom = 'dark_trousers';
      } else if (nextGender === 'female' && prev.bottom === 'dark_trousers') {
        nextBottom = 'pleated_skirt';
      }

      return {
        ...prev,
        gender: nextGender,
        name: nextName,
        bottom: nextBottom,
      };
    });
  };

  const handleToggleAccessory = (accId: AccessoryId) => {
    setAppearance((prev) => {
      const exists = prev.accessories.includes(accId);
      const nextAccessories = exists
        ? prev.accessories.filter((a) => a !== accId)
        : [...prev.accessories, accId];
      return { ...prev, accessories: nextAccessories };
    });
  };

  const handleRandomize = () => {
    const random = randomizeCharacterAppearance(appearance.gender);
    setAppearance({
      ...random,
      name: appearance.name.trim() ? appearance.name : random.name,
    });
  };

  const handleConfirmClick = () => {
    const fallbackName =
      appearance.gender === 'female'
        ? DEFAULT_FEMALE_APPEARANCE.name
        : DEFAULT_MALE_APPEARANCE.name;
    onConfirm({
      ...appearance,
      name: appearance.name.trim().slice(0, 18) || fallbackName,
    });
  };

  const renderSingleOptions = <T extends string>(
    options: WardrobeOption<T>[],
    selected: T,
    onSelect: (id: T) => void
  ) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((opt) => {
        const active = opt.id === selected;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelect(opt.id)}
            className={`text-left p-3 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
              active
                ? 'bg-[#1A2C49] border-[#F4C661] shadow-[0_0_0_1px_rgba(244,198,97,0.35)]'
                : 'bg-[#101C31] border-[#293B59] hover:border-[#6C84AA]'
            }`}
          >
            <span
              className="w-7 h-7 rounded-md shrink-0 border border-white/20 mt-0.5 flex items-center justify-center"
              style={{ backgroundColor: opt.swatch }}
            >
              {active && <Check className="w-4 h-4 text-[#FAF2E1] drop-shadow" />}
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-bold text-[#FAF2E1] leading-snug">
                {opt.label}
              </span>
              <span className="block text-[11px] text-[#98AECB] leading-snug mt-0.5">
                {opt.note}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );

  const tabIcon = (id: WardrobeTab) => {
    if (id === 'hat') return <HardHat className="w-3.5 h-3.5" />;
    if (id === 'coat') return <Shirt className="w-3.5 h-3.5" />;
    if (id === 'bottom') return <User className="w-3.5 h-3.5" />;
    if (id === 'footwear') return <Footprints className="w-3.5 h-3.5" />;
    return <Sparkles className="w-3.5 h-3.5" />;
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#0B1322] text-[#E9F0FA] flex flex-col lg:flex-row select-none">
      {/* Left / Main 3D Character Studio Viewport */}
      <div className="relative flex-1 min-h-[42vh] lg:min-h-0 bg-[#0B1322]">
        {webglError ? (
          <div className="w-full h-full flex items-center justify-center p-6 text-center">
            <div className="max-w-sm border border-[#2C3D55] bg-[#111926] p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-[#FAF2E1]">
                Không thể hiển thị 3D WebGL
              </h2>
              <p className="text-xs text-[#98AECB]">
                Bạn vẫn có thể chọn giới tính và trang phục ở bảng bên cạnh để bắt đầu trò chơi.
              </p>
            </div>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top-Left Solid Header Bar (No backdrop-filter over WebGL) */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3 pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onBack}
              className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#E9F0FA] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#F4C661]" />
              <span>Quay lại</span>
            </button>
            <div className="bg-[#0E182B] border border-[#C99D4A]/40 px-3.5 py-1.5 rounded-md">
              <div className="font-display text-sm font-bold text-[#FAF2E1] leading-tight">
                Tạo Hình Nhân Vật 3D
              </div>
              <div className="text-[11px] text-[#9CB0C9] leading-tight">
                Kéo chuột để xoay · Cuộn để phóng gần
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Center Camera Controls */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#0E182B] border border-[#C99D4A]/40 p-1.5 rounded-lg max-w-[94%] overflow-x-auto">
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyCameraPreset(preset.id)}
              className={`px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                cameraPreset === preset.id
                  ? 'bg-[#C99D4A] text-[#0B1322]'
                  : 'text-[#C8D6EA] hover:bg-[#192A45]'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <div className="w-px h-4 bg-[#2F4466] mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              setAutoSpin((s) => !s);
              isUserOrbitingRef.current = false;
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              autoSpin
                ? 'bg-[#1D3254] text-[#F4C661] border border-[#C99D4A]/50'
                : 'text-[#9CB0C9] hover:bg-[#192A45]'
            }`}
          >
            {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>Tự xoay</span>
          </button>
        </div>
      </div>

      {/* Right Wardrobe & Character Customization Panel */}
      <aside className="w-full lg:w-[420px] xl:w-[450px] max-h-[58vh] lg:max-h-screen bg-[#0D1729] border-t lg:border-t-0 lg:border-l border-[#C99D4A]/35 flex flex-col shrink-0">
        {/* Scrollable Wardrobe Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Gender & Name Row */}
          <div className="space-y-3">
            <div>
              <span className="block text-[11px] font-mono uppercase tracking-wider text-[#F4C661] mb-2">
                Giới tính nhân vật
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGenderChange('male')}
                  className={`py-2.5 px-3 rounded-lg border font-bold text-sm cursor-pointer transition-colors ${
                    appearance.gender === 'male'
                      ? 'bg-[#1A2E4D] border-[#F4C661] text-[#FAF2E1] shadow-[0_0_0_1px_rgba(244,198,97,0.3)]'
                      : 'bg-[#101C31] border-[#293B59] text-[#9CB0C9] hover:border-[#5D769E]'
                  }`}
                >
                  Nam · Điều tra viên
                </button>
                <button
                  type="button"
                  onClick={() => handleGenderChange('female')}
                  className={`py-2.5 px-3 rounded-lg border font-bold text-sm cursor-pointer transition-colors ${
                    appearance.gender === 'female'
                      ? 'bg-[#1A2E4D] border-[#F4C661] text-[#FAF2E1] shadow-[0_0_0_1px_rgba(244,198,97,0.3)]'
                      : 'bg-[#101C31] border-[#293B59] text-[#9CB0C9] hover:border-[#5D769E]'
                  }`}
                >
                  Nữ · Điều tra viên
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="character-name-input"
                className="block text-[11px] font-mono uppercase tracking-wider text-[#F4C661] mb-1.5"
              >
                Tên nhân vật
              </label>
              <input
                id="character-name-input"
                type="text"
                maxLength={18}
                value={appearance.name}
                onChange={(e) =>
                  setAppearance((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder={appearance.gender === 'female' ? 'Linh' : 'Minh'}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0A1220] border border-[#2C4061] text-sm font-semibold text-[#FAF2E1] placeholder:text-[#607694] focus:outline-none focus:border-[#F4C661]"
              />
            </div>
          </div>

          <div className="h-px bg-[#223452]" aria-hidden="true" />

          {/* Wardrobe Category Tabs */}
          <div>
            <span className="block text-[11px] font-mono uppercase tracking-wider text-[#F4C661] mb-2">
              Tùy chỉnh trang phục
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
              {WARDROBE_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      active
                        ? 'bg-[#C99D4A] border-[#F4C661] text-[#0B1322]'
                        : 'bg-[#111E34] border-[#283B59] text-[#C8D6EA] hover:border-[#5D769E]'
                    }`}
                  >
                    {tabIcon(tab.id)}
                    <span>{tab.label}</span>
                    {tab.id === 'accessories' && (
                      <span
                        className={`text-[10px] font-mono px-1 rounded ${
                          active ? 'bg-[#0B1322]/20 text-[#0B1322]' : 'bg-[#1E314E] text-[#F4C661]'
                        }`}
                      >
                        {appearance.accessories.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Category Options */}
          <div>
            {activeTab === 'hat' &&
              renderSingleOptions<HatId>(HAT_OPTIONS, appearance.hat, (hat) =>
                setAppearance((prev) => ({ ...prev, hat }))
              )}
            {activeTab === 'coat' &&
              renderSingleOptions<CoatId>(COAT_OPTIONS, appearance.coat, (coat) =>
                setAppearance((prev) => ({ ...prev, coat }))
              )}
            {activeTab === 'bottom' &&
              renderSingleOptions<BottomId>(BOTTOM_OPTIONS, appearance.bottom, (bottom) =>
                setAppearance((prev) => ({ ...prev, bottom }))
              )}
            {activeTab === 'footwear' &&
              renderSingleOptions<FootwearId>(
                FOOTWEAR_OPTIONS,
                appearance.footwear,
                (footwear) => setAppearance((prev) => ({ ...prev, footwear }))
              )}
            {activeTab === 'accessories' && (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#98AECB]">
                  Có thể chọn kết hợp nhiều phụ kiện cùng lúc cho nhân vật.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACCESSORY_OPTIONS.map((opt) => {
                    const active = appearance.accessories.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleToggleAccessory(opt.id)}
                        className={`text-left p-3 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
                          active
                            ? 'bg-[#1A2C49] border-[#F4C661] shadow-[0_0_0_1px_rgba(244,198,97,0.35)]'
                            : 'bg-[#101C31] border-[#293B59] hover:border-[#6C84AA]'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-md shrink-0 border border-white/20 mt-0.5 flex items-center justify-center"
                          style={{ backgroundColor: opt.swatch }}
                        >
                          {active && <Check className="w-4 h-4 text-[#FAF2E1] drop-shadow" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-[#FAF2E1] leading-snug">
                            {opt.label}
                          </span>
                          <span className="block text-[11px] text-[#98AECB] leading-snug mt-0.5">
                            {opt.note}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="p-4 border-t border-[#C99D4A]/25 bg-[#0A1324] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleRandomize}
            className="gilded-btn-dark inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#FCE7B3] cursor-pointer whitespace-nowrap"
          >
            <Dices className="w-4 h-4 text-[#F4C661]" />
            <span>Ngẫu nhiên</span>
          </button>
          <button
            type="button"
            onClick={handleConfirmClick}
            className="gilded-btn-primary flex-1 py-2.5 px-4 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </aside>
    </div>
  );
};
