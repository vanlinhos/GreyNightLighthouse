import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Radio, RotateCcw, Ship, Sparkles, Volume2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  formatRadarCoord,
  GEM_LABELS,
  GemColor,
  getRadarBuoyDistances,
  RADAR_COLS,
  RgbStageConfig,
  wordToMorseGroups,
} from '../game/randomizer';

interface ModalBaseProps {
  onClose: () => void;
  onSolved: () => void;
}

/* ============================================================================
 * 1. FLOOR 10 — MORSE AUDIO/VISUAL TELEGRAPH DECODER (RANDOMIZED 4-LETTER WORD)
 * ============================================================================ */
const MORSE_TABLE: { ch: string; code: string }[] = [
  { ch: 'A', code: '·-' },
  { ch: 'E', code: '·' },
  { ch: 'G', code: '--·' },
  { ch: 'H', code: '····' },
  { ch: 'L', code: '·-··' },
  { ch: 'M', code: '--' },
  { ch: 'N', code: '-·' },
  { ch: 'O', code: '---' },
  { ch: 'R', code: '·-·' },
  { ch: 'S', code: '···' },
  { ch: 'T', code: '-' },
  { ch: 'U', code: '··-' },
];

export const MorseDecoderPuzzle: React.FC<ModalBaseProps & { solutionWord: string }> = ({
  solutionWord,
  onClose,
  onSolved,
}) => {
  const morseGroups = useMemo(() => wordToMorseGroups(solutionWord), [solutionWord]);
  const [answer, setAnswer] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeGroupIdx, setActiveGroupIdx] = useState<number | null>(null);
  const [revealedGroups, setRevealedGroups] = useState<boolean[]>([false, false, false, false]);
  const [lampLit, setLampLit] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const playSignal = () => {
    clearTimers();
    setIsPlaying(true);
    let t = 120;
    morseGroups.forEach((group, gIdx) => {
      const startGroup = window.setTimeout(() => {
        setActiveGroupIdx(gIdx);
        setRevealedGroups((prev) => prev.map((v, i) => (i === gIdx ? true : v)));
      }, t);
      timersRef.current.push(startGroup);

      for (let i = 0; i < group.length; i++) {
        const isDash = group[i] === '-';
        const dur = isDash ? 320 : 130;
        timersRef.current.push(
          window.setTimeout(() => {
            setLampLit(true);
            soundEngine.playMorseBeep(isDash);
          }, t)
        );
        timersRef.current.push(
          window.setTimeout(() => {
            setLampLit(false);
          }, t + dur)
        );
        t += dur + 110;
      }
      t += 360;
    });
    timersRef.current.push(
      window.setTimeout(() => {
        setIsPlaying(false);
        setActiveGroupIdx(null);
        setLampLit(false);
      }, t)
    );
  };

  const handleSubmit = () => {
    const cleaned = answer.trim().toUpperCase();
    if (cleaned === solutionWord) {
      clearTimers();
      soundEngine.playSuccess();
      onSolved();
    } else {
      soundEngine.playError();
      setErrorMsg('Chuỗi giải mã chưa khớp. Hãy đối chiếu từng cụm chấm-gạch với bảng mã bên dưới.');
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Máy Giải Mã Morse 1987 · Tầng 10
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Nghe và quan sát 4 cụm tín hiệu Morse phát ra, nhập từ khóa 4 chữ cái không dấu
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Live Signal Lamp & Sequence Bar */}
      <div className="bg-[#0A1019] border border-[#2C3F59] p-4 mb-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 border-2 flex items-center justify-center transition-colors ${
                lampLit
                  ? 'bg-[#F4C152] border-[#FFF2BE] text-[#0A1019]'
                  : 'bg-[#172233] border-[#344966] text-[#6E849E]'
              }`}
            >
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#F5EBD6]">Đèn Tín Hiệu Điện Báo</div>
              <div className="text-[11px] text-[#8FA4BE]">
                {isPlaying ? 'Đang phát 4 chữ cái Morse...' : 'Nhấn phát để nghe âm thanh tít-tè'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={playSignal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B2C42] border border-[#E5A93C] text-[#FCE4A6] hover:bg-[#243A57] cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isPlaying ? 'Phát lại' : 'Phát tín hiệu'}</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {morseGroups.map((grp, idx) => (
            <div
              key={idx}
              className={`py-2.5 text-center border font-mono text-lg font-bold tracking-widest ${
                activeGroupIdx === idx
                  ? 'bg-[#262112] border-[#F4C152] text-[#FFE28A]'
                  : revealedGroups[idx]
                  ? 'bg-[#111A28] border-[#26374E] text-[#64E9D6]'
                  : 'bg-[#0D141F] border-[#1F2D40] text-[#4E6480]'
              }`}
            >
              {revealedGroups[idx] ? grp : '—'}
              <div className="text-[10px] font-normal text-[#859AB5] mt-0.5">Chữ #{idx + 1}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Reference Table */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 mb-4">
        {MORSE_TABLE.map((entry) => (
          <button
            key={entry.ch}
            type="button"
            onClick={() => {
              soundEngine.playDialClick();
              setErrorMsg('');
              setAnswer((prev) => (prev.length < 4 ? prev + entry.ch : prev));
            }}
            className="bg-[#152030] border border-[#2B3E57] hover:border-[#E5A93C] px-2 py-1.5 text-center cursor-pointer"
          >
            <div className="font-mono text-xs font-bold text-[#F5EBD6]">{entry.ch}</div>
            <div className="font-mono text-xs text-[#E5A93C]">{entry.code}</div>
          </button>
        ))}
      </div>

      {/* 4-letter Input Display */}
      <div className="flex items-center gap-2 mb-3">
        <input
          type="text"
          maxLength={4}
          value={answer}
          onChange={(e) => {
            setErrorMsg('');
            setAnswer(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''));
          }}
          placeholder="Nhập 4 chữ cái..."
          className="flex-1 bg-[#0B111A] border border-[#3B516E] focus:border-[#E5A93C] focus:outline-none px-3.5 py-2.5 font-mono text-lg font-bold tracking-[0.35em] text-[#F4C152] uppercase"
        />
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setAnswer('');
            setErrorMsg('');
          }}
          className="px-3 py-2.5 bg-[#192638] border border-[#324660] text-xs text-[#B8C7D9] hover:text-white cursor-pointer"
        >
          Xóa
        </button>
      </div>

      {errorMsg && <p className="text-xs text-[#EB7A74] mb-3">{errorMsg}</p>}

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
        >
          Đóng
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-5 py-2 text-sm font-semibold gilded-btn-primary font-bold cursor-pointer whitespace-nowrap"
        >
          Xác nhận giải mã
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. FLOOR 12 — RGB ADDITIVE SPECTRUM MIXER (3 RANDOMIZED STAGES)
 * ============================================================================ */
function toRgbCss([r, g, b]: [number, number, number]): string {
  const s = (v: number) => Math.round((v / 4) * 255);
  return `rgb(${s(r)}, ${s(g)}, ${s(b)})`;
}

export const RgbPrismPuzzle: React.FC<ModalBaseProps & { stages: RgbStageConfig[] }> = ({
  stages,
  onClose,
  onSolved,
}) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [rgb, setRgb] = useState<[number, number, number]>([1, 1, 1]);

  const stage = stages[stageIdx];
  const matched =
    rgb[0] === stage.target[0] &&
    rgb[1] === stage.target[1] &&
    rgb[2] === stage.target[2];

  const adjustChannel = (chIdx: number, delta: number) => {
    soundEngine.playDialClick();
    setRgb((prev) => {
      const next: [number, number, number] = [...prev];
      next[chIdx] = Math.max(0, Math.min(4, next[chIdx] + delta));
      return next;
    });
  };

  const handleLockStage = () => {
    if (!matched) return;
    if (stageIdx < stages.length - 1) {
      soundEngine.playLanternLight(stageIdx);
      setStageIdx((s) => s + 1);
      setRgb([1, 0, 1]);
    } else {
      soundEngine.playSuccess();
      onSolved();
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Máy Pha Quang Phổ RGB · Tầng 12
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            {stage.name} ({stageIdx + 1}/3) — Chỉnh 3 kênh ánh sáng khớp màu mục tiêu
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Swatch Comparison */}
      <div className="grid grid-cols-2 gap-4 bg-[#0B111A] border border-[#2C3E57] p-4 mb-4">
        <div className="text-center">
          <div className="text-xs font-mono text-[#91A4BC] mb-2">MÀU MỤC TIÊU</div>
          <div
            className="h-24 border-2 border-[#4B6380]"
            style={{ backgroundColor: toRgbCss(stage.target) }}
          />
          <div className="text-[11px] text-[#DCE6F2] mt-2">{stage.hint}</div>
        </div>
        <div className="text-center">
          <div className="text-xs font-mono text-[#E5A93C] mb-2">QUANG PHỔ HIỆN TẠI</div>
          <div
            className={`h-24 border-2 transition-colors ${
              matched ? 'border-[#5AE6CF]' : 'border-[#4B6380]'
            }`}
            style={{ backgroundColor: toRgbCss(rgb) }}
          />
          <div className="font-mono text-xs text-[#91A4BC] mt-2 tabular-nums">
            R:{rgb[0]} · G:{rgb[1]} · B:{rgb[2]} {matched ? '· KHỚP!' : ''}
          </div>
        </div>
      </div>

      {/* 3 Channel Steppers */}
      <div className="space-y-2.5 mb-4">
        {[
          { label: 'Kính Lọc Đỏ (650nm)', idx: 0, barColor: 'bg-[#E5544E]' },
          { label: 'Kính Lọc Lục (530nm)', idx: 1, barColor: 'bg-[#46D47E]' },
          { label: 'Kính Lọc Lam (460nm)', idx: 2, barColor: 'bg-[#4D96F2]' },
        ].map((ch) => (
          <div
            key={ch.label}
            className="flex items-center justify-between gap-3 bg-[#152030] border border-[#2A3D55] px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-[#E6EDF5]">{ch.label}</div>
              <div className="flex gap-1 mt-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-2 w-7 ${
                      rgb[ch.idx] >= step ? ch.barColor : 'bg-[#0C141F] border border-[#26364B]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => adjustChannel(ch.idx, -1)}
                className="w-8 h-8 bg-[#0E1724] border border-[#344863] hover:border-[#E5A93C] text-sm font-bold text-[#F5EBD6] cursor-pointer"
              >
                -
              </button>
              <span className="w-6 text-center font-mono text-base font-bold text-[#F4C152] tabular-nums">
                {rgb[ch.idx]}
              </span>
              <button
                type="button"
                onClick={() => adjustChannel(ch.idx, 1)}
                className="w-8 h-8 bg-[#0E1724] border border-[#344863] hover:border-[#E5A93C] text-sm font-bold text-[#F5EBD6] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
        >
          Đóng
        </button>
        <button
          type="button"
          disabled={!matched}
          onClick={handleLockStage}
          className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
            matched
              ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
              : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
          }`}
        >
          {stageIdx < stages.length - 1 ? `Khóa nấc ${stageIdx + 1}/3` : 'Hoàn tất quang phổ'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. FLOOR 13 — ROTATING CAESAR CIPHER WHEEL (RANDOMIZED SHIFT & WORD)
 * ============================================================================ */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ALPHABET_CHARS = ALPHABET.split('');

export const CaesarWheelPuzzle: React.FC<ModalBaseProps & { plainWord: string }> = ({
  plainWord,
  onClose,
  onSolved,
}) => {
  const [shift, setShift] = useState(0);
  const [inputWord, setInputWord] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const rotateWheel = (delta: number) => {
    soundEngine.playDialClick();
    setErrorMsg('');
    setShift((s) => (s + delta + 26) % 26);
  };

  const handleSubmit = () => {
    if (inputWord.trim().toUpperCase() === plainWord) {
      soundEngine.playSuccess();
      onSolved();
    } else {
      soundEngine.playError();
      setErrorMsg('Chưa đúng từ khóa giải mã! Hãy kiểm tra Sổ Dịch Chuyển & Bức Điện Tín trong phòng (hoặc mở Gợi ý).');
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Đĩa Mật Mã Caesar · Tầng 13
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Xoay đĩa về khóa dịch tìm được trong phòng, tra bảng đối chiếu rồi tự nhập từ gốc 4 chữ
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5 mb-4">
        {/* Interactive Concentric Caesar Disc */}
        <div className="relative w-48 h-48 shrink-0 bg-[#0B111A] border border-[#2C3E57] flex items-center justify-center">
          <svg viewBox="0 0 220 220" className="w-46 h-46">
            <circle cx="110" cy="110" r="98" fill="#132032" stroke="#9B7538" strokeWidth="2.5" />
            <circle cx="110" cy="110" r="72" fill="#1C2C42" stroke="#48B8A0" strokeWidth="2" />
            {ALPHABET_CHARS.map((letter, i) => {
              const ang = (i / 26) * Math.PI * 2 - Math.PI / 2;
              const ox = 110 + Math.cos(ang) * 85;
              const oy = 110 + Math.sin(ang) * 85;
              const plainLetter = ALPHABET[(i - shift + 26) % 26];
              const ix = 110 + Math.cos(ang) * 58;
              const iy = 110 + Math.sin(ang) * 58;
              return (
                <g key={letter}>
                  <text
                    x={ox}
                    y={oy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#F4C152"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {letter}
                  </text>
                  <text
                    x={ix}
                    y={iy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#64E9D6"
                    fontSize="8"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {plainLetter}
                  </text>
                </g>
              );
            })}
            <circle cx="110" cy="110" r="28" fill="#0D1522" stroke="#E5A93C" strokeWidth="2" />
            <text
              x="110"
              y="104"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#91A4BC"
              fontSize="8"
              fontFamily="monospace"
            >
              KHÓA
            </text>
            <text
              x="110"
              y="117"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#FCE4A6"
              fontSize="13"
              fontFamily="monospace"
              fontWeight="bold"
            >
              +{shift}
            </text>
          </svg>
        </div>

        {/* Wheel Controls & Full Alphabet Mapping */}
        <div className="flex-1 w-full space-y-3">
          <div className="bg-[#0B111A] border border-[#2A3C54] p-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#91A4BC] mb-2">
              <span>Vòng ngoài (vàng): <strong className="text-[#F4C152]">Chữ mã</strong></span>
              <span>Vòng trong (xanh): <strong className="text-[#64E9D6]">Chữ gốc</strong></span>
            </div>
            <div className="grid grid-cols-13 gap-0.5 text-center font-mono text-[10px]">
              {ALPHABET_CHARS.slice(0, 13).map((ch, idx) => (
                <div key={ch} className="bg-[#121D2B] py-0.5">
                  <div className="text-[#F4C152] font-bold">{ch}</div>
                  <div className="text-[#64E9D6]">{ALPHABET[(idx - shift + 26) % 26]}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-13 gap-0.5 text-center font-mono text-[10px] mt-1">
              {ALPHABET_CHARS.slice(13).map((ch, idx) => (
                <div key={ch} className="bg-[#121D2B] py-0.5">
                  <div className="text-[#F4C152] font-bold">{ch}</div>
                  <div className="text-[#64E9D6]">{ALPHABET[(idx + 13 - shift + 26) % 26]}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => rotateWheel(-1)}
              className="flex-1 py-2 bg-[#172334] border border-[#344863] hover:border-[#E5A93C] text-xs font-semibold text-[#F5EBD6] cursor-pointer"
            >
              ◀ Xoay lùi (-1)
            </button>
            <button
              type="button"
              onClick={() => rotateWheel(1)}
              className="flex-1 py-2 bg-[#172334] border border-[#344863] hover:border-[#E5A93C] text-xs font-semibold text-[#F5EBD6] cursor-pointer"
            >
              Xoay tới (+1) ▶
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={4}
              value={inputWord}
              onChange={(e) => {
                setErrorMsg('');
                setInputWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''));
              }}
              placeholder="Nhập 4 chữ gốc sau giải mã..."
              className="flex-1 bg-[#0B111A] border border-[#3B516E] focus:border-[#E5A93C] focus:outline-none px-3 py-2 font-mono text-base font-bold tracking-[0.25em] text-[#F4C152] uppercase"
            />
          </div>
        </div>
      </div>

      {errorMsg && <p className="text-xs text-[#EB7A74] mb-3">{errorMsg}</p>}

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
        >
          Đóng
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-5 py-2 text-sm font-semibold gilded-btn-primary font-bold cursor-pointer whitespace-nowrap"
        >
          Giải mã điện tín
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. FLOOR 14 — 6x6 SONAR RADAR TRIANGULATION (RANDOMIZED TARGET)
 * ============================================================================ */
export const SonarRadarPuzzle: React.FC<ModalBaseProps & { target: { c: number; r: number } }> = ({
  target,
  onClose,
  onSolved,
}) => {
  const [probed, setProbed] = useState<Record<string, number>>({});
  const [foundTarget, setFoundTarget] = useState(false);
  const [dA1, dF1, dA6] = useMemo(() => getRadarBuoyDistances(target), [target]);
  const targetLabel = useMemo(() => formatRadarCoord(target), [target]);

  const probeCell = (c: number, r: number) => {
    const key = `${c},${r}`;
    const dist = Math.abs(c - target.c) + Math.abs(r - target.r);
    setProbed((prev) => ({ ...prev, [key]: dist }));
    if (dist === 0) {
      soundEngine.playSuccess();
      setFoundTarget(true);
    } else {
      soundEngine.playSonarPing();
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Bàn Radar Định Vị Sonar 6×6 · Tầng 14
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Dựa vào khoảng cách thu được từ 3 phao Sonar (ô viền vàng), nhấp thả đầu dò định vị Hộp Đen!
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col items-center my-3">
        <div className="grid grid-cols-7 gap-1 bg-[#071115] p-2.5 border border-[#2C5452]">
          <div />
          {RADAR_COLS.map((col) => (
            <div key={col} className="text-center font-mono text-xs font-bold text-[#64E9D6] pb-1">
              {col}
            </div>
          ))}

          {[0, 1, 2, 3, 4, 5].map((r) => (
            <React.Fragment key={r}>
              <div className="flex items-center justify-center font-mono text-xs font-bold text-[#64E9D6] pr-1">
                {r + 1}
              </div>
              {[0, 1, 2, 3, 4, 5].map((c) => {
                const key = `${c},${r}`;
                const dist = probed[key];
                const isBuoy =
                  (c === 0 && r === 0) || (c === 5 && r === 0) || (c === 0 && r === 5);
                const isHit = dist === 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => probeCell(c, r)}
                    className={`w-10 h-10 sm:w-11 sm:h-11 border font-mono text-xs font-bold transition-colors cursor-pointer flex flex-col items-center justify-center ${
                      isHit
                        ? 'bg-[#1D544D] border-[#64F5DD] text-[#FFFFFF]'
                        : dist !== undefined
                        ? 'bg-[#12262B] border-[#3B7C78] text-[#FCE4A6]'
                        : isBuoy
                        ? 'bg-[#1D2436] border-[#E5A93C] text-[#F4C152]'
                        : 'bg-[#0C1920] border-[#1F3A40] text-[#5D828A] hover:border-[#64E9D6]'
                    }`}
                  >
                    {isHit ? (
                      <span>
                        {RADAR_COLS[c]}
                        {r + 1} ★
                      </span>
                    ) : dist !== undefined ? (
                      <span>{dist}</span>
                    ) : isBuoy ? (
                      <span className="text-[10px]">
                        {c === 0 && r === 0 ? dA1 : c === 5 && r === 0 ? dF1 : dA6}
                      </span>
                    ) : (
                      <span className="text-[10px] opacity-40">·</span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        <p className="text-xs text-[#9BB4C9] mt-2.5 text-center">
          {foundTarget
            ? `ĐÃ KHÓA MỤC TIÊU! Hộp Đen tàu Sông Hậu nằm chính xác tại tọa độ ${targetLabel}!`
            : 'Các ô viền vàng là 3 phao Sonar (số hiển thị là khoảng cách bước ngang + dọc tới Hộp Đen).'}
        </p>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
        >
          Đóng
        </button>
        <button
          type="button"
          disabled={!foundTarget}
          onClick={onSolved}
          className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
            foundTarget
              ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
              : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
          }`}
        >
          {foundTarget ? 'Ghi nhận tọa độ Hộp Đen' : 'Chưa định vị được'}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. FLOOR 15 — 3x3 HYDROSTATIC PRESSURE SUM MATRIX (RANDOMIZED)
 * ============================================================================ */
export const PressureMatrixPuzzle: React.FC<
  ModalBaseProps & {
    values: number[][];
    rowTargets: number[];
    colTargets: number[];
  }
> = ({ values, rowTargets, colTargets, onClose, onSolved }) => {
  const [active, setActive] = useState<boolean[][]>([
    [false, false, false],
    [false, false, false],
    [false, false, false],
  ]);

  const rowSums = [0, 1, 2].map((r) =>
    [0, 1, 2].reduce((acc, c) => acc + (active[r][c] ? values[r][c] : 0), 0)
  );
  const colSums = [0, 1, 2].map((c) =>
    [0, 1, 2].reduce((acc, r) => acc + (active[r][c] ? values[r][c] : 0), 0)
  );

  const solved =
    rowSums.every((v, i) => v === rowTargets[i]) &&
    colSums.every((v, i) => v === colTargets[i]);

  const toggleValve = (r: number, c: number) => {
    soundEngine.playValveTurn();
    setActive((prev) =>
      prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? !v : v)))
    );
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Bảng Điều Áp Thủy Tĩnh 3×3 · Tầng 15
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Bật/tắt các van áp suất để tổng từng Hàng và từng Cột khớp chính xác chỉ số mục tiêu
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col items-center my-4">
        <div className="grid grid-cols-4 gap-2 bg-[#0A1019] p-3 border border-[#2C3F59]">
          {[0, 1, 2].map((r) => (
            <React.Fragment key={r}>
              {[0, 1, 2].map((c) => {
                const isOn = active[r][c];
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => toggleValve(r, c)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 border-2 font-mono transition-colors cursor-pointer flex flex-col items-center justify-center ${
                      isOn
                        ? 'bg-[#153B38] border-[#5AE6CF] text-[#C8FFF5]'
                        : 'bg-[#162131] border-[#314561] text-[#8FA4BE] hover:border-[#E5A93C]'
                    }`}
                  >
                    <span className="text-xl font-bold tabular-nums">{values[r][c]}</span>
                    <span className="text-[10px] opacity-80">{isOn ? 'MỞ' : 'ĐÓNG'}</span>
                  </button>
                );
              })}
              {/* Row Sum Indicator */}
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 border flex flex-col items-center justify-center font-mono tabular-nums ${
                  rowSums[r] === rowTargets[r]
                    ? 'bg-[#102E2B] border-[#48B8A0] text-[#64F5DD]'
                    : 'bg-[#111926] border-[#26364B] text-[#E5A93C]'
                }`}
              >
                <span className="text-xs opacity-75">H{r + 1}</span>
                <span className="text-base font-bold">
                  {rowSums[r]}/{rowTargets[r]}
                </span>
              </div>
            </React.Fragment>
          ))}

          {/* Column Sum Indicators */}
          {[0, 1, 2].map((c) => (
            <div
              key={`col-${c}`}
              className={`h-14 border flex flex-col items-center justify-center font-mono tabular-nums ${
                colSums[c] === colTargets[c]
                  ? 'bg-[#102E2B] border-[#48B8A0] text-[#64F5DD]'
                  : 'bg-[#111926] border-[#26364B] text-[#E5A93C]'
              }`}
            >
              <span className="text-[10px] opacity-75">C{c + 1}</span>
              <span className="text-sm font-bold">
                {colSums[c]}/{colTargets[c]}
              </span>
            </div>
          ))}
          <div className="h-14 flex items-center justify-center font-mono text-[10px] text-[#7D93AE]">
            BAR
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setActive([
              [false, false, false],
              [false, false, false],
              [false, false, false],
            ]);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={!solved}
            onClick={() => {
              soundEngine.playSuccess();
              onSolved();
            }}
            className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
              solved
                ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
                : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
            }`}
          >
            Cân bằng áp suất
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. FLOOR 16 — 5x5 NAVAL FLEET TACTICS (5-QUEENS WITH RANDOMIZED FLAGSHIP COL)
 * ============================================================================ */
export const FleetTacticsPuzzle: React.FC<ModalBaseProps & { fixedCol: number }> = ({
  fixedCol,
  onClose,
  onSolved,
}) => {
  const fixedShipKey = `0,${fixedCol}`;
  const [ships, setShips] = useState<string[]>([fixedShipKey]);

  const conflicts = useMemo(() => {
    const coords = ships.map((k) => k.split(',').map(Number));
    const bad = new Set<string>();
    for (let i = 0; i < coords.length; i++) {
      for (let j = i + 1; j < coords.length; j++) {
        const [r1, c1] = coords[i];
        const [r2, c2] = coords[j];
        if (r1 === r2 || c1 === c2 || Math.abs(r1 - r2) === Math.abs(c1 - c2)) {
          bad.add(`${r1},${c1}`);
          bad.add(`${r2},${c2}`);
        }
      }
    }
    return bad;
  }, [ships]);

  const solved = ships.length === 5 && conflicts.size === 0;

  const toggleShip = (r: number, c: number) => {
    const key = `${r},${c}`;
    if (key === fixedShipKey) {
      soundEngine.playError();
      return;
    }
    soundEngine.playDialClick();
    setShips((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 5) return prev;
      return [...prev, key];
    });
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Sa Bàn Chiến Thuật 5 Chiến Hạm · Tầng 16
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Đặt đủ 5 tàu (gồm Hải Ưng cố định tại H1·C{fixedCol + 1}) sao cho không 2 tàu nào cùng hàng, cột hay đường chéo
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col items-center my-3">
        <div className="flex items-center gap-4 text-xs font-mono mb-3">
          <span className="text-[#F4C152]">Số tàu: {ships.length}/5</span>
          <span className={conflicts.size > 0 ? 'text-[#EB7A74]' : 'text-[#5AE6CF]'}>
            {conflicts.size > 0
              ? `Cảnh báo: ${conflicts.size} tàu đang cắt đường đạn!`
              : solved
              ? 'Đội hình hoàn hảo!'
              : 'Chưa có xung đột'}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 bg-[#09121B] p-2.5 border border-[#2C3F59]">
          {[0, 1, 2, 3, 4].map((r) =>
            [0, 1, 2, 3, 4].map((c) => {
              const key = `${r},${c}`;
              const hasShip = ships.includes(key);
              const isFixed = key === fixedShipKey;
              const isConflict = conflicts.has(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleShip(r, c)}
                  aria-label={`Ô hàng ${r + 1} cột ${c + 1}`}
                  className={`w-12 h-12 sm:w-14 sm:h-14 border-2 transition-colors cursor-pointer flex flex-col items-center justify-center ${
                    isConflict
                      ? 'bg-[#3B171B] border-[#E05248] text-[#FFB4AE]'
                      : isFixed
                      ? 'bg-[#2B2412] border-[#F4C152] text-[#FFE28A]'
                      : hasShip
                      ? 'bg-[#143734] border-[#5AE6CF] text-[#C8FFF5]'
                      : 'bg-[#121D2B] border-[#26384F] text-[#5C738F] hover:border-[#E5A93C]'
                  }`}
                >
                  {hasShip ? (
                    <>
                      <Ship className="w-5 h-5" />
                      {isFixed && <span className="text-[9px] font-mono">CỐ ĐỊNH</span>}
                    </>
                  ) : (
                    <span className="font-mono text-[10px] opacity-60">
                      {r + 1},{c + 1}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setShips([fixedShipKey]);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={!solved}
            onClick={() => {
              soundEngine.playSuccess();
              onSolved();
            }}
            className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
              solved
                ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
                : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
            }`}
          >
            Xác nhận đội hình
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 7. FLOOR 17 — SIMON-SAYS AUDIO-VISUAL PULSE MEMORY (3 RANDOMIZED ROUNDS)
 * ============================================================================ */
const PULSE_PADS = [
  { id: 0, label: '1 · Vàng', idle: 'bg-[#2A2312] border-[#8A6D27] text-[#F4C152]', lit: 'bg-[#F4C152] border-[#FFF3C4] text-[#0D131C]' },
  { id: 1, label: '2 · Ngọc Lam', idle: 'bg-[#10292A] border-[#2B736C] text-[#64E9D6]', lit: 'bg-[#5AE6CF] border-[#D7FFF8] text-[#0A1617]' },
  { id: 2, label: '3 · San Hô', idle: 'bg-[#2F1619] border-[#8C3737] text-[#F5928C]', lit: 'bg-[#E5635A] border-[#FFD9D6] text-[#1A090A]' },
  { id: 3, label: '4 · Tím Lam', idle: 'bg-[#1E1933] border-[#5D4C96] text-[#C4B5FD]', lit: 'bg-[#9F7AEA] border-[#EDE9FE] text-[#110D1F]' },
];

export const MemoryPulsePuzzle: React.FC<
  ModalBaseProps & { rounds: [number[], number[], number[]] }
> = ({ rounds, onClose, onSolved }) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [inputStep, setInputStep] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [playingDemo, setPlayingDemo] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Nhấn "Phát đợt 1" để xem chuỗi xung điện.');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const playRound = (rIdx: number) => {
    clearTimers();
    const seq = rounds[rIdx];
    setPlayingDemo(true);
    setInputStep(0);
    setStatusMsg(`Đang phát Đợt ${rIdx + 1}/3 (${seq.length} nhịp)... Hãy quan sát kỹ!`);
    let t = 220;
    seq.forEach((pad) => {
      timersRef.current.push(
        window.setTimeout(() => {
          setActivePad(pad);
          soundEngine.playPulseTone(pad);
        }, t)
      );
      timersRef.current.push(
        window.setTimeout(() => {
          setActivePad(null);
        }, t + 360)
      );
      t += 540;
    });
    timersRef.current.push(
      window.setTimeout(() => {
        setPlayingDemo(false);
        setStatusMsg(`Lượt của bạn! Nhập lại đủ ${seq.length} nhịp (0/${seq.length}).`);
      }, t)
    );
  };

  const handlePadClick = (padId: number) => {
    if (playingDemo) return;
    const seq = rounds[roundIdx];
    setActivePad(padId);
    soundEngine.playPulseTone(padId);
    window.setTimeout(() => setActivePad((cur) => (cur === padId ? null : cur)), 200);

    if (padId === seq[inputStep]) {
      const nextStep = inputStep + 1;
      if (nextStep === seq.length) {
        if (roundIdx < rounds.length - 1) {
          const nextRound = roundIdx + 1;
          soundEngine.playSuccess();
          setRoundIdx(nextRound);
          setInputStep(0);
          setStatusMsg(`Xuất sắc! Qua Đợt ${roundIdx + 1}. Chuẩn bị phát Đợt ${nextRound + 1}/3...`);
          timersRef.current.push(window.setTimeout(() => playRound(nextRound), 900));
        } else {
          clearTimers();
          soundEngine.playSuccess();
          onSolved();
        }
      } else {
        setInputStep(nextStep);
        setStatusMsg(`Chính xác! Tiến độ Đợt ${roundIdx + 1}: ${nextStep}/${seq.length}`);
      }
    } else {
      soundEngine.playError();
      setInputStep(0);
      setStatusMsg('Sai nhịp xung điện! Nhấn "Phát đợt" để xem lại nhé.');
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Bảng Cộng Hưởng Xung Điện · Tầng 17
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Ghi nhớ và lặp lại 3 đợt xung điện tăng dần (4 → 5 → 6 nhịp) · Đợt hiện tại: {roundIdx + 1}/3
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="bg-[#0B111A] border border-[#2C3F59] px-3.5 py-2.5 mb-4 flex items-center justify-between gap-3">
        <span className="text-xs text-[#FCE4A6]">{statusMsg}</span>
        <button
          type="button"
          disabled={playingDemo}
          onClick={() => playRound(roundIdx)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border whitespace-nowrap ${
            playingDemo
              ? 'bg-[#1A2535] border-[#2C3E55] text-[#6E849E] cursor-not-allowed'
              : 'bg-[#1B2C42] border-[#E5A93C] text-[#FCE4A6] hover:bg-[#243A57] cursor-pointer'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Phát đợt {roundIdx + 1}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 my-4 max-w-sm mx-auto">
        {PULSE_PADS.map((pad) => {
          const isLit = activePad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              disabled={playingDemo}
              onClick={() => handlePadClick(pad.id)}
              className={`h-24 border-2 font-mono text-sm font-bold transition-all cursor-pointer ${
                isLit ? pad.lit : pad.idle
              }`}
            >
              {pad.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
        >
          Đóng
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. FLOOR 18 — CLASSIC 4-DISC TOWER OF HANOI (RANDOMIZED TARGET PEG B OR C)
 * ============================================================================ */
const INITIAL_PEGS: [number[], number[], number[]] = [[4, 3, 2, 1], [], []];

export const HanoiTowerPuzzle: React.FC<ModalBaseProps & { targetPeg: 1 | 2 }> = ({
  targetPeg,
  onClose,
  onSolved,
}) => {
  const [pegs, setPegs] = useState<[number[], number[], number[]]>(() => [
    [4, 3, 2, 1],
    [],
    [],
  ]);
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const pegLabels = [
    'Trục A (Gốc)',
    targetPeg === 1 ? 'Trục B (Đích)' : 'Trục B (Trung gian)',
    targetPeg === 2 ? 'Trục C (Đích)' : 'Trục C (Trung gian)',
  ];
  const targetPegName = targetPeg === 1 ? 'Trục B' : 'Trục C';
  const solved = pegs[targetPeg].length === 4;

  const handlePegClick = (pegIdx: number) => {
    setErrorMsg('');
    if (selectedPeg === null) {
      if (pegs[pegIdx].length === 0) {
        soundEngine.playError();
        return;
      }
      soundEngine.playDialClick();
      setSelectedPeg(pegIdx);
      return;
    }

    if (selectedPeg === pegIdx) {
      setSelectedPeg(null);
      return;
    }

    const srcStack = pegs[selectedPeg];
    const dstStack = pegs[pegIdx];
    const movingDisc = srcStack[srcStack.length - 1];
    const topDst = dstStack.length > 0 ? dstStack[dstStack.length - 1] : Infinity;

    if (movingDisc > topDst) {
      soundEngine.playError();
      setErrorMsg('Không thể đặt đĩa lớn lên trên đĩa nhỏ hơn!');
      setSelectedPeg(null);
      return;
    }

    soundEngine.playSwitchClick();
    setPegs((prev) => {
      const next: [number[], number[], number[]] = [
        [...prev[0]],
        [...prev[1]],
        [...prev[2]],
      ];
      const disc = next[selectedPeg].pop()!;
      next[pegIdx].push(disc);
      return next;
    });
    setMoves((m) => m + 1);
    setSelectedPeg(null);
  };

  const discWidths: Record<number, string> = {
    1: 'w-12 bg-[#5AE6CF] text-[#0A1617]',
    2: 'w-20 bg-[#F4C152] text-[#1A1205]',
    3: 'w-28 bg-[#D98245] text-[#1F0F05]',
    4: 'w-36 bg-[#A6533C] text-[#FCEBE5]',
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Tháp Đĩa Đồng Cổ (4 Đĩa) · Tầng 18
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Chuyển toàn bộ 4 đĩa đồng từ Trục A sang {targetPegName} · Số bước: {moves} (tối ưu: 15)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 my-4">
        {pegs.map((stack, pIdx) => {
          const isSelected = selectedPeg === pIdx;
          return (
            <button
              key={pIdx}
              type="button"
              onClick={() => handlePegClick(pIdx)}
              className={`flex flex-col items-center justify-end h-48 p-2.5 border-2 transition-colors cursor-pointer relative ${
                pIdx === targetPeg && solved
                  ? 'bg-[#102E2B] border-[#5AE6CF]'
                  : isSelected
                  ? 'bg-[#242012] border-[#F4C152]'
                  : pIdx === targetPeg
                  ? 'bg-[#0F1B26] border-[#9B7538] hover:border-[#F4C152]'
                  : 'bg-[#0B111A] border-[#2C3E57] hover:border-[#E5A93C]'
              }`}
            >
              {/* Vertical brass rod */}
              <div
                className="absolute bottom-8 w-2 h-32 bg-[#4A5E75]"
                aria-hidden="true"
              />
              <div className="relative z-10 flex flex-col-reverse items-center gap-1 mb-2">
                {stack.map((disc, dIdx) => {
                  const isLifted = isSelected && dIdx === stack.length - 1;
                  return (
                    <div
                      key={disc}
                      className={`h-6 font-mono text-xs font-bold flex items-center justify-center border border-black/40 transition-transform ${
                        discWidths[disc]
                      } ${isLifted ? '-translate-y-2 ring-2 ring-white' : ''}`}
                    >
                      Đĩa {disc}
                    </div>
                  );
                })}
              </div>
              <div className="w-full border-t-2 border-[#6B7E96] pt-1 text-[11px] font-mono text-[#CBD6E4]">
                {pegLabels[pIdx]}
              </div>
            </button>
          );
        })}
      </div>

      {errorMsg && <p className="text-xs text-[#EB7A74] text-center mb-3">{errorMsg}</p>}

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setPegs([[...INITIAL_PEGS[0]], [], []]);
            setSelectedPeg(null);
            setMoves(0);
            setErrorMsg('');
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={!solved}
            onClick={() => {
              soundEngine.playSuccess();
              onSolved();
            }}
            className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
              solved
                ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
                : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
            }`}
          >
            Mở khóa Thư Viện
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. FLOOR 19 — 4-GEM MASTERMIND LOGIC CODEBREAKER (RANDOMIZED SECRET GEMS)
 * ============================================================================ */
const GEM_PALETTE: { id: GemColor; label: string; bg: string }[] = [
  { id: 'teal', label: 'Ngọc Lam', bg: 'bg-[#3ECFB8]' },
  { id: 'amber', label: 'Hổ Phách', bg: 'bg-[#F4C152]' },
  { id: 'crimson', label: 'Đỏ Thẫm', bg: 'bg-[#E5534B]' },
  { id: 'blue', label: 'Lam Đậm', bg: 'bg-[#4C8BF5]' },
  { id: 'violet', label: 'Tím Lam', bg: 'bg-[#9F7AEA]' },
  { id: 'emerald', label: 'Lục Bảo', bg: 'bg-[#4ADE80]' },
];

interface GemGuessRow {
  guess: GemColor[];
  exact: number;
  misplaced: number;
}

function evaluateMastermind(guess: GemColor[], secret: GemColor[]): { exact: number; misplaced: number } {
  let exact = 0;
  const remSecret: GemColor[] = [];
  const remGuess: GemColor[] = [];
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) {
      exact++;
    } else {
      remSecret.push(secret[i]);
      remGuess.push(guess[i]);
    }
  }
  let misplaced = 0;
  for (const g of remGuess) {
    const idx = remSecret.indexOf(g);
    if (idx !== -1) {
      misplaced++;
      remSecret.splice(idx, 1);
    }
  }
  return { exact, misplaced };
}

interface MastermindModalProps extends ModalBaseProps {
  secretGems: [GemColor, GemColor, GemColor, GemColor];
  hasGemClue?: boolean;
}

export const MastermindGemPuzzle: React.FC<MastermindModalProps> = ({
  secretGems,
  onClose,
  onSolved,
  hasGemClue = false,
}) => {
  const [currentGuess, setCurrentGuess] = useState<(GemColor | null)[]>([null, null, null, null]);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [history, setHistory] = useState<GemGuessRow[]>([]);
  const [solved, setSolved] = useState(false);

  const isGuessComplete = currentGuess.every((c): c is GemColor => c !== null);

  const pickColor = (col: GemColor) => {
    if (solved) return;
    soundEngine.playDialClick();
    setCurrentGuess((prev) => prev.map((c, i) => (i === selectedSlot ? col : c)));
    setSelectedSlot((s) => (s + 1) % 4);
  };

  const handleSubmitGuess = () => {
    if (solved || !isGuessComplete) return;
    const filled = currentGuess as GemColor[];
    const res = evaluateMastermind(filled, secretGems);
    setHistory((prev) => [...prev, { guess: [...filled], ...res }]);
    if (res.exact === 4) {
      soundEngine.playSuccess();
      setSolved(true);
    } else {
      soundEngine.playSwitchClick();
    }
  };

  const getColorMeta = (id: GemColor) => GEM_PALETTE.find((g) => g.id === id)!;
  const firstGemLabel = GEM_LABELS[secretGems[0]];
  const solvedNames = secretGems.map((g) => GEM_LABELS[g]).join(' · ');

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Ổ Khóa Tứ Sắc Áp Mái · Tầng 19
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            {hasGemClue
              ? `Ghi chép Hồ Sơ Dấu Vết: 4 viên khác màu nhau, vị trí #1 là ${firstGemLabel}.`
              : 'Chọn 4 viên ngọc để suy luận từ phản hồi Đúng chỗ / Sai chỗ. (Đọc Hồ Sơ Dấu Vết trong phòng để có manh mối!)'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Previous Attempts */}
      <div className="bg-[#0B111A] border border-[#2C3E57] p-3 mb-4 space-y-1.5 min-h-[112px] max-h-44 overflow-y-auto retro-scroll">
        {history.length === 0 ? (
          <div className="text-xs text-[#7D93AE] text-center py-6">
            Chưa có lượt thử nào. Chọn đủ 4 viên ngọc bên dưới rồi nhấn &ldquo;Kiểm tra&rdquo;.
          </div>
        ) : (
          history.map((row, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between bg-[#121D2B] border border-[#24354B] px-3 py-1.5"
            >
              <span className="font-mono text-[11px] text-[#7D93AE]">#{idx + 1}</span>
              <div className="flex items-center gap-2">
                {row.guess.map((g, gi) => (
                  <div
                    key={gi}
                    className={`w-6 h-6 border border-black/40 ${getColorMeta(g).bg}`}
                    title={getColorMeta(g).label}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-[#5AE6CF] font-bold">Đúng chỗ: {row.exact}</span>
                <span className="text-[#F4C152]">Sai chỗ: {row.misplaced}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Current 4 Slots */}
      {!solved && (
        <>
          <div className="flex items-center justify-center gap-3 mb-3">
            {currentGuess.map((g, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedSlot(idx)}
                className={`flex flex-col items-center gap-1 p-2 border-2 cursor-pointer ${
                  selectedSlot === idx
                    ? 'border-[#F4C152] bg-[#1F2A3A]'
                    : 'border-[#2D4059] bg-[#121B28]'
                }`}
              >
                {g ? (
                  <div className={`w-10 h-10 border border-black/40 ${getColorMeta(g).bg}`} />
                ) : (
                  <div className="w-10 h-10 border border-dashed border-[#4A617D] bg-[#0B111A] flex items-center justify-center font-mono text-sm text-[#617896]">
                    ?
                  </div>
                )}
                <span className="font-mono text-[10px] text-[#B8C7D9]">#{idx + 1}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mb-4">
            {GEM_PALETTE.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => pickColor(col.id)}
                className="flex flex-col items-center gap-1 p-2 bg-[#141F2E] border border-[#2A3D55] hover:border-[#E5A93C] cursor-pointer"
              >
                <div className={`w-5 h-5 ${col.bg}`} />
                <span className="text-[10px] text-[#DCE6F2] whitespace-nowrap">{col.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {solved && (
        <div className="bg-[#102E2B] border border-[#5AE6CF] p-3 mb-4 flex items-center gap-2.5 text-xs text-[#C8FFF5]">
          <Sparkles className="w-4 h-4 text-[#5AE6CF] shrink-0" />
          <span>Tuyệt vời! Bạn đã phá giải Khóa Tứ Sắc ({solvedNames})!</span>
        </div>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setHistory([]);
            setSolved(false);
            setCurrentGuess([null, null, null, null]);
            setSelectedSlot(0);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Thử lại
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white cursor-pointer"
          >
            Đóng
          </button>
          {!solved ? (
            <button
              type="button"
              disabled={!isGuessComplete}
              onClick={handleSubmitGuess}
              className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
                isGuessComplete
                  ? 'gilded-btn-primary font-bold cursor-pointer'
                  : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
              }`}
            >
              Kiểm tra ({history.length + 1})
            </button>
          ) : (
            <button
              type="button"
              onClick={onSolved}
              className="px-5 py-2 text-sm font-semibold bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer whitespace-nowrap"
            >
              Mở Cửa Lên Đỉnh Tháp T20
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
