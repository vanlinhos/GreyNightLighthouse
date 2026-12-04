import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CharacterAppearance, COAT_OPTIONS } from '../game/characterConfig';

interface IntroCutsceneScreenProps {
  characterAppearance: CharacterAppearance;
  muted: boolean;
  onToggleMute: () => void;
  onFinish: () => void;
}

interface CutsceneBeat {
  start: number;
  end: number;
  title: string;
  subtitle: string;
}

const TOTAL_DURATION = 11.4; // seconds (~11s concise cinematic intro)

export const IntroCutsceneScreen: React.FC<IntroCutsceneScreenProps> = ({
  characterAppearance,
  muted,
  onToggleMute,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [beatIndex, setBeatIndex] = useState(0);

  const playerName = characterAppearance.name.trim() || 'Minh';
  const coatHex = useMemo(
    () =>
      COAT_OPTIONS.find((c) => c.id === characterAppearance.coat)?.swatch ?? '#2c5c61',
    [characterAppearance.coat]
  );

  const beats: CutsceneBeat[] = useMemo(
    () => [
      {
        start: 0,
        end: 2.8,
        title: 'Mũi Đá Đen · Đêm Bão',
        subtitle:
          'Sau bảy năm chìm trong bóng tối, ngọn hải đăng Mũi Đá Đen bất ngờ phát đi tín hiệu xanh giữa đêm bão dữ.',
      },
      {
        start: 2.8,
        end: 5.8,
        title: 'Con Tàu Gặp Nạn',
        subtitle:
          'Sóng lớn cuốn con tàu va thẳng vào rạn đá ngầm. Thân tàu nghiêng mạnh, nứt toác rồi chìm dần xuống biển sâu.',
      },
      {
        start: 5.8,
        end: 8.7,
        title: 'Rơi Xuống Đáy Tàu',
        subtitle: `Bị cuốn qua cửa hầm vỡ nát, ${playerName} rơi thẳng xuống khoang đáy tăm tối trong lòng con tàu đắm...`,
      },
      {
        start: 8.7,
        end: TOTAL_DURATION,
        title: 'Hành Trình 50 Tầng Bí Ẩn',
        subtitle:
          'Ánh đèn bão bừng sáng giữa khoang hầm. Hãy giải mã từng dấu vết và chinh phục 50 tầng tháp để tìm sự thật!',
      },
    ],
    [playerName]
  );

  const triggerFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    soundEngine.playSwitchClick();
    onFinishRef.current();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerFinish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Deterministic raindrops & underwater bubbles
    const rain = Array.from({ length: 110 }, (_, i) => ({
      x: ((i * 97) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      len: 12 + (i % 5) * 4,
      speed: 0.75 + (i % 7) * 0.12,
    }));

    const bubbles = Array.from({ length: 48 }, (_, i) => ({
      x: 0.12 + (((i * 37) % 76) / 100),
      y: ((i * 61) % 100) / 100,
      r: 2 + (i % 5) * 1.4,
      speed: 0.18 + (i % 6) * 0.05,
    }));

    let rafId = 0;
    let lastBeat = -1;
    let thunderPlayed = false;
    let impactPlayed = false;
    let lanternPlayed = false;
    const startMs = performance.now();

    const drawWaves = (
      t: number,
      baseY: number,
      amp: number,
      freq: number,
      color: string,
      speed: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 18) {
        const y =
          baseY +
          Math.sin(x * freq + t * speed) * amp +
          Math.cos(x * freq * 0.55 - t * speed * 0.7) * (amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const drawRain = (t: number, alpha: number) => {
      ctx.save();
      ctx.strokeStyle = `rgba(176, 210, 240, ${alpha})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (const drop of rain) {
        const px = ((drop.x * width - t * 190 * drop.speed) % (width + 120) + width + 120) % (width + 120) - 60;
        const py = ((drop.y * height + t * 560 * drop.speed) % (height + 80));
        ctx.moveTo(px, py);
        ctx.lineTo(px - drop.len * 0.32, py + drop.len);
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawInvestigatorSilhouette = (
      cx: number,
      cy: number,
      scale: number,
      tiltRad: number,
      lanternGlow: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);
      ctx.scale(scale, scale);

      // Warm golden storm lantern halo
      const haloR = 52 + lanternGlow * 86;
      const halo = ctx.createRadialGradient(22, 6, 2, 22, 6, haloR);
      halo.addColorStop(0, `rgba(255, 232, 166, ${0.78 * Math.min(1, lanternGlow + 0.35)})`);
      halo.addColorStop(0.35, `rgba(244, 180, 68, ${0.34 * Math.min(1, lanternGlow + 0.25)})`);
      halo.addColorStop(1, 'rgba(244, 180, 68, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(22, 6, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Legs / boots
      ctx.fillStyle = '#18222e';
      ctx.fillRect(-10, 18, 7, 22);
      ctx.fillRect(3, 18, 7, 22);

      // Trench coat body (tinted with user's chosen coat color)
      ctx.fillStyle = coatHex;
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(12, -14);
      ctx.lineTo(18, 22);
      ctx.lineTo(-18, 22);
      ctx.closePath();
      ctx.fill();

      // Coat highlight rim from lantern
      ctx.strokeStyle = 'rgba(255, 220, 140, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(11, -12);
      ctx.lineTo(17, 21);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#e4be9c';
      ctx.beginPath();
      ctx.arc(0, -25, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Hair / Hat silhouette
      ctx.fillStyle = '#1c2430';
      if (characterAppearance.gender === 'female') {
        ctx.beginPath();
        ctx.ellipse(-4, -22, 6.5, 11, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      if (characterAppearance.hat !== 'none') {
        ctx.fillStyle = '#2d3745';
        ctx.beginPath();
        ctx.ellipse(0, -31, 12.5, 4, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -31, 8.5, Math.PI, Math.PI * 2);
        ctx.fill();
      }

      // Outstretched arm + glowing brass storm lantern
      ctx.strokeStyle = coatHex;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(9, -8);
      ctx.lineTo(20, 2);
      ctx.stroke();

      ctx.fillStyle = '#d4a44a';
      ctx.fillRect(18, 1, 8, 12);
      ctx.fillStyle = '#fff5c4';
      ctx.fillRect(19.5, 3.5, 5, 7);

      ctx.restore();
    };

    const renderFrame = (nowMs: number) => {
      if (finishedRef.current) return;
      const elapsed = (nowMs - startMs) / 1000;

      if (elapsed >= TOTAL_DURATION) {
        triggerFinish();
        return;
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.min(1, elapsed / TOTAL_DURATION)})`;
      }

      const currentBeat = beats.findIndex((b) => elapsed >= b.start && elapsed < b.end);
      if (currentBeat !== -1 && currentBeat !== lastBeat) {
        lastBeat = currentBeat;
        setBeatIndex(currentBeat);
      }

      // Sync subtle Web Audio story cues
      if (elapsed > 0.35 && !thunderPlayed) {
        thunderPlayed = true;
        soundEngine.playThunder();
      }
      if (elapsed > 3.6 && !impactPlayed) {
        impactPlayed = true;
        soundEngine.playThunder();
      }
      if (elapsed > 8.85 && !lanternPlayed) {
        lanternPlayed = true;
        soundEngine.playLanternLight(2);
      }

      ctx.clearRect(0, 0, width, height);

      /* ---------- SCENE 1: STORMY LIGHTHOUSE & GREEN BEACON (0 - 2.8s) ---------- */
      if (elapsed < 2.8) {
        const p = elapsed / 2.8;
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#07101f');
        sky.addColorStop(0.55, '#10233d');
        sky.addColorStop(1, '#081424');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);

        // Occasional subtle lightning flash
        if (!prefersReducedMotion && ((elapsed > 0.55 && elapsed < 0.72) || (elapsed > 2.15 && elapsed < 2.26))) {
          ctx.fillStyle = 'rgba(205, 232, 255, 0.22)';
          ctx.fillRect(0, 0, width, height);
        }

        // Distant moon glow behind storm clouds
        const moonGlow = ctx.createRadialGradient(width * 0.24, height * 0.26, 8, width * 0.24, height * 0.26, 170);
        moonGlow.addColorStop(0, 'rgba(180, 215, 245, 0.25)');
        moonGlow.addColorStop(1, 'rgba(180, 215, 245, 0)');
        ctx.fillStyle = moonGlow;
        ctx.fillRect(0, 0, width, height);

        // Black Rock Cliff + Lighthouse Silhouette on right
        const lhX = width * 0.72;
        const lhBaseY = height * 0.62;
        ctx.fillStyle = '#09111d';
        ctx.beginPath();
        ctx.moveTo(width * 0.55, height * 0.74);
        ctx.lineTo(width * 0.64, lhBaseY + 12);
        ctx.lineTo(width * 0.80, lhBaseY - 4);
        ctx.lineTo(width, lhBaseY + 46);
        ctx.lineTo(width, height);
        ctx.lineTo(width * 0.52, height);
        ctx.closePath();
        ctx.fill();

        // Tower shaft
        ctx.fillStyle = '#132236';
        ctx.beginPath();
        ctx.moveTo(lhX - 18, lhBaseY + 6);
        ctx.lineTo(lhX - 10, lhBaseY - 118);
        ctx.lineTo(lhX + 10, lhBaseY - 118);
        ctx.lineTo(lhX + 18, lhBaseY + 6);
        ctx.closePath();
        ctx.fill();

        // Lantern dome
        ctx.fillStyle = '#0c1624';
        ctx.fillRect(lhX - 13, lhBaseY - 136, 26, 18);
        ctx.beginPath();
        ctx.arc(lhX, lhBaseY - 136, 13, Math.PI, Math.PI * 2);
        ctx.fill();

        // Sweeping eerie emerald-teal distress beacon
        const lampY = lhBaseY - 127;
        const sweep = -0.32 + Math.sin(p * Math.PI * 1.4) * 0.42;
        ctx.save();
        ctx.translate(lhX, lampY);
        ctx.rotate(sweep);
        const beamGrad = ctx.createLinearGradient(0, 0, -width * 0.78, 0);
        beamGrad.addColorStop(0, 'rgba(110, 245, 215, 0.72)');
        beamGrad.addColorStop(0.45, 'rgba(62, 207, 184, 0.24)');
        beamGrad.addColorStop(1, 'rgba(62, 207, 184, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(-width * 0.78, -95);
        ctx.lineTo(-width * 0.78, 95);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Glowing green core at lighthouse top
        const core = ctx.createRadialGradient(lhX, lampY, 2, lhX, lampY, 34);
        core.addColorStop(0, '#dcfff7');
        core.addColorStop(0.35, 'rgba(72, 235, 200, 0.8)');
        core.addColorStop(1, 'rgba(72, 235, 200, 0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(lhX, lampY, 34, 0, Math.PI * 2);
        ctx.fill();

        // Distant cargo ship approaching in waves
        const shipX = width * (0.18 + p * 0.16);
        const shipY = height * 0.68 + Math.sin(elapsed * 4.2) * 6;
        ctx.save();
        ctx.translate(shipX, shipY);
        ctx.rotate(Math.sin(elapsed * 3.1) * 0.08);
        ctx.fillStyle = '#0c1522';
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(54, 0);
        ctx.lineTo(42, 16);
        ctx.lineTo(-42, 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(-16, -20, 28, 20);
        ctx.fillRect(-6, -34, 8, 15);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(-10, -14, 4, 4);
        ctx.fillRect(0, -14, 4, 4);
        ctx.restore();

        drawWaves(elapsed, height * 0.70, 12, 0.012, '#0c1b2e', 2.4);
        drawWaves(elapsed, height * 0.76, 16, 0.009, '#071222', 3.2);
        drawRain(elapsed, 0.34);
      }

      /* ---------- SCENE 2: SHIP STRIKES REEF & SINKS (2.8 - 5.8s) ---------- */
      else if (elapsed < 5.8) {
        const p = (elapsed - 2.8) / 3.0;
        const impactShake =
          !prefersReducedMotion && p > 0.24 && p < 0.44
            ? (Math.random() - 0.5) * 14 * (1 - (p - 0.24) / 0.2)
            : 0;

        ctx.save();
        ctx.translate(impactShake, impactShake * 0.6);

        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#060c18');
        sky.addColorStop(0.6, '#132238');
        sky.addColorStop(1, '#06111e');
        ctx.fillStyle = sky;
        ctx.fillRect(-20, -20, width + 40, height + 40);

        // Impact lightning flash
        if (!prefersReducedMotion && p > 0.24 && p < 0.31) {
          ctx.fillStyle = 'rgba(225, 240, 255, 0.35)';
          ctx.fillRect(0, 0, width, height);
        }

        // Jagged Black Reef on right
        ctx.fillStyle = '#09101a';
        ctx.beginPath();
        ctx.moveTo(width * 0.60, height * 0.78);
        ctx.lineTo(width * 0.66, height * 0.50);
        ctx.lineTo(width * 0.73, height * 0.56);
        ctx.lineTo(width * 0.81, height * 0.44);
        ctx.lineTo(width * 0.94, height * 0.68);
        ctx.lineTo(width, height);
        ctx.lineTo(width * 0.56, height);
        ctx.closePath();
        ctx.fill();

        // Sinking Ship "Sông Hậu" close-up
        const sinkProgress = Math.max(0, (p - 0.25) / 0.75);
        const shipX = width * (0.42 + Math.min(0.11, p * 0.28));
        const shipY = height * (0.61 + sinkProgress * 0.24);
        const shipTilt =
          p < 0.25
            ? Math.sin(elapsed * 5) * 0.08
            : -0.05 - sinkProgress * 0.68;

        ctx.save();
        ctx.translate(shipX, shipY);
        ctx.rotate(shipTilt);

        // Main steel hull
        ctx.fillStyle = '#182433';
        ctx.beginPath();
        ctx.moveTo(-155, -6);
        ctx.lineTo(165, -14);
        ctx.lineTo(132, 42);
        ctx.lineTo(-136, 42);
        ctx.closePath();
        ctx.fill();

        // Red waterline stripe
        ctx.fillStyle = '#6c2428';
        ctx.fillRect(-138, 22, 276, 12);

        // Deck cabins & funnel
        ctx.fillStyle = '#223247';
        ctx.fillRect(-62, -56, 98, 50);
        ctx.fillStyle = '#141e2c';
        ctx.fillRect(-26, -96, 28, 42);
        ctx.fillStyle = '#9c3630';
        ctx.fillRect(-26, -86, 28, 10);

        // Warm cabin portholes flickering
        ctx.fillStyle = '#f4c661';
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.arc(-44 + k * 24, -34, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tiny glowing lantern figure on tilted deck right before falling
        if (p < 0.78) {
          drawInvestigatorSilhouette(-95 + sinkProgress * 45, -24, 0.52, -shipTilt * 0.4, 0.75);
        }

        ctx.restore();

        // Violent sea spray burst at impact
        if (p > 0.24 && p < 0.65) {
          const sp = (p - 0.24) / 0.41;
          ctx.fillStyle = `rgba(185, 220, 245, ${0.42 * (1 - sp)})`;
          for (let i = 0; i < 14; i++) {
            const ang = -Math.PI * 0.85 + (i / 13) * Math.PI * 0.7;
            const dist = 25 + sp * (95 + (i % 4) * 32);
            ctx.beginPath();
            ctx.arc(
              width * 0.62 + Math.cos(ang) * dist,
              height * 0.64 + Math.sin(ang) * dist,
              6 + (i % 4) * 4,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }

        drawWaves(elapsed, height * 0.66, 20, 0.011, '#0b1d33', 3.4);
        drawWaves(elapsed, height * 0.74, 24, 0.0085, '#061120', 4.3);
        drawRain(elapsed, 0.46);
        ctx.restore();
      }

      /* ---------- SCENE 3: FALLING DOWN INTO SUNKEN SHIP HOLD (5.8 - 8.7s) ---------- */
      else if (elapsed < 8.7) {
        const p = (elapsed - 5.8) / 2.9;

        // Deep underwater / dark vertical shaft gradient
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#0c2338');
        bg.addColorStop(0.45, '#071525');
        bg.addColorStop(1, '#040912');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Broken ship hatch opening overhead letting teal storm light shaft down
        const shaftAlpha = Math.max(0.05, 0.36 * (1 - p * 0.75));
        const shaft = ctx.createLinearGradient(width * 0.5, 0, width * 0.5, height * 0.75);
        shaft.addColorStop(0, `rgba(115, 210, 225, ${shaftAlpha})`);
        shaft.addColorStop(1, 'rgba(115, 210, 225, 0)');
        ctx.fillStyle = shaft;
        ctx.beginPath();
        ctx.moveTo(width * 0.38, 0);
        ctx.lineTo(width * 0.62, 0);
        ctx.lineTo(width * 0.78, height * 0.85);
        ctx.lineTo(width * 0.22, height * 0.85);
        ctx.closePath();
        ctx.fill();

        // Passing dark steel ribs on left & right walls rushing upward (gives falling speed!)
        ctx.fillStyle = '#09121e';
        ctx.fillRect(0, 0, width * 0.14, height);
        ctx.fillRect(width * 0.86, 0, width * 0.14, height);
        ctx.fillStyle = '#122236';
        const ribOffset = (p * 460) % 110;
        for (let y = -110; y < height + 110; y += 110) {
          const ry = y - ribOffset;
          ctx.fillRect(width * 0.11, ry, width * 0.055, 16);
          ctx.fillRect(width * 0.835, ry, width * 0.055, 16);
        }

        // Rising bubbles & tumbling debris
        ctx.fillStyle = 'rgba(165, 220, 240, 0.34)';
        for (const b of bubbles) {
          const bx = b.x * width + Math.sin(elapsed * 3 + b.r) * 10;
          const by = ((b.y * height - elapsed * 260 * b.speed) % height + height) % height;
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Investigator falling downward while gripping the glowing storm lantern
        const charX = width * 0.5 + Math.sin(p * Math.PI * 2) * 18;
        const charY = height * (0.22 + p * 0.54);
        const tilt = Math.sin(p * Math.PI * 1.5) * 0.22 - 0.14;
        drawInvestigatorSilhouette(charX, charY, 1.55, tilt, 0.65 + p * 0.35);
      }

      /* ---------- SCENE 4: LANDING IN FLOOR 1 CARGO HOLD & 50 FLOORS AHEAD (8.7 - 11.4s) ---------- */
      else {
        const p = (elapsed - 8.7) / (TOTAL_DURATION - 8.7);
        const bloom = Math.min(1, p * 1.45);

        ctx.fillStyle = '#060c16';
        ctx.fillRect(0, 0, width, height);

        // Vertical faint silhouette of 50 ascending tower floors behind
        const towerW = Math.min(340, width * 0.34);
        const towerX = width * 0.5 - towerW / 2;
        const towerGrad = ctx.createLinearGradient(0, height * 0.08, 0, height * 0.78);
        towerGrad.addColorStop(0, `rgba(74, 210, 190, ${0.22 * bloom})`);
        towerGrad.addColorStop(0.5, `rgba(28, 52, 84, ${0.42 * bloom})`);
        towerGrad.addColorStop(1, 'rgba(12, 22, 36, 0.88)');
        ctx.fillStyle = towerGrad;
        ctx.fillRect(towerX, height * 0.06, towerW, height * 0.72);

        // Glowing miniature floor level bars ascending to 50
        for (let f = 0; f < 16; f++) {
          const fy = height * 0.72 - f * ((height * 0.62) / 16);
          const lit = f / 16 < bloom ? 0.32 : 0.08;
          ctx.fillStyle = f === 15 ? `rgba(110, 245, 215, ${0.75 * bloom})` : `rgba(244, 198, 97, ${lit})`;
          ctx.fillRect(towerX + 26, fy, towerW - 52, 2);
        }

        // Floor 1 wooden cargo hold deck
        const floorY = height * 0.76;
        const warmFloor = ctx.createRadialGradient(
          width * 0.5,
          floorY - 12,
          14,
          width * 0.5,
          floorY,
          Math.max(260, width * 0.42) * bloom + 40
        );
        warmFloor.addColorStop(0, `rgba(255, 206, 112, ${0.52 * bloom})`);
        warmFloor.addColorStop(0.45, `rgba(155, 96, 38, ${0.22 * bloom})`);
        warmFloor.addColorStop(1, 'rgba(8, 15, 26, 0)');
        ctx.fillStyle = warmFloor;
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = '#141e2c';
        ctx.fillRect(0, floorY, width, height - floorY);
        ctx.strokeStyle = 'rgba(201, 157, 74, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(width, floorY);
        ctx.stroke();

        // Wooden cargo crates on left & right of hold
        ctx.fillStyle = '#241c17';
        ctx.fillRect(width * 0.24, floorY - 46, 56, 46);
        ctx.fillRect(width * 0.70, floorY - 38, 48, 38);
        ctx.strokeStyle = 'rgba(201, 157, 74, 0.38)';
        ctx.strokeRect(width * 0.24, floorY - 46, 56, 46);
        ctx.strokeRect(width * 0.70, floorY - 38, 48, 38);

        // Investigator standing steady holding up the bright brass lantern
        const settleBounce = p < 0.2 ? Math.sin((p / 0.2) * Math.PI) * 8 : 0;
        drawInvestigatorSilhouette(
          width * 0.5,
          floorY - 62 + settleBounce,
          1.55,
          0,
          0.5 + bloom * 0.85
        );
      }

      // Subtle scene crossfade veil at beat transitions & end fade-out
      let fadeAlpha = 0;
      if (elapsed < 0.35) fadeAlpha = 1 - elapsed / 0.35;
      else if (elapsed > TOTAL_DURATION - 0.6) fadeAlpha = (elapsed - (TOTAL_DURATION - 0.6)) / 0.6;
      if (fadeAlpha > 0.01) {
        ctx.fillStyle = `rgba(6, 11, 20, ${Math.min(1, fadeAlpha)})`;
        ctx.fillRect(0, 0, width, height);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [beats, characterAppearance.gender, characterAppearance.hat, coatHex]);

  const activeBeat = beats[beatIndex] ?? beats[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060B14] text-[#FAF2E1] select-none">
      {/* Full-Bleed Animated Story Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Cinema Top Letterbox Bar with Mute & Instant Skip */}
      <div className="absolute inset-x-0 top-0 h-16 sm:h-20 bg-gradient-to-b from-[#050A12] via-[#050A12]/90 to-transparent px-5 sm:px-8 flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onToggleMute}
            className="gilded-btn-dark inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#9CB0C9]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#F4C661]" />
            )}
            <span className="hidden sm:inline">{muted ? 'Tắt tiếng' : 'Âm thanh'}</span>
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#9CB0C9] truncate">
            <span className="font-mono text-[#F4C661] tabular-nums">
              0{beatIndex + 1}/0{beats.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{activeBeat.title}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={triggerFinish}
          className="gilded-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Bỏ qua video</span>
          <SkipForward className="w-4 h-4" />
        </button>
      </div>

      {/* Cinema Bottom Letterbox Narration & Timeline */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050A12] via-[#050A12]/92 to-transparent pt-14 pb-6 sm:pb-8 px-6 z-10">
        <div className="max-w-3xl mx-auto text-center space-y-3.5">
          <p className="text-xs font-mono font-semibold text-[#F4C661] tracking-widest uppercase">
            {activeBeat.title}
          </p>
          <p className="font-display text-lg sm:text-2xl font-semibold text-[#FAF2E1] leading-snug text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            {activeBeat.subtitle}
          </p>

          {/* Smooth Compositor-Only Timeline Bar */}
          <div className="pt-2 max-w-md mx-auto">
            <div className="h-1 w-full bg-[#1C2C45] rounded-full overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#F4C661] origin-left"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#8EA4C0]">
              Nhấn <span className="text-[#FAF2E1] font-medium">Bỏ qua video</span> hoặc phím{' '}
              <span className="font-mono text-[#F4C661]">Esc</span> để bỏ qua ngay
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
