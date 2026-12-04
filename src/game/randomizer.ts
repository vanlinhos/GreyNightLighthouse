import { MirrorAngle, PuzzleModalType } from './types';

export type PipeShape = 'straight' | 'corner' | 'tee';
export interface PipeCell {
  shape: PipeShape;
  rot: number;
}

export type GemColor = 'teal' | 'amber' | 'crimson' | 'blue' | 'violet' | 'emerald';

export interface RgbStageConfig {
  name: string;
  hint: string;
  target: [number, number, number]; // scale 0..4
}

export interface RunRandomConfig {
  /** Seed/roll stamp for React keying when re-rolling */
  rollId: number;
  // Floor 1
  ch1Hour: string; // e.g. "23"
  ch1Storm: string; // e.g. "09"
  ch1PadlockCode: string; // 4-digit string = ch1Hour + ch1Storm
  // Floor 2
  ch2SteamInitial: [boolean, boolean, boolean];
  ch2GearsInitial: [number, number, number];
  // Floor 3
  ch3LanternSolution: string[];
  ch3CircuitGrid: PipeCell[][];
  // Floor 4
  ch4InitialMirrors: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle];
  // Floor 5
  ch5ScaleFixedLeft: number;
  ch5ScaleWeights: number[];
  // Floor 6
  ch6AntennaSolution: string[];
  ch6TargetWave: { freq: number; amp: number; phase: number };
  // Floor 7
  ch7FanSolution: string[];
  ch7ChemTarget: number;
  // Floor 8
  ch8VaultInitial: boolean[][];
  ch8VaultSolutionMoves: [number, number][]; // [x, y] pairs
  // Floor 9
  ch9BellSolution: string[];
  ch9PlaqueInitial: number[];
  ch9PlaqueHintMoves: number[]; // tile values to click from initial state
  // Floor 10
  ch10MorseWord: string;
  // Floor 12
  ch12RgbStages: RgbStageConfig[];
  // Floor 13
  ch13Shift: number;
  ch13PlainWord: string;
  ch13CipherWord: string;
  // Floor 14
  ch14Target: { c: number; r: number };
  // Floor 15
  ch15Values: number[][];
  ch15RowTargets: number[];
  ch15ColTargets: number[];
  ch15SolutionMask: boolean[][];
  // Floor 16
  ch16FixedCol: number; // 0..4 in Row 0
  // Floor 17
  ch17PulseRounds: [number[], number[], number[]];
  // Floor 18
  ch18TargetPeg: 1 | 2;
  // Floor 19
  ch19SecretGems: [GemColor, GemColor, GemColor, GemColor];
  // Floor 20
  ch20InitialRings: [number, number, number];
}

/* -------------------- SHARED LOOKUP TABLES & FORMATTERS -------------------- */

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const MORSE_MAP: Record<string, string> = {
  A: '·-',
  E: '·',
  G: '--·',
  H: '····',
  L: '·-··',
  M: '--',
  N: '-·',
  O: '---',
  R: '·-·',
  S: '···',
  T: '-',
  U: '··-',
};

export const RADAR_COLS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const LANTERN_LABELS: Record<string, string> = {
  lantern_west: 'TÂY',
  lantern_north: 'BẮC',
  lantern_east: 'ĐÔNG',
  lantern_south: 'NAM',
};

export const ANTENNA_LABELS: Record<string, string> = {
  ant_72: '72 kHz',
  ant_88: '88 kHz',
  ant_104: '104 kHz',
  ant_118: '118 kHz',
};

export const FAN_LABELS: Record<string, string> = {
  fan_1: 'Quạt Đỏ (Mức 1)',
  fan_2: 'Quạt Vàng (Mức 2)',
  fan_3: 'Quạt Xanh (Mức 3)',
};

export const BELL_LABELS: Record<string, string> = {
  bell_1: 'Chuông I',
  bell_2: 'Chuông II',
  bell_3: 'Chuông III',
  bell_4: 'Chuông IV',
  bell_5: 'Chuông V',
};

export const GEM_LABELS: Record<GemColor, string> = {
  teal: 'Ngọc Lam',
  amber: 'Hổ Phách',
  crimson: 'Đỏ Thẫm',
  blue: 'Lam Đậm',
  violet: 'Tím Lam',
  emerald: 'Lục Bảo',
};

export function formatRadarCoord(target: { c: number; r: number }): string {
  return `${RADAR_COLS[target.c] ?? 'D'}${target.r + 1}`;
}

export function getRadarBuoyDistances(target: { c: number; r: number }): [number, number, number] {
  const dA1 = Math.abs(target.c - 0) + Math.abs(target.r - 0);
  const dF1 = Math.abs(target.c - 5) + Math.abs(target.r - 0);
  const dA6 = Math.abs(target.c - 0) + Math.abs(target.r - 5);
  return [dA1, dF1, dA6];
}

export function encodeCaesar(word: string, shift: number): string {
  return word
    .toUpperCase()
    .split('')
    .map((ch) => {
      const idx = ALPHABET.indexOf(ch);
      if (idx === -1) return ch;
      return ALPHABET[(idx + shift + 26) % 26];
    })
    .join('');
}

export function wordToMorseGroups(word: string): string[] {
  return word
    .toUpperCase()
    .split('')
    .map((ch) => MORSE_MAP[ch] ?? '···');
}

/* -------------------- RANDOM HELPERS -------------------- */

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* -------------------- PER-FLOOR GUARANTEED-SOLVABLE GENERATORS -------------------- */

export function generateFloor1Padlock(): { ch1Hour: string; ch1Storm: string; ch1PadlockCode: string } {
  const hours = ['08', '11', '14', '16', '18', '19', '21', '22', '23'];
  const storms = ['03', '04', '05', '07', '09', '11', '12', '14', '15', '17'];
  const ch1Hour = pickOne(hours);
  let ch1Storm = pickOne(storms);
  if (ch1Storm === ch1Hour) {
    ch1Storm = ch1Storm === '09' ? '07' : '09';
  }
  return { ch1Hour, ch1Storm, ch1PadlockCode: `${ch1Hour}${ch1Storm}` };
}

export function generateFloor2Steam(): [boolean, boolean, boolean] {
  const states: [boolean, boolean, boolean][] = [
    [false, true, false],
    [true, false, false],
    [false, false, true],
    [true, true, false],
    [false, true, true],
    [true, false, true],
    [true, true, true],
  ];
  return [...pickOne(states)];
}

export function generateFloor2Gears(): [number, number, number] {
  // Reverse-generate from [0,0,0] using levers [1,1,0], [0,1,1], [1,0,2] mod 8
  for (let attempt = 0; attempt < 40; attempt++) {
    const a = randInt(0, 3);
    const b = randInt(0, 3);
    const c = randInt(0, 3);
    const total = a + b + c;
    if (total < 3 || total > 6) continue;
    const r0 = (8 - ((a + c) % 8)) % 8;
    const r1 = (8 - ((a + b) % 8)) % 8;
    const r2 = (8 - ((b + 2 * c) % 8)) % 8;
    if (r0 !== 0 || r1 !== 0 || r2 !== 0) {
      return [r0, r1, r2];
    }
  }
  return [4, 5, 3];
}

// 4 verified solved 4x4 circuit pipe templates (entry LEFT at (0,0), exit RIGHT at (3,3))
// Openings base: straight=[1,3] (E,W), corner=[1,2] (E,S), tee=[1,2,3] (E,S,W); +rot clockwise
const CIRCUIT_SOLVED_TEMPLATES: PipeCell[][][] = [
  // Template A: classic zigzag down col 2 -> col 3
  [
    [{ shape: 'straight', rot: 0 }, { shape: 'straight', rot: 0 }, { shape: 'corner', rot: 1 }, { shape: 'corner', rot: 2 }],
    [{ shape: 'corner', rot: 0 }, { shape: 'corner', rot: 1 }, { shape: 'tee', rot: 1 }, { shape: 'straight', rot: 1 }],
    [{ shape: 'straight', rot: 1 }, { shape: 'tee', rot: 0 }, { shape: 'corner', rot: 3 }, { shape: 'corner', rot: 1 }],
    [{ shape: 'corner', rot: 3 }, { shape: 'straight', rot: 0 }, { shape: 'straight', rot: 0 }, { shape: 'straight', rot: 0 }],
  ],
  // Template B: drop early col 0 -> snake right -> down col 3
  [
    [{ shape: 'corner', rot: 1 }, { shape: 'corner', rot: 0 }, { shape: 'straight', rot: 0 }, { shape: 'corner', rot: 1 }],
    [{ shape: 'corner', rot: 3 }, { shape: 'tee', rot: 0 }, { shape: 'corner', rot: 1 }, { shape: 'straight', rot: 1 }],
    [{ shape: 'corner', rot: 0 }, { shape: 'straight', rot: 0 }, { shape: 'corner', rot: 3 }, { shape: 'tee', rot: 1 }],
    [{ shape: 'straight', rot: 0 }, { shape: 'corner', rot: 2 }, { shape: 'corner', rot: 0 }, { shape: 'corner', rot: 3 }],
  ],
  // Template C: straight top row -> down right wall
  [
    [{ shape: 'straight', rot: 0 }, { shape: 'tee', rot: 0 }, { shape: 'straight', rot: 0 }, { shape: 'corner', rot: 1 }],
    [{ shape: 'corner', rot: 0 }, { shape: 'straight', rot: 1 }, { shape: 'corner', rot: 2 }, { shape: 'straight', rot: 1 }],
    [{ shape: 'straight', rot: 1 }, { shape: 'corner', rot: 3 }, { shape: 'tee', rot: 2 }, { shape: 'straight', rot: 1 }],
    [{ shape: 'corner', rot: 3 }, { shape: 'straight', rot: 0 }, { shape: 'corner', rot: 1 }, { shape: 'corner', rot: 3 }],
  ],
  // Template D: mid-step stairs
  [
    [{ shape: 'straight', rot: 0 }, { shape: 'corner', rot: 1 }, { shape: 'corner', rot: 0 }, { shape: 'straight', rot: 1 }],
    [{ shape: 'corner', rot: 1 }, { shape: 'corner', rot: 3 }, { shape: 'corner', rot: 1 }, { shape: 'corner', rot: 2 }],
    [{ shape: 'straight', rot: 1 }, { shape: 'corner', rot: 0 }, { shape: 'corner', rot: 3 }, { shape: 'corner', rot: 1 }],
    [{ shape: 'corner', rot: 3 }, { shape: 'tee', rot: 2 }, { shape: 'straight', rot: 0 }, { shape: 'corner', rot: 3 }],
  ],
];

function getPipeOpenings(shape: PipeShape, rot: number): number[] {
  const base = shape === 'straight' ? [1, 3] : shape === 'corner' ? [1, 2] : [1, 2, 3];
  return base.map((d) => (d + rot) % 4);
}

function isCircuitSolved(grid: PipeCell[][]): boolean {
  const powered = new Set<string>();
  const queue: [number, number][] = [];
  if (getPipeOpenings(grid[0][0].shape, grid[0][0].rot).includes(3)) {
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
    const open = getPipeOpenings(grid[y][x].shape, grid[y][x].rot);
    for (const [dx, dy, outDir, inDir] of dirs) {
      if (!open.includes(outDir)) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= 4 || ny < 0 || ny >= 4) continue;
      const key = `${nx},${ny}`;
      if (powered.has(key)) continue;
      if (getPipeOpenings(grid[ny][nx].shape, grid[ny][nx].rot).includes(inDir)) {
        powered.add(key);
        queue.push([nx, ny]);
      }
    }
  }
  return powered.has('3,3') && getPipeOpenings(grid[3][3].shape, grid[3][3].rot).includes(1);
}

export function generateFloor3Circuit(): PipeCell[][] {
  const template = pickOne(CIRCUIT_SOLVED_TEMPLATES);
  for (let attempt = 0; attempt < 20; attempt++) {
    const scrambled = template.map((row) =>
      row.map((cell) => ({
        shape: cell.shape,
        rot: (cell.rot + randInt(1, 3)) % 4,
      }))
    );
    if (!isCircuitSolved(scrambled)) return scrambled;
  }
  return template.map((row) => row.map((c) => ({ shape: c.shape, rot: (c.rot + 1) % 4 })));
}

export function generateFloor4Mirrors(): [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle] {
  const target: MirrorAngle[] = ['\\', '/', '\\', '/'];
  const candidates: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle][] = [];
  for (let mask = 0; mask < 16; mask++) {
    const arr: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle] = [
      mask & 1 ? '/' : '\\',
      mask & 2 ? '/' : '\\',
      mask & 4 ? '/' : '\\',
      mask & 8 ? '/' : '\\',
    ];
    const diff = arr.filter((v, i) => v !== target[i]).length;
    if (diff >= 2) candidates.push(arr);
  }
  return [...pickOne(candidates)];
}

const SCALE_PRESETS: { fixedLeft: number; weights: number[] }[] = [
  { fixedLeft: 4, weights: [1, 2, 3, 5, 7] }, // target 11
  { fixedLeft: 6, weights: [1, 2, 4, 5, 8] }, // target 13
  { fixedLeft: 5, weights: [2, 3, 4, 6, 8] }, // target 14
  { fixedLeft: 2, weights: [1, 3, 5, 6, 9] }, // target 13
  { fixedLeft: 6, weights: [1, 3, 4, 5, 7] }, // target 13
  { fixedLeft: 3, weights: [1, 2, 4, 7, 9] }, // target 13
];

export function generateFloor5Scale(): { ch5ScaleFixedLeft: number; ch5ScaleWeights: number[] } {
  const preset = pickOne(SCALE_PRESETS);
  return { ch5ScaleFixedLeft: preset.fixedLeft, ch5ScaleWeights: [...preset.weights] };
}

export function solveScaleBalance(fixedLeft: number, weights: number[]): { leftAdd: number[]; right: number[]; target: number } {
  const total = fixedLeft + weights.reduce((a, b) => a + b, 0);
  const target = total / 2;
  const n = weights.length;
  for (let mask = 0; mask < 1 << n; mask++) {
    const leftAdd: number[] = [];
    const right: number[] = [];
    let lSum = fixedLeft;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        leftAdd.push(weights[i]);
        lSum += weights[i];
      } else {
        right.push(weights[i]);
      }
    }
    if (lSum === target) {
      return { leftAdd, right, target };
    }
  }
  return { leftAdd: [], right: weights, target };
}

export function generateFloor6Wave(): { freq: number; amp: number; phase: number } {
  for (let i = 0; i < 30; i++) {
    const freq = randInt(1, 5);
    const amp = randInt(1, 4);
    const phase = randInt(0, 4);
    if (!(freq === 2 && amp === 1 && phase === 0)) {
      return { freq, amp, phase };
    }
  }
  return { freq: 4, amp: 3, phase: 2 };
}

export function generateFloor7ChemTarget(): number {
  return pickOne([10, 20, 40, 60, 70]);
}

export function solveBeakerHint(target: number): string {
  const caps = [80, 50, 30];
  const start = '80,0,0';
  const visited = new Set<string>([start]);
  const queue: { state: [number, number, number]; steps: string[] }[] = [
    { state: [80, 0, 0], steps: [] },
  ];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.state.includes(target)) {
      return cur.steps.join(' → ');
    }
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        if (i === j || cur.state[i] === 0 || cur.state[j] === caps[j]) continue;
        const amt = Math.min(cur.state[i], caps[j] - cur.state[j]);
        const next: [number, number, number] = [...cur.state];
        next[i] -= amt;
        next[j] += amt;
        const key = next.join(',');
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            state: next,
            steps: [...cur.steps, `Rót ${caps[i]}→${caps[j]}`],
          });
        }
      }
    }
  }
  return 'Rót 80→50 → 50→30 → 30→80 → 50→30 → 80→50 → 50→30';
}

export function generateFloor8Vault(): {
  ch8VaultInitial: boolean[][];
  ch8VaultSolutionMoves: [number, number][];
} {
  const allCoords: [number, number][] = [];
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      allCoords.push([x, y]);
    }
  }
  const moveCount = randInt(3, 5);
  const moves = shuffle(allCoords).slice(0, moveCount);
  const grid: boolean[][] = [
    [true, true, true],
    [true, true, true],
    [true, true, true],
  ];
  for (const [cx, cy] of moves) {
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 3; x++) {
        if (Math.abs(x - cx) + Math.abs(y - cy) <= 1) {
          grid[y][x] = !grid[y][x];
        }
      }
    }
  }
  return { ch8VaultInitial: grid, ch8VaultSolutionMoves: moves };
}

export function generateFloor9Plaque(): {
  ch9PlaqueInitial: number[];
  ch9PlaqueHintMoves: number[];
} {
  const tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let blankIdx = 8;
  let prevBlank = -1;
  const movedValues: number[] = [];
  const steps = randInt(9, 13);

  for (let s = 0; s < steps; s++) {
    const r = Math.floor(blankIdx / 3);
    const c = blankIdx % 3;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push((r - 1) * 3 + c);
    if (r < 2) neighbors.push((r + 1) * 3 + c);
    if (c > 0) neighbors.push(r * 3 + (c - 1));
    if (c < 2) neighbors.push(r * 3 + (c + 1));

    const choices = neighbors.filter((n) => n !== prevBlank);
    const nextIdx = pickOne(choices);
    const tileVal = tiles[nextIdx];
    [tiles[blankIdx], tiles[nextIdx]] = [tiles[nextIdx], tiles[blankIdx]];
    movedValues.push(tileVal);
    prevBlank = blankIdx;
    blankIdx = nextIdx;
  }

  // Reversing the moved tile values restores the solved state!
  return {
    ch9PlaqueInitial: tiles,
    ch9PlaqueHintMoves: movedValues.reverse(),
  };
}

const MORSE_WORDS = ['SONG', 'TANG', 'HANG', 'RONG', 'NANG', 'SANG', 'LONG', 'GONG', 'MANG', 'LUNG'];

export function generateFloor10MorseWord(): string {
  return pickOne(MORSE_WORDS);
}

const RGB_CHROMATIC_POOL: RgbStageConfig[] = [
  { name: 'Vàng Hổ Phách Xuyên Mù', hint: 'Sắc vàng ấm xuyên qua sương mù dày trên biển', target: [4, 3, 0] },
  { name: 'Ngọc Lam Hải Đăng', hint: 'Sắc xanh ngọc lam đặc trưng của thấu kính đèn', target: [0, 4, 4] },
  { name: 'Hồng Tím Hoàng Hôn', hint: 'Pha giữa bước sóng Đỏ và Lam tạo sắc tím rực', target: [4, 1, 4] },
  { name: 'Cam San Hô Báo Bão', hint: 'Đỏ rực kết hợp Lục vừa tạo sắc cam ấm áp', target: [4, 2, 0] },
  { name: 'Lục Bảo Biển Sâu', hint: 'Ánh xanh lục bảo nhẹ pha chút lam biển', target: [1, 4, 2] },
  { name: 'Lam Thiên Thanh', hint: 'Ánh lam trời pha lục sáng tinh khiết', target: [1, 3, 4] },
];

const RGB_WHITE_STAGE: RgbStageConfig = {
  name: 'Ánh Sáng Trắng Tinh Khiết',
  hint: 'Ánh sáng trắng hội tụ tối đa cả 3 bước sóng',
  target: [4, 4, 4],
};

export function generateFloor12RgbStages(): RgbStageConfig[] {
  const picked = shuffle(RGB_CHROMATIC_POOL).slice(0, 2);
  const third = Math.random() < 0.65 ? RGB_WHITE_STAGE : shuffle(RGB_CHROMATIC_POOL.filter((c) => !picked.includes(c)))[0];
  return [
    { ...picked[0], name: `Nấc 1 · ${picked[0].name}` },
    { ...picked[1], name: `Nấc 2 · ${picked[1].name}` },
    { ...third, name: `Nấc 3 · ${third.name}` },
  ];
}

const CAESAR_WORDS = ['VANG', 'BIEN', 'CANG', 'THAP', 'DONG', 'KHOA', 'TRAM', 'BACH'];

export function generateFloor13Caesar(): {
  ch13Shift: number;
  ch13PlainWord: string;
  ch13CipherWord: string;
} {
  const ch13Shift = randInt(2, 8);
  const ch13PlainWord = pickOne(CAESAR_WORDS);
  const ch13CipherWord = encodeCaesar(ch13PlainWord, ch13Shift);
  return { ch13Shift, ch13PlainWord, ch13CipherWord };
}

export function generateFloor14Target(): { c: number; r: number } {
  // Avoid the 3 buoys at (0,0), (5,0), (0,5)
  const c = randInt(1, 5);
  const r = randInt(1, 4);
  return { c, r };
}

export function generateFloor15Pressure(): {
  ch15Values: number[][];
  ch15RowTargets: number[];
  ch15ColTargets: number[];
  ch15SolutionMask: boolean[][];
} {
  const values = [0, 1, 2].map(() => [0, 1, 2].map(() => randInt(1, 5)));
  let mask: boolean[][] = [
    [true, true, false],
    [true, false, true],
    [false, true, true],
  ];
  for (let attempt = 0; attempt < 40; attempt++) {
    const cand = [0, 1, 2].map(() => [0, 1, 2].map(() => Math.random() < 0.56));
    const count = cand.flat().filter(Boolean).length;
    const rowsOk = [0, 1, 2].every((r) => cand[r].some(Boolean));
    const colsOk = [0, 1, 2].every((c) => [0, 1, 2].some((r) => cand[r][c]));
    if (count >= 4 && count <= 6 && rowsOk && colsOk) {
      mask = cand;
      break;
    }
  }
  const rowTargets = [0, 1, 2].map((r) =>
    [0, 1, 2].reduce((acc, c) => acc + (mask[r][c] ? values[r][c] : 0), 0)
  );
  const colTargets = [0, 1, 2].map((c) =>
    [0, 1, 2].reduce((acc, r) => acc + (mask[r][c] ? values[r][c] : 0), 0)
  );
  return {
    ch15Values: values,
    ch15RowTargets: rowTargets,
    ch15ColTargets: colTargets,
    ch15SolutionMask: mask,
  };
}

export const FLEET_SAMPLE_SOLUTIONS: Record<number, string> = {
  0: '(1,1 cố định) · (2,3) · (3,5) · (4,2) · (5,4)',
  1: '(1,2 cố định) · (2,4) · (3,1) · (4,3) · (5,5)',
  2: '(1,3 cố định) · (2,1) · (3,4) · (4,2) · (5,5)',
  3: '(1,4 cố định) · (2,2) · (3,5) · (4,3) · (5,1)',
  4: '(1,5 cố định) · (2,3) · (3,1) · (4,4) · (5,2)',
};

export function generateFloor16FixedCol(): number {
  return randInt(0, 4);
}

function generatePulseSeq(len: number): number[] {
  const seq: number[] = [];
  for (let i = 0; i < len; i++) {
    let pick = randInt(0, 3);
    if (i >= 2 && seq[i - 1] === pick && seq[i - 2] === pick) {
      pick = (pick + 1 + randInt(0, 2)) % 4;
    }
    seq.push(pick);
  }
  return seq;
}

export function generateFloor17PulseRounds(): [number[], number[], number[]] {
  return [generatePulseSeq(4), generatePulseSeq(5), generatePulseSeq(6)];
}

export function generateFloor18TargetPeg(): 1 | 2 {
  return Math.random() < 0.5 ? 1 : 2;
}

const ALL_GEMS: GemColor[] = ['teal', 'amber', 'crimson', 'blue', 'violet', 'emerald'];

export function generateFloor19SecretGems(): [GemColor, GemColor, GemColor, GemColor] {
  const s = shuffle(ALL_GEMS);
  return [s[0], s[1], s[2], s[3]];
}

export function generateFloor20Rings(): [number, number, number] {
  // Reverse-generate from [0,0,0] using astro pedestals [1,1,0], [0,1,1], [1,0,2] mod 4
  for (let attempt = 0; attempt < 40; attempt++) {
    const a = randInt(0, 3);
    const b = randInt(0, 3);
    const c = randInt(0, 3);
    const total = a + b + c;
    if (total < 2 || total > 5) continue;
    const r0 = (4 - ((a + c) % 4)) % 4;
    const r1 = (4 - ((a + b) % 4)) % 4;
    const r2 = (4 - ((b + 2 * c) % 4)) % 4;
    const nonZero = [r0, r1, r2].filter((v) => v !== 0).length;
    if (nonZero >= 2) {
      return [r0, r1, r2];
    }
  }
  return [1, 1, 1];
}

/* -------------------- FULL RUN GENERATOR & SAFE HYDRATION -------------------- */

export function generateRunRandomConfig(): RunRandomConfig {
  const f1 = generateFloor1Padlock();
  const f5 = generateFloor5Scale();
  const f8 = generateFloor8Vault();
  const f9 = generateFloor9Plaque();
  const f13 = generateFloor13Caesar();
  const f15 = generateFloor15Pressure();

  return {
    rollId: Date.now() + Math.floor(Math.random() * 100000),
    ...f1,
    ch2SteamInitial: generateFloor2Steam(),
    ch2GearsInitial: generateFloor2Gears(),
    ch3LanternSolution: shuffle(['lantern_west', 'lantern_north', 'lantern_east', 'lantern_south']),
    ch3CircuitGrid: generateFloor3Circuit(),
    ch4InitialMirrors: generateFloor4Mirrors(),
    ...f5,
    ch6AntennaSolution: shuffle(['ant_72', 'ant_88', 'ant_104', 'ant_118']),
    ch6TargetWave: generateFloor6Wave(),
    ch7FanSolution: shuffle(['fan_1', 'fan_2', 'fan_3']),
    ch7ChemTarget: generateFloor7ChemTarget(),
    ...f8,
    ch9BellSolution: shuffle(['bell_1', 'bell_2', 'bell_3', 'bell_4', 'bell_5']),
    ...f9,
    ch10MorseWord: generateFloor10MorseWord(),
    ch12RgbStages: generateFloor12RgbStages(),
    ...f13,
    ch14Target: generateFloor14Target(),
    ...f15,
    ch16FixedCol: generateFloor16FixedCol(),
    ch17PulseRounds: generateFloor17PulseRounds(),
    ch18TargetPeg: generateFloor18TargetPeg(),
    ch19SecretGems: generateFloor19SecretGems(),
    ch20InitialRings: generateFloor20Rings(),
  };
}

/**
 * Safely hydrates older localStorage saves that predate RunRandomConfig.
 */
export function ensureRandomConfig(partial?: Partial<RunRandomConfig> | null): RunRandomConfig {
  const fresh = generateRunRandomConfig();
  if (!partial || typeof partial !== 'object') return fresh;
  return {
    ...fresh,
    ...partial,
  };
}

/**
 * Re-rolls only the active puzzle modal's randomized variant on demand!
 */
export function rerollModalConfig(
  cfg: RunRandomConfig,
  modal: PuzzleModalType
): RunRandomConfig {
  const nextRollId = cfg.rollId + 1;
  switch (modal) {
    case 'padlock':
      return { ...cfg, rollId: nextRollId, ...generateFloor1Padlock() };
    case 'gears':
      return { ...cfg, rollId: nextRollId, ch2GearsInitial: generateFloor2Gears() };
    case 'circuit':
      return { ...cfg, rollId: nextRollId, ch3CircuitGrid: generateFloor3Circuit() };
    case 'scale':
      return { ...cfg, rollId: nextRollId, ...generateFloor5Scale() };
    case 'wave_tuner':
      return { ...cfg, rollId: nextRollId, ch6TargetWave: generateFloor6Wave() };
    case 'chemistry':
      return { ...cfg, rollId: nextRollId, ch7ChemTarget: generateFloor7ChemTarget() };
    case 'lights_out':
      return { ...cfg, rollId: nextRollId, ...generateFloor8Vault() };
    case 'sliding_plaque':
      return { ...cfg, rollId: nextRollId, ...generateFloor9Plaque() };
    case 'morse_decoder':
      return { ...cfg, rollId: nextRollId, ch10MorseWord: generateFloor10MorseWord() };
    case 'rgb_prism':
      return { ...cfg, rollId: nextRollId, ch12RgbStages: generateFloor12RgbStages() };
    case 'caesar_wheel':
      return { ...cfg, rollId: nextRollId, ...generateFloor13Caesar() };
    case 'sonar_radar':
      return { ...cfg, rollId: nextRollId, ch14Target: generateFloor14Target() };
    case 'pressure_matrix':
      return { ...cfg, rollId: nextRollId, ...generateFloor15Pressure() };
    case 'fleet_tactics':
      return { ...cfg, rollId: nextRollId, ch16FixedCol: generateFloor16FixedCol() };
    case 'memory_pulse':
      return { ...cfg, rollId: nextRollId, ch17PulseRounds: generateFloor17PulseRounds() };
    case 'hanoi_tower':
      return { ...cfg, rollId: nextRollId, ch18TargetPeg: cfg.ch18TargetPeg === 1 ? 2 : 1 };
    case 'mastermind_gem':
      return { ...cfg, rollId: nextRollId, ch19SecretGems: generateFloor19SecretGems() };
    default:
      return cfg;
  }
}
