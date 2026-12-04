import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CharacterAppearance, COAT_OPTIONS } from '../game/characterConfig';

interface Chapter2IntroCutsceneProps {
  characterAppearance: CharacterAppearance;
  muted: boolean;
  onToggleMute: () => void;
  onFinish: () => void;
}

interface Beat {
  start: number;
  end: number;
  title: string;
  subtitle: string;
}

const TOTAL_DURATION = 11.2;

export const Chapter2IntroCutscene: React.FC<Chapter2IntroCutsceneProps> = ({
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

  const beats: Beat[] = useMemo(
    () => [
      {
        start: 0,
        end: 3.0,
        title: 'Chúc Mừng Hoàn Thành Chương 1 · 50/50 Tầng',
        subtitle: `Xuất sắc! ${playerName} đã vượt qua toàn bộ 50 tầng Hải Đăng Đêm Xám và đưa bình minh trở lại Mũi Đá Đen.`,
      },
      {
        start: 3.0,
        end: 6.2,
        title: 'Chào Mừng Đến Chương 2 · Vịnh Cạn',
        subtitle:
          'Khi thủy triều rút sau cơn bão, một con thuyền cổ bị mắc cạn trên bãi cát ven chân hải đăng dần hiện ra.',
      },
      {
        start: 6.2,
        end: 9.0,
        title: 'Khôi Phục Con Thuyền Hải Âu',
        subtitle:
          'Thân tàu nứt vỡ, cột buồm gãy và bánh lái hư hại. Hãy thu gom gỗ đồng, sửa lại từng bộ phận cho con thuyền!',
      },
      {
        start: 9.0,
        end: TOTAL_DURATION,
        title: 'Hạ Thủy & Tự Do Ra Khơi',
        subtitle:
          'Sau khi sửa hoàn tất, bạn có thể hạ thủy, bước lên boong tàu đi lại và tự tay cầm lái vượt sóng ra khơi!',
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

    const sparks = Array.from({ length: 64 }, (_, i) => ({
      angle: (i / 64) * Math.PI * 2 + (i % 5) * 0.13,
      speed: 75 + (i % 7) * 28,
      size: 2 + (i % 3) * 1.4,
      hue: i % 3 === 0 ? '#ffe79e' : i % 3 === 1 ? '#5cf0d2' : '#f4b956',
      burst: i % 2,
    }));

    const seagulls = Array.from({ length: 6 }, (_, i) => ({
      x: 0.15 + i * 0.14,
      y: 0.22 + (i % 3) * 0.06,
      phase: i * 1.3,
    }));

    let rafId = 0;
    let lastBeat = -1;
    let playedFanfare = false;
    let playedChime = false;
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
          Math.cos(x * freq * 0.6 - t * speed * 0.8) * (amp * 0.4);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const drawBoat2D = (
      cx: number,
      cy: number,
      scale: number,
      tilt: number,
      repaired: boolean
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.scale(scale, scale);

      // Wooden hull
      ctx.fillStyle = repaired ? '#6f4224' : '#3a2920';
      ctx.beginPath();
      ctx.moveTo(-120, -14);
      ctx.lineTo(132, -20);
      ctx.lineTo(100, 32);
      ctx.lineTo(-96, 32);
      ctx.closePath();
      ctx.fill();

      // Brass trim line
      ctx.strokeStyle = repaired ? '#f4c661' : '#7a5d3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-114, -6);
      ctx.lineTo(124, -12);
      ctx.stroke();

      // Deck cabin / wheelhouse at stern
      ctx.fillStyle = repaired ? '#8a5630' : '#4a3629';
      ctx.fillRect(-86, -42, 48, 28);
      if (repaired) {
        ctx.fillStyle = '#ffdf8c';
        ctx.fillRect(-74, -34, 12, 10);
        ctx.fillRect(-56, -34, 12, 10);
      }

      // Mast & Sail
      if (repaired) {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(-4, -142, 9, 130);
        // Billowing cream sail
        ctx.fillStyle = '#f6ebd4';
        ctx.beginPath();
        ctx.moveTo(5, -134);
        ctx.quadraticCurveTo(92, -88, 66, -24);
        ctx.lineTo(5, -30);
        ctx.closePath();
        ctx.fill();
        // Golden compass emblem on sail
        ctx.strokeStyle = '#c9933a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(36, -78, 12, 0, Math.PI * 2);
        ctx.stroke();
        // Pennant flag
        ctx.fillStyle = '#3ecfb8';
        ctx.beginPath();
        ctx.moveTo(4, -142);
        ctx.lineTo(36, -134);
        ctx.lineTo(4, -126);
        ctx.closePath();
        ctx.fill();
      } else {
        // Snapped crooked mast
        ctx.save();
        ctx.translate(0, -16);
        ctx.rotate(0.45);
        ctx.fillStyle = '#4a3527';
        ctx.fillRect(-4, -64, 8, 64);
        ctx.restore();
        // Cracks on hull
        ctx.strokeStyle = '#140c08';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(22, -10);
        ctx.lineTo(34, 10);
        ctx.lineTo(24, 24);
        ctx.stroke();
      }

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

      if (elapsed > 0.25 && !playedFanfare) {
        playedFanfare = true;
        soundEngine.playSuccess();
      }
      if (elapsed > 6.3 && !playedChime) {
        playedChime = true;
        soundEngine.playFloorUp();
      }

      ctx.clearRect(0, 0, width, height);

      /* ---------- SCENE 1: CELEBRATION DAWN OVER 50-FLOOR LIGHTHOUSE (0 - 3.0s) ---------- */
      if (elapsed < 3.0) {
        const p = elapsed / 3.0;
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#0f1f3d');
        sky.addColorStop(0.55, '#2b476b');
        sky.addColorStop(0.82, '#c88752');
        sky.addColorStop(1, '#12263f');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);

        // Rising golden dawn sun
        const sunY = height * (0.76 - p * 0.16);
        const sunGlow = ctx.createRadialGradient(width * 0.5, sunY, 12, width * 0.5, sunY, 260);
        sunGlow.addColorStop(0, 'rgba(255, 244, 198, 0.95)');
        sunGlow.addColorStop(0.32, 'rgba(244, 190, 96, 0.45)');
        sunGlow.addColorStop(1, 'rgba(244, 190, 96, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, width, height);

        // Lighthouse silhouette in triumph
        const lhX = width * 0.5;
        const lhBaseY = height * 0.72;
        ctx.fillStyle = '#101d30';
        ctx.beginPath();
        ctx.moveTo(lhX - 18, lhBaseY);
        ctx.lineTo(lhX - 10, lhBaseY - 126);
        ctx.lineTo(lhX + 10, lhBaseY - 126);
        ctx.lineTo(lhX + 18, lhBaseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(lhX - 13, lhBaseY - 144, 26, 18);

        // Celebration sparks bursts (left & right of lighthouse)
        sparks.forEach((s) => {
          const localP = Math.max(0, Math.min(1, (p - s.burst * 0.25) * 1.45));
          if (localP <= 0 || localP >= 1) return;
          const bx = s.burst === 0 ? width * 0.34 : width * 0.66;
          const by = s.burst === 0 ? height * 0.32 : height * 0.28;
          const sx = bx + Math.cos(s.angle) * s.speed * localP;
          const sy = by + Math.sin(s.angle) * s.speed * localP + localP * localP * 42;
          ctx.globalAlpha = 1 - localP;
          ctx.fillStyle = s.hue;
          ctx.beginPath();
          ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });

        drawWaves(elapsed, height * 0.73, 10, 0.011, '#12304f', 1.8);
        drawWaves(elapsed, height * 0.79, 13, 0.0085, '#0b2038', 2.4);
      }

      /* ---------- SCENE 2: LOW TIDE REVEALS STRANDED BOAT ON COVE (3.0 - 6.2s) ---------- */
      else if (elapsed < 6.2) {
        const p = (elapsed - 3.0) / 3.2;
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#162f52');
        sky.addColorStop(0.55, '#466a8c');
        sky.addColorStop(1, '#d8a46f');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);

        // Calm ocean horizon
        drawWaves(elapsed, height * 0.56, 8, 0.012, '#1a4a6e', 1.6);

        // Curved sandy cove beach where the boat is beached
        ctx.fillStyle = '#c8a675';
        ctx.beginPath();
        ctx.moveTo(0, height * 0.64);
        ctx.quadraticCurveTo(width * 0.45, height * 0.57, width, height * 0.68);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();

        // Wet shoreline edge
        ctx.strokeStyle = 'rgba(235, 248, 255, 0.55)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.64);
        ctx.quadraticCurveTo(width * 0.45, height * 0.57, width, height * 0.68);
        ctx.stroke();

        // Stranded tilted boat on sand
        drawBoat2D(width * 0.56, height * 0.61, 1.15 + p * 0.08, -0.17, false);

        // Investigator walking toward the stranded boat from left
        const px = width * (0.16 + p * 0.16);
        const py = height * 0.69;
        ctx.fillStyle = coatHex;
        ctx.fillRect(px - 10, py - 34, 20, 34);
        ctx.fillStyle = '#e5bf9c';
        ctx.beginPath();
        ctx.arc(px, py - 42, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }

      /* ---------- SCENE 3: REPAIRING THE BOAT (6.2 - 9.0s) ---------- */
      else if (elapsed < 9.0) {
        const p = (elapsed - 6.2) / 2.8;
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#132a4a');
        sky.addColorStop(0.6, '#3b648a');
        sky.addColorStop(1, '#d8a56e');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);

        drawWaves(elapsed, height * 0.58, 8, 0.012, '#184b70', 1.7);
        ctx.fillStyle = '#bfa072';
        ctx.fillRect(0, height * 0.63, width, height * 0.37);

        // Boat straightens & repairs transition halfway through scene 3
        const repaired = p > 0.48;
        const tilt = repaired ? 0 : -0.17 * (1 - p * 1.8);
        drawBoat2D(width * 0.5, height * 0.61, 1.32, tilt, repaired);

        // Golden repair glow & hammer sparks
        const glow = ctx.createRadialGradient(
          width * 0.5,
          height * 0.57,
          12,
          width * 0.5,
          height * 0.57,
          200
        );
        glow.addColorStop(0, `rgba(255, 224, 130, ${0.42 * Math.sin(p * Math.PI)})`);
        glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      /* ---------- SCENE 4: LAUNCHED & SAILING FREELY ON OPEN SEA (9.0 - 11.2s) ---------- */
      else {
        const p = (elapsed - 9.0) / (TOTAL_DURATION - 9.0);
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#12335e');
        sky.addColorStop(0.55, '#3b79a8');
        sky.addColorStop(1, '#f0c486');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);

        // Seagulls gliding in sunlit sky
        ctx.strokeStyle = 'rgba(250, 245, 232, 0.8)';
        ctx.lineWidth = 2;
        seagulls.forEach((g) => {
          const gx = (g.x * width + elapsed * 24) % (width + 60) - 30;
          const gy = g.y * height + Math.sin(elapsed * 3.5 + g.phase) * 7;
          ctx.beginPath();
          ctx.moveTo(gx - 9, gy);
          ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy);
          ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 9, gy);
          ctx.stroke();
        });

        drawWaves(elapsed, height * 0.60, 11, 0.011, '#18547d', 2.4);

        // Restored boat gliding gracefully across sunlit waves
        const bx = width * (0.36 + p * 0.28);
        const by = height * 0.63 + Math.sin(elapsed * 3.2) * 7;
        drawBoat2D(bx, by, 1.24, Math.sin(elapsed * 2.5) * 0.05, true);

        drawWaves(elapsed, height * 0.69, 14, 0.009, '#0f3c5e', 3.1);
        drawWaves(elapsed, height * 0.77, 16, 0.0075, '#092842', 3.8);
      }

      // Smooth fade-in and fade-out
      let fadeAlpha = 0;
      if (elapsed < 0.35) fadeAlpha = 1 - elapsed / 0.35;
      else if (elapsed > TOTAL_DURATION - 0.55) {
        fadeAlpha = (elapsed - (TOTAL_DURATION - 0.55)) / 0.55;
      }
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
  }, [beats, coatHex]);

  const activeBeat = beats[beatIndex] ?? beats[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060B14] text-[#FAF2E1] select-none">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Top Cinema Header */}
      <div className="absolute inset-x-0 top-0 h-16 sm:h-20 bg-gradient-to-b from-[#050A12] via-[#050A12]/88 to-transparent px-5 sm:px-8 flex items-center justify-between gap-4 z-10">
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
              CHƯƠNG 2 · 0{beatIndex + 1}/0{beats.length}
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

      {/* Bottom Narration & Progress */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050A12] via-[#050A12]/92 to-transparent pt-14 pb-6 sm:pb-8 px-6 z-10">
        <div className="max-w-3xl mx-auto text-center space-y-3.5">
          <p className="text-xs font-mono font-semibold text-[#F4C661] tracking-widest uppercase">
            {activeBeat.title}
          </p>
          <p className="font-display text-lg sm:text-2xl font-semibold text-[#FAF2E1] leading-snug text-balance drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            {activeBeat.subtitle}
          </p>
          <div className="pt-2 max-w-md mx-auto">
            <div className="h-1 w-full bg-[#1C2C45] rounded-full overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#4AE8CA] origin-left"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#8EA4C0]">
              Nhấn <span className="text-[#FAF2E1] font-medium">Bỏ qua video</span> hoặc phím{' '}
              <span className="font-mono text-[#F4C661]">Esc</span> để vào Chương 2 ngay
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
