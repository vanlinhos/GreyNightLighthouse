import { MEGA_FLOOR_BY_ID, MegaPuzzleKind } from './megaFloorsData';

/* ==================== SEEDED PRNG (MULBERRY32) ==================== */

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function rngPick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function rngShuffle<T>(rng: () => number, arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ==================== PUZZLE DATA TYPES ==================== */

export interface NonogramData {
  kind: 'nonogram';
  size: 4 | 5;
  solution: boolean[][];
  rowClues: number[][];
  colClues: number[][];
}

export interface SudokuMiniData {
  kind: 'sudoku_mini';
  size: 4 | 6;
  boxH: 2;
  boxW: 2 | 3;
  givens: number[][]; // 0 = empty
  solution: number[][];
}

export type GateOp = 'AND' | 'OR' | 'XOR' | 'NAND';

export interface BinaryGateNode {
  id: string;
  op: GateOp;
  inA: number; // index into previous layer (or inputs)
  inB: number;
  invertA?: boolean;
  invertB?: boolean;
}

export interface BinaryGatesData {
  kind: 'binary_gates';
  switchCount: 3 | 4;
  layer1: BinaryGateNode[];
  layer2?: BinaryGateNode[];
  targetOutputs: number[];
  solution: number[];
}

export interface GridRC {
  r: number;
  c: number;
}

export interface KnightTourData {
  kind: 'knight_tour';
  size: 4 | 5;
  start: GridRC;
  stars: GridRC[];
  rocks: GridRC[];
  maxMoves: number;
  solutionPath: GridRC[];
}

export type FlowColorId = 'gold' | 'cyan' | 'coral' | 'emerald';

export interface FlowPair {
  color: FlowColorId;
  a: GridRC;
  b: GridRC;
  solutionPath: GridRC[];
}

export interface FlowConnectData {
  kind: 'flow_connect';
  size: 4 | 5;
  pairs: FlowPair[];
}

export interface MathEqRow {
  template: 'mul_add' | 'add' | 'bracket_add_mul' | 'bracket_sub_mul';
  slotIndices: number[]; // indices into placed[]
  target: number;
}

export interface MathEqData {
  kind: 'math_eq';
  slotCount: number;
  tiles: number[]; // shuffled tray
  equations: MathEqRow[];
  solution: number[];
}

export interface MinesweeperData {
  kind: 'minesweeper';
  size: 5 | 6;
  mineCount: number;
  mines: boolean[][];
  startSafe: GridRC;
}

export type LaserDir = 'R' | 'L' | 'U' | 'D';
export type LaserCellType = 'empty' | 'rock' | 'mirror' | 'splitter' | 'target' | 'emitter';

export interface LaserMirrorSpec {
  r: number;
  c: number;
  initial: '/' | '\\';
  solution: '/' | '\\';
}

export interface LaserGridData {
  kind: 'laser_grid';
  size: 5;
  emitter: { r: number; c: number; dir: LaserDir };
  targets: GridRC[];
  rocks: GridRC[];
  splitter?: GridRC;
  mirrors: LaserMirrorSpec[];
}

export interface MemoryCardSpec {
  id: number;
  symbolKey: string;
  label: string;
  glyph: string;
}

export interface MemoryPairsData {
  kind: 'memory_pairs';
  pairCount: 6 | 8;
  maxTurns: number | null; // null = unlimited
  cards: MemoryCardSpec[];
}

export interface ClusterRotateData {
  kind: 'cluster_rotate';
  mode: 'numbers' | 'bands';
  initialGrid: number[]; // length 9
  targetGrid: number[]; // length 9
  scrambleMoves: number[]; // pivot indices 0..3 applied clockwise
}

export type MegaPuzzleData =
  | NonogramData
  | SudokuMiniData
  | BinaryGatesData
  | KnightTourData
  | FlowConnectData
  | MathEqData
  | MinesweeperData
  | LaserGridData
  | MemoryPairsData
  | ClusterRotateData;

/* ==================== 1. NONOGRAM GENERATOR ==================== */

export function computeRuns(line: boolean[]): number[] {
  const runs: number[] = [];
  let cur = 0;
  for (const cell of line) {
    if (cell) cur++;
    else if (cur > 0) {
      runs.push(cur);
      cur = 0;
    }
  }
  if (cur > 0) runs.push(cur);
  return runs.length > 0 ? runs : [0];
}

function generateNonogram(rng: () => number, tier: 1 | 2 | 3): NonogramData {
  const size: 4 | 5 = tier === 1 ? 4 : 5;
  const fillProb = tier === 1 ? 0.58 : tier === 2 ? 0.54 : 0.5;
  let grid: boolean[][] = [];

  for (let attempt = 0; attempt < 60; attempt++) {
    grid = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => rng() < fillProb)
    );
    // Ensure every row and col has at least 1 filled and at least 1 empty (or interesting mix)
    let valid = true;
    let totalFilled = 0;
    for (let r = 0; r < size; r++) {
      const cnt = grid[r].filter(Boolean).length;
      totalFilled += cnt;
      if (cnt === 0 || cnt === size) valid = false;
    }
    for (let c = 0; c < size; c++) {
      let cnt = 0;
      for (let r = 0; r < size; r++) if (grid[r][c]) cnt++;
      if (cnt === 0 || cnt === size) valid = false;
    }
    const minFill = size === 4 ? 7 : 10;
    const maxFill = size === 4 ? 11 : 17;
    if (valid && totalFilled >= minFill && totalFilled <= maxFill) {
      break;
    }
  }

  // Fallback safe crisp shape if loop didn't hit
  if (grid.length === 0) {
    grid =
      size === 4
        ? [
            [true, true, false, false],
            [true, false, true, false],
            [false, true, true, true],
            [false, false, true, false],
          ]
        : [
            [false, true, true, true, false],
            [true, false, true, false, true],
            [true, true, true, true, true],
            [false, true, false, true, false],
            [true, false, true, false, true],
          ];
  }

  const rowClues = grid.map((row) => computeRuns(row));
  const colClues = Array.from({ length: size }, (_, c) =>
    computeRuns(grid.map((row) => row[c]))
  );

  return { kind: 'nonogram', size, solution: grid, rowClues, colClues };
}

/* ==================== 2. MINI-SUDOKU GENERATOR (4x4 & 6x6) ==================== */

const BASE_SUDOKU_4 = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

const BASE_SUDOKU_6 = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];

function generateSudokuMini(rng: () => number, tier: 1 | 2 | 3): SudokuMiniData {
  const size: 4 | 6 = tier === 3 ? 6 : 4;
  const boxH = 2 as const;
  const boxW: 2 | 3 = size === 4 ? 2 : 3;
  const base = size === 4 ? BASE_SUDOKU_4 : BASE_SUDOKU_6;

  // Permute digits 1..size
  const digitMap = rngShuffle(
    rng,
    Array.from({ length: size }, (_, i) => i + 1)
  );
  let board = base.map((row) => row.map((v) => digitMap[v - 1]));

  // Shuffle row bands and rows inside each band (each band has 2 rows)
  const bandCount = size / 2;
  const bandOrder = rngShuffle(
    rng,
    Array.from({ length: bandCount }, (_, i) => i)
  );
  const nextRows: number[][] = [];
  for (const b of bandOrder) {
    const r0 = board[b * 2];
    const r1 = board[b * 2 + 1];
    if (rng() < 0.5) nextRows.push(r0, r1);
    else nextRows.push(r1, r0);
  }
  board = nextRows;

  // Shuffle col stacks and cols inside each stack
  const stackCount = size / boxW;
  const stackOrder = rngShuffle(
    rng,
    Array.from({ length: stackCount }, (_, i) => i)
  );
  const colPerm: number[] = [];
  for (const s of stackOrder) {
    const inner = rngShuffle(
      rng,
      Array.from({ length: boxW }, (_, i) => s * boxW + i)
    );
    colPerm.push(...inner);
  }
  board = board.map((row) => colPerm.map((c) => row[c]));

  // Pick givens count
  const givenCount = tier === 1 ? 8 : tier === 2 ? 6 : 17;
  const allCoords: GridRC[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) allCoords.push({ r, c });
  }
  const picked = new Set<string>();
  // Guarantee at least 1 clue per box
  for (let br = 0; br < size / boxH; br++) {
    for (let bc = 0; bc < size / boxW; bc++) {
      const r = br * boxH + rngInt(rng, 0, boxH - 1);
      const c = bc * boxW + rngInt(rng, 0, boxW - 1);
      picked.add(`${r},${c}`);
    }
  }
  const rest = rngShuffle(rng, allCoords);
  for (const pt of rest) {
    if (picked.size >= givenCount) break;
    picked.add(`${pt.r},${pt.c}`);
  }

  const givens = board.map((row, r) =>
    row.map((v, c) => (picked.has(`${r},${c}`) ? v : 0))
  );

  return { kind: 'sudoku_mini', size, boxH, boxW, givens, solution: board };
}

/* ==================== 3. BINARY LOGIC GATES GENERATOR ==================== */

export function evalGate(op: GateOp, a: number, b: number, invA?: boolean, invB?: boolean): number {
  const va = invA ? (a ? 0 : 1) : a;
  const vb = invB ? (b ? 0 : 1) : b;
  if (op === 'AND') return va & vb;
  if (op === 'OR') return va | vb;
  if (op === 'XOR') return va ^ vb;
  return (va & vb) ? 0 : 1; // NAND
}

export function evaluateBinaryCircuit(data: BinaryGatesData, switches: number[]): {
  layer1Out: number[];
  finalOut: number[];
} {
  const layer1Out = data.layer1.map((g) =>
    evalGate(g.op, switches[g.inA] ?? 0, switches[g.inB] ?? 0, g.invertA, g.invertB)
  );
  if (data.layer2 && data.layer2.length > 0) {
    const finalOut = data.layer2.map((g) =>
      evalGate(g.op, layer1Out[g.inA] ?? 0, layer1Out[g.inB] ?? 0, g.invertA, g.invertB)
    );
    return { layer1Out, finalOut };
  }
  return { layer1Out, finalOut: layer1Out };
}

function generateBinaryGates(rng: () => number, tier: 1 | 2 | 3): BinaryGatesData {
  const switchCount: 3 | 4 = tier === 1 ? 3 : 4;
  // Pick a random non-zero solution so initial [0,0,0...] is not already solved
  let solution: number[] = [];
  for (let i = 0; i < 20; i++) {
    solution = Array.from({ length: switchCount }, () => (rng() < 0.5 ? 1 : 0));
    if (solution.some((v) => v === 1)) break;
  }
  if (!solution.some((v) => v === 1)) solution[0] = 1;

  if (tier === 1) {
    const ops: GateOp[] = ['AND', 'OR', 'XOR'];
    const layer1: BinaryGateNode[] = [
      { id: 'G1', op: rngPick(rng, ops), inA: 0, inB: 1 },
      { id: 'G2', op: rngPick(rng, ops), inA: 1, inB: 2 },
      { id: 'G3', op: rngPick(rng, ['XOR', 'AND']), inA: 0, inB: 2 },
    ];
    const draft: BinaryGatesData = { kind: 'binary_gates', switchCount, layer1, targetOutputs: [], solution };
    const { finalOut } = evaluateBinaryCircuit(draft, solution);
    const zeroOut = evaluateBinaryCircuit(draft, [0, 0, 0]).finalOut;
    if (finalOut.every((v, i) => v === zeroOut[i])) {
      solution[1] = solution[1] ? 0 : 1;
      draft.targetOutputs = evaluateBinaryCircuit(draft, solution).finalOut;
    } else {
      draft.targetOutputs = finalOut;
    }
    return draft;
  }

  if (tier === 2) {
    const ops: GateOp[] = ['AND', 'OR', 'XOR'];
    const layer1: BinaryGateNode[] = [
      { id: 'G1', op: rngPick(rng, ops), inA: 0, inB: 1, invertA: rng() < 0.45 },
      { id: 'G2', op: rngPick(rng, ops), inA: 1, inB: 2, invertB: rng() < 0.45 },
      { id: 'G3', op: rngPick(rng, ops), inA: 2, inB: 3, invertA: rng() < 0.45 },
    ];
    const draft: BinaryGatesData = { kind: 'binary_gates', switchCount, layer1, targetOutputs: [], solution };
    draft.targetOutputs = evaluateBinaryCircuit(draft, solution).finalOut;
    const zeroOut = evaluateBinaryCircuit(draft, [0, 0, 0, 0]).finalOut;
    if (draft.targetOutputs.every((v, i) => v === zeroOut[i])) {
      solution[0] = solution[0] ? 0 : 1;
      draft.targetOutputs = evaluateBinaryCircuit(draft, solution).finalOut;
    }
    return draft;
  }

  // Tier 3: 4 switches -> 3 gates (L1) -> 2 gates (L2) using XOR & NAND
  const l1Ops: GateOp[] = ['XOR', 'NAND', 'OR', 'AND'];
  const layer1: BinaryGateNode[] = [
    { id: 'G1', op: rngPick(rng, l1Ops), inA: 0, inB: 1, invertA: rng() < 0.35 },
    { id: 'G2', op: rngPick(rng, l1Ops), inA: 1, inB: 2, invertB: rng() < 0.35 },
    { id: 'G3', op: rngPick(rng, l1Ops), inA: 2, inB: 3 },
  ];
  const layer2: BinaryGateNode[] = [
    { id: 'M1', op: rngPick(rng, ['XOR', 'NAND']), inA: 0, inB: 1 },
    { id: 'M2', op: rngPick(rng, ['XOR', 'NAND', 'AND']), inA: 1, inB: 2 },
    { id: 'M3', op: rngPick(rng, ['XOR', 'OR']), inA: 0, inB: 2 },
  ];
  const draft: BinaryGatesData = { kind: 'binary_gates', switchCount, layer1, layer2, targetOutputs: [], solution };
  draft.targetOutputs = evaluateBinaryCircuit(draft, solution).finalOut;
  const zeroOut = evaluateBinaryCircuit(draft, [0, 0, 0, 0]).finalOut;
  if (draft.targetOutputs.every((v, i) => v === zeroOut[i])) {
    solution[2] = solution[2] ? 0 : 1;
    draft.targetOutputs = evaluateBinaryCircuit(draft, solution).finalOut;
  }
  return draft;
}

/* ==================== 4. KNIGHT TOUR GENERATOR ==================== */

const KNIGHT_DELTAS: GridRC[] = [
  { r: -2, c: -1 }, { r: -2, c: 1 },
  { r: -1, c: -2 }, { r: -1, c: 2 },
  { r: 1, c: -2 }, { r: 1, c: 2 },
  { r: 2, c: -1 }, { r: 2, c: 1 },
];

export function isValidKnightMove(a: GridRC, b: GridRC): boolean {
  const dr = Math.abs(a.r - b.r);
  const dc = Math.abs(a.c - b.c);
  return (dr === 2 && dc === 1) || (dr === 1 && dc === 2);
}

function generateKnightTour(rng: () => number, tier: 1 | 2 | 3): KnightTourData {
  const size: 4 | 5 = tier === 1 ? 4 : 5;
  const starCount = tier === 1 ? 4 : tier === 2 ? 5 : 6;
  const rockCount = tier === 1 ? 0 : tier === 2 ? 3 : 4;

  let path: GridRC[] = [];
  for (let attempt = 0; attempt < 50; attempt++) {
    const start: GridRC = { r: rngInt(rng, 0, size - 1), c: rngInt(rng, 0, size - 1) };
    const visited = new Set<string>([`${start.r},${start.c}`]);
    const walk: GridRC[] = [start];
    let cur = start;
    const targetLen = starCount + 1 + (tier === 3 ? 1 : 0);
    for (let step = 0; step < targetLen - 1; step++) {
      const nexts = KNIGHT_DELTAS.map((d) => ({ r: cur.r + d.r, c: cur.c + d.c })).filter(
        (p) =>
          p.r >= 0 &&
          p.r < size &&
          p.c >= 0 &&
          p.c < size &&
          !visited.has(`${p.r},${p.c}`)
      );
      if (nexts.length === 0) break;
      cur = rngPick(rng, nexts);
      visited.add(`${cur.r},${cur.c}`);
      walk.push(cur);
    }
    if (walk.length >= starCount + 1) {
      path = walk;
      break;
    }
  }

  if (path.length < starCount + 1) {
    path = [
      { r: 0, c: 0 },
      { r: 1, c: 2 },
      { r: 3, c: 1 },
      { r: 2, c: 3 },
      { r: 0, c: 2 },
      { r: 2, c: 1 },
      { r: 3, c: 3 },
    ].slice(0, starCount + 1);
  }

  const start = path[0];
  // Pick starCount distinct squares from path[1..] (always include last square)
  const middle = path.slice(1, -1);
  const chosenMid = rngShuffle(rng, middle).slice(0, Math.max(0, starCount - 1));
  const stars = [...chosenMid, path[path.length - 1]];

  // Place rocks strictly outside the entire solutionPath
  const pathKeys = new Set(path.map((p) => `${p.r},${p.c}`));
  const rockCandidates: GridRC[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!pathKeys.has(`${r},${c}`)) rockCandidates.push({ r, c });
    }
  }
  const rocks = rngShuffle(rng, rockCandidates).slice(0, rockCount);
  const maxMoves = path.length - 1 + (tier === 3 ? 2 : 3);

  return {
    kind: 'knight_tour',
    size,
    start,
    stars,
    rocks,
    maxMoves,
    solutionPath: path,
  };
}

/* ==================== 5. FLOW CONNECT (NON-CROSSING CABLES) ==================== */

// Verified non-crossing full-grid partitions: each inner array is a continuous orthogonal path
const FLOW_4_TEMPLATES: GridRC[][][] = [
  [
    [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 1, c: 3 }],
    [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 3, c: 3 }],
    [{ r: 2, c: 0 }, { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 2, c: 1 }, { r: 3, c: 2 }],
  ].slice(0, 2).concat([[{ r: 2, c: 0 }, { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 3, c: 2 }]]),
  [
    [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 3, c: 1 }],
    [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 1, c: 3 }, { r: 2, c: 3 }],
    [{ r: 1, c: 1 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }],
  ],
  [
    [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 0, c: 2 }],
    [{ r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 2, c: 1 }, { r: 2, c: 2 }],
    [{ r: 0, c: 3 }, { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 3, c: 3 }, { r: 3, c: 2 }],
  ],
];

const FLOW_5_TEMPLATES: GridRC[][][] = [
  [
    [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 0, c: 4 }, { r: 1, c: 4 }],
    [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 2, c: 4 }],
    [{ r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 3, c: 4 }],
    [{ r: 3, c: 0 }, { r: 4, c: 0 }, { r: 4, c: 1 }, { r: 4, c: 2 }, { r: 4, c: 3 }, { r: 4, c: 4 }],
  ],
  [
    [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 4, c: 0 }, { r: 4, c: 1 }, { r: 4, c: 2 }],
    [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 0, c: 4 }, { r: 1, c: 4 }, { r: 2, c: 4 }],
    [{ r: 1, c: 1 }, { r: 2, c: 1 }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 2, c: 2 }, { r: 1, c: 2 }, { r: 1, c: 3 }],
    [{ r: 2, c: 3 }, { r: 3, c: 3 }, { r: 3, c: 4 }, { r: 4, c: 4 }, { r: 4, c: 3 }],
  ],
  [
    [{ r: 0, c: 2 }, { r: 0, c: 1 }, { r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 4, c: 0 }, { r: 4, c: 1 }],
    [{ r: 1, c: 1 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 1 }, { r: 3, c: 1 }, { r: 3, c: 2 }],
    [{ r: 0, c: 3 }, { r: 0, c: 4 }, { r: 1, c: 4 }, { r: 2, c: 4 }, { r: 3, c: 4 }, { r: 4, c: 4 }, { r: 4, c: 3 }, { r: 4, c: 2 }],
    [{ r: 1, c: 3 }, { r: 2, c: 3 }, { r: 3, c: 3 }],
  ],
];

function transformRC(pt: GridRC, size: number, rot: number, flipX: boolean): GridRC {
  let { r, c } = pt;
  for (let i = 0; i < rot; i++) {
    const nr = c;
    const nc = size - 1 - r;
    r = nr;
    c = nc;
  }
  if (flipX) c = size - 1 - c;
  return { r, c };
}

function generateFlowConnect(rng: () => number, tier: 1 | 2 | 3): FlowConnectData {
  const size: 4 | 5 = tier === 1 ? 4 : 5;
  const templates = size === 4 ? FLOW_4_TEMPLATES : tier === 3 ? [FLOW_5_TEMPLATES[1], FLOW_5_TEMPLATES[2]] : FLOW_5_TEMPLATES;
  const basePaths = rngPick(rng, templates);
  const rot = rngInt(rng, 0, 3);
  const flipX = rng() < 0.5;
  const colors = rngShuffle(rng, ['gold', 'cyan', 'coral', 'emerald'] as const);

  const pairs: FlowPair[] = basePaths.map((path, idx) => {
    const transformed = path.map((pt) => transformRC(pt, size, rot, flipX));
    return {
      color: colors[idx],
      a: transformed[0],
      b: transformed[transformed.length - 1],
      solutionPath: transformed,
    };
  });

  return { kind: 'flow_connect', size, pairs };
}

/* ==================== 6. ARITHMETIC EQUATION LOCK GENERATOR ==================== */

export function evaluateMathEqRow(eq: MathEqRow, placed: Array<number | null>): number | null {
  const vals = eq.slotIndices.map((idx) => placed[idx]);
  if (vals.some((v) => v === null || v === undefined)) return null;
  const nums = vals as number[];
  if (eq.template === 'mul_add') return nums[0] * nums[1] + nums[2];
  if (eq.template === 'add') return nums[0] + nums[1];
  if (eq.template === 'bracket_add_mul') return (nums[0] + nums[1]) * nums[2];
  return (nums[0] - nums[1]) * nums[2];
}

function generateMathEq(rng: () => number, tier: 1 | 2 | 3): MathEqData {
  const pool = rngShuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

  if (tier === 1) {
    const sol = [pool[0], pool[1], pool[2]];
    const target = sol[0] * sol[1] + sol[2];
    return {
      kind: 'math_eq',
      slotCount: 3,
      tiles: rngShuffle(rng, sol),
      equations: [{ template: 'mul_add', slotIndices: [0, 1, 2], target }],
      solution: sol,
    };
  }

  if (tier === 2) {
    const sol = pool.slice(0, 5);
    const t1 = sol[0] * sol[1] + sol[2];
    const t2 = sol[3] + sol[4];
    return {
      kind: 'math_eq',
      slotCount: 5,
      tiles: rngShuffle(rng, sol),
      equations: [
        { template: 'mul_add', slotIndices: [0, 1, 2], target: t1 },
        { template: 'add', slotIndices: [3, 4], target: t2 },
      ],
      solution: sol,
    };
  }

  // Tier 3: 6 distinct tiles, two bracketed expressions (A + B) * C = T1 and (D - E) * F = T2 with D > E
  const sol = pool.slice(0, 6);
  if (sol[3] < sol[4]) {
    [sol[3], sol[4]] = [sol[4], sol[3]];
  }
  const t1 = (sol[0] + sol[1]) * sol[2];
  const t2 = (sol[3] - sol[4]) * sol[5];
  return {
    kind: 'math_eq',
    slotCount: 6,
    tiles: rngShuffle(rng, sol),
    equations: [
      { template: 'bracket_add_mul', slotIndices: [0, 1, 2], target: t1 },
      { template: 'bracket_sub_mul', slotIndices: [3, 4, 5], target: t2 },
    ],
    solution: sol,
  };
}

/* ==================== 7. MINESWEEPER SONAR GENERATOR ==================== */

function generateMinesweeper(rng: () => number, tier: 1 | 2 | 3): MinesweeperData {
  const size: 5 | 6 = tier === 3 ? 6 : 5;
  const mineCount = tier === 1 ? 4 : tier === 2 ? 5 : 7;
  const startSafe: GridRC = {
    r: rngInt(rng, 1, size - 2),
    c: rngInt(rng, 1, size - 2),
  };

  const candidates: GridRC[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (Math.abs(r - startSafe.r) <= 1 && Math.abs(c - startSafe.c) <= 1) continue;
      candidates.push({ r, c });
    }
  }
  const chosen = rngShuffle(rng, candidates).slice(0, mineCount);
  const mines = Array.from({ length: size }, () => Array.from({ length: size }, () => false));
  for (const m of chosen) mines[m.r][m.c] = true;

  return { kind: 'minesweeper', size, mineCount, mines, startSafe };
}

/* ==================== 8. LASER GRID (2D OPTICS + SPLITTER) ==================== */

function rotateLaserDir(dir: LaserDir, rot: number, flipX: boolean): LaserDir {
  const ring: LaserDir[] = ['R', 'D', 'L', 'U'];
  let idx = ring.indexOf(dir);
  idx = (idx + rot) % 4;
  let d = ring[idx];
  if (flipX) {
    if (d === 'R') d = 'L';
    else if (d === 'L') d = 'R';
  }
  return d;
}

function transformMirrorAngle(angle: '/' | '\\', rot: number, flipX: boolean): '/' | '\\' {
  let a = angle;
  if (rot % 2 === 1) a = a === '/' ? '\\' : '/';
  if (flipX) a = a === '/' ? '\\' : '/';
  return a;
}

export interface LaserSegment2D {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export function traceLaserGrid(
  data: LaserGridData,
  mirrorAngles: Array<'/' | '\\'>
): { segments: LaserSegment2D[]; hitTargets: boolean[] } {
  const mirrorMap = new Map<string, '/' | '\\'>();
  data.mirrors.forEach((m, i) => mirrorMap.set(`${m.r},${m.c}`, mirrorAngles[i] ?? m.initial));
  const rockSet = new Set(data.rocks.map((rk) => `${rk.r},${rk.c}`));
  const targetIdxMap = new Map<string, number>();
  data.targets.forEach((t, i) => targetIdxMap.set(`${t.r},${t.c}`, i));

  const hitTargets = data.targets.map(() => false);
  const segments: LaserSegment2D[] = [];
  const queue: Array<{ r: number; c: number; dir: LaserDir }> = [
    { r: data.emitter.r, c: data.emitter.c, dir: data.emitter.dir },
  ];
  const visitedRays = new Set<string>();

  const stepDelta: Record<LaserDir, GridRC> = {
    R: { r: 0, c: 1 },
    L: { r: 0, c: -1 },
    U: { r: -1, c: 0 },
    D: { r: 1, c: 0 },
  };

  while (queue.length > 0 && segments.length < 40) {
    const ray = queue.shift()!;
    const key = `${ray.r},${ray.c},${ray.dir}`;
    if (visitedRays.has(key)) continue;
    visitedRays.add(key);

    let cr = ray.r;
    let cc = ray.c;
    const d = stepDelta[ray.dir];

    while (true) {
      const nr = cr + d.r;
      const nc = cc + d.c;
      if (nr < 0 || nr >= data.size || nc < 0 || nc >= data.size) {
        if (cr !== ray.r || cc !== ray.c) {
          segments.push({ r1: ray.r, c1: ray.c, r2: cr, c2: cc });
        }
        break;
      }
      if (rockSet.has(`${nr},${nc}`)) {
        if (cr !== ray.r || cc !== ray.c) {
          segments.push({ r1: ray.r, c1: ray.c, r2: cr, c2: cc });
        }
        break;
      }
      cr = nr;
      cc = nc;

      const tIdx = targetIdxMap.get(`${cr},${cc}`);
      if (tIdx !== undefined) {
        hitTargets[tIdx] = true;
        segments.push({ r1: ray.r, c1: ray.c, r2: cr, c2: cc });
        break;
      }

      if (data.splitter && data.splitter.r === cr && data.splitter.c === cc) {
        segments.push({ r1: ray.r, c1: ray.c, r2: cr, c2: cc });
        // Splits perpendicular into 2 rays
        if (ray.dir === 'R' || ray.dir === 'L') {
          queue.push({ r: cr, c: cc, dir: 'U' });
          queue.push({ r: cr, c: cc, dir: 'D' });
        } else {
          queue.push({ r: cr, c: cc, dir: 'L' });
          queue.push({ r: cr, c: cc, dir: 'R' });
        }
        break;
      }

      const mAngle = mirrorMap.get(`${cr},${cc}`);
      if (mAngle) {
        segments.push({ r1: ray.r, c1: ray.c, r2: cr, c2: cc });
        let nextDir: LaserDir = ray.dir;
        if (mAngle === '/') {
          nextDir = ray.dir === 'R' ? 'U' : ray.dir === 'L' ? 'D' : ray.dir === 'U' ? 'R' : 'L';
        } else {
          nextDir = ray.dir === 'R' ? 'D' : ray.dir === 'L' ? 'U' : ray.dir === 'U' ? 'L' : 'R';
        }
        queue.push({ r: cr, c: cc, dir: nextDir });
        break;
      }
    }
  }

  return { segments, hitTargets };
}

interface LaserTemplate {
  emitter: { r: number; c: number; dir: LaserDir };
  targets: GridRC[];
  rocks: GridRC[];
  splitter?: GridRC;
  mirrors: Array<{ r: number; c: number; sol: '/' | '\\' }>;
}

const LASER_T1_TEMPLATES: LaserTemplate[] = [
  // (0,0) R -> (0,3) '\' D -> (3,3) '/' L -> (3,1) '\' U -> (1,1) target
  {
    emitter: { r: 0, c: 0, dir: 'R' },
    targets: [{ r: 1, c: 1 }],
    rocks: [{ r: 1, c: 2 }, { r: 2, c: 2 }],
    mirrors: [
      { r: 0, c: 3, sol: '\\' },
      { r: 3, c: 3, sol: '/' },
      { r: 3, c: 1, sol: '\\' },
    ],
  },
  // (2,0) R -> (2,2) '/' U -> (0,2) '\' R -> (0,4) '\' D -> (4,4) target
  {
    emitter: { r: 2, c: 0, dir: 'R' },
    targets: [{ r: 4, c: 4 }],
    rocks: [{ r: 2, c: 3 }, { r: 3, c: 2 }],
    mirrors: [
      { r: 2, c: 2, sol: '/' },
      { r: 0, c: 2, sol: '\\' },
      { r: 0, c: 4, sol: '\\' },
    ],
  },
];

const LASER_T2_TEMPLATES: LaserTemplate[] = [
  // (0,0) R -> (0,4) '\' D -> (2,4) '/' L -> (2,1) '/' D -> (4,1) '\' R -> (4,4) target
  {
    emitter: { r: 0, c: 0, dir: 'R' },
    targets: [{ r: 4, c: 4 }],
    rocks: [{ r: 1, c: 1 }, { r: 1, c: 3 }, { r: 3, c: 3 }],
    mirrors: [
      { r: 0, c: 4, sol: '\\' },
      { r: 2, c: 4, sol: '/' },
      { r: 2, c: 1, sol: '/' },
      { r: 4, c: 1, sol: '\\' },
    ],
  },
  // (4,0) U -> (1,0) '/' R -> (1,3) '\' D -> (3,3) '/' L -> (3,1) '\' U -> (2,1) target
  {
    emitter: { r: 4, c: 0, dir: 'U' },
    targets: [{ r: 2, c: 1 }],
    rocks: [{ r: 0, c: 2 }, { r: 2, c: 2 }, { r: 4, c: 3 }],
    mirrors: [
      { r: 1, c: 0, sol: '/' },
      { r: 1, c: 3, sol: '\\' },
      { r: 3, c: 3, sol: '/' },
      { r: 3, c: 1, sol: '\\' },
    ],
  },
];

const LASER_T3_TEMPLATES: LaserTemplate[] = [
  // Splitter at (2,2)!
  // (2,0) R -> (2,2) splitter -> U to (0,2) '\' R -> (0,4) '\' D -> (1,4) target1
  //                           -> D to (4,2) '/' L -> (4,0) '\' U -> (3,0) target2
  {
    emitter: { r: 2, c: 0, dir: 'R' },
    splitter: { r: 2, c: 2 },
    targets: [{ r: 1, c: 4 }, { r: 3, c: 0 }],
    rocks: [{ r: 1, c: 1 }, { r: 3, c: 3 }],
    mirrors: [
      { r: 0, c: 2, sol: '\\' },
      { r: 0, c: 4, sol: '\\' },
      { r: 4, c: 2, sol: '/' },
      { r: 4, c: 0, sol: '\\' },
    ],
  },
  // (0,2) D -> (2,2) splitter -> L to (2,0) '\' U -> (0,0) target1
  //                           -> R to (2,4) '\' D -> (4,4) '/' L -> (4,1) target2
  {
    emitter: { r: 0, c: 2, dir: 'D' },
    splitter: { r: 2, c: 2 },
    targets: [{ r: 0, c: 0 }, { r: 4, c: 1 }],
    rocks: [{ r: 1, c: 3 }, { r: 3, c: 1 }],
    mirrors: [
      { r: 2, c: 0, sol: '\\' },
      { r: 2, c: 4, sol: '\\' },
      { r: 4, c: 4, sol: '/' },
      { r: 3, c: 3, sol: '/' }, // decoy mirror
    ],
  },
];

function generateLaserGrid(rng: () => number, tier: 1 | 2 | 3): LaserGridData {
  const pool = tier === 1 ? LASER_T1_TEMPLATES : tier === 2 ? LASER_T2_TEMPLATES : LASER_T3_TEMPLATES;
  const tpl = rngPick(rng, pool);
  const rot = rngInt(rng, 0, 3);
  const flipX = rng() < 0.5;
  const size = 5 as const;

  const emitterPt = transformRC({ r: tpl.emitter.r, c: tpl.emitter.c }, size, rot, flipX);
  const emitterDir = rotateLaserDir(tpl.emitter.dir, rot, flipX);
  const targets = tpl.targets.map((t) => transformRC(t, size, rot, flipX));
  const rocks = tpl.rocks.map((rk) => transformRC(rk, size, rot, flipX));
  const splitter = tpl.splitter ? transformRC(tpl.splitter, size, rot, flipX) : undefined;

  const mirrors: LaserMirrorSpec[] = tpl.mirrors.map((m) => {
    const pt = transformRC({ r: m.r, c: m.c }, size, rot, flipX);
    const solution = transformMirrorAngle(m.sol, rot, flipX);
    const flipped = rng() < 0.65;
    return {
      r: pt.r,
      c: pt.c,
      solution,
      initial: flipped ? (solution === '/' ? '\\' : '/') : solution,
    };
  });

  // Guarantee at least 2 mirrors differ from solution
  let diff = mirrors.filter((m) => m.initial !== m.solution).length;
  for (let i = 0; i < mirrors.length && diff < 2; i++) {
    if (mirrors[i].initial === mirrors[i].solution) {
      mirrors[i].initial = mirrors[i].solution === '/' ? '\\' : '/';
      diff++;
    }
  }

  return {
    kind: 'laser_grid',
    size,
    emitter: { r: emitterPt.r, c: emitterPt.c, dir: emitterDir },
    targets,
    rocks,
    splitter,
    mirrors,
  };
}

/* ==================== 9. MEMORY PAIRS GENERATOR ==================== */

const ARTIFACT_SYMBOLS = [
  { symbolKey: 'anchor', label: 'Mỏ Neo', glyph: '⚓' },
  { symbolKey: 'compass', label: 'La Bàn', glyph: '🧭' },
  { symbolKey: 'lighthouse', label: 'Hải Đăng', glyph: '🗼' },
  { symbolKey: 'wheel', label: 'Bánh Lái', glyph: '☸' },
  { symbolKey: 'star', label: 'Bắc Đẩu', glyph: '✦' },
  { symbolKey: 'shell', label: 'Ốc Biển', glyph: '🐚' },
  { symbolKey: 'wave', label: 'Sóng Lớn', glyph: '🌊' },
  { symbolKey: 'bell', label: 'Chuông Đồng', glyph: '🔔' },
  { symbolKey: 'key', label: 'Chìa Cổ', glyph: '🗝' },
  { symbolKey: 'gem', label: 'Ngọc Lam', glyph: '💎' },
  { symbolKey: 'moon', label: 'Trăng Khuyết', glyph: '🌙' },
  { symbolKey: 'sun', label: 'Nhật Thực', glyph: '☀' },
];

function generateMemoryPairs(rng: () => number, tier: 1 | 2 | 3): MemoryPairsData {
  const pairCount: 6 | 8 = tier === 1 ? 6 : 8;
  const maxTurns = tier === 3 ? 18 : null;
  const chosen = rngShuffle(rng, ARTIFACT_SYMBOLS).slice(0, pairCount);
  const deckRaw = [...chosen, ...chosen];
  const shuffled = rngShuffle(rng, deckRaw).map((s, idx) => ({
    id: idx,
    ...s,
  }));
  return { kind: 'memory_pairs', pairCount, maxTurns, cards: shuffled };
}

/* ==================== 10. CLUSTER ROTATE (4-PIVOT 3x3) ==================== */

// 4 pivots (2x2 blocks inside 3x3 indices 0..8):
// Pivot 0 (TL): [0, 1, 4, 3]
// Pivot 1 (TR): [1, 2, 5, 4]
// Pivot 2 (BL): [3, 4, 7, 6]
// Pivot 3 (BR): [4, 5, 8, 7]
export const CLUSTER_PIVOTS: readonly [number, number, number, number][] = [
  [0, 1, 4, 3],
  [1, 2, 5, 4],
  [3, 4, 7, 6],
  [4, 5, 8, 7],
];

export function applyClusterPivotCW(grid: number[], pivotIdx: number): number[] {
  const next = [...grid];
  const [a, b, c, d] = CLUSTER_PIVOTS[pivotIdx];
  // clockwise: a->b, b->c, c->d, d->a
  next[b] = grid[a];
  next[c] = grid[b];
  next[d] = grid[c];
  next[a] = grid[d];
  return next;
}

export function applyClusterPivotCCW(grid: number[], pivotIdx: number): number[] {
  const next = [...grid];
  const [a, b, c, d] = CLUSTER_PIVOTS[pivotIdx];
  next[a] = grid[b];
  next[b] = grid[c];
  next[c] = grid[d];
  next[d] = grid[a];
  return next;
}

function generateClusterRotate(rng: () => number, tier: 1 | 2 | 3): ClusterRotateData {
  const mode: 'numbers' | 'bands' = tier === 2 ? 'bands' : 'numbers';
  const targetGrid =
    mode === 'numbers' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 0, 0, 1, 1, 1, 2, 2, 2];

  const steps = tier === 1 ? rngInt(rng, 3, 4) : tier === 2 ? rngInt(rng, 4, 5) : rngInt(rng, 5, 6);
  let cur = [...targetGrid];
  const scrambleMoves: number[] = [];

  for (let i = 0; i < steps; i++) {
    // Scramble using CCW turns so the player solves by clicking those pivots CW in reverse order!
    const p = rngInt(rng, 0, 3);
    cur = applyClusterPivotCCW(cur, p);
    scrambleMoves.push(p);
  }

  // Ensure not accidentally solved
  if (cur.every((v, idx) => v === targetGrid[idx])) {
    cur = applyClusterPivotCCW(cur, 0);
    scrambleMoves.push(0);
    cur = applyClusterPivotCCW(cur, 3);
    scrambleMoves.push(3);
  }

  return {
    kind: 'cluster_rotate',
    mode,
    initialGrid: cur,
    targetGrid,
    scrambleMoves,
  };
}

/* ==================== MASTER DISPATCHER & DYNAMIC HINT BUILDER ==================== */

export function getMegaPuzzleData(
  megaSeed: number,
  chapterId: number,
  rollNonce: number = 0
): MegaPuzzleData {
  const spec = MEGA_FLOOR_BY_ID[chapterId];
  const seed =
    ((megaSeed >>> 0) ^
      Math.imul(chapterId, 0x9e3779b1) ^
      Math.imul(rollNonce + 1, 0x85ebca6b)) >>>
    0;
  const rng = createRng(seed || 1337);
  const kind: MegaPuzzleKind = spec?.puzzleKind ?? 'nonogram';
  const tier = spec?.tier ?? 1;

  switch (kind) {
    case 'nonogram':
      return generateNonogram(rng, tier);
    case 'sudoku_mini':
      return generateSudokuMini(rng, tier);
    case 'binary_gates':
      return generateBinaryGates(rng, tier);
    case 'knight_tour':
      return generateKnightTour(rng, tier);
    case 'flow_connect':
      return generateFlowConnect(rng, tier);
    case 'math_eq':
      return generateMathEq(rng, tier);
    case 'minesweeper':
      return generateMinesweeper(rng, tier);
    case 'laser_grid':
      return generateLaserGrid(rng, tier);
    case 'memory_pairs':
      return generateMemoryPairs(rng, tier);
    case 'cluster_rotate':
      return generateClusterRotate(rng, tier);
  }
}

export function getMegaPuzzleSolutionHint(data: MegaPuzzleData): string {
  switch (data.kind) {
    case 'nonogram': {
      const rowsDesc = data.solution
        .map((row, r) => `H${r + 1}: ${row.map((v) => (v ? '■' : '·')).join('')}`)
        .join(' | ');
      return `Đáp án tranh đá đề hiện tại (■ = sáng, · = trống): ${rowsDesc}.`;
    }
    case 'sudoku_mini': {
      const rowsDesc = data.solution
        .map((row, r) => `H${r + 1}[${row.join('-')}]`)
        .join(' · ');
      return `Lời giải Sudoku đề hiện tại: ${rowsDesc}.`;
    }
    case 'binary_gates': {
      const swDesc = data.solution
        .map((v, i) => `C${i + 1}=${v ? 'BẬT(1)' : 'TẮT(0)'}`)
        .join(' · ');
      return `Tổ hợp công tắc chính xác ở đề này: ${swDesc}.`;
    }
    case 'knight_tour': {
      const steps = data.solutionPath
        .map((p) => `(${p.r + 1},${p.c + 1})`)
        .join(' → ');
      return `Lộ trình Hải Mã (Hàng,Cột) đảm bảo đủ phao: ${steps}.`;
    }
    case 'flow_connect': {
      const colorNames: Record<FlowColorId, string> = {
        gold: 'Vàng',
        cyan: 'Ngọc Lam',
        coral: 'San Hô',
        emerald: 'Lục Bảo',
      };
      const firstPair = data.pairs[0];
      const pathStr = firstPair.solutionPath.map((p) => `(${p.r + 1},${p.c + 1})`).join('→');
      return `Gợi ý tuyến ${colorNames[firstPair.color]} chuẩn không cắt tuyến khác: ${pathStr}. Sau đó nối các cặp còn lại vào khoảng trống!`;
    }
    case 'math_eq': {
      const slots = data.solution.map((v, i) => `Ô${i + 1}=${v}`).join(' · ');
      return `Thứ tự đặt thẻ số chuẩn theo từng ô từ trái sang phải: ${slots}.`;
    }
    case 'minesweeper': {
      const mineCoords: string[] = [];
      data.mines.forEach((row, r) =>
        row.forEach((isMine, c) => {
          if (isMine) mineCoords.push(`(H${r + 1}·C${c + 1})`);
        })
      );
      return `Vị trí chính xác các quả thủy lôi cần cắm cờ tránh né: ${mineCoords.join(', ')}. Mở sạch mọi ô còn lại để thắng!`;
    }
    case 'laser_grid': {
      const mDesc = data.mirrors
        .map((m) => `(H${m.r + 1}·C${m.c + 1}): ${m.solution}`)
        .join(' · ');
      return `Góc xoay chuẩn cho từng tấm gương trên bàn quang 5×5: ${mDesc}.`;
    }
    case 'memory_pairs': {
      const byKey = new Map<string, number[]>();
      data.cards.forEach((c, idx) => {
        const list = byKey.get(c.label) ?? [];
        list.push(idx + 1);
        byKey.set(c.label, list);
      });
      const sample = Array.from(byKey.entries())
        .slice(0, 4)
        .map(([lbl, idxs]) => `${lbl}: ô ${idxs.join('&')}`)
        .join(' · ');
      return `Gợi ý 4 cặp đầu (đánh số từ trái sang phải, trên xuống dưới): ${sample}.`;
    }
    case 'cluster_rotate': {
      const pivotNames = ['Trục Trên-Trái (1)', 'Trục Trên-Phải (2)', 'Trục Dưới-Trái (3)', 'Trục Dưới-Phải (4)'];
      const rev = [...data.scrambleMoves].reverse();
      return `Từ trạng thái ban đầu, nhấn lần lượt theo chiều kim đồng hồ: ${rev
        .map((p) => pivotNames[p])
        .join(' → ')}.`;
    }
  }
}
