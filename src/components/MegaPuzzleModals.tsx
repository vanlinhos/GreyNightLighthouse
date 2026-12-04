import React, { useMemo, useState } from 'react';
import { Flag, RotateCcw, RotateCw, Undo2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { MEGA_FLOOR_BY_ID } from '../game/megaFloorsData';
import {
  applyClusterPivotCW,
  BinaryGatesData,
  ClusterRotateData,
  computeRuns,
  evaluateBinaryCircuit,
  evaluateMathEqRow,
  FlowColorId,
  FlowConnectData,
  getMegaPuzzleData,
  GridRC,
  isValidKnightMove,
  KnightTourData,
  LaserGridData,
  MathEqData,
  MemoryPairsData,
  MinesweeperData,
  NonogramData,
  SudokuMiniData,
  traceLaserGrid,
} from '../game/megaRandomizer';

interface MegaPuzzleModalRouterProps {
  chapterId: number;
  megaSeed: number;
  rollNonce: number;
  onClose: () => void;
  onSolved: () => void;
}

export const MegaPuzzleModalRouter: React.FC<MegaPuzzleModalRouterProps> = ({
  chapterId,
  megaSeed,
  rollNonce,
  onClose,
  onSolved,
}) => {
  const spec = MEGA_FLOOR_BY_ID[chapterId];
  const data = useMemo(
    () => getMegaPuzzleData(megaSeed, chapterId, rollNonce),
    [megaSeed, chapterId, rollNonce]
  );

  if (!spec) return null;
  const modalKey = `${chapterId}-${megaSeed}-${rollNonce}`;

  switch (data.kind) {
    case 'nonogram':
      return (
        <NonogramModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'sudoku_mini':
      return (
        <SudokuMiniModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'binary_gates':
      return (
        <BinaryGatesModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'knight_tour':
      return (
        <KnightTourModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'flow_connect':
      return (
        <FlowConnectModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'math_eq':
      return (
        <MathEqModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'minesweeper':
      return (
        <MinesweeperModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'laser_grid':
      return (
        <LaserGridModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'memory_pairs':
      return (
        <MemoryPairsModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
    case 'cluster_rotate':
      return (
        <ClusterRotateModal
          key={modalKey}
          title={spec.consoleLabel}
          data={data}
          onClose={onClose}
          onSolved={onSolved}
        />
      );
  }
};

/* ---------------- SHARED HEADER ---------------- */

const ModalHeader: React.FC<{ title: string; subtitle: string; onClose: () => void }> = ({
  title,
  subtitle,
  onClose,
}) => (
  <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[#C99D4A]/35 bg-[#0C1526]/90">
    <div>
      <h2 className="font-display text-base sm:text-lg font-bold text-[#FAF2E1]">{title}</h2>
      <p className="text-xs text-[#9FB3CC] mt-0.5">{subtitle}</p>
    </div>
    <button
      type="button"
      onClick={onClose}
      aria-label="Đóng"
      className="p-1 text-[#A7B9D1] hover:text-[#F6CC6B] cursor-pointer"
    >
      <X className="w-5 h-5" />
    </button>
  </div>
);

/* ==================== 1. NONOGRAM MODAL ==================== */

const NonogramModal: React.FC<{
  title: string;
  data: NonogramData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  // 0 = empty, 1 = filled, 2 = crossed X
  const [board, setBoard] = useState<number[][]>(() =>
    Array.from({ length: data.size }, () => Array.from({ length: data.size }, () => 0))
  );
  const [tool, setTool] = useState<'fill' | 'mark'>('fill');

  const checkSolved = (next: number[][]) => {
    const rowOk = next.every((row, r) => {
      const runs = computeRuns(row.map((v) => v === 1));
      return runs.join(',') === data.rowClues[r].join(',');
    });
    if (!rowOk) return false;
    for (let c = 0; c < data.size; c++) {
      const runs = computeRuns(next.map((row) => row[c] === 1));
      if (runs.join(',') !== data.colClues[c].join(',')) return false;
    }
    return true;
  };

  const handleCell = (r: number, c: number, forceMark = false) => {
    const useMark = forceMark || tool === 'mark';
    soundEngine.playDialClick();
    setBoard((prev) => {
      const next = prev.map((row) => [...row]);
      if (useMark) {
        next[r][c] = next[r][c] === 2 ? 0 : 2;
      } else {
        next[r][c] = next[r][c] === 1 ? 0 : 1;
      }
      if (checkSolved(next)) {
        soundEngine.playSuccess();
        window.setTimeout(onSolved, 260);
      }
      return next;
    });
  };

  const rowMatched = board.map(
    (row, r) => computeRuns(row.map((v) => v === 1)).join(',') === data.rowClues[r].join(',')
  );
  const colMatched = Array.from({ length: data.size }, (_, c) => {
    const runs = computeRuns(board.map((row) => row[c] === 1));
    return runs.join(',') === data.colClues[c].join(',');
  });

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle="Bật sáng các ô đá sao cho độ dài cụm ô liền nhau khớp đúng các con số đầu hàng & đầu cột."
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTool('fill')}
              className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tool === 'fill' ? 'gilded-btn-primary' : 'gilded-btn-dark'
              }`}
            >
              ■ Khắc sáng
            </button>
            <button
              type="button"
              onClick={() => setTool('mark')}
              className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tool === 'mark' ? 'gilded-btn-primary' : 'gilded-btn-dark'
              }`}
            >
              ✕ Đánh dấu trống
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSwitchClick();
              setBoard(Array.from({ length: data.size }, () => Array.from({ length: data.size }, () => 0)));
            }}
            className="gilded-btn-dark inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xóa bảng</span>
          </button>
        </div>

        <div className="flex justify-center">
          <div
            className="grid gap-1.5 items-center"
            style={{
              gridTemplateColumns: `auto repeat(${data.size}, minmax(42px, 52px))`,
            }}
          >
            <div />
            {data.colClues.map((clue, c) => (
              <div
                key={`col-${c}`}
                className={`flex flex-col items-center justify-end pb-1 font-mono text-xs font-bold leading-tight ${
                  colMatched[c] ? 'text-[#4AE8CA]' : 'text-[#F4C661]'
                }`}
              >
                {clue.map((n, idx) => (
                  <span key={idx}>{n}</span>
                ))}
              </div>
            ))}

            {board.map((row, r) => (
              <React.Fragment key={`row-${r}`}>
                <div
                  className={`pr-2.5 text-right font-mono text-xs font-bold whitespace-nowrap ${
                    rowMatched[r] ? 'text-[#4AE8CA]' : 'text-[#F4C661]'
                  }`}
                >
                  {data.rowClues[r].join(' ')}
                </div>
                {row.map((val, c) => (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCell(r, c, false)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      handleCell(r, c, true);
                    }}
                    className={`aspect-square rounded-[4px] border text-base font-bold transition-all cursor-pointer flex items-center justify-center ${
                      val === 1
                        ? 'bg-[#2BB8A4] border-[#7CF5E2] text-[#082220] shadow-[0_0_12px_rgba(74,232,202,0.45)]'
                        : val === 2
                        ? 'bg-[#121D32] border-[#33486B] text-[#7F95B5]'
                        : 'bg-[#101A2D] border-[#2C3F5E] hover:border-[#E5B350]'
                    }`}
                  >
                    {val === 2 ? '✕' : ''}
                  </button>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 2. MINI-SUDOKU MODAL (4x4 & 6x6) ==================== */

const SudokuMiniModal: React.FC<{
  title: string;
  data: SudokuMiniData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [board, setBoard] = useState<number[][]>(() => data.givens.map((row) => [...row]));
  const [selected, setSelected] = useState<GridRC | null>(null);

  const conflicts = useMemo(() => {
    const bad = new Set<string>();
    const N = data.size;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = board[r][c];
        if (!v) continue;
        // check row & col
        for (let i = 0; i < N; i++) {
          if (i !== c && board[r][i] === v) bad.add(`${r},${c}`);
          if (i !== r && board[i][c] === v) bad.add(`${r},${c}`);
        }
        // check box
        const br = Math.floor(r / data.boxH) * data.boxH;
        const bc = Math.floor(c / data.boxW) * data.boxW;
        for (let rr = br; rr < br + data.boxH; rr++) {
          for (let cc = bc; cc < bc + data.boxW; cc++) {
            if ((rr !== r || cc !== c) && board[rr][cc] === v) bad.add(`${r},${c}`);
          }
        }
      }
    }
    return bad;
  }, [board, data.boxH, data.boxW, data.size]);

  const placeNumber = (num: number) => {
    if (!selected) return;
    const { r, c } = selected;
    if (data.givens[r][c] !== 0) return;
    soundEngine.playDialClick();
    setBoard((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = num;
      // Verify solved (all filled & zero conflicts)
      const allFilled = next.every((row) => row.every((v) => v > 0));
      if (allFilled) {
        let ok = true;
        const N = data.size;
        for (let rr = 0; rr < N && ok; rr++) {
          const rowSet = new Set(next[rr]);
          if (rowSet.size !== N) ok = false;
        }
        for (let cc = 0; cc < N && ok; cc++) {
          const colSet = new Set(next.map((row) => row[cc]));
          if (colSet.size !== N) ok = false;
        }
        for (let br = 0; br < N && ok; br += data.boxH) {
          for (let bc = 0; bc < N && ok; bc += data.boxW) {
            const boxSet = new Set<number>();
            for (let rr = br; rr < br + data.boxH; rr++) {
              for (let cc = bc; cc < bc + data.boxW; cc++) boxSet.add(next[rr][cc]);
            }
            if (boxSet.size !== N) ok = false;
          }
        }
        if (ok) {
          soundEngine.playSuccess();
          window.setTimeout(onSolved, 260);
        }
      }
      return next;
    });
  };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle={`Điền số 1–${data.size} sao cho mỗi hàng, mỗi cột và mỗi khung ${data.boxH}×${data.boxW} không trùng số nào.`}
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex justify-center">
          <div
            className="grid border-2 border-[#C99D4A]/80 bg-[#0A1324] rounded-[4px] overflow-hidden"
            style={{
              gridTemplateColumns: `repeat(${data.size}, minmax(${data.size === 6 ? '40px' : '52px'}, ${
                data.size === 6 ? '48px' : '58px'
              }))`,
            }}
          >
            {board.map((row, r) =>
              row.map((val, c) => {
                const isGiven = data.givens[r][c] !== 0;
                const isSel = selected?.r === r && selected?.c === c;
                const isBad = conflicts.has(`${r},${c}`);
                const thickRight = (c + 1) % data.boxW === 0 && c !== data.size - 1;
                const thickBottom = (r + 1) % data.boxH === 0 && r !== data.size - 1;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => {
                      soundEngine.playDialClick();
                      setSelected({ r, c });
                    }}
                    className={`aspect-square flex items-center justify-center font-mono text-lg font-bold transition-colors cursor-pointer border-r border-b ${
                      thickRight ? 'border-r-2 border-r-[#C99D4A]/80' : 'border-r-[#273855]'
                    } ${
                      thickBottom ? 'border-b-2 border-b-[#C99D4A]/80' : 'border-b-[#273855]'
                    } ${
                      isBad
                        ? 'bg-[#461C22] text-[#FF8C85]'
                        : isSel
                        ? 'bg-[#263B5E] text-[#FAF2E1] ring-2 ring-inset ring-[#F4C661]'
                        : isGiven
                        ? 'bg-[#17233A] text-[#F4C661]'
                        : 'bg-[#0F182B] text-[#7BEAD6] hover:bg-[#1A2945]'
                    }`}
                  >
                    {val > 0 ? val : ''}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: data.size }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => placeNumber(n)}
              className="gilded-btn-dark w-10 h-10 font-mono text-base font-bold text-[#FAF2E1] cursor-pointer"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => placeNumber(0)}
            className="gilded-btn-dark px-3 h-10 text-xs font-semibold text-[#C6D4E8] cursor-pointer"
          >
            Xóa ô
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSwitchClick();
              setBoard(data.givens.map((row) => [...row]));
            }}
            className="gilded-btn-dark px-3 h-10 text-xs font-semibold text-[#F4C661] cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm lại</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== 3. BINARY LOGIC GATES MODAL ==================== */

const BinaryGatesModal: React.FC<{
  title: string;
  data: BinaryGatesData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [switches, setSwitches] = useState<number[]>(() =>
    Array.from({ length: data.switchCount }, () => 0)
  );

  const { layer1Out, finalOut } = useMemo(
    () => evaluateBinaryCircuit(data, switches),
    [data, switches]
  );

  const toggleSwitch = (idx: number) => {
    soundEngine.playSwitchClick();
    setSwitches((prev) => {
      const next = [...prev];
      next[idx] = next[idx] ? 0 : 1;
      const evalRes = evaluateBinaryCircuit(data, next);
      if (evalRes.finalOut.every((v, i) => v === data.targetOutputs[i])) {
        soundEngine.playSuccess();
        window.setTimeout(onSolved, 280);
      }
      return next;
    });
  };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle="Gạt các công tắc 0 / 1 bên trái sao cho tất cả đèn Ngõ Ra bên phải khớp đúng mã đích."
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="gilded-callout px-3 py-2 text-[11px] text-[#DCE6F5] flex flex-wrap gap-x-4 gap-y-1">
          <span><strong className="text-[#F4C661]">AND</strong>: cả 2 = 1</span>
          <span><strong className="text-[#F4C661]">OR</strong>: ít nhất 1 = 1</span>
          <span><strong className="text-[#F4C661]">XOR</strong>: 2 nhánh khác nhau</span>
          <span><strong className="text-[#F4C661]">NAND</strong>: tắt chỉ khi cả 2 = 1</span>
          <span><strong className="text-[#4AE8CA]">¬</strong>: đảo tín hiệu</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          {/* Input Switches */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9FB3CC]">
              Công tắc đầu vào
            </div>
            {switches.map((val, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => toggleSwitch(idx)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[5px] border font-mono text-xs font-bold cursor-pointer transition-all ${
                  val
                    ? 'bg-[#14363C] border-[#4AE8CA] text-[#83F7E2] shadow-[0_0_10px_rgba(74,232,202,0.28)]'
                    : 'bg-[#101B2E] border-[#2C4061] text-[#9EB2CC]'
                }`}
              >
                <span>C{idx + 1}</span>
                <span className="px-2 py-0.5 rounded bg-[#0A1120] border border-current">
                  {val ? 'BẬT · 1' : 'TẮT · 0'}
                </span>
              </button>
            ))}
          </div>

          {/* Logic Gate Layers */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9FB3CC]">
              {data.layer2 ? 'Mạch cổng 2 tầng' : 'Cổng Logic'}
            </div>
            {data.layer1.map((g, idx) => {
              const out = layer1Out[idx];
              return (
                <div
                  key={g.id}
                  className={`px-3 py-2 rounded-[5px] border text-xs font-mono ${
                    out
                      ? 'bg-[#122D36] border-[#4AE8CA]/75 text-[#B5FFF0]'
                      : 'bg-[#0F192B] border-[#2A3D5C] text-[#9AB0CC]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#F4C661]">{g.id}: {g.op}</span>
                    <span>→ {out}</span>
                  </div>
                  <div className="text-[10px] opacity-85 mt-0.5">
                    ({g.invertA ? '¬' : ''}C{g.inA + 1}, {g.invertB ? '¬' : ''}C{g.inB + 1})
                  </div>
                </div>
              );
            })}
            {data.layer2 && (
              <div className="pt-1 border-t border-[#C99D4A]/25 space-y-1.5">
                {data.layer2.map((g, idx) => {
                  const out = finalOut[idx];
                  return (
                    <div
                      key={g.id}
                      className={`px-3 py-1.5 rounded-[5px] border text-[11px] font-mono ${
                        out
                          ? 'bg-[#17363E] border-[#4AE8CA] text-[#B5FFF0]'
                          : 'bg-[#0D1626] border-[#2A3D5C] text-[#9AB0CC]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#F4C661]">{g.id}: {g.op}</span>
                        <span>(G{g.inA + 1}, G{g.inB + 1}) → {out}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Target Output Lamps */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9FB3CC]">
              Đèn ngõ ra (Hiện / Đích)
            </div>
            {data.targetOutputs.map((target, idx) => {
              const cur = finalOut[idx];
              const match = cur === target;
              return (
                <div
                  key={idx}
                  className={`px-3 py-2.5 rounded-[5px] border font-mono text-xs flex items-center justify-between ${
                    match
                      ? 'bg-[#102E2C] border-[#4AE8CA] text-[#83F7E2]'
                      : 'bg-[#2B171D] border-[#C95C5C]/70 text-[#FFB7B2]'
                  }`}
                >
                  <span>Đèn #{idx + 1}</span>
                  <span className="font-bold">
                    {cur} / Đích {target} {match ? '✓' : '✕'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 4. KNIGHT TOUR MODAL ==================== */

const KnightTourModal: React.FC<{
  title: string;
  data: KnightTourData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [history, setHistory] = useState<GridRC[]>([data.start]);
  const [collected, setCollected] = useState<string[]>([]);

  const cur = history[history.length - 1];
  const movesUsed = history.length - 1;
  const movesLeft = data.maxMoves - movesUsed;

  const rockSet = useMemo(() => new Set(data.rocks.map((p) => `${p.r},${p.c}`)), [data.rocks]);
  const starSet = useMemo(() => new Set(data.stars.map((p) => `${p.r},${p.c}`)), [data.stars]);

  const handleJump = (r: number, c: number) => {
    const key = `${r},${c}`;
    if (rockSet.has(key)) return;
    if (!isValidKnightMove(cur, { r, c })) return;
    if (movesLeft <= 0) {
      soundEngine.playError();
      return;
    }

    const nextHist = [...history, { r, c }];
    const nextCol =
      starSet.has(key) && !collected.includes(key) ? [...collected, key] : collected;

    if (starSet.has(key) && !collected.includes(key)) {
      soundEngine.playBellNote(nextCol.length % 5);
    } else {
      soundEngine.playStep();
    }

    setHistory(nextHist);
    setCollected(nextCol);

    if (nextCol.length === data.stars.length) {
      soundEngine.playSuccess();
      window.setTimeout(onSolved, 280);
    }
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    soundEngine.playDialClick();
    const nextHist = history.slice(0, -1);
    const nextVisitedKeys = new Set(nextHist.map((p) => `${p.r},${p.c}`));
    setHistory(nextHist);
    setCollected(data.stars.map((s) => `${s.r},${s.c}`).filter((k) => nextVisitedKeys.has(k)));
  };

  const handleReset = () => {
    soundEngine.playSwitchClick();
    setHistory([data.start]);
    setCollected([]);
  };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle="Nhảy hình chữ L (2 ô + 1 ô) thu sạch toàn bộ Phao Sao Vàng (★) trước khi hết bước."
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 font-mono">
            <span className="text-[#F4C661] font-bold">
              ★ Phao: {collected.length}/{data.stars.length}
            </span>
            <span className={movesLeft <= 2 ? 'text-[#FF958D] font-bold' : 'text-[#7BEAD6]'}>
              Bước còn lại: {movesLeft}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length <= 1}
              className="gilded-btn-dark inline-flex items-center gap-1 px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Lùi 1 bước</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="gilded-btn-dark inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Làm lại</span>
            </button>
          </div>
        </div>

        <div className="flex justify-center">
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${data.size}, minmax(50px, 60px))`,
            }}
          >
            {Array.from({ length: data.size }).map((_, r) =>
              Array.from({ length: data.size }).map((__, c) => {
                const key = `${r},${c}`;
                const isKnight = cur.r === r && cur.c === c;
                const isRock = rockSet.has(key);
                const isStar = starSet.has(key) && !collected.includes(key);
                const canJump = !isRock && movesLeft > 0 && isValidKnightMove(cur, { r, c });
                const darkSquare = (r + c) % 2 === 1;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleJump(r, c)}
                    className={`aspect-square rounded-[5px] border flex items-center justify-center text-xl font-bold transition-all ${
                      isKnight
                        ? 'bg-[#264762] border-[#4AE8CA] text-[#FAF2E1] shadow-[0_0_12px_rgba(74,232,202,0.5)]'
                        : isRock
                        ? 'bg-[#1D1C26] border-[#3F3A4D] text-[#7D768E] cursor-not-allowed'
                        : canJump
                        ? 'bg-[#2A291D] border-[#F4C661] text-[#FCE49E] cursor-pointer hover:bg-[#3A3520] shadow-[0_0_8px_rgba(244,198,97,0.35)]'
                        : darkSquare
                        ? 'bg-[#0E182B] border-[#253654] text-[#F4C661]'
                        : 'bg-[#14223B] border-[#2B3F61] text-[#F4C661]'
                    }`}
                  >
                    {isKnight ? '♞' : isRock ? '▲' : isStar ? '★' : canJump ? '·' : ''}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 5. FLOW CONNECT (NON-CROSSING CABLES) ==================== */

const FLOW_STYLES: Record<FlowColorId, { bg: string; border: string; text: string; name: string }> = {
  gold: { bg: 'bg-[#D99F2B]', border: 'border-[#FDE08B]', text: 'text-[#1B1304]', name: 'Vàng' },
  cyan: { bg: 'bg-[#25B8C4]', border: 'border-[#9CF9FF]', text: 'text-[#052024]', name: 'Ngọc Lam' },
  coral: { bg: 'bg-[#D95B5B]', border: 'border-[#FFA8A8]', text: 'text-[#240606]', name: 'San Hô' },
  emerald: { bg: 'bg-[#2FA86E]', border: 'border-[#93F7C2]', text: 'text-[#062214]', name: 'Lục Bảo' },
};

const FlowConnectModal: React.FC<{
  title: string;
  data: FlowConnectData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [activeColor, setActiveColor] = useState<FlowColorId>(data.pairs[0].color);
  const [paths, setPaths] = useState<Record<FlowColorId, GridRC[]>>(() => {
    const init = {} as Record<FlowColorId, GridRC[]>;
    data.pairs.forEach((p) => {
      init[p.color] = [p.a];
    });
    return init;
  });

  const endpointAt = (r: number, c: number): { color: FlowColorId; isStart: boolean } | null => {
    for (const p of data.pairs) {
      if (p.a.r === r && p.a.c === c) return { color: p.color, isStart: true };
      if (p.b.r === r && p.b.c === c) return { color: p.color, isStart: false };
    }
    return null;
  };

  const isPairComplete = (color: FlowColorId, map = paths) => {
    const pair = data.pairs.find((p) => p.color === color);
    const path = map[color] ?? [];
    if (!pair || path.length < 2) return false;
    const first = path[0];
    const last = path[path.length - 1];
    return (
      (first.r === pair.a.r && first.c === pair.a.c && last.r === pair.b.r && last.c === pair.b.c) ||
      (first.r === pair.b.r && first.c === pair.b.c && last.r === pair.a.r && last.c === pair.a.c)
    );
  };

  const handleCellClick = (r: number, c: number) => {
    const ep = endpointAt(r, c);
    // Clicking another color's endpoint switches active color and starts from that endpoint
    if (ep && ep.color !== activeColor) {
      soundEngine.playDialClick();
      setActiveColor(ep.color);
      if (!isPairComplete(ep.color)) {
        setPaths((prev) => ({ ...prev, [ep.color]: [{ r, c }] }));
      }
      return;
    }

    const curPath = paths[activeColor] ?? [];
    // Clicking already visited cell of activeColor trims back to it
    const existingIdx = curPath.findIndex((pt) => pt.r === r && pt.c === c);
    if (existingIdx !== -1) {
      soundEngine.playDialClick();
      setPaths((prev) => ({ ...prev, [activeColor]: curPath.slice(0, existingIdx + 1) }));
      return;
    }

    // Check adjacency to tail of activeColor
    const tail = curPath[curPath.length - 1];
    if (!tail || Math.abs(tail.r - r) + Math.abs(tail.c - c) !== 1) {
      // If clicked own opposite endpoint to start fresh from there
      if (ep && ep.color === activeColor) {
        soundEngine.playDialClick();
        setPaths((prev) => ({ ...prev, [activeColor]: [{ r, c }] }));
      }
      return;
    }

    // Cannot step onto another color's cell
    for (const pair of data.pairs) {
      if (pair.color === activeColor) continue;
      if ((paths[pair.color] ?? []).some((pt) => pt.r === r && pt.c === c)) {
        soundEngine.playError();
        return;
      }
    }

    soundEngine.playDialClick();
    setPaths((prev) => {
      const next: Record<FlowColorId, GridRC[]> = {
        ...prev,
        [activeColor]: [...curPath, { r, c }],
      };
      if (isPairComplete(activeColor, next)) {
        soundEngine.playLanternLight(2);
      }
      if (data.pairs.every((p) => isPairComplete(p.color, next))) {
        soundEngine.playSuccess();
        window.setTimeout(onSolved, 280);
      }
      return next;
    });
  };

  const completedCount = data.pairs.filter((p) => isPairComplete(p.color)).length;

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle="Chọn màu cáp bên dưới rồi nhấn lần lượt từng ô kề nhau nối 2 đầu cực cùng màu (không cắt chéo)."
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {data.pairs.map((p) => {
              const st = FLOW_STYLES[p.color];
              const done = isPairComplete(p.color);
              return (
                <button
                  key={p.color}
                  type="button"
                  onClick={() => {
                    soundEngine.playDialClick();
                    setActiveColor(p.color);
                  }}
                  className={`px-2.5 py-1 rounded-[4px] border text-xs font-bold cursor-pointer transition-all ${
                    activeColor === p.color
                      ? `${st.bg} ${st.border} ${st.text} ring-2 ring-white/50`
                      : 'bg-[#101B2E] border-[#2C4061] text-[#D7E2F2]'
                  }`}
                >
                  {st.name} {done ? '✓' : ''}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-[#4AE8CA]">{completedCount}/{data.pairs.length} tuyến</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playSwitchClick();
                const reset = {} as Record<FlowColorId, GridRC[]>;
                data.pairs.forEach((p) => (reset[p.color] = [p.a]));
                setPaths(reset);
              }}
              className="gilded-btn-dark px-2 py-1 text-xs cursor-pointer inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Nối lại</span>
            </button>
          </div>
        </div>

        <div className="flex justify-center">
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${data.size}, minmax(48px, 58px))` }}
          >
            {Array.from({ length: data.size }).map((_, r) =>
              Array.from({ length: data.size }).map((__, c) => {
                const ep = endpointAt(r, c);
                let owner: FlowColorId | null = null;
                let isTail = false;
                for (const p of data.pairs) {
                  const arr = paths[p.color] ?? [];
                  const idx = arr.findIndex((pt) => pt.r === r && pt.c === c);
                  if (idx !== -1) {
                    owner = p.color;
                    if (p.color === activeColor && idx === arr.length - 1) isTail = true;
                  }
                }
                const st = owner ? FLOW_STYLES[owner] : ep ? FLOW_STYLES[ep.color] : null;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    className={`aspect-square rounded-[6px] border flex items-center justify-center font-bold transition-all cursor-pointer ${
                      owner && st
                        ? `${st.bg} ${st.border} ${st.text} ${isTail ? 'ring-2 ring-white' : ''}`
                        : ep && st
                        ? `bg-[#121E33] ${st.border} text-[#FAF2E1]`
                        : 'bg-[#0E182B] border-[#263856] hover:border-[#C99D4A]'
                    }`}
                  >
                    {ep ? (
                      <span
                        className={`w-6 h-6 rounded-full border-2 border-white/80 flex items-center justify-center text-[11px] font-black ${
                          FLOW_STYLES[ep.color].bg
                        } ${FLOW_STYLES[ep.color].text}`}
                      >
                        ●
                      </span>
                    ) : owner ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-white/80" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 6. MATH EQUATION LOCK MODAL ==================== */

const MathEqModal: React.FC<{
  title: string;
  data: MathEqData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [placed, setPlaced] = useState<Array<number | null>>(() =>
    Array.from({ length: data.slotCount }, () => null)
  );
  const [usedTileIdx, setUsedTileIdx] = useState<Array<number | null>>(() =>
    Array.from({ length: data.slotCount }, () => null)
  );

  const checkSolved = (nextPlaced: Array<number | null>) => {
    const allOk = data.equations.every((eq) => evaluateMathEqRow(eq, nextPlaced) === eq.target);
    if (allOk) {
      soundEngine.playSuccess();
      window.setTimeout(onSolved, 280);
    }
  };

  const handlePickTile = (tileIdx: number) => {
    if (usedTileIdx.includes(tileIdx)) return;
    const emptySlot = placed.findIndex((v) => v === null);
    if (emptySlot === -1) return;
    soundEngine.playDialClick();
    const nextPlaced = [...placed];
    const nextUsed = [...usedTileIdx];
    nextPlaced[emptySlot] = data.tiles[tileIdx];
    nextUsed[emptySlot] = tileIdx;
    setPlaced(nextPlaced);
    setUsedTileIdx(nextUsed);
    checkSolved(nextPlaced);
  };

  const handleClearSlot = (slotIdx: number) => {
    if (placed[slotIdx] === null) return;
    soundEngine.playDialClick();
    const nextPlaced = [...placed];
    const nextUsed = [...usedTileIdx];
    nextPlaced[slotIdx] = null;
    nextUsed[slotIdx] = null;
    setPlaced(nextPlaced);
    setUsedTileIdx(nextUsed);
  };

  const renderSlot = (slotIdx: number) => (
    <button
      key={slotIdx}
      type="button"
      onClick={() => handleClearSlot(slotIdx)}
      className={`w-11 h-11 rounded-[6px] border-2 font-mono text-lg font-bold transition-all cursor-pointer ${
        placed[slotIdx] !== null
          ? 'bg-[#2A2418] border-[#F4C661] text-[#FCE7B3]'
          : 'bg-[#0D1729] border-dashed border-[#4B6184] text-[#5B7296]'
      }`}
    >
      {placed[slotIdx] ?? '?'}
    </button>
  );

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle="Nhấn các thẻ số đồng bên dưới để điền vào ô trống sao cho tất cả phương trình đều đúng."
        onClose={onClose}
      />
      <div className="p-5 space-y-5">
        <div className="space-y-3">
          {data.equations.map((eq, idx) => {
            const val = evaluateMathEqRow(eq, placed);
            const ok = val === eq.target;
            return (
              <div
                key={idx}
                className={`p-3.5 rounded-[6px] border flex flex-wrap items-center justify-center gap-2 font-mono text-lg font-bold ${
                  ok
                    ? 'bg-[#102B2B] border-[#4AE8CA] text-[#83F7E2]'
                    : 'bg-[#0F192B] border-[#2D4162] text-[#E9F0FA]'
                }`}
              >
                {eq.template === 'mul_add' && (
                  <>
                    {renderSlot(eq.slotIndices[0])}
                    <span className="text-[#F4C661]">×</span>
                    {renderSlot(eq.slotIndices[1])}
                    <span className="text-[#F4C661]">+</span>
                    {renderSlot(eq.slotIndices[2])}
                  </>
                )}
                {eq.template === 'add' && (
                  <>
                    {renderSlot(eq.slotIndices[0])}
                    <span className="text-[#F4C661]">+</span>
                    {renderSlot(eq.slotIndices[1])}
                  </>
                )}
                {eq.template === 'bracket_add_mul' && (
                  <>
                    <span className="text-[#9FB3CC]">(</span>
                    {renderSlot(eq.slotIndices[0])}
                    <span className="text-[#F4C661]">+</span>
                    {renderSlot(eq.slotIndices[1])}
                    <span className="text-[#9FB3CC]">)</span>
                    <span className="text-[#F4C661]">×</span>
                    {renderSlot(eq.slotIndices[2])}
                  </>
                )}
                {eq.template === 'bracket_sub_mul' && (
                  <>
                    <span className="text-[#9FB3CC]">(</span>
                    {renderSlot(eq.slotIndices[0])}
                    <span className="text-[#F4C661]">−</span>
                    {renderSlot(eq.slotIndices[1])}
                    <span className="text-[#9FB3CC]">)</span>
                    <span className="text-[#F4C661]">×</span>
                    {renderSlot(eq.slotIndices[2])}
                  </>
                )}
                <span className="text-[#9FB3CC]">=</span>
                <span className="px-2.5 py-1 rounded bg-[#0A1120] border border-[#C99D4A]/60 text-[#F4C661]">
                  {eq.target}
                </span>
                {val !== null && !ok && (
                  <span className="text-xs text-[#FF8F87] ml-1">(Đang = {val})</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#9FB3CC]">
            <span>Khay thẻ số đồng (nhấn để đặt · nhấn ô trên để gỡ):</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playSwitchClick();
                setPlaced(Array.from({ length: data.slotCount }, () => null));
                setUsedTileIdx(Array.from({ length: data.slotCount }, () => null));
              }}
              className="gilded-btn-dark px-2.5 py-1 text-xs cursor-pointer inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Gỡ tất cả</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {data.tiles.map((num, idx) => {
              const isUsed = usedTileIdx.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isUsed}
                  onClick={() => handlePickTile(idx)}
                  className={`w-12 h-12 rounded-[6px] font-mono text-lg font-bold transition-all ${
                    isUsed
                      ? 'bg-[#0C1423] border border-[#22314A] text-[#465A78] cursor-default'
                      : 'gilded-btn-primary cursor-pointer'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 7. MINESWEEPER SONAR MODAL ==================== */

function countAdjacentMines(mines: boolean[][], r: number, c: number): number {
  const N = mines.length;
  let cnt = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N && mines[nr][nc]) cnt++;
    }
  }
  return cnt;
}

function floodReveal(mines: boolean[][], prevRev: boolean[][], sr: number, sc: number): boolean[][] {
  const N = mines.length;
  const rev = prevRev.map((row) => [...row]);
  const stack: GridRC[] = [{ r: sr, c: sc }];
  while (stack.length > 0) {
    const { r, c } = stack.pop()!;
    if (r < 0 || r >= N || c < 0 || c >= N || rev[r][c] || mines[r][c]) continue;
    rev[r][c] = true;
    if (countAdjacentMines(mines, r, c) === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr !== 0 || dc !== 0) stack.push({ r: r + dr, c: c + dc });
        }
      }
    }
  }
  return rev;
}

const MinesweeperModal: React.FC<{
  title: string;
  data: MinesweeperData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const createInitialRev = () => {
    const empty = Array.from({ length: data.size }, () => Array.from({ length: data.size }, () => false));
    return floodReveal(data.mines, empty, data.startSafe.r, data.startSafe.c);
  };

  const [revealed, setRevealed] = useState<boolean[][]>(createInitialRev);
  const [flagged, setFlagged] = useState<boolean[][]>(() =>
    Array.from({ length: data.size }, () => Array.from({ length: data.size }, () => false))
  );
  const [flagMode, setFlagMode] = useState(false);
  const [hitMine, setHitMine] = useState<GridRC | null>(null);

  const safeTotal = data.size * data.size - data.mineCount;
  const safeRevealed = revealed.flat().filter(Boolean).length;
  const flagCount = flagged.flat().filter(Boolean).length;

  const toggleFlag = (r: number, c: number) => {
    if (revealed[r][c] || hitMine) return;
    soundEngine.playDialClick();
    setFlagged((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = !next[r][c];
      return next;
    });
  };

  const openCell = (r: number, c: number) => {
    if (hitMine || revealed[r][c]) return;
    if (flagMode) {
      toggleFlag(r, c);
      return;
    }
    if (flagged[r][c]) return;

    if (data.mines[r][c]) {
      soundEngine.playError();
      setHitMine({ r, c });
      return;
    }

    soundEngine.playStep();
    const nextRev = floodReveal(data.mines, revealed, r, c);
    setRevealed(nextRev);
    const openedNow = nextRev.flat().filter(Boolean).length;
    if (openedNow >= safeTotal) {
      soundEngine.playSuccess();
      window.setTimeout(onSolved, 280);
    }
  };

  const resetBoard = () => {
    soundEngine.playSwitchClick();
    setHitMine(null);
    setRevealed(createInitialRev());
    setFlagged(Array.from({ length: data.size }, () => Array.from({ length: data.size }, () => false)));
  };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle={`Mở hết ${safeTotal} ô biển an toàn mà không chạm vào ${data.mineCount} quả thủy lôi ẩn.`}
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFlagMode(false)}
              className={`px-3 py-1.5 font-semibold cursor-pointer ${
                !flagMode ? 'gilded-btn-primary' : 'gilded-btn-dark'
              }`}
            >
              Mở ô biển
            </button>
            <button
              type="button"
              onClick={() => setFlagMode(true)}
              className={`px-3 py-1.5 font-semibold cursor-pointer inline-flex items-center gap-1 ${
                flagMode ? 'gilded-btn-primary' : 'gilded-btn-dark'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Cắm cờ ({flagCount}/{data.mineCount})</span>
            </button>
          </div>
          <div className="flex items-center gap-2 font-mono">
            <span className="text-[#4AE8CA]">An toàn: {safeRevealed}/{safeTotal}</span>
            <button
              type="button"
              onClick={resetBoard}
              className="gilded-btn-dark px-2.5 py-1.5 cursor-pointer inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Quét lại</span>
            </button>
          </div>
        </div>

        {hitMine && (
          <div className="px-3 py-2 rounded-[5px] bg-[#3A161C] border border-[#E06868] text-xs text-[#FFD2CE] flex items-center justify-between">
            <span>Chạm phải thủy lôi tại H{hitMine.r + 1}·C{hitMine.c + 1}! Nhấn Quét lại để thử tiếp.</span>
            <button
              type="button"
              onClick={resetBoard}
              className="gilded-btn-primary px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        )}

        <div className="flex justify-center">
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${data.size}, minmax(${data.size === 6 ? '40px' : '48px'}, ${
                data.size === 6 ? '46px' : '54px'
              }))`,
            }}
          >
            {Array.from({ length: data.size }).map((_, r) =>
              Array.from({ length: data.size }).map((__, c) => {
                const isRev = revealed[r][c];
                const isFlag = flagged[r][c];
                const isBoom = hitMine?.r === r && hitMine?.c === c;
                const adj = countAdjacentMines(data.mines, r, c);
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => openCell(r, c)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleFlag(r, c);
                    }}
                    className={`aspect-square rounded-[5px] border font-mono text-sm font-bold flex items-center justify-center transition-all cursor-pointer ${
                      isBoom
                        ? 'bg-[#A62B2B] border-[#FF9999] text-white'
                        : isRev
                        ? 'bg-[#0C1526] border-[#263854] text-[#4AE8CA]'
                        : isFlag
                        ? 'bg-[#2C2118] border-[#F4C661] text-[#F4C661]'
                        : 'bg-[#172742] border-[#334C73] hover:border-[#E5B350]'
                    }`}
                  >
                    {isBoom ? '✸' : isRev ? (adj > 0 ? adj : '') : isFlag ? '⚑' : ''}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 8. LASER GRID (2D OPTICS + SPLITTER) ==================== */

const LaserGridModal: React.FC<{
  title: string;
  data: LaserGridData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [angles, setAngles] = useState<Array<'/' | '\\'>>(() =>
    data.mirrors.map((m) => m.initial)
  );

  const { segments, hitTargets } = useMemo(
    () => traceLaserGrid(data, angles),
    [data, angles]
  );

  const toggleMirror = (mIdx: number) => {
    soundEngine.playGyroRotate();
    setAngles((prev) => {
      const next = [...prev];
      next[mIdx] = next[mIdx] === '/' ? '\\' : '/';
      const res = traceLaserGrid(data, next);
      if (res.hitTargets.every(Boolean)) {
        soundEngine.playSuccess();
        window.setTimeout(onSolved, 280);
      }
      return next;
    });
  };

  const dirArrow: Record<string, string> = { R: '→', L: '←', U: '↑', D: '↓' };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle={
          data.splitter
            ? 'Xoay các tấm gương dẫn tia đi qua Lăng Kính Tách Tia (✦) chiếu trúng ĐỒNG THỜI cả 2 lõi pha lê!'
            : 'Nhấn vào từng tấm gương bạc (/ ↔ \\) để phản xạ tia sáng né cột đá chạm đúng lõi pha lê đích.'
        }
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[#4AE8CA]">
            Lõi đích chiếu sáng: {hitTargets.filter(Boolean).length}/{data.targets.length}
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSwitchClick();
              setAngles(data.mirrors.map((m) => m.initial));
            }}
            className="gilded-btn-dark px-2.5 py-1 cursor-pointer inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại gương</span>
          </button>
        </div>

        <div className="flex justify-center">
          <div className="relative w-[290px] h-[290px] sm:w-[320px] sm:h-[320px]">
            {/* Grid cells */}
            <div className="grid grid-cols-5 grid-rows-5 gap-1.5 w-full h-full">
              {Array.from({ length: 5 }).map((_, r) =>
                Array.from({ length: 5 }).map((__, c) => {
                  const isEmitter = data.emitter.r === r && data.emitter.c === c;
                  const tIdx = data.targets.findIndex((t) => t.r === r && t.c === c);
                  const isRock = data.rocks.some((rk) => rk.r === r && rk.c === c);
                  const isSplitter = data.splitter?.r === r && data.splitter?.c === c;
                  const mIdx = data.mirrors.findIndex((m) => m.r === r && m.c === c);
                  const angle = mIdx !== -1 ? angles[mIdx] : null;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={mIdx === -1}
                      onClick={() => mIdx !== -1 && toggleMirror(mIdx)}
                      className={`relative rounded-[5px] border flex items-center justify-center font-mono font-bold transition-all ${
                        isEmitter
                          ? 'bg-[#362814] border-[#F4C661] text-[#FCE49E] text-xl'
                          : tIdx !== -1
                          ? hitTargets[tIdx]
                            ? 'bg-[#123D3B] border-[#4AE8CA] text-[#A2FFF0] text-xl shadow-[0_0_14px_rgba(74,232,202,0.7)]'
                            : 'bg-[#1B1D36] border-[#7E89C9] text-[#A5B2F2] text-xl'
                          : isSplitter
                          ? 'bg-[#281E3E] border-[#C496FF] text-[#E6CEFF] text-xl'
                          : isRock
                          ? 'bg-[#1E222E] border-[#3F485E] text-[#6B768F] text-base'
                          : mIdx !== -1
                          ? 'bg-[#162740] border-[#E8B854] text-[#FAF2E1] text-2xl cursor-pointer hover:bg-[#22395C]'
                          : 'bg-[#0C1526] border-[#1E2E4A]'
                      }`}
                    >
                      {isEmitter
                        ? dirArrow[data.emitter.dir]
                        : tIdx !== -1
                        ? '◈'
                        : isSplitter
                        ? '✦'
                        : isRock
                        ? '■'
                        : angle ?? ''}
                    </button>
                  );
                })
              )}
            </div>

            {/* Live Laser SVG Overlay */}
            <svg
              viewBox="0 0 500 500"
              className="pointer-events-none absolute inset-0 w-full h-full"
            >
              {segments.map((seg, idx) => (
                <g key={idx}>
                  <line
                    x1={seg.c1 * 100 + 50}
                    y1={seg.r1 * 100 + 50}
                    x2={seg.c2 * 100 + 50}
                    y2={seg.r2 * 100 + 50}
                    stroke="#4AE8CA"
                    strokeWidth="12"
                    strokeOpacity="0.28"
                    strokeLinecap="round"
                  />
                  <line
                    x1={seg.c1 * 100 + 50}
                    y1={seg.r1 * 100 + 50}
                    x2={seg.c2 * 100 + 50}
                    y2={seg.r2 * 100 + 50}
                    stroke="#9BFFF0"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 9. MEMORY PAIRS MODAL ==================== */

const MemoryPairsModal: React.FC<{
  title: string;
  data: MemoryPairsData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const [locked, setLocked] = useState(false);

  const outOfTurns = data.maxTurns !== null && turns >= data.maxTurns && matched.length < data.pairCount;

  const handleCardClick = (idx: number) => {
    if (locked || outOfTurns) return;
    const card = data.cards[idx];
    if (flipped.includes(idx) || matched.includes(card.symbolKey)) return;

    soundEngine.playDialClick();
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const c1 = data.cards[nextFlipped[0]];
      const c2 = data.cards[nextFlipped[1]];
      const nextTurns = turns + 1;
      setTurns(nextTurns);

      if (c1.symbolKey === c2.symbolKey) {
        const nextMatched = [...matched, c1.symbolKey];
        soundEngine.playBellNote(nextMatched.length % 5);
        window.setTimeout(() => {
          setMatched(nextMatched);
          setFlipped([]);
          setLocked(false);
          if (nextMatched.length === data.pairCount) {
            soundEngine.playSuccess();
            window.setTimeout(onSolved, 260);
          }
        }, 320);
      } else {
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const resetDeck = () => {
    soundEngine.playSwitchClick();
    setFlipped([]);
    setMatched([]);
    setTurns(0);
    setLocked(false);
  };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle={
          data.maxTurns
            ? `Lật ghép đủ ${data.pairCount} cặp huy hiệu giống nhau trong tối đa ${data.maxTurns} lượt lật!`
            : `Lật ghép đủ ${data.pairCount} cặp huy hiệu hàng hải giống nhau để mở khóa cửa tầng trên.`
        }
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[#4AE8CA] font-bold">
            Đã ghép: {matched.length}/{data.pairCount} cặp
          </span>
          <div className="flex items-center gap-3">
            <span className={data.maxTurns && turns >= data.maxTurns - 3 ? 'text-[#FF958D] font-bold' : 'text-[#F4C661]'}>
              {data.maxTurns ? `Lượt: ${turns}/${data.maxTurns}` : `Số lượt: ${turns}`}
            </span>
            <button
              type="button"
              onClick={resetDeck}
              className="gilded-btn-dark px-2.5 py-1 cursor-pointer inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Lật lại</span>
            </button>
          </div>
        </div>

        {outOfTurns && (
          <div className="px-3 py-2 rounded-[5px] bg-[#3A161C] border border-[#E06868] text-xs text-[#FFD2CE] flex items-center justify-between">
            <span>Đã hết {data.maxTurns} lượt lật! Hãy thử lại thật chính xác nhé.</span>
            <button
              type="button"
              onClick={resetDeck}
              className="gilded-btn-primary px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
          {data.cards.map((card, idx) => {
            const isMatched = matched.includes(card.symbolKey);
            const isOpen = isMatched || flipped.includes(idx);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardClick(idx)}
                className={`aspect-square rounded-[6px] border flex flex-col items-center justify-center transition-all cursor-pointer ${
                  isMatched
                    ? 'bg-[#102E2C] border-[#4AE8CA] text-[#A2FFF0]'
                    : isOpen
                    ? 'bg-[#2A251A] border-[#F4C661] text-[#FAF2E1]'
                    : 'bg-[#13213A] border-[#31486C] hover:border-[#E5B350] text-[#7D96BA]'
                }`}
              >
                {isOpen ? (
                  <>
                    <span className="text-2xl leading-none">{card.glyph}</span>
                    <span className="text-[10px] mt-1 font-medium leading-none">{card.label}</span>
                  </>
                ) : (
                  <span className="text-base font-mono text-[#C99D4A]/70">❖</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ==================== 10. CLUSTER ROTATE (4-PIVOT 3x3) ==================== */

const BAND_COLORS = [
  { bg: 'bg-[#D9A234]', border: 'border-[#FCE18D]', text: 'text-[#201603]', label: 'VÀNG' },
  { bg: 'bg-[#24B6C2]', border: 'border-[#9CF9FF]', text: 'text-[#052124]', label: 'LAM' },
  { bg: 'bg-[#D65C5C]', border: 'border-[#FFA6A6]', text: 'text-[#240707]', label: 'ĐỎ' },
];

const ClusterRotateModal: React.FC<{
  title: string;
  data: ClusterRotateData;
  onClose: () => void;
  onSolved: () => void;
}> = ({ title, data, onClose, onSolved }) => {
  const [grid, setGrid] = useState<number[]>(() => [...data.initialGrid]);
  const [moves, setMoves] = useState(0);

  const rotatePivot = (pivotIdx: number) => {
    soundEngine.playGyroRotate();
    setMoves((m) => m + 1);
    setGrid((prev) => {
      const next = applyClusterPivotCW(prev, pivotIdx);
      if (next.every((v, idx) => v === data.targetGrid[idx])) {
        soundEngine.playSuccess();
        window.setTimeout(onSolved, 280);
      }
      return next;
    });
  };

  return (
    <div>
      <ModalHeader
        title={title}
        subtitle={
          data.mode === 'numbers'
            ? 'Nhấn 1 trong 4 trục vàng ở giao điểm để xoay 4 ô quanh nó 90° chiều kim đồng hồ — xếp chuẩn 1→9!'
            : 'Xoay 4 trục vàng sao cho Hàng 1 toàn VÀNG · Hàng 2 toàn LAM · Hàng 3 toàn ĐỎ!'
        }
        onClose={onClose}
      />
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-[#F4C661]">
            Đích: {data.mode === 'numbers' ? '1-2-3 / 4-5-6 / 7-8-9' : 'H1 Vàng · H2 Lam · H3 Đỏ'}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[#9FB3CC]">Bước: {moves}</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playSwitchClick();
                setGrid([...data.initialGrid]);
                setMoves(0);
              }}
              className="gilded-btn-dark px-2.5 py-1 cursor-pointer inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Làm lại</span>
            </button>
          </div>
        </div>

        <div className="flex justify-center py-2">
          <div className="relative w-[240px] h-[240px]">
            {/* 3x3 Tiles */}
            <div className="grid grid-cols-3 grid-rows-3 gap-2 w-full h-full">
              {grid.map((val, idx) => {
                const isRightSpot = val === data.targetGrid[idx];
                if (data.mode === 'bands') {
                  const st = BAND_COLORS[val] ?? BAND_COLORS[0];
                  return (
                    <div
                      key={idx}
                      className={`rounded-[8px] border-2 flex items-center justify-center font-mono text-xs font-black ${st.bg} ${st.border} ${st.text}`}
                    >
                      {st.label}
                    </div>
                  );
                }
                return (
                  <div
                    key={idx}
                    className={`rounded-[8px] border-2 flex items-center justify-center font-mono text-2xl font-bold transition-colors ${
                      isRightSpot
                        ? 'bg-[#123438] border-[#4AE8CA] text-[#98FFF0]'
                        : 'bg-[#132038] border-[#344A6E] text-[#FAF2E1]'
                    }`}
                  >
                    {val}
                  </div>
                );
              })}
            </div>

            {/* 4 Interactive Golden Pivot Buttons at the 4 inner intersections */}
            {[
              { idx: 0, top: '33.3%', left: '33.3%', label: '1' },
              { idx: 1, top: '33.3%', left: '66.6%', label: '2' },
              { idx: 2, top: '66.6%', left: '33.3%', label: '3' },
              { idx: 3, top: '66.6%', left: '66.6%', label: '4' },
            ].map((piv) => (
              <button
                key={piv.idx}
                type="button"
                onClick={() => rotatePivot(piv.idx)}
                style={{ top: piv.top, left: piv.left }}
                title={`Xoay cụm ${piv.label} theo chiều kim đồng hồ`}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-gradient-to-b from-[#F9D679] to-[#C88E2B] border-2 border-[#FFF3C9] text-[#1D1405] shadow-[0_0_14px_rgba(244,198,97,0.75)] flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-transform"
              >
                <RotateCw className="w-4 h-4 stroke-[2.6]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
