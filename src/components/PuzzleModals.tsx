import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Lightbulb, RotateCcw, Shuffle, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getPuzzleGuideForModal } from '../game/howToPlayData';
import { getFinalDeductionQuestions } from '../game/storyData';
import { PipeCell, PipeShape, RunRandomConfig } from '../game/randomizer';
import { PuzzleModalType } from '../game/types';

import {
  CaesarWheelPuzzle,
  FleetTacticsPuzzle,
  HanoiTowerPuzzle,
  MastermindGemPuzzle,
  MemoryPulsePuzzle,
  MorseDecoderPuzzle,
  PressureMatrixPuzzle,
  RgbPrismPuzzle,
  SonarRadarPuzzle,
} from './ExtendedPuzzleModals';
import { MegaPuzzleModalRouter } from './MegaPuzzleModals';

interface PuzzleModalsProps {
  activeModal: PuzzleModalType;
  chapterId: number;
  megaSeed: number;
  megaRollNonce: number;
  randomConfig: RunRandomConfig;
  hasGemClue?: boolean;
  onClose: () => void;
  onRerollPuzzle: (modal: PuzzleModalType) => void;
  onPadlockSolved: () => void;
  onCircuitSolved: () => void;
  onGearsSolved: () => void;
  onScaleSolved: () => void;
  onWaveSolved: () => void;
  onChemSolved: () => void;
  onVaultSolved: () => void;
  onPlaqueSolved: () => void;
  onMorseSolved: () => void;
  onRgbSolved: () => void;
  onCaesarSolved: () => void;
  onRadarSolved: () => void;
  onPressureSolved: () => void;
  onFleetSolved: () => void;
  onPulseSolved: () => void;
  onHanoiSolved: () => void;
  onGemSolved: () => void;
  onMegaSolved: () => void;
  onDeductionSubmit: (allCorrect: boolean) => void;
}

export const PuzzleModals: React.FC<PuzzleModalsProps> = ({
  activeModal,
  chapterId,
  megaSeed,
  megaRollNonce,
  randomConfig,
  hasGemClue = false,
  onClose,
  onRerollPuzzle,
  onPadlockSolved,
  onCircuitSolved,
  onGearsSolved,
  onScaleSolved,
  onWaveSolved,
  onChemSolved,
  onVaultSolved,
  onPlaqueSolved,
  onMorseSolved,
  onRgbSolved,
  onCaesarSolved,
  onRadarSolved,
  onPressureSolved,
  onFleetSolved,
  onPulseSolved,
  onHanoiSolved,
  onGemSolved,
  onMegaSolved,
  onDeductionSubmit,
}) => {
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    setShowGuide(false);
  }, [activeModal, chapterId]);

  if (!activeModal) return null;

  const canReroll = activeModal !== 'deduction';
  const puzzleGuide = getPuzzleGuideForModal(activeModal, chapterId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A14]/78 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl max-h-[90dvh] gilded-panel flex flex-col overflow-hidden">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#0B1220]/96 border-b border-[#C99D4A]/25 text-[11px] text-[#9FB3CC]">
          <span className="font-mono tracking-wide text-[#EBC267]">
            {canReroll ? 'ĐỀ NGẪU NHIÊN · TẦNG ' + chapterId : 'ĐẠI KẾT CỤC · PHÁ ÁN'}
          </span>
          <div className="flex items-center gap-1.5">
            {puzzleGuide && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDialClick();
                  setShowGuide((v) => !v);
                }}
                aria-expanded={showGuide}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  showGuide
                    ? 'gilded-btn-primary text-[#0B1220]'
                    : 'gilded-btn-dark text-[#FCE7B3] hover:text-white'
                }`}
                title="Xem hướng dẫn cách chơi trò giải đố này"
              >
                <BookOpen className={`w-3 h-3 ${showGuide ? 'text-[#0B1220]' : 'text-[#4AE8CA]'}`} />
                <span>{showGuide ? 'Ẩn cách chơi' : 'Cách chơi'}</span>
              </button>
            )}
            {canReroll && (
              <button
                type="button"
                onClick={() => onRerollPuzzle(activeModal)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 gilded-btn-dark text-[11px] font-semibold text-[#FCE7B3] hover:text-white cursor-pointer whitespace-nowrap"
                title="Quay ngẫu nhiên một đề mới cho trò chơi này"
              >
                <Shuffle className="w-3 h-3 text-[#F4C661]" />
                <span>Đổi đề ngẫu nhiên</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex-auto min-h-0 overflow-y-auto overscroll-contain touch-pan-y">

        {showGuide && puzzleGuide && (
          <div className="px-4 py-3.5 bg-[#0E182B]/98 border-b border-[#C99D4A]/35 space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-[#FCE7B3]">
                {puzzleGuide.title}
              </h4>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn cách chơi"
                className="p-0.5 text-[#8FA4BE] hover:text-[#F4C661] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="gilded-callout px-3 py-2 text-[#F5ECD9] leading-relaxed">
              <span className="font-semibold text-[#F4C661]">Mục tiêu: </span>
              {puzzleGuide.goal}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-[4px] bg-[#132038]/85 border border-[#C99D4A]/20 p-2.5 space-y-1">
                <div className="text-[11px] font-mono font-semibold text-[#4AE8CA] uppercase tracking-wide">
                  Cách thao tác
                </div>
                <ul className="space-y-1 text-[#DCE6F5] leading-relaxed">
                  {puzzleGuide.controls.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-[#4AE8CA] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[4px] bg-[#132038]/85 border border-[#C99D4A]/20 p-2.5 space-y-1">
                <div className="text-[11px] font-mono font-semibold text-[#F4C661] uppercase tracking-wide">
                  Quy tắc
                </div>
                <ul className="space-y-1 text-[#DCE6F5] leading-relaxed">
                  {puzzleGuide.rules.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-[#F4C661] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="flex items-start gap-1.5 text-[11px] text-[#C6D8EE] leading-relaxed flex-1 min-w-[200px]">
                <Lightbulb className="w-3.5 h-3.5 text-[#F4C661] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#FCE7B3]">Mẹo: </strong>
                  {puzzleGuide.tip}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-2.5 py-1 gilded-btn-dark text-[11px] font-semibold text-[#7BEAD6] hover:text-white cursor-pointer whitespace-nowrap"
              >
                Đã hiểu · Vào giải đố
              </button>
            </div>
          </div>
        )}

        {activeModal === 'padlock' && (
          <PadlockPuzzle
            key={randomConfig.rollId}
            targetCode={randomConfig.ch1PadlockCode}
            onClose={onClose}
            onSolved={onPadlockSolved}
          />
        )}
        {activeModal === 'circuit' && (
          <CircuitPuzzle
            key={randomConfig.rollId}
            initialGrid={randomConfig.ch3CircuitGrid}
            onClose={onClose}
            onSolved={onCircuitSolved}
          />
        )}
        {activeModal === 'gears' && (
          <GearsPuzzle
            key={randomConfig.rollId}
            initialGears={randomConfig.ch2GearsInitial}
            onClose={onClose}
            onSolved={onGearsSolved}
          />
        )}
        {activeModal === 'scale' && (
          <ScaleBalancePuzzle
            key={randomConfig.rollId}
            fixedLeft={randomConfig.ch5ScaleFixedLeft}
            weights={randomConfig.ch5ScaleWeights}
            onClose={onClose}
            onSolved={onScaleSolved}
          />
        )}
        {activeModal === 'wave_tuner' && (
          <WaveTunerPuzzle
            key={randomConfig.rollId}
            targetWave={randomConfig.ch6TargetWave}
            onClose={onClose}
            onSolved={onWaveSolved}
          />
        )}
        {activeModal === 'chemistry' && (
          <ChemistryBeakerPuzzle
            key={randomConfig.rollId}
            targetMl={randomConfig.ch7ChemTarget}
            onClose={onClose}
            onSolved={onChemSolved}
          />
        )}
        {activeModal === 'lights_out' && (
          <VaultLightsOutPuzzle
            key={randomConfig.rollId}
            initialGrid={randomConfig.ch8VaultInitial}
            onClose={onClose}
            onSolved={onVaultSolved}
          />
        )}
        {activeModal === 'sliding_plaque' && (
          <SlidingPlaquePuzzle
            key={randomConfig.rollId}
            initialTiles={randomConfig.ch9PlaqueInitial}
            onClose={onClose}
            onSolved={onPlaqueSolved}
          />
        )}
        {activeModal === 'morse_decoder' && (
          <MorseDecoderPuzzle
            key={randomConfig.rollId}
            solutionWord={randomConfig.ch10MorseWord}
            onClose={onClose}
            onSolved={onMorseSolved}
          />
        )}
        {activeModal === 'rgb_prism' && (
          <RgbPrismPuzzle
            key={randomConfig.rollId}
            stages={randomConfig.ch12RgbStages}
            onClose={onClose}
            onSolved={onRgbSolved}
          />
        )}
        {activeModal === 'caesar_wheel' && (
          <CaesarWheelPuzzle
            key={randomConfig.rollId}
            plainWord={randomConfig.ch13PlainWord}
            onClose={onClose}
            onSolved={onCaesarSolved}
          />
        )}
        {activeModal === 'sonar_radar' && (
          <SonarRadarPuzzle
            key={randomConfig.rollId}
            target={randomConfig.ch14Target}
            onClose={onClose}
            onSolved={onRadarSolved}
          />
        )}
        {activeModal === 'pressure_matrix' && (
          <PressureMatrixPuzzle
            key={randomConfig.rollId}
            values={randomConfig.ch15Values}
            rowTargets={randomConfig.ch15RowTargets}
            colTargets={randomConfig.ch15ColTargets}
            onClose={onClose}
            onSolved={onPressureSolved}
          />
        )}
        {activeModal === 'fleet_tactics' && (
          <FleetTacticsPuzzle
            key={randomConfig.rollId}
            fixedCol={randomConfig.ch16FixedCol}
            onClose={onClose}
            onSolved={onFleetSolved}
          />
        )}
        {activeModal === 'memory_pulse' && (
          <MemoryPulsePuzzle
            key={randomConfig.rollId}
            rounds={randomConfig.ch17PulseRounds}
            onClose={onClose}
            onSolved={onPulseSolved}
          />
        )}
        {activeModal === 'hanoi_tower' && (
          <HanoiTowerPuzzle
            key={randomConfig.rollId}
            targetPeg={randomConfig.ch18TargetPeg}
            onClose={onClose}
            onSolved={onHanoiSolved}
          />
        )}
        {activeModal === 'mastermind_gem' && (
          <MastermindGemPuzzle
            key={randomConfig.rollId}
            secretGems={randomConfig.ch19SecretGems}
            hasGemClue={hasGemClue}
            onClose={onClose}
            onSolved={onGemSolved}
          />
        )}
        {activeModal === 'mega_puzzle' && (
          <MegaPuzzleModalRouter
            chapterId={chapterId}
            megaSeed={megaSeed}
            rollNonce={megaRollNonce}
            onClose={onClose}
            onSolved={onMegaSolved}
          />
        )}
        {activeModal === 'deduction' && (
          <DeductionModal
            randomConfig={randomConfig}
            onClose={onClose}
            onSubmit={onDeductionSubmit}
          />
        )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 1. FLOOR 1: BRASS 4-DIGIT PADLOCK ---------------- */
const PadlockPuzzle: React.FC<{
  targetCode: string;
  onClose: () => void;
  onSolved: () => void;
}> = ({ targetCode, onClose, onSolved }) => {
  const [digits, setDigits] = useState<number[]>([0, 0, 0, 0]);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const adjust = (idx: number, delta: number) => {
    soundEngine.playDialClick();
    setErrorMsg('');
    setDigits((prev) => prev.map((d, i) => (i === idx ? (d + delta + 10) % 10 : d)));
  };

  const handleCheck = () => {
    if (digits.join('') === targetCode) {
      soundEngine.playSuccess();
      onSolved();
    } else {
      soundEngine.playError();
      setErrorMsg('Chốt đồng vẫn kẹt cứng. Hãy kiểm tra lại nhật ký và tín hiệu Radio.');
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Ổ Khóa Đồng Cửa Hầm
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Xoay 4 bánh số đồng khớp với mật mã của Ông Lâm
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3 max-w-xs mx-auto my-6">
        {digits.map((val, idx) => (
          <div key={idx} className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => adjust(idx, 1)}
              aria-label={`Tăng số thứ ${idx + 1}`}
              className="w-full py-2 bg-[#1D2A3D] border border-[#344863] hover:border-[#E5A93C] flex justify-center text-[#D4E0EE] cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <div className="w-full h-16 bg-[#0B111A] border-2 border-[#9B7538] flex items-center justify-center font-mono tabular-nums text-3xl font-semibold text-[#F4C152]">
              {val}
            </div>
            <button
              type="button"
              onClick={() => adjust(idx, -1)}
              aria-label={`Giảm số thứ ${idx + 1}`}
              className="w-full py-2 bg-[#1D2A3D] border border-[#344863] hover:border-[#E5A93C] flex justify-center text-[#D4E0EE] cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {errorMsg && (
        <p className="text-xs text-[#EB7A74] text-center mb-4">{errorMsg}</p>
      )}

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          Đóng
        </button>
        <button
          type="button"
          onClick={handleCheck}
          className="px-5 py-2 text-sm font-semibold gilded-btn-primary font-bold transition-colors cursor-pointer whitespace-nowrap"
        >
          Mở khóa
        </button>
      </div>
    </div>
  );
};

/* ---------------- 2. FLOOR 3: 4x4 CIRCUIT PIPE ROTATION ---------------- */
function getOpenings(shape: PipeShape, rot: number): number[] {
  const base =
    shape === 'straight' ? [1, 3] : shape === 'corner' ? [1, 2] : [1, 2, 3];
  return base.map((d) => (d + rot) % 4);
}

function evaluateCircuit(grid: PipeCell[][]): { powered: Set<string>; solved: boolean } {
  const powered = new Set<string>();
  const queue: [number, number][] = [];

  if (getOpenings(grid[0][0].shape, grid[0][0].rot).includes(3)) {
    powered.add('0,0');
    queue.push([0, 0]);
  }

  const dirs: [number, number, number, number][] = [
    [0, -1, 0, 2],
    [1, 0, 1, 3],
    [0, 1, 2, 0],
    [-1, 0, 3, 1],
  ];

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    const cellOpen = getOpenings(grid[y][x].shape, grid[y][x].rot);

    for (const [dx, dy, outDir, inDir] of dirs) {
      if (!cellOpen.includes(outDir)) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= 4 || ny < 0 || ny >= 4) continue;
      const key = `${nx},${ny}`;
      if (powered.has(key)) continue;
      const neighborOpen = getOpenings(grid[ny][nx].shape, grid[ny][nx].rot);
      if (neighborOpen.includes(inDir)) {
        powered.add(key);
        queue.push([nx, ny]);
      }
    }
  }

  const exitOpen = getOpenings(grid[3][3].shape, grid[3][3].rot).includes(1);
  const solved = powered.has('3,3') && exitOpen;
  return { powered, solved };
}

const CircuitPuzzle: React.FC<{
  initialGrid: PipeCell[][];
  onClose: () => void;
  onSolved: () => void;
}> = ({ initialGrid, onClose, onSolved }) => {
  const [grid, setGrid] = useState<PipeCell[][]>(() =>
    initialGrid.map((row) => row.map((c) => ({ ...c })))
  );

  const { powered, solved } = useMemo(() => evaluateCircuit(grid), [grid]);

  const rotateCell = (x: number, y: number) => {
    soundEngine.playDialClick();
    setGrid((prev) =>
      prev.map((row, ry) =>
        row.map((cell, rx) =>
          rx === x && ry === y ? { ...cell, rot: (cell.rot + 1) % 4 } : cell
        )
      )
    );
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Hộp Mạch Cầu Chì
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Nhấp từng ô để xoay dây đồng dẫn điện từ Nguồn (trái trên) sang Tủ Kính (phải dưới)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-3 my-4">
        <div className="flex flex-col justify-start self-stretch pt-4">
          <span className="font-mono text-xs text-[#E5A93C] whitespace-nowrap">NGUỒN →</span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 bg-[#0A0F18] p-2 border border-[#2C3D55]">
          {grid.map((row, y) =>
            row.map((cell, x) => {
              const isLit = powered.has(`${x},${y}`);
              const open = getOpenings(cell.shape, cell.rot);
              return (
                <button
                  key={`${x}-${y}`}
                  type="button"
                  onClick={() => rotateCell(x, y)}
                  aria-label={`Xoay ô mạch ${x + 1}, ${y + 1}`}
                  className={`relative w-14 h-14 sm:w-16 sm:h-16 bg-[#172231] border transition-colors cursor-pointer ${
                    isLit
                      ? 'border-[#48B8A0] bg-[#162C30]'
                      : 'border-[#2D3E54] hover:border-[#E5A93C]'
                  }`}
                >
                  <svg viewBox="0 0 64 64" className="w-full h-full">
                    <rect
                      x="25"
                      y="25"
                      width="14"
                      height="14"
                      fill={isLit ? '#64E9D6' : '#7E653B'}
                    />
                    {open.includes(0) && (
                      <rect x="27" y="0" width="10" height="32" fill={isLit ? '#48B8A0' : '#7E653B'} />
                    )}
                    {open.includes(1) && (
                      <rect x="32" y="27" width="32" height="10" fill={isLit ? '#48B8A0' : '#7E653B'} />
                    )}
                    {open.includes(2) && (
                      <rect x="27" y="32" width="10" height="32" fill={isLit ? '#48B8A0' : '#7E653B'} />
                    )}
                    {open.includes(3) && (
                      <rect x="0" y="27" width="32" height="10" fill={isLit ? '#48B8A0' : '#7E653B'} />
                    )}
                  </svg>
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-col justify-end self-stretch pb-4">
          <span
            className={`font-mono text-xs whitespace-nowrap ${
              solved ? 'text-[#64E9D6]' : 'text-[#8B9FB8]'
            }`}
          >
            → TỦ KÍNH
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <span className="text-xs text-[#91A4BC]">
          {solved ? 'Dòng điện đã thông mạch!' : 'Trạng thái: Chưa thông mạch'}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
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
            className={`px-5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              solved
                ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
                : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
            }`}
          >
            Đóng cầu dao
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. FLOOR 2: INTERLOCKING BRASS GEARS ---------------- */
const GearsPuzzle: React.FC<{
  initialGears: [number, number, number];
  onClose: () => void;
  onSolved: () => void;
}> = ({ initialGears, onClose, onSolved }) => {
  const [rings, setRings] = useState<[number, number, number]>(() => [...initialGears]);
  const solved = rings[0] === 0 && rings[1] === 0 && rings[2] === 0;

  const turnLever = (deltas: [number, number, number]) => {
    soundEngine.playDialClick();
    setRings((prev) => [
      (prev[0] + deltas[0]) % 8,
      (prev[1] + deltas[1]) % 8,
      (prev[2] + deltas[2]) % 8,
    ]);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Cơ Cấu Bánh Răng Động Cơ
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Đưa cả 3 dấu vàng trên 3 vòng bánh răng về đúng vạch 0 (12 giờ)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 my-4">
        <div className="relative w-48 h-48 shrink-0 flex items-center justify-center bg-[#0B111A] border border-[#2C3D55]">
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[9px] border-l-transparent border-r-transparent border-t-[#48B8A0] z-10" />
          <svg viewBox="0 0 200 200" className="w-44 h-44">
            {[
              { r: 78, val: rings[0], stroke: '#9B7538' },
              { r: 54, val: rings[1], stroke: '#7B8FA6' },
              { r: 30, val: rings[2], stroke: '#B88446' },
            ].map((ring, idx) => {
              const angle = ring.val * 45 - 90;
              const rad = (angle * Math.PI) / 180;
              const mx = 100 + Math.cos(rad) * ring.r;
              const my = 100 + Math.sin(rad) * ring.r;
              const aligned = ring.val === 0;
              return (
                <g key={idx}>
                  <circle
                    cx="100"
                    cy="100"
                    r={ring.r}
                    fill="none"
                    stroke={aligned ? '#48B8A0' : ring.stroke}
                    strokeWidth="12"
                    strokeDasharray="10 4"
                  />
                  <circle
                    cx={mx}
                    cy={my}
                    r="6"
                    fill={aligned ? '#64E9D6' : '#F4C152'}
                    stroke="#0B111A"
                    strokeWidth="2"
                  />
                </g>
              );
            })}
            <circle cx="100" cy="100" r="10" fill="#253447" />
          </svg>
        </div>

        <div className="flex-1 w-full space-y-3">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#B8C7D9] border-b border-[#C99D4A]/35 pb-2">
            <span>Ngoài: {rings[0]}/8</span>
            <span aria-hidden="true">·</span>
            <span>Giữa: {rings[1]}/8</span>
            <span aria-hidden="true">·</span>
            <span>Trong: {rings[2]}/8</span>
          </div>

          <button
            type="button"
            onClick={() => turnLever([1, 1, 0])}
            className="w-full px-4 py-2.5 text-left bg-[#1A2636] border border-[#324660] hover:border-[#E5A93C] transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-[#F5EBD6]">Gạt Bánh Răng I</div>
            <div className="text-xs text-[#91A4BC]">Vòng Ngoài +1 · Vòng Giữa +1</div>
          </button>

          <button
            type="button"
            onClick={() => turnLever([0, 1, 1])}
            className="w-full px-4 py-2.5 text-left bg-[#1A2636] border border-[#324660] hover:border-[#E5A93C] transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-[#F5EBD6]">Gạt Bánh Răng II</div>
            <div className="text-xs text-[#91A4BC]">Vòng Giữa +1 · Vòng Trong +1</div>
          </button>

          <button
            type="button"
            onClick={() => turnLever([1, 0, 2])}
            className="w-full px-4 py-2.5 text-left bg-[#1A2636] border border-[#324660] hover:border-[#E5A93C] transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-[#F5EBD6]">Gạt Bánh Răng III</div>
            <div className="text-xs text-[#91A4BC]">Vòng Ngoài +1 · Vòng Trong +2</div>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setRings([...initialGears]);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[#91A4BC] hover:text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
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
            className={`px-5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              solved
                ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
                : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
            }`}
          >
            Khởi động máy phát
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. FLOOR 5: HYDRAULIC BRASS BALANCE SCALE ---------------- */
const ScaleBalancePuzzle: React.FC<{
  fixedLeft: number;
  weights: number[];
  onClose: () => void;
  onSolved: () => void;
}> = ({ fixedLeft, weights, onClose, onSolved }) => {
  const makeInitialPlacement = () => {
    const map: Record<number, 'tray' | 'left' | 'right'> = {};
    for (const w of weights) map[w] = 'tray';
    return map;
  };
  const [placement, setPlacement] = useState<Record<number, 'tray' | 'left' | 'right'>>(
    makeInitialPlacement
  );

  const leftSum =
    fixedLeft + weights.filter((w) => placement[w] === 'left').reduce((a, b) => a + b, 0);
  const rightSum = weights
    .filter((w) => placement[w] === 'right')
    .reduce((a, b) => a + b, 0);
  const allPlaced = weights.every((w) => placement[w] !== 'tray');
  const balanced = allPlaced && leftSum === rightSum;
  const tiltDeg = Math.max(-14, Math.min(14, (rightSum - leftSum) * 1.6));

  const cycleWeight = (w: number, target: 'tray' | 'left' | 'right') => {
    soundEngine.playDialClick();
    setPlacement((prev) => ({ ...prev, [w]: target }));
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Cân Quả Tạ Thủy Lực · Tầng 5
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Đặt toàn bộ 5 quả tạ đồng lên hai đĩa sao cho Đĩa Trái và Đĩa Phải cân bằng nhau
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

      {/* Live SVG Tilting Balance Beam */}
      <div className="bg-[#0B111A] border border-[#2C3D55] p-4 mb-4">
        <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-2">
          <span className="text-[#F4C152]">Đĩa Trái: {leftSum} kg (gồm {fixedLeft}kg cố định)</span>
          <span className={balanced ? 'text-[#5AE6CF] font-semibold' : 'text-[#91A4BC]'}>
            {balanced ? 'CÂN BẰNG HOÀN HẢO!' : allPlaced ? 'Chưa cân bằng' : 'Cần đặt đủ 5 quả tạ'}
          </span>
          <span className="text-[#F4C152]">Đĩa Phải: {rightSum} kg</span>
        </div>

        <svg viewBox="0 0 360 110" className="w-full h-24">
          <polygon points="180,38 164,98 196,98" fill="#3B4D63" />
          <rect x="130" y="96" width="100" height="8" fill="#5A6E85" />
          <g transform={`rotate(${tiltDeg} 180 42)`}>
            <rect
              x="56"
              y="38"
              width="248"
              height="8"
              fill={balanced ? '#48B8A0' : '#D49C3D'}
            />
            <line x1="76" y1="46" x2="76" y2="74" stroke="#8FA4BE" strokeWidth="2" />
            <rect x="44" y="74" width="64" height="8" fill="#C79642" />
            <line x1="284" y1="46" x2="284" y2="74" stroke="#8FA4BE" strokeWidth="2" />
            <rect x="252" y="74" width="64" height="8" fill="#C79642" />
          </g>
          <circle cx="180" cy="42" r="7" fill="#F4C152" />
        </svg>
      </div>

      {/* Interactive Weight Controls */}
      <div className="space-y-2 mb-4">
        {weights.map((w) => {
          const pos = placement[w];
          return (
            <div
              key={w}
              className="flex items-center justify-between bg-[#162131] border border-[#28394F] px-3 py-2"
            >
              <span className="font-mono text-sm font-semibold text-[#F4C152] tabular-nums">
                Quả tạ {w} kg
              </span>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'left', label: 'Đĩa Trái' },
                    { id: 'tray', label: 'Bỏ ra' },
                    { id: 'right', label: 'Đĩa Phải' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => cycleWeight(w, opt.id)}
                    className={`px-3 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      pos === opt.id
                        ? 'bg-[#E5A93C] border-[#E5A93C] text-[#0D131C]'
                        : 'bg-[#0F1724] border-[#2C3E57] text-[#B8C7D9] hover:border-[#E5A93C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setPlacement(makeInitialPlacement());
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
            disabled={!balanced}
            onClick={() => {
              soundEngine.playSuccess();
              onSolved();
            }}
            className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
              balanced
                ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
                : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
            }`}
          >
            Mở khóa thủy lực
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 5. FLOOR 6: SHORTWAVE OSCILLOSCOPE TUNER ---------------- */
const WaveTunerPuzzle: React.FC<{
  targetWave: { freq: number; amp: number; phase: number };
  onClose: () => void;
  onSolved: () => void;
}> = ({ targetWave, onClose, onSolved }) => {
  const [freq, setFreq] = useState(2);
  const [amp, setAmp] = useState(1);
  const [phase, setPhase] = useState(0);

  const locked =
    freq === targetWave.freq && amp === targetWave.amp && phase === targetWave.phase;

  const buildPath = (f: number, a: number, ph: number) => {
    const pts: string[] = [];
    for (let x = 0; x <= 320; x += 4) {
      const t = (x / 320) * Math.PI * 2 * f + ph * 0.85;
      const y = 60 - Math.sin(t) * (a * 13);
      pts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const targetPath = useMemo(
    () => buildPath(targetWave.freq, targetWave.amp, targetWave.phase),
    [targetWave]
  );
  const playerPath = useMemo(() => buildPath(freq, amp, phase), [freq, amp, phase]);

  const matchPercent = Math.round(
    ((1 - Math.abs(freq - targetWave.freq) / 4) * 34 +
      (1 - Math.abs(amp - targetWave.amp) / 3) * 33 +
      (1 - Math.abs(phase - targetWave.phase) / 4) * 33)
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Máy Dò Sóng Ngắn 1987 · Tầng 6
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Chỉnh sóng xanh trùng khớp hoàn toàn với sóng vàng ghi âm đêm 14/09/1987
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

      {/* Live Oscilloscope SVG */}
      <div className="bg-[#081016] border border-[#2C4257] p-3 mb-4">
        <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
          <span className="text-[#E5A93C]">Sóng mục tiêu (Vàng nét đứt)</span>
          <span className={locked ? 'text-[#5AE6CF] font-semibold' : 'text-[#91A4BC]'}>
            Độ khớp: {locked ? 100 : Math.max(0, Math.min(99, matchPercent))}%
          </span>
        </div>
        <svg viewBox="0 0 320 120" className="w-full h-32 bg-[#060C11] border border-[#1B2C3B]">
          <line x1="0" y1="60" x2="320" y2="60" stroke="#1B2E3E" strokeWidth="1" />
          <path
            d={targetPath}
            fill="none"
            stroke="#E5A93C"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            opacity="0.85"
          />
          <path
            d={playerPath}
            fill="none"
            stroke={locked ? '#64F5DD' : '#48B8A0'}
            strokeWidth="3"
          />
        </svg>
      </div>

      {/* 3 Rotary Step Controls */}
      <div className="space-y-3 mb-4">
        {[
          { label: 'Tần số sóng (Hz)', val: freq, min: 1, max: 5, set: setFreq },
          { label: 'Biên độ tín hiệu', val: amp, min: 1, max: 4, set: setAmp },
          { label: 'Độ lệch pha', val: phase, min: 0, max: 4, set: setPhase },
        ].map((ctrl) => (
          <div
            key={ctrl.label}
            className="flex items-center justify-between bg-[#162131] border border-[#28394F] px-3.5 py-2.5"
          >
            <span className="text-xs sm:text-sm font-medium text-[#DCE6F2]">{ctrl.label}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDialClick();
                  ctrl.set(Math.max(ctrl.min, ctrl.val - 1));
                }}
                className="w-8 h-8 bg-[#0E1724] border border-[#344863] hover:border-[#E5A93C] text-sm font-bold text-[#F5EBD6] cursor-pointer"
              >
                -
              </button>
              <span className="w-8 text-center font-mono text-base font-bold text-[#F4C152] tabular-nums">
                {ctrl.val}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDialClick();
                  ctrl.set(Math.min(ctrl.max, ctrl.val + 1));
                }}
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
          disabled={!locked}
          onClick={() => {
            soundEngine.playWaveLock();
            onSolved();
          }}
          className={`px-5 py-2 text-sm font-semibold whitespace-nowrap ${
            locked
              ? 'bg-[#48B8A0] text-[#0A1318] hover:bg-[#5FD1B8] cursor-pointer'
              : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
          }`}
        >
          Giải mã cuộc gọi 1987
        </button>
      </div>
    </div>
  );
};

/* ---------------- 6. FLOOR 7: PRECISION 80/50/30 BEAKER MIXING ---------------- */
const BEAKER_CAPS: [number, number, number] = [80, 50, 30];

const ChemistryBeakerPuzzle: React.FC<{
  targetMl: number;
  onClose: () => void;
  onSolved: () => void;
}> = ({ targetMl, onClose, onSolved }) => {
  const [vols, setVols] = useState<[number, number, number]>([80, 0, 0]);
  const [selectedSrc, setSelectedSrc] = useState<number | null>(null);
  const solved = vols[0] === targetMl || vols[1] === targetMl || vols[2] === targetMl;

  const handleClickBeaker = (idx: number) => {
    if (selectedSrc === null) {
      if (vols[idx] === 0) {
        soundEngine.playError();
        return;
      }
      soundEngine.playDialClick();
      setSelectedSrc(idx);
      return;
    }

    if (selectedSrc === idx) {
      setSelectedSrc(null);
      return;
    }

    const available = vols[selectedSrc];
    const space = BEAKER_CAPS[idx] - vols[idx];
    const amount = Math.min(available, space);
    if (amount <= 0) {
      soundEngine.playError();
      setSelectedSrc(null);
      return;
    }

    soundEngine.playPour();
    setVols((prev) => {
      const next: [number, number, number] = [...prev];
      next[selectedSrc] -= amount;
      next[idx] += amount;
      return next;
    });
    setSelectedSrc(null);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Bàn Pha Chế Dung Dịch {targetMl} ml · Tầng 7
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Chọn bình nguồn rồi nhấp bình đích để rót qua lại cho đến khi có đúng {targetMl} ml dung dịch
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

      <div className="grid grid-cols-3 gap-4 my-5">
        {BEAKER_CAPS.map((cap, idx) => {
          const v = vols[idx];
          const pct = Math.round((v / cap) * 100);
          const isSrc = selectedSrc === idx;
          const isTargetHit = v === targetMl;
          return (
            <button
              key={cap}
              type="button"
              onClick={() => handleClickBeaker(idx)}
              className={`flex flex-col items-center p-3 border transition-colors cursor-pointer ${
                isTargetHit
                  ? 'bg-[#112A2A] border-[#5AE6CF]'
                  : isSrc
                  ? 'bg-[#222014] border-[#E5A93C]'
                  : 'bg-[#0E1622] border-[#2C3E57] hover:border-[#E5A93C]'
              }`}
            >
              <div className="text-xs font-mono text-[#91A4BC] mb-2">Bình {cap} ml</div>
              <div className="relative w-16 h-32 bg-[#080D14] border-2 border-[#4B617A] flex items-end overflow-hidden">
                <div
                  className={`w-full transition-all duration-300 ${
                    isTargetHit ? 'bg-[#5AE6CF]/85' : 'bg-[#3EA895]/80'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <div className="mt-2 font-mono text-lg font-bold text-[#F5EBD6] tabular-nums">
                {v} ml
              </div>
              <div className="text-[11px] text-[#91A4BC] mt-0.5">
                {isSrc ? 'Đang chọn rót...' : selectedSrc !== null ? 'Nhấp để rót vào' : 'Nhấp để chọn'}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setVols([80, 0, 0]);
            setSelectedSrc(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs text-[#91A4BC] hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đổ lại ban đầu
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
            Chiết dung dịch {targetMl} ml
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 7. FLOOR 8: 3x3 LIGHTS-OUT ELECTROMAGNETIC VAULT ---------------- */
const VaultLightsOutPuzzle: React.FC<{
  initialGrid: boolean[][];
  onClose: () => void;
  onSolved: () => void;
}> = ({ initialGrid, onClose, onSolved }) => {
  const [grid, setGrid] = useState<boolean[][]>(() =>
    initialGrid.map((row) => [...row])
  );

  const litCount = grid.flat().filter(Boolean).length;
  const solved = litCount === 9;

  const toggleCell = (cx: number, cy: number) => {
    soundEngine.playDialClick();
    setGrid((prev) =>
      prev.map((row, y) =>
        row.map((val, x) => {
          const manhattan = Math.abs(x - cx) + Math.abs(y - cy);
          return manhattan <= 1 ? !val : val;
        })
      )
    );
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Khóa Điện Từ Két Sắt 3×3 · Tầng 8
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Nhấn 1 ô sẽ đảo trạng thái ô đó cùng 4 ô kề cạnh. Thắp sáng cả 9/9 ô xanh!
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

      <div className="flex flex-col items-center my-5">
        <div className="text-xs font-mono text-[#E5A93C] mb-3 tabular-nums">
          Số chốt đã kích hoạt: {litCount} / 9
        </div>
        <div className="grid grid-cols-3 gap-2.5 bg-[#0A0F18] p-3 border border-[#2C3D55]">
          {grid.map((row, y) =>
            row.map((isOn, x) => (
              <button
                key={`${x}-${y}`}
                type="button"
                onClick={() => toggleCell(x, y)}
                aria-label={`Ô hàng ${y + 1} cột ${x + 1}`}
                className={`w-20 h-20 border-2 font-mono text-xs font-semibold transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  isOn
                    ? 'bg-[#143734] border-[#5AE6CF] text-[#C8FFF5]'
                    : 'bg-[#172130] border-[#334660] text-[#7D93AE] hover:border-[#E5A93C]'
                }`}
              >
                <span className="text-base">{isOn ? 'BẬT' : 'TẮT'}</span>
                <span className="text-[10px] opacity-70">
                  H{y + 1}·C{x + 1}
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setGrid(initialGrid.map((r) => [...r]));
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
            Mở Két Sắt
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 8. FLOOR 9: 3x3 SLIDING ASTRONOMICAL PLAQUE ---------------- */
const SOLVED_PLAQUE = [1, 2, 3, 4, 5, 6, 7, 8, 0];

const SlidingPlaquePuzzle: React.FC<{
  initialTiles: number[];
  onClose: () => void;
  onSolved: () => void;
}> = ({ initialTiles, onClose, onSolved }) => {
  const [tiles, setTiles] = useState<number[]>(() => [...initialTiles]);
  const solved = tiles.every((v, i) => v === SOLVED_PLAQUE[i]);

  const handleTileClick = (idx: number) => {
    const blankIdx = tiles.indexOf(0);
    const r1 = Math.floor(idx / 3);
    const c1 = idx % 3;
    const r2 = Math.floor(blankIdx / 3);
    const c2 = blankIdx % 3;

    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) {
      soundEngine.playError();
      return;
    }

    soundEngine.playDialClick();
    setTiles((prev) => {
      const next = [...prev];
      [next[idx], next[blankIdx]] = [next[blankIdx], next[idx]];
      return next;
    });
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Bia Đồng Thiên Văn 3×3 · Tầng 9
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Trượt các mảnh đồng vào ô trống để xếp đúng thứ tự từ 1 đến 8 (ô trống góc dưới phải)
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

      <div className="flex flex-col items-center my-5">
        <div className="grid grid-cols-3 gap-2 bg-[#0A0F18] p-3 border border-[#344863]">
          {tiles.map((val, idx) => {
            if (val === 0) {
              return (
                <div
                  key="blank"
                  className="w-20 h-20 bg-[#070B12] border border-dashed border-[#243449]"
                />
              );
            }
            const isCorrect = val === SOLVED_PLAQUE[idx];
            return (
              <button
                key={val}
                type="button"
                onClick={() => handleTileClick(idx)}
                className={`w-20 h-20 border-2 font-mono text-2xl font-bold transition-colors cursor-pointer tabular-nums ${
                  isCorrect
                    ? 'bg-[#143433] border-[#48B8A0] text-[#8EF7E6]'
                    : 'bg-[#1D2838] border-[#9B7538] text-[#F4C152] hover:border-[#F7D06B]'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-[#25354B]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playDialClick();
            setTiles([...initialTiles]);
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
            Mở Cửa Lên Tầng 10
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- FLOOR 20: GRAND FINAL 6-QUESTION DEDUCTION ---------------- */
const DeductionModal: React.FC<{
  randomConfig: RunRandomConfig;
  onClose: () => void;
  onSubmit: (allCorrect: boolean) => void;
}> = ({ randomConfig, onClose, onSubmit }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const questions = useMemo(() => getFinalDeductionQuestions(randomConfig), [randomConfig]);

  const allAnswered = questions.every((q) => Boolean(answers[q.id]));

  const handleTransmit = () => {
    const allCorrect = questions.every((q) => {
      const selected = q.options.find((o) => o.id === answers[q.id]);
      return Boolean(selected?.correct);
    });
    if (allCorrect) {
      soundEngine.playSuccess();
    } else {
      soundEngine.playError();
    }
    onSubmit(allCorrect);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between border-b border-[#C99D4A]/35 pb-4 mb-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[#F5EBD6]">
            Bức Điện Báo Sự Thật · Đỉnh Tháp Tầng 50
          </h3>
          <p className="text-xs text-[#91A4BC] mt-0.5">
            Tổng hợp 6 kết luận từ hành trình 50 tầng để gửi hồ sơ phá án về Cục Hàng hải
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="p-2 text-[#91A4BC] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-5">
        {questions.map((q) => (
          <div key={q.id} className="space-y-2">
            <p className="text-sm font-semibold text-[#E6EDF5]">{q.question}</p>
            <div className="space-y-1.5">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playDialClick();
                      setAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
                    }}
                    className={`w-full text-left px-3.5 py-2.5 text-sm border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#1F3145] border-[#E5A93C] text-[#FDE6B0]'
                        : 'bg-[#0F1724] border-[#25354B] text-[#B8C7D9] hover:border-[#496485]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 pt-5 mt-5 border-t border-[#25354B]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-[#B8C7D9] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          Xem lại manh mối
        </button>
        <button
          type="button"
          disabled={!allAnswered}
          onClick={handleTransmit}
          className={`px-5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            allAnswered
              ? 'gilded-btn-primary font-bold cursor-pointer'
              : 'bg-[#223042] text-[#6A7F99] cursor-not-allowed'
          }`}
        >
          Gửi điện báo phá án
        </button>
      </div>
    </div>
  );
};
