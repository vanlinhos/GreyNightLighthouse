import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MusicMood, soundEngine } from './audio/soundEngine';
import { Chapter2BoatWorld } from './components/Chapter2BoatWorld';
import { Chapter2IntroCutscene } from './components/Chapter2IntroCutscene';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { DialogueBox } from './components/DialogueBox';
import { EndingScreen } from './components/EndingScreen';
import { DrawerTab, GameHud3D, HudToast } from './components/GameHud3D';
import { IntroCutsceneScreen } from './components/IntroCutsceneScreen';
import { LevelSelectModal } from './components/LevelSelectModal';
import { PuzzleModals } from './components/PuzzleModals';
import { TitleScreen } from './components/TitleScreen';
import {
  CharacterAppearance,
  loadCharacterAppearance,
  saveCharacterAppearance,
} from './game/characterConfig';
import {
  CH1_INITIAL_CRATES,
  CH1_PLATES,
  CH2_STEAM_COORDS,
  CH5_INITIAL_CRATES,
  CH5_PLATES,
  CH7_GAS_X,
  CH8_LASER_X,
  CH10_ARC_X,
  CH11_BRIDGE_TILES,
  CHAPTERS,
  computeCh4LightBeam,
  createInitialProgress,
  getClueEntryForProgress,
  GRID_COLS,
  GRID_ROWS,
  isCh11BridgeTile,
  isDoorUnlockedForChapter,
  isPitTile,
  TOTAL_FLOORS,
} from './game/storyData';
import { MEGA_FLOOR_BY_ID } from './game/megaFloorsData';
import {
  createInitialMegaSideState,
  getMegaSequenceOrder,
  getMegaSideQuest,
  getMegaSideState,
  isMegaFloorRuneTile,
  isMegaSideQuestDone,
} from './game/megaSideQuests';
import {
  ANTENNA_LABELS,
  BELL_LABELS,
  ensureRandomConfig,
  FAN_LABELS,
  formatRadarCoord,
  GEM_LABELS,
  getRadarBuoyDistances,
  LANTERN_LABELS,
  rerollModalConfig,
  solveScaleBalance,
} from './game/randomizer';
import {
  DialogueLine,
  Direction,
  GameProgress,
  GameScreen,
  MirrorAngle,
  PuzzleModalType,
  RoomObject,
  TileCoord,
} from './game/types';
import { CameraMode, Room3DViewport } from './three/Room3DViewport';

const STORAGE_KEY = 'hai_dang_dem_xam_3d_20floors_v1';
const STARS_STORAGE_KEY = 'hai_dang_dem_xam_floor_stars_v1';

function loadCompletedStars(savedSnap: GameProgress | null): Record<number, number> {
  const result: Record<number, number> = {};
  try {
    const raw = localStorage.getItem(STARS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, number>;
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => {
          const id = Number(k);
          if (id >= 1 && id <= TOTAL_FLOORS && typeof v === 'number' && v > 0) {
            result[id] = Math.min(3, Math.max(1, Math.round(v)));
          }
        });
      }
    }
  } catch {
    // Ignore storage errors
  }
  if (savedSnap && savedSnap.chapter > 1) {
    for (let i = 1; i < savedSnap.chapter; i++) {
      if (!result[i]) result[i] = 3;
    }
  }
  return result;
}

function saveCompletedStars(stars: Record<number, number>) {
  try {
    localStorage.setItem(STARS_STORAGE_KEY, JSON.stringify(stars));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedProgress(): GameProgress | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameProgress;
    if (
      parsed &&
      typeof parsed.chapter === 'number' &&
      CHAPTERS[parsed.chapter] &&
      Array.isArray(parsed.ch5Crates) &&
      Array.isArray(parsed.ch20AstroRings)
    ) {
      return {
        ...parsed,
        randomConfig: ensureRandomConfig(parsed.randomConfig),
        megaSeed: typeof parsed.megaSeed === 'number' && parsed.megaSeed > 0 ? parsed.megaSeed : 1337,
        megaPrereqDone: parsed.megaPrereqDone ?? {},
        megaSideState: parsed.megaSideState ?? {},
        megaSolved: parsed.megaSolved ?? {},
        megaRollNonces: parsed.megaRollNonces ?? {},
      };
    }
  } catch {
    return null;
  }
  return null;
}

function saveProgressToStorage(p: GameProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage errors
  }
}

function getObjectAt(chapterId: number, x: number, y: number): RoomObject | null {
  const ch = CHAPTERS[chapterId];
  if (!ch) return null;
  for (const obj of ch.objects) {
    const w = obj.w ?? 1;
    const h = obj.h ?? 1;
    if (x >= obj.x && x < obj.x + w && y >= obj.y && y < obj.y + h) {
      return obj;
    }
  }
  return null;
}

function isTileBlocked(p: GameProgress, x: number, y: number): boolean {
  if (x <= 0 || x >= GRID_COLS - 1 || y <= 1 || y >= GRID_ROWS - 1) return true;
  if (isPitTile(p.chapter, x, y)) return true;

  const obj = getObjectAt(p.chapter, x, y);
  if (obj && obj.solid) return true;

  if (p.chapter === 1) {
    if (p.ch1Crates.some((c) => c.x === x && c.y === y)) return true;
  }

  if (p.chapter === 2) {
    const steamIdx = CH2_STEAM_COORDS.findIndex((s) => s.x === x && s.y === y);
    if (steamIdx !== -1 && p.ch3SteamJets[steamIdx]) return true;
  }

  if (p.chapter === 5) {
    if (p.ch5Crates.some((c) => c.x === x && c.y === y)) return true;
  }

  if (p.chapter === 7 && !p.ch7GasCleared && x === CH7_GAS_X) {
    return true;
  }

  if (p.chapter === 8 && !p.ch8LaserDisabled && x === CH8_LASER_X) {
    return true;
  }

  if (p.chapter === 10 && !(p.ch10Batteries[0] && p.ch10Batteries[1]) && x === CH10_ARC_X) {
    return true;
  }

  if (p.chapter === 11 && !p.ch11BridgeSolved) {
    if (x >= 9) return true;
    if (isCh11BridgeTile(x, y) && p.ch11VisitedTiles.includes(`${x},${y}`)) {
      return true;
    }
  }

  if (p.chapter >= 21 && p.chapter <= 50) {
    const sq = getMegaSideQuest(p.chapter);
    if (sq?.type === 'crates') {
      const st = getMegaSideState(p, p.chapter);
      if ((st.crates ?? []).some((c) => c.x === x && c.y === y)) return true;
    }
    if (sq?.type === 'floor_runes') {
      const st = getMegaSideState(p, p.chapter);
      if (
        !st.done &&
        isMegaFloorRuneTile(p.chapter, x, y) &&
        (st.visitedRunes ?? []).includes(`${x},${y}`)
      ) {
        return true;
      }
    }
  }

  return false;
}

function findShortestPath(
  p: GameProgress,
  start: TileCoord,
  targets: TileCoord[]
): TileCoord[] | null {
  const targetSet = new Set(targets.map((t) => `${t.x},${t.y}`));
  const startKey = `${start.x},${start.y}`;
  if (targetSet.has(startKey)) return [];

  const visited = new Set<string>([startKey]);
  const parent = new Map<string, TileCoord>();
  const queue: TileCoord[] = [start];

  const deltas: TileCoord[] = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const d of deltas) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      if (isTileBlocked(p, nx, ny)) continue;

      visited.add(key);
      parent.set(key, cur);

      if (targetSet.has(key)) {
        const path: TileCoord[] = [];
        let node: TileCoord | undefined = { x: nx, y: ny };
        while (node && `${node.x},${node.y}` !== startKey) {
          path.push(node);
          node = parent.get(`${node.x},${node.y}`);
        }
        return path.reverse();
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function getAdjacentWalkableTiles(p: GameProgress, obj: RoomObject): TileCoord[] {
  const w = obj.w ?? 1;
  const h = obj.h ?? 1;
  const candidates: TileCoord[] = [];
  for (let ox = obj.x; ox < obj.x + w; ox++) {
    for (let oy = obj.y; oy < obj.y + h; oy++) {
      const neighbors = [
        { x: ox, y: oy - 1 },
        { x: ox, y: oy + 1 },
        { x: ox - 1, y: oy },
        { x: ox + 1, y: oy },
      ];
      for (const n of neighbors) {
        const isPlayerHere = n.x === p.playerPos.x && n.y === p.playerPos.y;
        if (isPlayerHere || !isTileBlocked(p, n.x, n.y)) {
          if (!candidates.some((c) => c.x === n.x && c.y === n.y)) {
            candidates.push(n);
          }
        }
      }
    }
  }
  return candidates;
}

export default function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<GameProgress | null>(() =>
    loadSavedProgress()
  );
  const [completedStars, setCompletedStars] = useState<Record<number, number>>(() =>
    loadCompletedStars(loadSavedProgress())
  );
  const [showInGameLevelSelect, setShowInGameLevelSelect] = useState(false);
  const [characterAppearance, setCharacterAppearance] = useState<CharacterAppearance>(() =>
    loadCharacterAppearance()
  );
  const [charSelectIntent, setCharSelectIntent] = useState<
    | { type: 'start_new' }
    | { type: 'select_floor'; floorId: number }
    | { type: 'customize_only' }
  >({ type: 'start_new' });
  const [introNextAction, setIntroNextAction] = useState<'floor_1' | 'title'>('title');
  const [screen, setScreen] = useState<GameScreen>('INTRO_CUTSCENE');
  const [progress, setProgress] = useState<GameProgress>(() => createInitialProgress());
  const [dialogue, setDialogue] = useState<DialogueLine[] | null>(null);
  const [activeModal, setActiveModal] = useState<PuzzleModalType>(null);
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [revealedHints, setRevealedHints] = useState<Record<number, number>>({});
  const [toast, setToast] = useState<HudToast | null>(null);

  const toastTimerRef = useRef<number>(0);
  const toastCounterRef = useRef<number>(0);
  const walkPathRef = useRef<TileCoord[]>([]);
  const pendingInteractObjRef = useRef<RoomObject | null>(null);
  const heldDirRef = useRef<Direction | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const showToast = useCallback(
    (tone: HudToast['tone'], title: string, detail?: string) => {
      window.clearTimeout(toastTimerRef.current);
      const id = ++toastCounterRef.current;
      setToast({ id, tone, title, detail });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur));
      }, 3800);
    },
    []
  );

  useEffect(() => {
    if (screen === 'PLAYING' || screen === 'CHAPTER_TRANSITION') {
      saveProgressToStorage(progress);
      setSavedSnapshot(progress);
    }
  }, [progress, screen]);

  // Auto-award 3 stars whenever the active floor is completed
  useEffect(() => {
    if (screen !== 'PLAYING' && screen !== 'ENDING') return;
    const ch = progress.chapter;
    const floorCleared =
      isDoorUnlockedForChapter(progress) ||
      (ch === 50 && (Boolean(progress.megaSolved?.[50]) || progress.endingType === 'true'));
    if (floorCleared && (completedStars[ch] ?? 0) < 3) {
      setCompletedStars((prev) => {
        const next = { ...prev, [ch]: 3 };
        saveCompletedStars(next);
        return next;
      });
    }
  }, [completedStars, progress, screen]);

  const getMusicMood = useCallback((chapterNum: number, curScreen: GameScreen): MusicMood => {
    if (curScreen === 'ENDING' || chapterNum === 50) return 'sanctuary';
    if (chapterNum >= 41) return 'sanctuary';
    if (chapterNum >= 31) return 'mystery';
    if (chapterNum >= 21) return 'calm';
    if (chapterNum >= 15) return 'sanctuary';
    if (chapterNum >= 7) return 'mystery';
    return 'calm';
  }, []);

  useEffect(() => {
    soundEngine.setMusicMood(getMusicMood(progress.chapter, screen));
  }, [getMusicMood, progress.chapter, screen]);

  useEffect(() => {
    const unlockAudio = () => {
      if (!soundEngine.isMuted()) {
        soundEngine.startMusic(getMusicMood(progress.chapter, screen));
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      soundEngine.stopMusic();
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) {
      soundEngine.startMusic(getMusicMood(progress.chapter, screen));
    }
  };

  const addClue = useCallback(
    (clueId: string) => {
      setProgress((prev) => {
        if (prev.clues.includes(clueId)) return prev;
        const entry = getClueEntryForProgress(clueId, prev);
        if (entry) {
          soundEngine.playClueFound();
          showToast('clue', `Manh mối mới: ${entry.title}`, entry.summary);
        }
        return { ...prev, clues: [...prev.clues, clueId] };
      });
    },
    [showToast]
  );

  const addItem = useCallback((itemId: string) => {
    setProgress((prev) => {
      if (prev.inventory.includes(itemId)) return prev;
      return { ...prev, inventory: [...prev.inventory, itemId] };
    });
  }, []);

  const enterChapter = useCallback(
    (chapterNum: number) => {
      const ch = CHAPTERS[chapterNum];
      if (!ch) return;
      walkPathRef.current = [];
      pendingInteractObjRef.current = null;
      heldDirRef.current = null;
      setActiveDrawer(null);
      soundEngine.playFloorUp();
      soundEngine.startMusic(getMusicMood(chapterNum, 'CHAPTER_TRANSITION'));
      setProgress((prev) => ({
        ...prev,
        chapter: chapterNum,
        playerPos: { ...ch.spawn },
        playerDir: ch.spawnDir,
      }));
      setScreen('CHAPTER_TRANSITION');
    },
    [getMusicMood]
  );

  const startSpecificFloor = (floorId: number) => {
    const fresh = createInitialProgress(floorId);
    setProgress(fresh);
    setRevealedHints({});
    setActiveModal(null);
    setActiveDrawer(null);
    setShowInGameLevelSelect(false);
    setDialogue(null);
    walkPathRef.current = [];
    pendingInteractObjRef.current = null;
    heldDirRef.current = null;
    soundEngine.playFloorUp();
    soundEngine.startMusic(getMusicMood(floorId, 'CHAPTER_TRANSITION'));
    setScreen('CHAPTER_TRANSITION');
  };

  const startNewGame = () => startSpecificFloor(1);

  const openPreGameCharacterSelect = (
    intent:
      | { type: 'start_new' }
      | { type: 'select_floor'; floorId: number }
      | { type: 'customize_only' }
  ) => {
    soundEngine.playSwitchClick();
    setCharSelectIntent(intent);
    setScreen('CHARACTER_SELECT');
  };

  const handleCharacterConfirm = (nextAppearance: CharacterAppearance) => {
    setCharacterAppearance(nextAppearance);
    saveCharacterAppearance(nextAppearance);
    soundEngine.playSwitchClick();
    if (charSelectIntent.type === 'start_new') {
      setIntroNextAction('floor_1');
      soundEngine.startMusic('mystery');
      setScreen('INTRO_CUTSCENE');
    } else if (charSelectIntent.type === 'select_floor') {
      startSpecificFloor(charSelectIntent.floorId);
    } else {
      setScreen('TITLE_MENU');
    }
  };

  const handleIntroFinish = () => {
    if (introNextAction === 'floor_1') {
      startSpecificFloor(1);
    } else {
      setScreen('TITLE_MENU');
    }
  };

  const launchChapter2 = () => {
    soundEngine.playFloorUp();
    soundEngine.startMusic('sanctuary');
    setActiveModal(null);
    setActiveDrawer(null);
    setDialogue(null);
    setScreen('CHAPTER2_INTRO');
  };

  const continueGame = () => {
    if (!savedSnapshot) {
      startNewGame();
      return;
    }
    setProgress(savedSnapshot);
    setActiveModal(null);
    setActiveDrawer(null);
    setDialogue(null);
    walkPathRef.current = [];
    pendingInteractObjRef.current = null;
    heldDirRef.current = null;
    soundEngine.playFloorUp();
    soundEngine.startMusic(getMusicMood(savedSnapshot.chapter, 'PLAYING'));
    setScreen('PLAYING');
  };

  const nearbyObject = useMemo<RoomObject | null>(() => {
    const { playerPos, playerDir, chapter } = progress;
    const dirOffsets: Record<Direction, TileCoord> = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    const faced = dirOffsets[playerDir];
    const direct = getObjectAt(chapter, playerPos.x + faced.x, playerPos.y + faced.y);
    if (direct && direct.kind !== 'pillar') return direct;

    for (const d of Object.values(dirOffsets)) {
      const found = getObjectAt(chapter, playerPos.x + d.x, playerPos.y + d.y);
      if (found && found.kind !== 'pillar') return found;
    }
    return null;
  }, [progress]);

  const triggerCh4DoorOpenDialogue = useCallback(() => {
    showToast(
      'success',
      'Cửa Cầu Nối Lên Tầng 5 Đã Mở!',
      'Đi qua cánh cửa mở ở góc trên phải để tiến sang Tháp Hải Đăng!'
    );
    setDialogue([
      {
        speaker: 'narrator',
        speakerName: 'Cầu Nối Tháp Đèn Khởi Động',
        text: 'Tia sáng phản chiếu qua 4 gương đồng đánh thẳng vào Thấu Kính Xanh! Nguồn điện khẩn cấp bật sáng dọc cầu nối sắt, cánh cửa góc trên phải mở toang dẫn lên 6 tầng bí mật bên trong thân Tháp Hải Đăng!',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hành trình thực sự mới chỉ đi được gần nửa chặng đường! Đừng quên đọc Hộp Đồng Dây Cót, rồi bước qua cửa lên Tầng 5!',
      },
    ]);
  }, [showToast]);

  const triggerCh20ClimaxDialogue = useCallback(() => {
    showToast(
      'success',
      'Cột Ánh Sáng Tầng 20 Bùng Nổ — Mở Tháp Thiên Văn (T21→50)!',
      'Bước qua Thang Máy Lên Tháp Thiên Văn ở góc trên phải để chinh phục 30 tầng mới!'
    );
    setDialogue([
      {
        speaker: 'narrator',
        speakerName: 'Ba Vòng Thiên Văn 3D Đồng Phẳng',
        text: 'Cả 3 Vòng Đồng Thiên Văn quanh Siêu Lăng Kính khóa chặt ở góc 0°! Một cột sáng ngọc lam khổng lồ bùng lên, làm lộ ra cánh cửa Thang Máy Lên Tháp Thiên Văn (Tầng 21) ẩn sâu trong vòm đá!',
      },
      {
        speaker: 'keeper',
        speakerName: 'Lời nhắn bí mật · Ông Lâm',
        text: '"Xuất sắc lắm! Phía trên Vòm Kính vẫn còn 30 tầng Tháp Thiên Văn cổ (Tầng 21 → 50) với hàng loạt cơ cấu bí ẩn mới. Hãy bước vào thang máy góc trên phải để chinh phục Đỉnh Thiên Cực Tầng 50!"',
      },
    ]);
  }, [showToast]);

  // Core object interaction handler across ALL 10 FLOORS
  const handleInteractObject = useCallback(
    (obj: RoomObject) => {
      const p = progressRef.current;
      if (obj.kind === 'pillar') return;
      soundEngine.playDialClick();

      /* -------- FLOORS 21–50 (HANDLED FIRST SO FLOOR 1–20 KIND CHECKS NEVER INTERFERE) -------- */
      if (p.chapter >= 21 && p.chapter <= 50) {
        const megaSpec = MEGA_FLOOR_BY_ID[p.chapter];
        if (!megaSpec) return;
        const sq = getMegaSideQuest(megaSpec.id);

        if (obj.id === `m${megaSpec.id}_scroll`) {
          addClue(megaSpec.clueId);
          if (sq?.type === 'sequence' && sq.items) {
            const order = getMegaSequenceOrder(megaSpec.id, p.megaSeed ?? 1337);
            const seqNames = order.map((i) => sq.items![i]?.label ?? `#${i + 1}`).join(' → ');
            setDialogue([
              {
                speaker: 'narrator',
                speakerName: megaSpec.clueTitle,
                text: `Thứ tự kích hoạt ${sq.items.length} cơ cấu lượt này: ${seqNames}.`,
              },
              {
                speaker: 'narrator',
                speakerName: `Quy tắc · ${megaSpec.consoleLabel}`,
                text: `${megaSpec.clueSummary} ${megaSpec.clueExcerpt}`,
              },
            ]);
          } else {
            setDialogue([
              {
                speaker: 'narrator',
                speakerName: megaSpec.clueTitle,
                text: `${megaSpec.clueSummary} ${megaSpec.clueExcerpt}`,
              },
            ]);
          }
          return;
        }

        const sqPrefix = `m${megaSpec.id}_sq_`;
        if (sq && obj.id.startsWith(sqPrefix)) {
          const itemIdx = Number(obj.id.slice(sqPrefix.length));
          const st = getMegaSideState(p, megaSpec.id);

          if (sq.type === 'sequence' && sq.items) {
            if (st.done) {
              showToast(
                'success',
                'Chuỗi kích hoạt đã hoàn tất!',
                `Tiến tới ${megaSpec.consoleLabel} ở giữa phòng để giải đố chính.`
              );
              return;
            }
            const order = getMegaSequenceOrder(megaSpec.id, p.megaSeed ?? 1337);
            const curSeq = st.seqProgress ?? [];
            if (curSeq.includes(itemIdx)) {
              showToast(
                'clue',
                `${obj.label} đã được bật (${curSeq.length}/${order.length})`,
                'Hãy kích hoạt trụ kế tiếp theo đúng thứ tự.'
              );
              return;
            }
            if (order[curSeq.length] === itemIdx) {
              const nextSeq = [...curSeq, itemIdx];
              const doneNow = nextSeq.length >= order.length;
              soundEngine.playBellNote(nextSeq.length - 1);
              if (doneNow) {
                soundEngine.playSuccess();
                showToast('success', 'Chuỗi kích hoạt hoàn hảo!', sq.unlockMessage);
              } else {
                showToast(
                  'success',
                  `Chính xác: ${obj.label} (${nextSeq.length}/${order.length})`,
                  'Tiếp tục bật trụ kế tiếp theo đúng thứ tự.'
                );
              }
              setProgress((prev) => ({
                ...prev,
                megaSideState: {
                  ...prev.megaSideState,
                  [megaSpec.id]: {
                    ...getMegaSideState(prev, megaSpec.id),
                    seqProgress: nextSeq,
                    done: doneNow,
                  },
                },
              }));
            } else {
              soundEngine.playError();
              showToast(
                'warning',
                `Sai thứ tự! Chuỗi đã đặt lại (0/${order.length})`,
                `Đọc ${megaSpec.scrollLabel} ở góc trên trái (hoặc Sổ tay) để xem đúng thứ tự.`
              );
              setProgress((prev) => ({
                ...prev,
                megaSideState: {
                  ...prev.megaSideState,
                  [megaSpec.id]: {
                    ...getMegaSideState(prev, megaSpec.id),
                    seqProgress: [],
                    done: false,
                  },
                },
              }));
            }
            return;
          }

          if (sq.type === 'valves' && sq.items) {
            if (st.done) {
              showToast(
                'success',
                'Cả 3 tụ nguồn đã ổn định xanh!',
                `Tiến tới ${megaSpec.consoleLabel} ở giữa phòng.`
              );
              return;
            }
            soundEngine.playValveTurn();
            const curNodes = [...(st.valveNodes ?? [false, true, false])] as [boolean, boolean, boolean];
            const toggles = sq.items[itemIdx]?.toggles ?? [];
            for (const t of toggles) {
              curNodes[t] = !curNodes[t];
            }
            const allGreen = curNodes[0] && curNodes[1] && curNodes[2];
            const names = sq.nodeNames ?? ['Tụ 1', 'Tụ 2', 'Tụ 3'];
            const statusStr = names
              .map((nm, i) => `${nm}: ${curNodes[i] ? 'Xanh ✓' : 'Đỏ ✕'}`)
              .join(' · ');
            if (allGreen) {
              soundEngine.playSuccess();
              showToast('success', 'Cả 3 tụ nguồn đã xanh (3/3)!', sq.unlockMessage);
            } else {
              showToast('clue', `Đã gạt ${obj.label}`, statusStr);
            }
            setProgress((prev) => ({
              ...prev,
              megaSideState: {
                ...prev.megaSideState,
                [megaSpec.id]: {
                  ...getMegaSideState(prev, megaSpec.id),
                  valveNodes: curNodes,
                  done: allGreen,
                },
              },
            }));
            return;
          }

          if (sq.type === 'collect' && sq.items) {
            const curCol = st.collected ?? [];
            if (st.done || curCol.includes(itemIdx)) {
              showToast(
                'clue',
                `Đã thu thập ${obj.label}`,
                st.done
                  ? `Đã đủ 3/3! Tiến tới ${megaSpec.consoleLabel} ở giữa phòng.`
                  : 'Hãy tìm các vật phẩm phát sáng còn lại quanh phòng.'
              );
              return;
            }
            const nextCol = [...curCol, itemIdx];
            const doneNow = nextCol.length >= sq.items.length;
            soundEngine.playBellNote(nextCol.length);
            if (doneNow) {
              soundEngine.playSuccess();
              showToast('success', `Thu thập đủ ${sq.items.length}/${sq.items.length}!`, sq.unlockMessage);
            } else {
              showToast(
                'success',
                `Đã nhặt ${obj.label} (${nextCol.length}/${sq.items.length})`,
                'Tìm tiếp các vật phẩm phát sáng còn lại quanh phòng.'
              );
            }
            setProgress((prev) => ({
              ...prev,
              megaSideState: {
                ...prev.megaSideState,
                [megaSpec.id]: {
                  ...getMegaSideState(prev, megaSpec.id),
                  collected: nextCol,
                  done: doneNow,
                },
              },
            }));
            return;
          }

          if (sq.type === 'mirrors_3d' && sq.items) {
            if (st.done) {
              showToast(
                'success',
                'Cả 3 trụ xoay đã đồng bộ 0°!',
                `Tiến tới ${megaSpec.consoleLabel} ở giữa phòng.`
              );
              return;
            }
            soundEngine.playGyroRotate();
            const curAngles = [...(st.beaconAngles ?? [0, 0, 0])] as [number, number, number];
            const deltas = sq.items[itemIdx]?.deltas ?? [1, 0, 0];
            const nextAngles: [number, number, number] = [
              (curAngles[0] + deltas[0]) % 4,
              (curAngles[1] + deltas[1]) % 4,
              (curAngles[2] + deltas[2]) % 4,
            ];
            const allZero = nextAngles[0] === 0 && nextAngles[1] === 0 && nextAngles[2] === 0;
            if (allZero) {
              soundEngine.playSuccess();
              showToast('success', 'Đồng bộ chuẩn 0° (3/3)!', sq.unlockMessage);
            } else {
              showToast(
                'clue',
                `Đã xoay ${obj.label}`,
                `Góc hiện tại: ${nextAngles.map((a, i) => `Trụ ${i + 1}: ${a * 90}°`).join(' · ')}`
              );
            }
            setProgress((prev) => ({
              ...prev,
              megaSideState: {
                ...prev.megaSideState,
                [megaSpec.id]: {
                  ...getMegaSideState(prev, megaSpec.id),
                  beaconAngles: nextAngles,
                  done: allZero,
                },
              },
            }));
            return;
          }
        }

        if (obj.id === `m${megaSpec.id}_console`) {
          if (sq && !isMegaSideQuestDone(p, megaSpec.id)) {
            showToast(
              'warning',
              `${megaSpec.consoleLabel} chưa mở khóa`,
              `Hãy hoàn thành nhiệm vụ phòng 3D trước: ${sq.taskSummary}!`
            );
            return;
          }
          if (p.megaSolved?.[megaSpec.id]) {
            showToast(
              'success',
              `Đã giải xong ${megaSpec.consoleLabel}!`,
              megaSpec.isGrandFinale
                ? 'Tới Đài Điện Báo Đại Kết Cục (50/50) ở góc trên phải để hoàn tất phá án!'
                : `Bước qua ${megaSpec.doorLabel} ở góc trên phải!`
            );
            return;
          }
          setActiveModal('mega_puzzle');
          return;
        }

        if (obj.id === `hatch_ch${megaSpec.id}`) {
          if (!p.megaSolved?.[megaSpec.id]) {
            showToast(
              'warning',
              `${megaSpec.doorLabel} đang khóa`,
              `Hãy hoàn tất ${megaSpec.consoleLabel} ở giữa phòng trước!`
            );
          } else {
            enterChapter(megaSpec.id + 1);
          }
          return;
        }

        if (obj.id === 'telegraph_final_50') {
          if (!p.megaSolved?.[50]) {
            showToast(
              'warning',
              'Đài Điện Báo Đại Kết Cục chưa có nguồn',
              'Hãy căn chỉnh 3 Trụ Sao Thiên Cực về 0° và giải Khóa Thiên Cực Master 3×3 giữa phòng trước!'
            );
          } else {
            setActiveModal('deduction');
          }
          return;
        }
        return;
      }

      const cfg = p.randomConfig;

      /* -------- FLOOR 1 -------- */
      if (obj.id === 'desk_log') {
        addClue('clue_logbook');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Nhật ký trực gác · 14/09/1987',
            text: `"Đêm 14/09/1987. Tàu Sông Hậu phát tín hiệu cầu cứu lúc ${cfg.ch1Hour} giờ. Cơn bão số ${cfg.ch1Storm} ập thẳng vào rạn Đá Đen. Tôi vừa kiểm tra nguồn điện phụ thì nghe tiếng bước chân lạ ngoài hành lang..."`,
          },
          {
            speaker: 'minh',
            speakerName: 'Minh · Lưu trữ Hàng hải',
            text: `Ghi chép dừng đột ngột ở đây. Mình đã ghi mốc ${cfg.ch1Hour} giờ và cơn bão số ${cfg.ch1Storm} vào Sổ tay.`,
          },
        ]);
        return;
      }

      if (obj.id === 'photo_frame') {
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bức ảnh cũ trên giá gỗ',
            text: 'Tấm ảnh đen trắng chụp con tàu chở hàng Sông Hậu cập cảng năm 1986. Phía sau mặt kính có dòng chữ mờ: "Chuyến hàng cuối — tuyệt mật".',
          },
        ]);
        return;
      }

      if (obj.id === 'clock_wall') {
        addClue('clue_clock');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Đồng hồ quả lắc',
            text: `Mặt kính đồng hồ vỡ nứt. Hai kim dừng chết cứng đúng ${cfg.ch1Hour} giờ ${cfg.ch1Storm} phút — không hề nhúc nhích suốt 7 năm qua.`,
          },
        ]);
        return;
      }

      if (obj.id === 'radio_set') {
        if (!p.ch1PowerRestored) {
          showToast(
            'warning',
            'Radio chưa có điện',
            'Đẩy 2 thùng gỗ lên 2 tấm công tắc đồng trên sàn để cấp nguồn.'
          );
          setDialogue([
            {
              speaker: 'minh',
              speakerName: 'Minh · Lưu trữ Hàng hải',
              text: 'Chiếc Radio tắt ngúm. Mình cần đẩy 2 thùng gỗ nặng đè lên 2 tấm công tắc vàng trên sàn.',
            },
          ]);
        } else {
          addClue('clue_radio_code');
          setDialogue([
            {
              speaker: 'radio',
              speakerName: 'Tín hiệu Radio ghi sẵn · Ông Lâm',
              text: '"Rè... rè... Mật mã mở cửa lên Tầng 2 gồm 4 chữ số: ghép GIỜ tàu Sông Hậu gọi cứu nạn với SỐ HIỆU cơn bão đêm đó..."',
            },
          ]);
        }
        return;
      }

      if (obj.id === 'hatch_ch1') {
        if (p.ch1HatchUnlocked) enterChapter(2);
        else setActiveModal('padlock');
        return;
      }

      /* -------- FLOOR 2 -------- */
      if (obj.id === 'pipe_diagram') {
        addClue('clue_pipe_diagram');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Sơ đồ 3 van hơi nước',
            text: 'Van A đảo trạng thái Ống 1 & 2 · Van B đảo Ống 2 & 3 · Van C đảo cả 3 ống 1, 2 & 3. Tắt sạch cả 3 ống để đi qua cầu sắt.',
          },
        ]);
        return;
      }

      if (p.chapter === 2 && obj.kind === 'valve') {
        const vIdx = obj.meta?.valveIndex ?? 0;
        soundEngine.playValveTurn();
        setProgress((prev) => {
          const nextJets: [boolean, boolean, boolean] = [...prev.ch3SteamJets];
          if (vIdx === 0) {
            nextJets[0] = !nextJets[0];
            nextJets[1] = !nextJets[1];
          } else if (vIdx === 1) {
            nextJets[1] = !nextJets[1];
            nextJets[2] = !nextJets[2];
          } else {
            nextJets[0] = !nextJets[0];
            nextJets[1] = !nextJets[1];
            nextJets[2] = !nextJets[2];
          }
          const allOff = !nextJets[0] && !nextJets[1] && !nextJets[2];
          if (allOff) {
            soundEngine.playSuccess();
            showToast('success', 'Cầu sắt đã thông thoáng!', 'Cả 3 vòi hơi nóng đã tắt. Hãy đi qua cầu!');
          } else {
            const activeNums = nextJets
              .map((on, i) => (on ? `Ống ${i + 1}` : null))
              .filter(Boolean)
              .join(', ');
            showToast('clue', `Đã vặn ${obj.label}`, `Đang phun hơi: ${activeNums}`);
          }
          return { ...prev, ch3SteamJets: nextJets };
        });
        return;
      }

      if (obj.id === 'tape_recorder') {
        addClue('clue_tape_confession');
        addItem('keeper_tape');
        setProgress((prev) => ({ ...prev, ch3TapeHeard: true }));
        setDialogue([
          {
            speaker: 'keeper',
            speakerName: 'Cuộn băng 1987 · Ông Lâm',
            text: '"Tàu Sông Hậu chở kiện vàng mật bị biển thủ. Thanh tra cảng Trần Vỹ đã phá bánh răng máy phát để tắt đèn hải đăng cho tàu va vào rạn Đá Đen..."',
          },
        ]);
        return;
      }

      if (obj.id === 'gear_box') {
        if (p.ch3GearsSolved) {
          showToast('success', 'Máy phát đã chạy êm', 'Cửa Lên Tầng 3 ở góc trên phải đã mở toang!');
        } else {
          setActiveModal('gears');
        }
        return;
      }

      if (obj.id === 'stairs_ch2') {
        if (!p.ch3GearsSolved) {
          showToast('warning', 'Cửa Lên Tầng 3 đang khóa', 'Hãy sửa Tủ Bánh Răng Động Cơ để mở cửa.');
        } else {
          enterChapter(3);
        }
        return;
      }

      /* -------- FLOOR 3 -------- */
      if (obj.id === 'burned_letter') {
        addClue('clue_burned_letter');
        const seqStr = cfg.ch3LanternSolution.map((id) => LANTERN_LABELS[id] ?? id).join(' → ');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bức thư cháy dở',
            text: `"Muốn mở ngăn mạch ẩn, hãy thắp 4 ngọn đèn la bàn theo vòng: ${seqStr}."`,
          },
        ]);
        return;
      }

      if (obj.id === 'map_table') {
        addClue('clue_sea_chart');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bàn Hải Đồ Hàng Hải',
            text: 'Tuyến luồng an toàn phía Đông bị gạch chéo bằng mực đỏ, vẽ mũi tên dẫn thẳng con tàu Sông Hậu vào rạn Đá Đen.',
          },
        ]);
        return;
      }

      if (p.chapter === 3 && obj.kind === 'lantern') {
        if (p.ch2LanternsSolved) {
          showToast('success', '4 đèn la bàn đã sáng đủ', 'Kiểm tra Hộp Mạch Cầu Chì ở tường trên bên phải.');
          return;
        }
        const currentSeq = p.ch2LanternOrder;
        if (currentSeq.includes(obj.id)) {
          showToast('clue', `${obj.label} đang cháy sáng`, `Tiến độ: ${currentSeq.length}/4 đèn la bàn.`);
          return;
        }
        const expectedId = cfg.ch3LanternSolution[currentSeq.length];
        if (obj.id === expectedId) {
          const nextSeq = [...currentSeq, obj.id];
          soundEngine.playLanternLight(currentSeq.length);
          if (nextSeq.length === cfg.ch3LanternSolution.length) {
            soundEngine.playSuccess();
            setProgress((prev) => ({
              ...prev,
              ch2LanternOrder: nextSeq,
              ch2LanternsSolved: true,
            }));
            showToast('success', 'Đã thắp đủ 4 đèn la bàn!', 'Nắp Hộp Mạch Cầu Chì vừa bật mở.');
          } else {
            setProgress((prev) => ({ ...prev, ch2LanternOrder: nextSeq }));
            showToast('success', `Đã thắp ${obj.label} (${nextSeq.length}/4)`, 'Chính xác!');
          }
        } else {
          soundEngine.playError();
          setProgress((prev) => ({ ...prev, ch2LanternOrder: [] }));
          showToast('warning', 'Sai thứ tự la bàn!', 'Hãy xem lại Bức Thư Cháy Dở trong phòng hoặc mở Gợi ý.');
        }
        return;
      }

      if (obj.id === 'circuit_box') {
        if (!p.ch2LanternsSolved) {
          showToast('warning', 'Hộp Mạch đang bị khóa', 'Thắp sáng 4 ngọn đèn la bàn theo đúng thứ tự trước.');
        } else if (p.ch2CircuitSolved) {
          showToast('success', 'Mạch điện đã thông', 'Quay lại Tủ Kính Trưng Bày lấy Thấu Kính Xanh.');
        } else {
          setActiveModal('circuit');
        }
        return;
      }

      if (obj.id === 'display_case') {
        if (!p.ch2CircuitSolved) {
          showToast('warning', 'Tủ Kính đang khóa điện từ', 'Nối thông mạch điện tại Hộp Mạch Cầu Chì trước.');
        } else if (!p.ch2LensTaken) {
          soundEngine.playSuccess();
          addItem('blue_lens');
          setProgress((prev) => ({ ...prev, ch2LensTaken: true }));
          showToast(
            'success',
            'Cửa Lên Tầng 4 Đã Mở!',
            'Đã lấy Thấu Kính Xanh. Bước qua cửa ở góc trên phải lên Boong Quang Học!'
          );
        } else {
          showToast('clue', 'Tủ kính đã trống', 'Thấu Kính Xanh đang ở trong túi đồ.');
        }
        return;
      }

      if (obj.id === 'ladder_ch3') {
        if (!p.ch2LensTaken) {
          showToast('warning', 'Cửa Lên Tầng 4 đang khóa', 'Lấy Thấu Kính Xanh trong Tủ Kính để mở cửa.');
        } else {
          enterChapter(4);
        }
        return;
      }

      /* -------- FLOOR 4 -------- */
      if (obj.id === 'emitter_lamp') {
        showToast('clue', 'Đèn Nguồn Chính', 'Xoay 4 gương đồng để dẫn tia sáng 3D vào Lăng Kính giữa phòng.');
        return;
      }

      if (obj.id === 'keeper_box') {
        addClue('clue_spring_timer');
        addItem('spring_note');
        setDialogue([
          {
            speaker: 'keeper',
            speakerName: 'Mảnh giấy trong Hộp Đồng · Ông Lâm',
            text: '"Tôi đã chế bộ dây cót hẹn giờ 7 năm gắn vào đèn phụ. Khi kích hoạt chùm sáng ở đây, cầu nối sang thân Tháp Hải Đăng sẽ mở ra — toàn bộ bằng chứng tôi giấu dọc lên tới Tầng 10!"',
          },
        ]);
        return;
      }

      if (obj.id === 'fresnel_core') {
        if (!p.ch4LensInstalled) {
          soundEngine.playSwitchClick();
          const { hitsFresnel } = computeCh4LightBeam(p.ch4Mirrors);
          if (hitsFresnel) {
            soundEngine.playSuccess();
            soundEngine.playThunder();
            setProgress((prev) => ({
              ...prev,
              ch4LensInstalled: true,
              ch4PrismLit: true,
              ch4KeeperMet: true,
            }));
            triggerCh4DoorOpenDialogue();
          } else {
            setProgress((prev) => ({ ...prev, ch4LensInstalled: true }));
            showToast(
              'success',
              'Đã lắp Thấu Kính Xanh Fresnel',
              'Giờ xoay 4 gương đồng dẫn chùm sáng 3D chiếu trúng vào trung tâm.'
            );
          }
        } else if (!p.ch4PrismLit) {
          showToast('clue', 'Lăng Kính đang chờ chùm sáng', 'Xoay 4 tấm gương đồng quanh phòng.');
        } else {
          showToast('success', 'Lăng Kính đã sáng!', 'Bước qua Cửa Cầu Nối ở góc trên phải để lên Tầng 5!');
        }
        return;
      }

      if (p.chapter === 4 && obj.kind === 'mirror') {
        const mIdx = obj.meta?.mirrorIndex ?? 0;
        soundEngine.playMirrorRotate();
        setProgress((prev) => {
          const nextMirrors: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle] = [
            ...prev.ch4Mirrors,
          ];
          nextMirrors[mIdx] = nextMirrors[mIdx] === '/' ? '\\' : '/';
          const { hitsFresnel } = computeCh4LightBeam(nextMirrors);
          const litNow = prev.ch4LensInstalled && hitsFresnel;
          if (litNow && !prev.ch4PrismLit) {
            soundEngine.playSuccess();
            soundEngine.playThunder();
            window.setTimeout(() => triggerCh4DoorOpenDialogue(), 250);
          } else if (hitsFresnel && !prev.ch4LensInstalled) {
            showToast('clue', 'Chùm sáng đã chạm trung tâm!', 'Lắp Thấu Kính Xanh vào Lăng Kính để kích hoạt.');
          } else {
            showToast('clue', `Đã xoay ${obj.label} sang góc ${nextMirrors[mIdx]}`, 'Quan sát tia sáng 3D để nối tiếp.');
          }
          return {
            ...prev,
            ch4Mirrors: nextMirrors,
            ch4PrismLit: prev.ch4PrismLit || litNow,
            ch4KeeperMet: prev.ch4KeeperMet || litNow,
          };
        });
        return;
      }

      if (obj.id === 'hatch_ch4') {
        if (!p.ch4PrismLit) {
          showToast('warning', 'Cửa Cầu Nối Lên Tầng 5 đang khóa', 'Hãy lắp Thấu Kính Xanh và dẫn chùm sáng vào Lăng Kính trước.');
        } else {
          enterChapter(5);
        }
        return;
      }

      /* -------- FLOOR 5 (3-Crate Sokoban + Hydraulic Scale) -------- */
      if (obj.id === 'manifest_desk') {
        addClue('clue_manifest');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bảng kê hàng hóa tuyệt mật · 1987',
            text: '"Số kiện 06, tổng trọng lượng 240 kg vàng thỏi niêm phong — đổi nhãn thành hàng cứu trợ bão theo lệnh Phòng Thanh Tra Cảng."',
          },
          {
            speaker: 'minh',
            speakerName: 'Minh · Lưu trữ Hàng hải',
            text: 'Đúng 6 hòm vàng! Hóa ra toàn bộ hồ sơ cứu trợ đều là vỏ bọc của Trần Vỹ.',
          },
        ]);
        return;
      }

      if (obj.id === 'scale_station') {
        if (!p.ch5LiftPowered) {
          showToast(
            'warning',
            'Cân Thủy Lực chưa đủ áp lực',
            'Hãy đẩy đủ cả 3 thùng gỗ lên 3 tấm cân đồng trên sàn trước!'
          );
        } else if (p.ch5ScaleSolved) {
          showToast('success', 'Cân Thủy Lực đã cân bằng!', 'Cửa Lên Tầng 6 ở góc trên phải đã mở!');
        } else {
          setActiveModal('scale');
        }
        return;
      }

      if (obj.id === 'hatch_ch5') {
        if (!p.ch5ScaleSolved) {
          showToast('warning', 'Cửa Lên Tầng 6 đang khóa', 'Hãy giải Cân Quả Tạ Thủy Lực bên phải để mở cửa.');
        } else {
          enterChapter(6);
        }
        return;
      }

      /* -------- FLOOR 6 (4 Radio Antennas + Oscilloscope Wave Tuner) -------- */
      if (obj.id === 'freq_board') {
        addClue('clue_freq_guide');
        const antSeq = cfg.ch6AntennaSolution.map((id) => ANTENNA_LABELS[id] ?? id).join(' → ');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Sổ mã sóng ngắn 1987',
            text: `"Kích hoạt 4 trụ ăng-ten theo đúng mã tần số lượt này: ${antSeq} để cấp tín hiệu cho Máy Dò Sóng 1987."`,
          },
        ]);
        return;
      }

      if (p.chapter === 6 && obj.kind === 'antenna_tower') {
        if (p.ch6AntennasSolved) {
          showToast('success', 'Cả 4 trụ ăng-ten đã hoạt động', 'Tiến tới Máy Dò Sóng 1987 ở giữa khoang!');
          return;
        }
        const cur = p.ch6AntennaOrder;
        if (cur.includes(obj.id)) {
          showToast('clue', `${obj.label} đã bật`, `Tiến độ: ${cur.length}/4 trụ ăng-ten.`);
          return;
        }
        const expected = cfg.ch6AntennaSolution[cur.length];
        if (obj.id === expected) {
          const next = [...cur, obj.id];
          soundEngine.playLanternLight(cur.length);
          if (next.length === cfg.ch6AntennaSolution.length) {
            soundEngine.playSuccess();
            setProgress((prev) => ({
              ...prev,
              ch6AntennaOrder: next,
              ch6AntennasSolved: true,
            }));
            showToast('success', 'Đã đồng bộ 4 trụ ăng-ten!', 'Máy Dò Sóng 1987 giữa phòng đã sẵn sàng giải mã!');
          } else {
            setProgress((prev) => ({ ...prev, ch6AntennaOrder: next }));
            showToast('success', `Đã kích hoạt ${obj.label} (${next.length}/4)`, 'Chính xác! Chọn trụ ăng-ten tiếp theo trong danh sách.');
          }
        } else {
          soundEngine.playError();
          setProgress((prev) => ({ ...prev, ch6AntennaOrder: [] }));
          showToast('warning', 'Sai thứ tự tần số!', 'Hãy xem lại Bảng Tần Số ở góc trên trái hoặc mở Gợi ý.');
        }
        return;
      }

      if (obj.id === 'wave_console') {
        if (!p.ch6AntennasSolved) {
          showToast('warning', 'Chưa có tín hiệu ăng-ten', 'Hãy đọc Bảng Tần Số và kích hoạt đủ 4 trụ ăng-ten đúng thứ tự trước.');
        } else if (p.ch6WaveSolved) {
          showToast('success', 'Đã giải mã sóng 1987', 'Cửa Lên Tầng 7 ở góc trên phải đã mở toang!');
        } else {
          setActiveModal('wave_tuner');
        }
        return;
      }

      if (obj.id === 'hatch_ch6') {
        if (!p.ch6WaveSolved) {
          showToast('warning', 'Cửa Lên Tầng 7 đang khóa', 'Hãy dò sóng tại Máy Dò Sóng 1987 để mở cửa.');
        } else {
          enterChapter(7);
        }
        return;
      }

      /* -------- FLOOR 7 (3 Exhaust Fans + Precision Beaker Chemistry) -------- */
      if (obj.id === 'vent_manual') {
        addClue('clue_medical_log');
        const fanSeq = cfg.ch7FanSolution.map((id) => FAN_LABELS[id] ?? id).join(' → ');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Sổ tay Y tế & Quy trình Lọc Khí',
            text: `"Khởi động 3 Quạt Hút Khí theo đúng thứ tự: ${fanSeq} để hút sạch khí lưu huỳnh, sau đó pha chính xác ${cfg.ch7ChemTarget} ml dung dịch tẩy rỉ."`,
          },
        ]);
        return;
      }

      if (p.chapter === 7 && obj.kind === 'vent_fan') {
        if (p.ch7GasCleared) {
          showToast('success', 'Khí độc đã tan sạch!', `Qua bên phải pha dung dịch ${cfg.ch7ChemTarget} ml tại Bàn Hóa Chất.`);
          return;
        }
        const cur = p.ch7FanOrder;
        if (cur.includes(obj.id)) {
          showToast('clue', `${obj.label} đang chạy`, `Tiến độ: ${cur.length}/3 quạt hút.`);
          return;
        }
        const expected = cfg.ch7FanSolution[cur.length];
        if (obj.id === expected) {
          const next = [...cur, obj.id];
          soundEngine.playValveTurn();
          if (next.length === cfg.ch7FanSolution.length) {
            soundEngine.playSuccess();
            setProgress((prev) => ({
              ...prev,
              ch7FanOrder: next,
              ch7GasCleared: true,
            }));
            showToast(
              'success',
              'Bức tường khí độc đã tan sạch!',
              `Giờ bạn có thể đi qua bên phải pha chế dung dịch ${cfg.ch7ChemTarget} ml!`
            );
          } else {
            setProgress((prev) => ({ ...prev, ch7FanOrder: next }));
            showToast('success', `Đã bật ${obj.label} (${next.length}/3)`, 'Khí lưu huỳnh đang loãng dần!');
          }
        } else {
          soundEngine.playError();
          setProgress((prev) => ({ ...prev, ch7FanOrder: [] }));
          showToast('warning', 'Áp suất hút bị đảo ngược!', 'Hãy đọc Sổ Tay Y Tế ở góc trên trái hoặc mở Gợi ý.');
        }
        return;
      }

      if (obj.id === 'chem_bench') {
        if (p.ch7ChemSolved) {
          showToast('success', `Đã pha xong dung dịch ${cfg.ch7ChemTarget} ml`, 'Cửa Lên Tầng 8 đã mở toang!');
        } else {
          setActiveModal('chemistry');
        }
        return;
      }

      if (obj.id === 'hatch_ch7') {
        if (!p.ch7ChemSolved) {
          showToast('warning', 'Cửa Lên Tầng 8 bị rỉ sét kẹt cứng', `Hãy pha đúng ${cfg.ch7ChemTarget} ml dung dịch tẩy rỉ tại Bàn Hóa Chất.`);
        } else {
          enterChapter(8);
        }
        return;
      }

      /* -------- FLOOR 8 (2 Security Breakers + 3x3 Lights-Out Vault) -------- */
      if (obj.id === 'ledger_desk') {
        addClue('clue_laser_note');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Mật thư hệ thống bảo vệ két',
            text: '"Hàng rào tia đỏ ngăn lối sang Két Sắt được nuôi bởi 2 cầu dao độc lập (A và B). Gạt cả hai cầu dao để ngắt nguồn tia, sau đó giải bảng khóa điện từ 3×3!"',
          },
        ]);
        return;
      }

      if (p.chapter === 8 && obj.kind === 'breaker_switch') {
        const bIdx = obj.meta?.breakerIndex ?? 0;
        if (p.ch8Breakers[bIdx]) {
          showToast('clue', `${obj.label} đã được ngắt`, p.ch8LaserDisabled ? 'Tia bảo vệ đã tắt!' : 'Hãy gạt cầu dao còn lại.');
          return;
        }
        soundEngine.playSwitchClick();
        setProgress((prev) => {
          const nextB: [boolean, boolean] = [...prev.ch8Breakers];
          nextB[bIdx] = true;
          const bothOff = nextB[0] && nextB[1];
          if (bothOff) {
            soundEngine.playLaserOff();
            showToast(
              'success',
              'Hàng rào tia đỏ đã ngắt hoàn toàn!',
              'Tiến sang bên phải giải bảng khóa 3×3 mở Két Sắt Sông Hậu!'
            );
          } else {
            showToast('success', `Đã gạt ${obj.label} (1/2)`, 'Gạt nốt cầu dao an ninh còn lại để tắt hàng rào tia.');
          }
          return { ...prev, ch8Breakers: nextB, ch8LaserDisabled: bothOff };
        });
        return;
      }

      if (obj.id === 'vault_door') {
        if (p.ch8VaultSolved) {
          showToast('success', 'Két Sắt đã mở!', 'Bước qua Cửa Lên Tầng 9 ở góc trên phải!');
        } else {
          setActiveModal('lights_out');
        }
        return;
      }

      if (obj.id === 'hatch_ch8') {
        if (!p.ch8VaultSolved) {
          showToast('warning', 'Cửa Lên Tầng 9 đang khóa', 'Hãy mở Két Sắt Điện Từ Sông Hậu để lấy bằng chứng & mở khóa cửa.');
        } else {
          enterChapter(9);
        }
        return;
      }

      /* -------- FLOOR 9 (5 Musical Bronze Bells + 3x3 Sliding Plaque) -------- */
      if (obj.id === 'bell_score') {
        addClue('clue_bell_melody');
        const bellSeq = cfg.ch9BellSolution.map((id) => BELL_LABELS[id] ?? id).join(' → ');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bản Nhạc Chuông Báo Bão',
            text: `"Gõ đúng 5 quả chuông đồng quanh buồng máy đồng hồ theo giai điệu: ${bellSeq} để mở khóa Bia Đồng Thiên Văn!"`,
          },
        ]);
        return;
      }

      if (p.chapter === 9 && obj.kind === 'brass_bell') {
        const bellIdx = obj.meta?.bellIndex ?? 0;
        soundEngine.playBellNote(bellIdx);
        if (p.ch9BellsSolved) {
          showToast('success', 'Giai điệu 5 chuông đã hoàn tất!', 'Tiến tới Bia Đồng Thiên Văn giữa phòng.');
          return;
        }
        const cur = p.ch9BellOrder;
        if (cur.includes(obj.id)) {
          showToast('clue', `${obj.label} đã ngân vang`, `Tiến độ: ${cur.length}/5 nốt nhạc.`);
          return;
        }
        const expected = cfg.ch9BellSolution[cur.length];
        if (obj.id === expected) {
          const next = [...cur, obj.id];
          if (next.length === cfg.ch9BellSolution.length) {
            soundEngine.playSuccess();
            setProgress((prev) => ({
              ...prev,
              ch9BellOrder: next,
              ch9BellsSolved: true,
            }));
            showToast(
              'success',
              'Giai điệu Báo Bão đã ngân vang!',
              'Chốt Bia Đồng Thiên Văn giữa phòng vừa bật mở!'
            );
          } else {
            setProgress((prev) => ({ ...prev, ch9BellOrder: next }));
            showToast('success', `Đúng nốt ${obj.label} (${next.length}/5)`, 'Tiếp tục nốt tiếp theo theo bản nhạc!');
          }
        } else {
          soundEngine.playError();
          setProgress((prev) => ({ ...prev, ch9BellOrder: [] }));
          showToast('warning', 'Lệch giai điệu báo bão!', 'Hãy đọc lại Bản Nhạc Chuông Báo Bão hoặc mở Gợi ý.');
        }
        return;
      }

      if (obj.id === 'plaque_altar') {
        if (!p.ch9BellsSolved) {
          showToast('warning', 'Bia Đồng Thiên Văn đang chốt khóa', 'Hãy gõ đúng giai điệu 5 chuông đồng trước!');
        } else if (p.ch9PlaqueSolved) {
          showToast('success', 'Đã lấy Chìa Khóa Đỉnh Tháp!', 'Cửa Lên Đỉnh Tháp Tầng 10 ở góc trên phải đã mở!');
        } else {
          setActiveModal('sliding_plaque');
        }
        return;
      }

      if (obj.id === 'hatch_ch9') {
        if (!p.ch9PlaqueSolved) {
          showToast('warning', 'Cửa Lên Trạm Điện Báo Tầng 10 đang khóa', 'Hãy ghép hoàn chỉnh Bia Đồng Thiên Văn giữa phòng.');
        } else {
          enterChapter(10);
        }
        return;
      }

      /* -------- FLOOR 10 (2 Backup Batteries + Electric Arc + Morse Decoder) -------- */
      if (obj.id === 'morse_sheet') {
        addClue('clue_morse_table');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bảng Tra Mã Morse Quốc Tế (Trích lục)',
            text: '"A = ·-  |  E = ·  |  G = --·  |  H = ····  |  L = ·-··  |  M = --  |  N = -·  |  O = ---  |  R = ·-·  |  S = ···  |  T = -  |  U = ··-"',
          },
          {
            speaker: 'minh',
            speakerName: 'Minh · Lưu trữ Hàng hải',
            text: 'Đã lưu bảng tra vào Sổ tay. Khi ngắt tường hồ quang xong, mình hãy nghe tín hiệu từ Máy Giải Mã Morse rồi đối chiếu từng chữ!',
          },
        ]);
        return;
      }

      if (p.chapter === 10 && obj.kind === 'battery_cell') {
        const bIdx = obj.meta?.batteryIndex ?? 0;
        if (p.ch10Batteries[bIdx]) {
          showToast(
            'clue',
            `${obj.label} đã kích hoạt`,
            p.ch10Batteries[0] && p.ch10Batteries[1]
              ? 'Tường hồ quang đã tắt! Qua phải mở Máy Giải Mã Morse.'
              : 'Hãy bật nốt Ắc Quy Dự Phòng còn lại.'
          );
          return;
        }
        soundEngine.playSwitchClick();
        setProgress((prev) => {
          const nextBat: [boolean, boolean] = [...prev.ch10Batteries];
          nextBat[bIdx] = true;
          const bothOn = nextBat[0] && nextBat[1];
          if (bothOn) {
            soundEngine.playLaserOff();
            showToast(
              'success',
              'Tường Hồ Quang Xanh Đã Tắt!',
              'Giờ bạn có thể sang phải giải mã tín hiệu Morse 1987!'
            );
          } else {
            showToast('success', `Đã kích hoạt ${obj.label} (1/2)`, 'Bật nốt ắc quy còn lại để ngắt tường hồ quang.');
          }
          return { ...prev, ch10Batteries: nextBat };
        });
        return;
      }

      if (obj.id === 'morse_console') {
        if (p.ch10MorseSolved) {
          showToast('success', `Đã giải mã điện báo ${cfg.ch10MorseWord}!`, 'Cửa Lên Tháp Cao (Tầng 11) đã mở toang!');
        } else {
          setActiveModal('morse_decoder');
        }
        return;
      }

      if (obj.id === 'hatch_ch10') {
        if (!p.ch10MorseSolved) {
          showToast('warning', 'Cửa Lên Tầng 11 đang khóa', 'Hãy giải mã tín hiệu Morse 4 chữ tại Máy Giải Mã bên phải.');
        } else {
          enterChapter(11);
        }
        return;
      }

      /* -------- FLOOR 11 (3D Hamiltonian 1-Stroke Stone Bridge) -------- */
      if (obj.id === 'stone_altar') {
        addClue('clue_stone_oath');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bia Khắc Cầu Đá Cổ',
            text: '"Mười hai phiến đá treo trên vực sâu chỉ chịu sức nặng đúng một lần. Hãy tìm lối đi liền một mạch phủ đủ 12/12 phiến không bước lặp để khóa cứng cầu đá và mở cửa Tầng 12!"',
          },
        ]);
        return;
      }

      if (obj.id === 'hatch_ch11') {
        if (!p.ch11BridgeSolved) {
          showToast('warning', 'Cửa Lên Tầng 12 đang khóa', 'Bước liền 1 nét phủ đủ 12/12 phiến đá giữa vực trước.');
        } else {
          enterChapter(12);
        }
        return;
      }

      /* -------- FLOOR 12 (3 RGB Crystal Filters + Additive Light Mixer) -------- */
      if (p.chapter === 12 && obj.kind === 'prism_filter') {
        const col = obj.meta?.filterColor ?? 'red';
        const fIdx = col === 'red' ? 0 : col === 'green' ? 1 : 2;
        addClue('clue_rgb_spectrum');
        const checkedCount = p.ch12FiltersChecked.filter(Boolean).length;
        if (p.ch12FiltersChecked[fIdx]) {
          showToast(
            'clue',
            `${obj.label} đã nạp dữ liệu`,
            checkedCount >= 3
              ? 'Đã đủ 3 kính lọc! Tới Máy Pha Quang Phổ RGB bên phải.'
              : `Tiến độ: ${checkedCount}/3 kính lọc.`
          );
          return;
        }
        soundEngine.playLanternLight(checkedCount);
        setProgress((prev) => {
          const next: [boolean, boolean, boolean] = [...prev.ch12FiltersChecked];
          next[fIdx] = true;
          const nextCount = next.filter(Boolean).length;
          if (nextCount >= 3) {
            soundEngine.playSuccess();
            showToast('success', 'Đã nạp đủ 3 bước sóng RGB (3/3)!', 'Tiến tới Máy Pha Quang Phổ bên phải để pha 3 dải màu!');
          } else {
            showToast('success', `Đã kiểm tra ${obj.label} (${nextCount}/3)`, 'Kiểm tra nốt các trụ kính lọc còn lại.');
          }
          return { ...prev, ch12FiltersChecked: next };
        });
        return;
      }

      if (obj.id === 'rgb_mixer') {
        const checkedCount = p.ch12FiltersChecked.filter(Boolean).length;
        if (checkedCount < 3) {
          showToast(
            'warning',
            'Thiếu dữ liệu bước sóng',
            `Hãy kiểm tra đủ cả 3 trụ Kính Lọc Đỏ-Lục-Lam trước (${checkedCount}/3).`
          );
        } else if (p.ch12RgbSolved) {
          showToast('success', 'Quang phổ RGB đã cân chỉnh!', 'Bước qua cửa lên Tầng 13!');
        } else {
          setActiveModal('rgb_prism');
        }
        return;
      }

      if (obj.id === 'hatch_ch12') {
        if (!p.ch12RgbSolved) {
          showToast('warning', 'Cửa Lên Tầng 13 đang khóa', 'Hãy hoàn tất 3 nấc màu tại Máy Pha Quang Phổ RGB.');
        } else {
          enterChapter(13);
        }
        return;
      }

      /* -------- FLOOR 13 (Caesar Cipher Wheel) -------- */
      if (obj.id === 'cipher_book') {
        addClue('clue_caesar_shift');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Sổ Dịch Chuyển Caesar · 1987',
            text: `"Quy ước nội bộ của Thanh tra Trần Vỹ: mọi điện tín mật đều mã hóa dịch tiến +${cfg.ch13Shift} chữ cái trong bảng chữ cái Latin. Muốn giải mã, xoay đĩa về khóa +${cfg.ch13Shift} rồi tra vòng trong tìm chữ gốc."`,
          },
        ]);
        return;
      }

      if (obj.id === 'encoded_cable') {
        addClue('clue_caesar_cable');
        const spacedCipher = cfg.ch13CipherWord.split('').join(' ');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bức Điện Tín Mã Hóa',
            text: `"CHUYEN HANG BI MAT: [ ${spacedCipher} ] — NIEM PHONG PHONG THANH TRA CANG."`,
          },
          {
            speaker: 'minh',
            speakerName: 'Minh · Lưu trữ Hàng hải',
            text: `Bản tin bị mã hóa thành 4 chữ ${spacedCipher}! Mình cần kết hợp với khóa dịch trong Sổ Dịch Chuyển rồi tự tra trên Đĩa Mật Mã Caesar bên phải.`,
          },
        ]);
        return;
      }

      if (obj.id === 'cipher_pedestal') {
        if (p.ch13CipherSolved) {
          showToast('success', `Đã giải mã từ khóa ${cfg.ch13PlainWord}!`, 'Cửa Lên Trạm Radar Tầng 14 đã mở toang!');
        } else {
          setActiveModal('caesar_wheel');
        }
        return;
      }

      if (obj.id === 'hatch_ch13') {
        if (!p.ch13CipherSolved) {
          showToast('warning', 'Cửa Lên Tầng 14 đang khóa', 'Hãy giải mã bức điện tín trên Đĩa Mật Mã Caesar.');
        } else {
          enterChapter(14);
        }
        return;
      }

      /* -------- FLOOR 14 (3 Sonar Buoys + 6x6 Radar Triangulation) -------- */
      if (p.chapter === 14 && obj.kind === 'sonar_buoy') {
        const bIdx = obj.meta?.buoyIndex ?? 0;
        const [dA1, dF1, dA6] = getRadarBuoyDistances(cfg.ch14Target);
        const buoyReadings = [
          `Phao A1 báo: Hộp Đen cách ${dA1} bước (hải lý)`,
          `Phao F1 báo: Hộp Đen cách ${dF1} bước (hải lý)`,
          `Phao A6 báo: Hộp Đen cách ${dA6} bước (hải lý)`,
        ];
        soundEngine.playSonarPing();
        if (p.ch14BuoysChecked[bIdx]) {
          showToast('clue', buoyReadings[bIdx], 'Tiếp tục chạm các phao còn lại hoặc dùng Bàn Radar giữa phòng.');
          return;
        }
        setProgress((prev) => {
          const next: [boolean, boolean, boolean] = [...prev.ch14BuoysChecked];
          next[bIdx] = true;
          const cnt = next.filter(Boolean).length;
          if (cnt === 3) {
            soundEngine.playSuccess();
            showToast('success', `${buoyReadings[bIdx]} (3/3)!`, 'Đã đủ dữ liệu — tiến tới Bàn Radar 6×6 giữa phòng để định vị Hộp Đen!');
          } else {
            showToast('success', `${buoyReadings[bIdx]} (${cnt}/3)`, 'Kiểm tra nốt các phao Sonar còn lại quanh phòng.');
          }
          return { ...prev, ch14BuoysChecked: next };
        });
        return;
      }

      if (obj.id === 'radar_table') {
        if (!p.ch14BuoysChecked.every(Boolean)) {
          showToast(
            'warning',
            'Chưa đủ dữ liệu tam giác đạc',
            `Hãy chạm đủ 3 Phao Sonar quanh phòng trước (${p.ch14BuoysChecked.filter(Boolean).length}/3).`
          );
        } else if (p.ch14RadarSolved) {
          showToast('success', `Đã khóa tọa độ Hộp Đen ${formatRadarCoord(cfg.ch14Target)}!`, 'Bước qua Cửa Lên Tầng 15!');
        } else {
          setActiveModal('sonar_radar');
        }
        return;
      }

      if (obj.id === 'hatch_ch14') {
        if (!p.ch14RadarSolved) {
          showToast('warning', 'Cửa Lên Tầng 15 đang khóa', 'Hãy định vị Hộp Đen trên Bàn Radar 6×6 giữa phòng.');
        } else {
          enterChapter(15);
        }
        return;
      }

      /* -------- FLOOR 15 (3x3 Hydrostatic Pressure Sum Matrix) -------- */
      if (obj.id === 'pressure_blueprint') {
        addClue('clue_boiler_pressure');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Bản Vẽ Áp Suất Thủy Tĩnh 3×3',
            text: `"Tổng áp suất bắt buộc — 3 Hàng: ${cfg.ch15RowTargets.join(', ')} bar · 3 Cột: ${cfg.ch15ColTargets.join(', ')} bar. Mở đúng tổ hợp van số để cân bằng cả hàng lẫn cột cùng lúc!"`,
          },
        ]);
        return;
      }

      if (obj.id === 'pressure_panel') {
        if (p.ch15PressureSolved) {
          showToast('success', 'Áp suất đã cân bằng hoàn hảo!', 'Cửa Lên Tầng 16 đã mở toang!');
        } else {
          setActiveModal('pressure_matrix');
        }
        return;
      }

      if (obj.id === 'hatch_ch15') {
        if (!p.ch15PressureSolved) {
          showToast('warning', 'Cửa Lên Tầng 16 đang khóa', 'Hãy cân bằng Bảng Điều Áp Thủy Tĩnh 3×3 trước.');
        } else {
          enterChapter(16);
        }
        return;
      }

      /* -------- FLOOR 16 (5x5 Naval Fleet 5-Queens Tactics) -------- */
      if (obj.id === 'fleet_dossier') {
        addClue('clue_haiung_tactics');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Hồ Sơ Phong Tỏa Biển 1987',
            text: `"Đêm 14/09/1987, tàu kéo Hải Ưng chốt cố định tại Hàng 1 · Cột ${cfg.ch16FixedCol + 1}. Bốn tàu tuần tra khác dàn đội hình 5×5 không chung hàng, cột hay đường chéo để bịt kín mọi tuyến cứu hộ."`,
          },
        ]);
        return;
      }

      if (obj.id === 'war_table') {
        if (p.ch16FleetSolved) {
          showToast('success', 'Đội hình 5 chiến hạm đã khớp!', 'Cửa Lên Lò Cộng Hưởng Tầng 17 đã mở!');
        } else {
          setActiveModal('fleet_tactics');
        }
        return;
      }

      if (obj.id === 'hatch_ch16') {
        if (!p.ch16FleetSolved) {
          showToast('warning', 'Cửa Lên Tầng 17 đang khóa', 'Hãy bố trí đủ 5 chiến hạm không cắt đường đạn trên Sa Bàn 5×5.');
        } else {
          enterChapter(17);
        }
        return;
      }

      /* -------- FLOOR 17 (2 Surge Breakers + 3-Round Simon Pulse Memory) -------- */
      if (obj.id === 'surge_note') {
        addClue('clue_surge_sequence');
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Quy Trình Kích Lõi Cộng Hưởng',
            text: '"Bước 1: Đóng cả 2 Cầu Dao Chống Sét ở góc dưới trái. Bước 2: Lặp lại chính xác 3 đợt xung sáng âm thanh (4 → 5 → 6 nhịp) tại Bảng Cộng Hưởng giữa 4 lõi tụ điện!"',
          },
        ]);
        return;
      }

      if (p.chapter === 17 && obj.kind === 'breaker_switch') {
        const bIdx = obj.meta?.breakerIndex ?? 0;
        if (p.ch17Breakers[bIdx]) {
          showToast('clue', `${obj.label} đã đóng`, 'Kiểm tra cầu dao còn lại hoặc mở Bảng Cộng Hưởng ở giữa phòng.');
          return;
        }
        soundEngine.playSwitchClick();
        setProgress((prev) => {
          const next: [boolean, boolean] = [...prev.ch17Breakers];
          next[bIdx] = true;
          const both = next[0] && next[1];
          if (both) {
            soundEngine.playSuccess();
            showToast('success', '2 Cầu Dao Chống Sét Đã Đóng!', 'Bảng Cộng Hưởng Xung giữa 4 trụ tụ điện đã sẵn sàng!');
          } else {
            showToast('success', `Đã đóng ${obj.label} (1/2)`, 'Đóng nốt Cầu Dao Chống Sét còn lại.');
          }
          return { ...prev, ch17Breakers: next };
        });
        return;
      }

      if (p.chapter === 17 && obj.kind === 'capacitor_coil') {
        const cIdx = obj.meta?.coilIndex ?? 0;
        soundEngine.playPulseTone(cIdx);
        showToast('clue', obj.label, 'Tụ cao áp phát âm cộng hưởng — điều khiển chuỗi xung tại Bảng Cộng Hưởng ở giữa.');
        return;
      }

      if (obj.id === 'pulse_console') {
        if (!(p.ch17Breakers[0] && p.ch17Breakers[1])) {
          showToast('warning', 'Lò Cộng Hưởng chưa có điện', 'Hãy đóng đủ cả 2 Cầu Dao Chống Sét ở góc dưới trái trước!');
        } else if (p.ch17PulseSolved) {
          showToast('success', 'Lõi Tụ Cao Áp đã sạc đầy!', 'Bước qua Cửa Lên Tầng 18!');
        } else {
          setActiveModal('memory_pulse');
        }
        return;
      }

      if (obj.id === 'hatch_ch17') {
        if (!p.ch17PulseSolved) {
          showToast('warning', 'Cửa Lên Tầng 18 đang khóa', 'Hãy vượt qua 3 đợt xung ghi nhớ tại Bảng Cộng Hưởng.');
        } else {
          enterChapter(18);
        }
        return;
      }

      /* -------- FLOOR 18 (4-Disc Tower of Hanoi) -------- */
      if (obj.id === 'hanoi_scroll') {
        addClue('clue_hanoi_archive');
        const targetPegLabel = cfg.ch18TargetPeg === 1 ? 'Trục B' : 'Trục C';
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Cuộn Giấy Cổ 1924',
            text: `"Ổ khóa Thư Viện Tháp Đồng gồm 4 đĩa đồng xếp chồng. Chuyển toàn bộ từ Trục A sang ${targetPegLabel}, mỗi lần một đĩa, tuyệt đối không đặt đĩa lớn lên trên đĩa nhỏ!"`,
          },
        ]);
        return;
      }

      if (obj.id === 'hanoi_pedestal') {
        if (p.ch18HanoiSolved) {
          showToast('success', 'Tháp Đĩa Đồng đã hoàn tất!', 'Cửa Lên Hành Lang Áp Mái Tầng 19 đã mở!');
        } else {
          setActiveModal('hanoi_tower');
        }
        return;
      }

      if (obj.id === 'hatch_ch18') {
        if (!p.ch18HanoiSolved) {
          showToast('warning', 'Cửa Lên Tầng 19 đang khóa', 'Hãy hoàn tất cơ cấu Tháp Hà Nội 4 đĩa tại bệ giữa phòng.');
        } else {
          enterChapter(19);
        }
        return;
      }

      /* -------- FLOOR 19 (4-Gem Mastermind Lock) -------- */
      if (obj.id === 'storm_dossier') {
        addClue('clue_gem_cipher');
        const firstGemName = GEM_LABELS[cfg.ch19SecretGems[0]];
        setDialogue([
          {
            speaker: 'narrator',
            speakerName: 'Hồ Sơ Dấu Vết Áp Mái',
            text: `"Ổ khóa cuối cùng lên Đỉnh Tháp Tầng 20 dùng 4 viên ngọc hoàn toàn KHÁC MÀU NHAU. Viên đầu tiên ở vị trí #1 chắc chắn là ${firstGemName}!"`,
          },
        ]);
        return;
      }

      if (obj.id === 'gem_vault') {
        if (p.ch19GemSolved) {
          showToast('success', 'Cánh Cổng Cuối Đã Mở!', 'Leo qua Cửa Lên Đỉnh Tháp Tối Thượng (Tầng 20)!');
        } else {
          setActiveModal('mastermind_gem');
        }
        return;
      }

      if (obj.id === 'hatch_ch19') {
        if (!p.ch19GemSolved) {
          showToast('warning', 'Cửa Lên Đỉnh Tháp Tầng 20 đang khóa', 'Hãy phá giải Ổ Khóa Tứ Sắc Áp Mái trước!');
        } else {
          enterChapter(20);
        }
        return;
      }

      /* -------- FLOOR 20 (3D Astronomical Gyroscope Rings + Sky Beacon + 6-Question Finale) -------- */
      if (obj.id === 'fresnel_crown') {
        if (p.ch20CrownLit) {
          showToast('success', 'Cột Ánh Sáng Đỉnh Tháp đang rực cháy!', 'Bước vào Thang Máy Lên Tháp Thiên Văn (Tầng 21) ở góc trên phải để tiếp tục hành trình!');
        } else {
          showToast(
            'clue',
            `3 Vòng Thiên Văn 3D: ${p.ch20AstroRings.map((v) => `${v * 90}°`).join(' · ')}`,
            'Dùng 3 Bệ Thiên Văn (Mặt Trời, Hải Lưu, Bắc Đẩu) đưa cả 3 vòng về góc 0°!'
          );
        }
        return;
      }

      if (p.chapter === 20 && obj.kind === 'astro_pedestal') {
        const aIdx = obj.meta?.astroIndex ?? 0;
        if (p.ch20CrownLit) {
          showToast('success', '3 Vòng Thiên Văn đã khóa đồng phẳng!', 'Bước vào Thang Máy Lên Tháp Thiên Văn (Tầng 21) ở góc trên phải!');
          return;
        }
        soundEngine.playGyroRotate();
        setProgress((prev) => {
          const deltas: [number, number, number] =
            aIdx === 0 ? [1, 1, 0] : aIdx === 1 ? [0, 1, 1] : [1, 0, 2];
          const nextRings: [number, number, number] = [
            (prev.ch20AstroRings[0] + deltas[0]) % 4,
            (prev.ch20AstroRings[1] + deltas[1]) % 4,
            (prev.ch20AstroRings[2] + deltas[2]) % 4,
          ];
          const alignedAll = nextRings[0] === 0 && nextRings[1] === 0 && nextRings[2] === 0;
          if (alignedAll) {
            soundEngine.playSuccess();
            soundEngine.playThunder();
            window.setTimeout(() => triggerCh20ClimaxDialogue(), 250);
          } else {
            const effectDesc =
              aIdx === 0
                ? 'Vòng 1 & Vòng 2 (+90°)'
                : aIdx === 1
                ? 'Vòng 2 & Vòng 3 (+90°)'
                : 'Vòng 1 (+90°) & Vòng 3 (+180°)';
            showToast(
              'clue',
              `${obj.label}: xoay ${effectDesc}`,
              `Góc hiện tại — Vòng 1: ${nextRings[0] * 90}° · Vòng 2: ${nextRings[1] * 90}° · Vòng 3: ${nextRings[2] * 90}°`
            );
          }
          return {
            ...prev,
            ch20AstroRings: nextRings,
            ch20CrownLit: prev.ch20CrownLit || alignedAll,
          };
        });
        return;
      }

      if (obj.id === 'keeper_testament') {
        addClue('clue_final_testament');
        const radarCoord = formatRadarCoord(cfg.ch14Target);
        setDialogue([
          {
            speaker: 'keeper',
            speakerName: 'Di Thư Cuối · Ông Lâm',
            text: '"Gửi người điều tra dũng cảm! Đêm 14/09/1987, tôi kịp trốn lên bè cứu sinh phụ sau khi cài bộ dây cót 7 năm và giấu trọn bộ bằng chứng qua 20 tầng tàu & tháp."',
          },
          {
            speaker: 'keeper',
            speakerName: 'Di Thư Cuối · Ông Lâm',
            text: `"Hãy căn chỉnh 3 Vòng Thiên Văn 3D khai phóng cột sáng công lý và gửi trọn 6 kết luận (kể cả tọa độ Hộp Đen ${radarCoord}) qua Đài Điện Báo Tối Thượng!"`,
          },
        ]);
        return;
      }

      if (obj.id === 'telegraph_crown') {
        if (!p.ch20CrownLit) {
          showToast(
            'warning',
            'Đài Điện Báo Trung Chuyển chưa có nguồn',
            'Hãy dùng 3 Bệ Thiên Văn đưa cả 3 Vòng Đồng 3D quanh Siêu Lăng Kính về góc 0° trước!'
          );
        } else {
          setDialogue([
            {
              speaker: 'minh',
              speakerName: 'Minh · Lưu trữ Hàng hải',
              text: 'Tín hiệu phát đi gặp vùng nhiễu mây bão ở tầng 20! Thang Máy Lên Tháp Thiên Văn (Tầng 21) ở góc trên phải vừa mở — hãy leo tiếp 30 tầng lên Đỉnh Thiên Cực Tầng 50 để phát điện báo toàn vùng biển!',
            },
          ]);
        }
        return;
      }

      if (obj.id === 'hatch_ch20') {
        if (!p.ch20CrownLit) {
          showToast(
            'warning',
            'Thang Máy Tầng 21 đang khóa',
            'Hãy căn chỉnh cả 3 Vòng Thiên Văn 3D về 0° trước khi lên 30 tầng Tháp Thiên Văn!'
          );
        } else {
          enterChapter(21);
        }
        return;
      }

      /* Floors 21-50 are handled at top of handleInteractObject */
    },
    [addClue, addItem, enterChapter, showToast, triggerCh20ClimaxDialogue, triggerCh4DoorOpenDialogue]
  );

  // Single-tile directional movement + Floor 1 & Floor 5 Crate Pushing + Hazard Warnings
  const movePlayer = useCallback(
    (dir: Direction, allowDismissDialogue: boolean = false) => {
      if (activeModal || activeDrawer || screen !== 'PLAYING') return;
      if (dialogue && !allowDismissDialogue) return;

      const p = progressRef.current;
      const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
      const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
      const nx = p.playerPos.x + dx;
      const ny = p.playerPos.y + dy;

      // Floor 1 (2 crates) OR Floor 5 (3 crates) Sokoban Pushing
      if (p.chapter === 1 || p.chapter === 5) {
        const crates = p.chapter === 1 ? p.ch1Crates : p.ch5Crates;
        const plates = p.chapter === 1 ? CH1_PLATES : CH5_PLATES;
        const crateIdx = crates.findIndex((c) => c.x === nx && c.y === ny);
        if (crateIdx !== -1) {
          const pushX = nx + dx;
          const pushY = ny + dy;
          if (!isTileBlocked(p, pushX, pushY)) {
            soundEngine.playCrateSlide();
            setProgress((prev) => {
              const prevCrates = prev.chapter === 1 ? prev.ch1Crates : prev.ch5Crates;
              const nextCrates = prevCrates.map((c, idx) =>
                idx === crateIdx ? { x: pushX, y: pushY } : c
              );
              const allOnPlates = plates.every((plate) =>
                nextCrates.some((c) => c.x === plate.x && c.y === plate.y)
              );
              const hitCount = plates.filter((pl) =>
                nextCrates.some((c) => c.x === pl.x && c.y === pl.y)
              ).length;

              if (prev.chapter === 1) {
                if (allOnPlates && !prev.ch1PowerRestored) {
                  soundEngine.playSuccess();
                  showToast('success', 'Nguồn điện phụ đã bật!', 'Radio Khẩn Cấp đang phát tín hiệu từ Ông Lâm.');
                } else if (plates.some((pl) => pl.x === pushX && pl.y === pushY)) {
                  soundEngine.playSwitchClick();
                  showToast('success', `Công tắc sàn kích hoạt (${hitCount}/2)`, 'Đẩy thùng còn lại lên tấm đồng thứ hai.');
                }
                return {
                  ...prev,
                  playerPos: { x: nx, y: ny },
                  playerDir: dir,
                  steps: prev.steps + 1,
                  ch1Crates: nextCrates,
                  ch1PowerRestored: prev.ch1PowerRestored || allOnPlates,
                };
              } else {
                if (allOnPlates && !prev.ch5LiftPowered) {
                  soundEngine.playSuccess();
                  showToast(
                    'success',
                    'Đủ áp lực cho Cân Thủy Lực!',
                    'Tiến tới Cân Quả Tạ Thủy Lực bên phải để cân bằng mở cửa lên Tầng 6!'
                  );
                } else if (plates.some((pl) => pl.x === pushX && pl.y === pushY)) {
                  soundEngine.playSwitchClick();
                  showToast('success', `Đã đặt thùng lên tấm cân (${hitCount}/3)`, 'Đẩy đủ 3 thùng để bật Cân Thủy Lực.');
                }
                return {
                  ...prev,
                  playerPos: { x: nx, y: ny },
                  playerDir: dir,
                  steps: prev.steps + 1,
                  ch5Crates: nextCrates,
                  ch5LiftPowered: prev.ch5LiftPowered || allOnPlates,
                };
              }
            });
          } else {
            soundEngine.playError();
            setProgress((prev) => ({ ...prev, playerDir: dir }));
          }
          return;
        }
      }

      // Floors 21-50 Sokoban Crate Pushing Side-Quest
      if (p.chapter >= 21 && p.chapter <= 50) {
        const sq = getMegaSideQuest(p.chapter);
        if (sq?.type === 'crates' && sq.plates) {
          const st = getMegaSideState(p, p.chapter);
          const crates = st.crates ?? [];
          const crateIdx = crates.findIndex((c) => c.x === nx && c.y === ny);
          if (crateIdx !== -1) {
            const pushX = nx + dx;
            const pushY = ny + dy;
            if (!isTileBlocked(p, pushX, pushY)) {
              soundEngine.playCrateSlide();
              const plates = sq.plates;
              const nextCrates = crates.map((c, idx) =>
                idx === crateIdx ? { x: pushX, y: pushY } : c
              );
              const allOnPlates = plates.every((plate) =>
                nextCrates.some((c) => c.x === plate.x && c.y === plate.y)
              );
              const hitCount = plates.filter((pl) =>
                nextCrates.some((c) => c.x === pl.x && c.y === pl.y)
              ).length;
              if (allOnPlates && !st.done) {
                soundEngine.playSuccess();
                showToast('success', 'Đã đặt đủ 2/2 thùng lên tấm cân!', sq.unlockMessage);
              } else if (plates.some((pl) => pl.x === pushX && pl.y === pushY)) {
                soundEngine.playSwitchClick();
                showToast(
                  'success',
                  `Tấm cân kích hoạt (${hitCount}/${plates.length})`,
                  'Đẩy thùng còn lại lên tấm đồng thứ hai.'
                );
              }
              setProgress((prev) => ({
                ...prev,
                playerPos: { x: nx, y: ny },
                playerDir: dir,
                steps: prev.steps + 1,
                megaSideState: {
                  ...prev.megaSideState,
                  [p.chapter]: {
                    ...getMegaSideState(prev, p.chapter),
                    crates: nextCrates,
                    done: st.done || allOnPlates,
                  },
                },
              }));
            } else {
              soundEngine.playError();
              setProgress((prev) => ({ ...prev, playerDir: dir }));
            }
            return;
          }
        }
      }

      // Floor 2 Steam Jet Warning
      if (p.chapter === 2) {
        const steamIdx = CH2_STEAM_COORDS.findIndex((s) => s.x === nx && s.y === ny);
        if (steamIdx !== -1 && p.ch3SteamJets[steamIdx]) {
          soundEngine.playError();
          showToast(
            'warning',
            `Ống hơi số ${steamIdx + 1} đang phun cực nóng!`,
            'Vặn 3 van đỏ bên trái để tắt toàn bộ luồng hơi chặn cầu sắt.'
          );
          setProgress((prev) => ({ ...prev, playerDir: dir }));
          return;
        }
      }

      // Floor 7 Toxic Sulfur Gas Curtain Warning
      if (p.chapter === 7 && !p.ch7GasCleared && nx === CH7_GAS_X) {
        soundEngine.playError();
        showToast(
          'warning',
          'Bức tường khí độc lưu huỳnh!',
          'Đọc Sổ Tay Y Tế ở góc trên trái rồi bật 3 Quạt Hút Khí đúng trình tự để làm tan khí độc.'
        );
        setProgress((prev) => ({ ...prev, playerDir: dir }));
        return;
      }

      // Floor 8 Red Laser Barrier Warning
      if (p.chapter === 8 && !p.ch8LaserDisabled && nx === CH8_LASER_X) {
        soundEngine.playError();
        showToast(
          'warning',
          'Hàng rào tia bảo vệ điện áp cao!',
          'Gạt cả 2 Cầu Dao An Ninh A và B bên trái để tắt hàng rào tia đỏ.'
        );
        setProgress((prev) => ({ ...prev, playerDir: dir }));
        return;
      }

      // Floor 10 Cyan Electric Arc Barrier Warning
      if (p.chapter === 10 && !(p.ch10Batteries[0] && p.ch10Batteries[1]) && nx === CH10_ARC_X) {
        soundEngine.playError();
        showToast(
          'warning',
          'Tường hồ quang điện áp cao!',
          'Kích hoạt cả 2 Ắc Quy Dự Phòng bên trái để ngắt tường hồ quang xanh lam.'
        );
        setProgress((prev) => ({ ...prev, playerDir: dir }));
        return;
      }

      // Floor 11 Ancient 1-Stroke Stone Bridge Warnings
      if (p.chapter === 11 && !p.ch11BridgeSolved) {
        if (nx >= 9) {
          soundEngine.playError();
          showToast(
            'warning',
            'Bờ phải bị khóa cho tới khi sáng đủ 12/12 phiến đá!',
            `Hiện tại: ${p.ch11VisitedTiles.length}/12 phiến. Quay về bờ trái hoặc bấm "Đặt lại sàn đá" để thử lại.`
          );
          setProgress((prev) => ({ ...prev, playerDir: dir }));
          return;
        }
        if (isCh11BridgeTile(nx, ny) && p.ch11VisitedTiles.includes(`${nx},${ny}`)) {
          soundEngine.playError();
          showToast(
            'warning',
            'Phiến đá này đã phát sáng — không thể bước lần 2!',
            'Nếu bị cụt đường, nhấn "Đặt lại sàn đá" ở thanh dưới hoặc bước về bờ trái.'
          );
          setProgress((prev) => ({ ...prev, playerDir: dir }));
          return;
        }
      }

      // Floors 21-50 1-Stroke Rune Pad Warning
      if (p.chapter >= 21 && p.chapter <= 50) {
        const sq = getMegaSideQuest(p.chapter);
        if (sq?.type === 'floor_runes') {
          const st = getMegaSideState(p, p.chapter);
          if (
            !st.done &&
            isMegaFloorRuneTile(p.chapter, nx, ny) &&
            (st.visitedRunes ?? []).includes(`${nx},${ny}`)
          ) {
            soundEngine.playError();
            showToast(
              'warning',
              'Ô sàn này đã phát sáng — không thể bước lại lần 2!',
              'Bước ra ngoài cụm sàn hoặc nhấn "Đặt lại sàn đá" ở thanh dưới để đi lại.'
            );
            setProgress((prev) => ({ ...prev, playerDir: dir }));
            return;
          }
        }
      }

      if (isTileBlocked(p, nx, ny)) {
        setProgress((prev) => ({ ...prev, playerDir: dir }));
        return;
      }

      // Floor 11 1-Stroke Stone Tile Tracking
      if (p.chapter === 11 && !p.ch11BridgeSolved) {
        if (isCh11BridgeTile(nx, ny)) {
          const key = `${nx},${ny}`;
          const nextVisited = [...p.ch11VisitedTiles, key];
          soundEngine.playStoneStep(nextVisited.length);
          const solvedNow = nextVisited.length === CH11_BRIDGE_TILES.length;
          if (solvedNow) {
            soundEngine.playSuccess();
            showToast(
              'success',
              'Cầu Đá 12/12 Đã Khóa Sáng — Cửa Tầng 12 Đã Mở!',
              'Giờ bạn có thể tự do bước qua bờ phải để lên Tầng 12!'
            );
          }
          setProgress((prev) => ({
            ...prev,
            playerPos: { x: nx, y: ny },
            playerDir: dir,
            steps: prev.steps + 1,
            ch11VisitedTiles: nextVisited,
            ch11BridgeSolved: prev.ch11BridgeSolved || solvedNow,
          }));
          return;
        } else if (nx <= 4 && p.ch11VisitedTiles.length > 0) {
          soundEngine.playStep();
          showToast('clue', 'Đã quay về bờ trái — sàn đá đặt lại (0/12)', 'Thử tìm một lối đi liền nét phủ đủ 12/12 phiến đá!');
          setProgress((prev) => ({
            ...prev,
            playerPos: { x: nx, y: ny },
            playerDir: dir,
            steps: prev.steps + 1,
            ch11VisitedTiles: [],
          }));
          return;
        }
      }

      // Floors 21-50 1-Stroke Rune Pad Tracking
      if (p.chapter >= 21 && p.chapter <= 50) {
        const sq = getMegaSideQuest(p.chapter);
        if (sq?.type === 'floor_runes' && sq.runes) {
          const st = getMegaSideState(p, p.chapter);
          if (!st.done) {
            const curVis = st.visitedRunes ?? [];
            if (isMegaFloorRuneTile(p.chapter, nx, ny)) {
              const nextVisited = [...curVis, `${nx},${ny}`];
              soundEngine.playStoneStep(nextVisited.length);
              const solvedNow = nextVisited.length >= sq.runes.length;
              if (solvedNow) {
                soundEngine.playSuccess();
                showToast('success', 'Mạch Sàn 6/6 Đã Khóa Sáng!', sq.unlockMessage);
              }
              setProgress((prev) => ({
                ...prev,
                playerPos: { x: nx, y: ny },
                playerDir: dir,
                steps: prev.steps + 1,
                megaSideState: {
                  ...prev.megaSideState,
                  [p.chapter]: {
                    ...getMegaSideState(prev, p.chapter),
                    visitedRunes: nextVisited,
                    done: solvedNow,
                  },
                },
              }));
              return;
            } else if (curVis.length > 0) {
              soundEngine.playStep();
              showToast('clue', 'Rời khỏi cụm sàn — mạch 1 nét đặt lại (0/6)', 'Đi theo hình chữ U qua đủ 6 ô phát sáng nhé!');
              setProgress((prev) => ({
                ...prev,
                playerPos: { x: nx, y: ny },
                playerDir: dir,
                steps: prev.steps + 1,
                megaSideState: {
                  ...prev.megaSideState,
                  [p.chapter]: {
                    ...getMegaSideState(prev, p.chapter),
                    visitedRunes: [],
                    done: false,
                  },
                },
              }));
              return;
            }
          }
        }
      }

      soundEngine.playStep();
      setProgress((prev) => ({
        ...prev,
        playerPos: { x: nx, y: ny },
        playerDir: dir,
        steps: prev.steps + 1,
      }));
    },
    [activeDrawer, activeModal, dialogue, screen, showToast]
  );

  // Smooth auto-walk + continuous hold-to-walk tick
  useEffect(() => {
    if (screen !== 'PLAYING' || dialogue || activeModal || activeDrawer) {
      walkPathRef.current = [];
      pendingInteractObjRef.current = null;
      return;
    }

    const interval = window.setInterval(() => {
      if (heldDirRef.current) {
        movePlayer(heldDirRef.current);
        return;
      }

      if (walkPathRef.current.length === 0) {
        if (pendingInteractObjRef.current) {
          const obj = pendingInteractObjRef.current;
          pendingInteractObjRef.current = null;
          handleInteractObject(obj);
        }
        return;
      }

      const nextStep = walkPathRef.current.shift()!;
      const cur = progressRef.current.playerPos;
      const dx = nextStep.x - cur.x;
      const dy = nextStep.y - cur.y;
      const dir: Direction =
        dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';

      if (isTileBlocked(progressRef.current, nextStep.x, nextStep.y)) {
        walkPathRef.current = [];
        pendingInteractObjRef.current = null;
        return;
      }

      const curP = progressRef.current;
      if (curP.chapter === 11 && !curP.ch11BridgeSolved) {
        if (isCh11BridgeTile(nextStep.x, nextStep.y)) {
          const key = `${nextStep.x},${nextStep.y}`;
          const nextVisited = [...curP.ch11VisitedTiles, key];
          soundEngine.playStoneStep(nextVisited.length);
          const solvedNow = nextVisited.length === CH11_BRIDGE_TILES.length;
          if (solvedNow) {
            soundEngine.playSuccess();
            showToast(
              'success',
              'Cầu Đá 12/12 Đã Khóa Sáng — Cửa Tầng 12 Đã Mở!',
              'Giờ bạn có thể bước qua bờ phải để lên Tầng 12!'
            );
          }
          setProgress((prev) => ({
            ...prev,
            playerPos: nextStep,
            playerDir: dir,
            steps: prev.steps + 1,
            ch11VisitedTiles: nextVisited,
            ch11BridgeSolved: prev.ch11BridgeSolved || solvedNow,
          }));
          return;
        } else if (nextStep.x <= 4 && curP.ch11VisitedTiles.length > 0) {
          soundEngine.playStep();
          setProgress((prev) => ({
            ...prev,
            playerPos: nextStep,
            playerDir: dir,
            steps: prev.steps + 1,
            ch11VisitedTiles: [],
          }));
          return;
        }
      }

      if (curP.chapter >= 21 && curP.chapter <= 50) {
        const sq = getMegaSideQuest(curP.chapter);
        if (sq?.type === 'floor_runes' && sq.runes) {
          const st = getMegaSideState(curP, curP.chapter);
          if (!st.done) {
            const curVis = st.visitedRunes ?? [];
            if (isMegaFloorRuneTile(curP.chapter, nextStep.x, nextStep.y)) {
              const nextVisited = [...curVis, `${nextStep.x},${nextStep.y}`];
              soundEngine.playStoneStep(nextVisited.length);
              const solvedNow = nextVisited.length >= sq.runes.length;
              if (solvedNow) {
                soundEngine.playSuccess();
                showToast('success', 'Mạch Sàn 6/6 Đã Khóa Sáng!', sq.unlockMessage);
              }
              setProgress((prev) => ({
                ...prev,
                playerPos: nextStep,
                playerDir: dir,
                steps: prev.steps + 1,
                megaSideState: {
                  ...prev.megaSideState,
                  [curP.chapter]: {
                    ...getMegaSideState(prev, curP.chapter),
                    visitedRunes: nextVisited,
                    done: solvedNow,
                  },
                },
              }));
              return;
            } else if (curVis.length > 0) {
              soundEngine.playStep();
              setProgress((prev) => ({
                ...prev,
                playerPos: nextStep,
                playerDir: dir,
                steps: prev.steps + 1,
                megaSideState: {
                  ...prev.megaSideState,
                  [curP.chapter]: {
                    ...getMegaSideState(prev, curP.chapter),
                    visitedRunes: [],
                    done: false,
                  },
                },
              }));
              return;
            }
          }
        }
      }

      soundEngine.playStep();
      setProgress((prev) => ({
        ...prev,
        playerPos: nextStep,
        playerDir: dir,
        steps: prev.steps + 1,
      }));
    }, 150);

    return () => window.clearInterval(interval);
  }, [activeDrawer, activeModal, dialogue, handleInteractObject, movePlayer, screen, showToast]);

  // Global Keyboard Controller (Vietnamese IME safe via e.code)
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const getDirFromEvent = (e: KeyboardEvent): Direction | null => {
      const code = e.code;
      const k = e.key.toLowerCase();
      if (code === 'KeyW' || code === 'ArrowUp' || k === 'w' || k === 'ư' || k === 'arrowup') {
        return 'up';
      }
      if (code === 'KeyS' || code === 'ArrowDown' || k === 's' || k === 'arrowdown') {
        return 'down';
      }
      if (code === 'KeyA' || code === 'ArrowLeft' || k === 'a' || k === 'arrowleft') {
        return 'left';
      }
      if (code === 'KeyD' || code === 'ArrowRight' || k === 'd' || k === 'đ' || k === 'arrowright') {
        return 'right';
      }
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (showInGameLevelSelect) setShowInGameLevelSelect(false);
        else if (activeDrawer) setActiveDrawer(null);
        else if (activeModal) setActiveModal(null);
        return;
      }

      if (activeModal || showInGameLevelSelect) return;

      if (!dialogue) {
        if (e.code === 'KeyV') {
          setCameraMode((m) => (m === 'first_person' ? 'chase' : 'first_person'));
          return;
        }
        if (e.code === 'KeyC') {
          setCameraMode((m) =>
            m === 'chase' ? 'first_person' : m === 'first_person' ? 'overview' : 'chase'
          );
          return;
        }
        if (e.code === 'KeyH') {
          setDockCollapsed((c) => !c);
          return;
        }
        if (e.code === 'KeyN') {
          setActiveDrawer((d) => (d === 'clues' ? null : 'clues'));
          return;
        }
        if (e.code === 'KeyI') {
          setActiveDrawer((d) => (d === 'inventory' ? null : 'inventory'));
          return;
        }
        if (e.code === 'KeyG') {
          setActiveDrawer((d) => (d === 'hints' ? null : 'hints'));
          return;
        }
        if (e.code === 'KeyK') {
          setActiveDrawer((d) => (d === 'guide' ? null : 'guide'));
          return;
        }
      }

      if (activeDrawer) return;

      const moveDir = getDirFromEvent(e);
      if (moveDir) {
        e.preventDefault();
        if (document.activeElement instanceof HTMLButtonElement) {
          document.activeElement.blur();
        }
        walkPathRef.current = [];
        pendingInteractObjRef.current = null;
        if (dialogue) {
          setDialogue(null);
        }
        if (!e.repeat) {
          heldDirRef.current = moveDir;
          movePlayer(moveDir, true);
        }
        return;
      }

      if (!dialogue && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
        if (nearbyObject) {
          e.preventDefault();
          handleInteractObject(nearbyObject);
        } else if (e.code === 'Space') {
          e.preventDefault();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = getDirFromEvent(e);
      if (dir && heldDirRef.current === dir) {
        heldDirRef.current = null;
      }
    };

    const onBlur = () => {
      heldDirRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown, { capture: true, passive: false });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('blur', onBlur);
    };
  }, [activeDrawer, activeModal, dialogue, handleInteractObject, movePlayer, nearbyObject, screen, showInGameLevelSelect]);

  const handleTileClick = useCallback(
    (tx: number, ty: number) => {
      if (dialogue || activeModal || activeDrawer || showInGameLevelSelect) return;
      const p = progressRef.current;

      if (p.chapter === 1 || p.chapter === 5 || (p.chapter >= 21 && getMegaSideQuest(p.chapter)?.type === 'crates')) {
        const crates =
          p.chapter === 1
            ? p.ch1Crates
            : p.chapter === 5
            ? p.ch5Crates
            : getMegaSideState(p, p.chapter).crates ?? [];
        const crate = crates.find((c) => c.x === tx && c.y === ty);
        if (crate) {
          const dx = crate.x - p.playerPos.x;
          const dy = crate.y - p.playerPos.y;
          if (Math.abs(dx) + Math.abs(dy) === 1) {
            walkPathRef.current = [];
            pendingInteractObjRef.current = null;
            const dir: Direction =
              dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
            movePlayer(dir);
            return;
          }
        }
      }

      const clickedObj = getObjectAt(p.chapter, tx, ty);
      if (clickedObj && clickedObj.kind !== 'pillar') {
        const adjTiles = getAdjacentWalkableTiles(p, clickedObj);
        const path = findShortestPath(p, p.playerPos, adjTiles);
        if (path !== null) {
          walkPathRef.current = path;
          pendingInteractObjRef.current = clickedObj;
          if (path.length === 0) {
            pendingInteractObjRef.current = null;
            handleInteractObject(clickedObj);
          }
        } else {
          soundEngine.playError();
          showToast(
            'warning',
            'Lối đi đang bị chặn',
            'Hãy giải chướng ngại vật (hơi nóng, khí độc, tia đỏ hoặc thùng gỗ) trước khi qua!'
          );
        }
        return;
      }

      if (!isTileBlocked(p, tx, ty)) {
        const path = findShortestPath(p, p.playerPos, [{ x: tx, y: ty }]);
        if (path !== null) {
          walkPathRef.current = path;
          pendingInteractObjRef.current = null;
        }
      }
    },
    [activeDrawer, activeModal, dialogue, handleInteractObject, movePlayer, showToast]
  );

  const resetChapterCrates = () => {
    soundEngine.playSwitchClick();
    walkPathRef.current = [];
    const chNum = progressRef.current.chapter;
    if (chNum === 1) {
      setProgress((prev) => ({
        ...prev,
        playerPos: { ...CHAPTERS[1].spawn },
        ch1Crates: CH1_INITIAL_CRATES.map((c) => ({ ...c })),
      }));
      showToast('clue', 'Đã đặt lại vị trí 2 thùng gỗ', 'Bạn có thể thử đẩy lại từ đầu.');
    } else if (chNum === 5) {
      setProgress((prev) => ({
        ...prev,
        playerPos: { ...CHAPTERS[5].spawn },
        ch5Crates: CH5_INITIAL_CRATES.map((c) => ({ ...c })),
      }));
      showToast('clue', 'Đã đặt lại vị trí 3 thùng hàng', 'Thử đẩy lại vòng qua 2 trụ thép nhé!');
    } else if (chNum === 11) {
      setProgress((prev) => ({
        ...prev,
        playerPos: { ...CHAPTERS[11].spawn },
        ch11VisitedTiles: [],
      }));
      showToast('clue', 'Đã đặt lại 12 phiến đá cổ', 'Hãy thử tìm đường đi liền 1 nét phủ đủ 12/12 phiến!');
    } else if (chNum === 20) {
      const initR = progressRef.current.randomConfig.ch20InitialRings;
      setProgress((prev) => ({
        ...prev,
        ch20AstroRings: [...prev.randomConfig.ch20InitialRings],
      }));
      showToast(
        'clue',
        'Đã đặt lại 3 Vòng Thiên Văn về góc ban đầu',
        `3 vòng đang ở ${initR.map((v) => `${v * 90}°`).join(' · ')}.`
      );
    } else if (chNum >= 21 && chNum <= 50) {
      const sq = getMegaSideQuest(chNum);
      if (!sq) return;
      const freshState = createInitialMegaSideState(chNum);
      setProgress((prev) => ({
        ...prev,
        playerPos:
          sq.type === 'crates' || sq.type === 'floor_runes'
            ? { ...CHAPTERS[chNum].spawn }
            : prev.playerPos,
        megaSideState: {
          ...prev.megaSideState,
          [chNum]: freshState,
        },
      }));
      if (sq.type === 'crates') {
        showToast('clue', 'Đã đặt lại vị trí 2 thùng hàng', 'Bạn có thể đẩy lại lên 2 tấm cân từ đầu.');
      } else if (sq.type === 'floor_runes') {
        showToast('clue', 'Đã đặt lại 6 phiến sàn', 'Thử đi hình chữ U liền 1 nét qua đủ 6 phiến!');
      } else if (sq.type === 'valves') {
        showToast('clue', 'Đã đặt lại 3 van liên kết', 'Thử phối hợp gạt để cả 3 tụ cùng xanh nhé!');
      } else if (sq.type === 'mirrors_3d') {
        showToast('clue', 'Đã đặt lại góc xoay 3 trụ', 'Xoay cả 3 trụ cùng về 0° để mở khóa!');
      }
    }
  };

  const handleRerollModalPuzzle = useCallback(
    (modal: PuzzleModalType) => {
      if (!modal || modal === 'deduction') return;
      soundEngine.playSwitchClick();
      if (modal === 'mega_puzzle') {
        setProgress((prev) => ({
          ...prev,
          megaRollNonces: {
            ...prev.megaRollNonces,
            [prev.chapter]: (prev.megaRollNonces?.[prev.chapter] ?? 0) + 1,
          },
        }));
      } else {
        setProgress((prev) => ({
          ...prev,
          randomConfig: rerollModalConfig(prev.randomConfig, modal),
        }));
      }
      showToast(
        'clue',
        'Đã quay ngẫu nhiên đề mới!',
        'Các manh mối trong phòng và Gợi ý đã tự động đồng bộ theo đề mới.'
      );
    },
    [showToast]
  );

  /* ---------------- RENDER SCREENS ---------------- */

  if (screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        hasSave={Boolean(savedSnapshot && !savedSnapshot.endingType)}
        savedChapter={savedSnapshot?.chapter ?? 1}
        completedStars={completedStars}
        characterAppearance={characterAppearance}
        muted={muted}
        onToggleMute={toggleMute}
        onStartNew={() => openPreGameCharacterSelect({ type: 'start_new' })}
        onSelectFloor={(floorId) =>
          openPreGameCharacterSelect({ type: 'select_floor', floorId })
        }
        onContinue={continueGame}
        onCustomizeCharacter={() =>
          openPreGameCharacterSelect({ type: 'customize_only' })
        }
        onWatchIntro={() => {
          soundEngine.playSwitchClick();
          soundEngine.startMusic('mystery');
          setIntroNextAction('title');
          setScreen('INTRO_CUTSCENE');
        }}
        onStartChapter2={launchChapter2}
      />
    );
  }

  if (screen === 'CHARACTER_SELECT') {
    const confirmLabel =
      charSelectIntent.type === 'start_new'
        ? 'Vào Hải Đăng · Tầng 1'
        : charSelectIntent.type === 'select_floor'
        ? `Vào Hải Đăng · Tầng ${charSelectIntent.floorId}`
        : 'Lưu Trang Phục';
    return (
      <CharacterSelectScreen
        initialAppearance={characterAppearance}
        confirmLabel={confirmLabel}
        onConfirm={handleCharacterConfirm}
        onBack={() => {
          soundEngine.playDialClick();
          setScreen('TITLE_MENU');
        }}
      />
    );
  }

  if (screen === 'INTRO_CUTSCENE') {
    return (
      <IntroCutsceneScreen
        characterAppearance={characterAppearance}
        muted={muted}
        onToggleMute={toggleMute}
        onFinish={handleIntroFinish}
      />
    );
  }

  if (screen === 'CHAPTER2_INTRO') {
    return (
      <Chapter2IntroCutscene
        characterAppearance={characterAppearance}
        muted={muted}
        onToggleMute={toggleMute}
        onFinish={() => {
          soundEngine.startMusic('calm');
          setScreen('CHAPTER2_PLAY');
        }}
      />
    );
  }

  if (screen === 'CHAPTER2_PLAY') {
    return (
      <Chapter2BoatWorld
        characterAppearance={characterAppearance}
        muted={muted}
        onToggleMute={toggleMute}
        onReturnTitle={() => {
          soundEngine.playDialClick();
          setScreen('TITLE_MENU');
        }}
      />
    );
  }

  if (screen === 'ENDING') {
    return (
      <EndingScreen
        progress={progress}
        onRetryDeduction={() => {
          setScreen('PLAYING');
          setActiveModal('deduction');
        }}
        onStartChapter2={launchChapter2}
        onPlayAgain={startNewGame}
      />
    );
  }

  const chapter = CHAPTERS[progress.chapter];

  if (screen === 'CHAPTER_TRANSITION') {
    return (
      <div className="min-h-screen w-full bg-[radial-gradient(ellipse_at_top,_#182947_0%,_#0D1628_52%,_#080E1A_100%)] text-[#E9F0FA] flex items-center justify-center p-6">
        <div className="w-full max-w-xl gilded-panel p-8 sm:p-10 text-center space-y-6">
          <div className="font-mono text-xs font-semibold text-[#F4C661] tracking-widest">
            TẦNG {chapter.id} / {TOTAL_FLOORS} · ĐỘ KHÓ{' '}
            <span className="drop-shadow-[0_0_6px_rgba(244,198,97,0.5)]">
              {'★'.repeat(chapter.difficulty)}
            </span>
          </div>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF2E1]">
              {chapter.title}
            </h1>
            <p className="text-sm text-[#9EB2CC] mt-1.5">{chapter.subtitle}</p>
          </div>
          <div className="gilded-divider" aria-hidden="true" />
          <p className="text-sm sm:text-base leading-relaxed text-[#DCE6F5] italic py-2">
            “{chapter.introQuote}”
          </p>
          <div className="gilded-divider" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              soundEngine.playSwitchClick();
              setScreen('PLAYING');
              setDialogue(chapter.introDialogue);
            }}
            className="gilded-btn-primary px-8 py-3 font-bold text-sm cursor-pointer whitespace-nowrap"
          >
            Bước vào Tầng {chapter.id}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#091019] text-[#E6EDF5]">
      <Room3DViewport
        progress={progress}
        characterAppearance={characterAppearance}
        nearbyObject={nearbyObject}
        cameraMode={cameraMode}
        disabled={Boolean(dialogue || activeModal || activeDrawer || showInGameLevelSelect)}
        onTileClick={handleTileClick}
        onInteractObject={handleInteractObject}
      />

      <GameHud3D
        progress={progress}
        cameraMode={cameraMode}
        muted={muted}
        dockCollapsed={dockCollapsed}
        activeDrawer={activeDrawer}
        toast={toast}
        revealedHintsForChapter={revealedHints[progress.chapter] ?? 0}
        onToggleDock={() => setDockCollapsed((c) => !c)}
        onToggleCamera={() => {
          soundEngine.playDialClick();
          setCameraMode((m) =>
            m === 'chase' ? 'first_person' : m === 'first_person' ? 'overview' : 'chase'
          );
        }}
        onToggleMute={toggleMute}
        onOpenDrawer={(tab) => setActiveDrawer(tab)}
        onResetCrates={resetChapterCrates}
        onOpenLevelSelect={() => {
          soundEngine.playDialClick();
          setShowInGameLevelSelect(true);
        }}
        onReturnTitle={() => setScreen('TITLE_MENU')}
        onRevealHint={() => {
          soundEngine.playDialClick();
          setRevealedHints((prev) => ({
            ...prev,
            [progress.chapter]: Math.min(
              CHAPTERS[progress.chapter].hints.length,
              (prev[progress.chapter] ?? 0) + 1
            ),
          }));
          setProgress((prev) => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }));
        }}
      />

      {showInGameLevelSelect && (
        <LevelSelectModal
          currentChapter={progress.chapter}
          completedStars={completedStars}
          onSelectFloor={(floorId) => startSpecificFloor(floorId)}
          onClose={() => setShowInGameLevelSelect(false)}
        />
      )}

      {dialogue && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-20 z-30 w-[94vw] max-w-2xl shadow-2xl">
          <DialogueBox
            lines={dialogue.map((line) =>
              line.speaker === 'minh'
                ? {
                    ...line,
                    speakerName: line.speakerName.replace(
                      /^Minh\b/,
                      characterAppearance.name
                    ),
                  }
                : line
            )}
            onFinish={() => setDialogue(null)}
          />
        </div>
      )}

      <PuzzleModals
        activeModal={activeModal}
        chapterId={progress.chapter}
        megaSeed={progress.megaSeed ?? 1337}
        megaRollNonce={progress.megaRollNonces?.[progress.chapter] ?? 0}
        randomConfig={progress.randomConfig}
        hasGemClue={progress.clues.includes('clue_gem_cipher')}
        onClose={() => setActiveModal(null)}
        onRerollPuzzle={handleRerollModalPuzzle}
        onPadlockSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch1HatchUnlocked: true }));
          showToast('success', 'Cửa Lên Tầng 2 Đã Mở Toang!', 'Bước qua cửa ở góc trên phải để lên Khoang Máy Hơi Nước.');
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Cửa Khoang Trên Mở Ra',
              text: 'Ổ khóa đồng bật tung! Cánh cửa sắt nặng trịch xoay mở, để lộ cầu thang sáng đèn dẫn lên Tầng 2.',
            },
          ]);
        }}
        onCircuitSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch2CircuitSolved: true }));
          showToast('success', 'Mạch Điện Đã Thông!', 'Tủ Kính Trưng Bày đã mở khóa — quay lại lấy Thấu Kính Xanh.');
        }}
        onGearsSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch3GearsSolved: true }));
          showToast('success', 'Cửa Lên Tầng 3 Đã Mở Toang!', 'Bước qua cửa ở góc trên phải lên Phòng Hải Đồ.');
        }}
        onScaleSolved={() => {
          const sol = solveScaleBalance(
            progress.randomConfig.ch5ScaleFixedLeft,
            progress.randomConfig.ch5ScaleWeights
          );
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch5ScaleSolved: true }));
          showToast('success', 'Cửa Lên Tầng 6 Đã Mở Toang!', 'Cân thủy lực đã cân bằng hoàn hảo — bước lên Phòng Vô Tuyến Ngầm!');
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Chốt Thủy Lực Bật Mở',
              text: `Hai đĩa cân đạt đúng ${sol.target} kg ngang bằng nhau! Tiếng xì áp suất vang lên và cánh cửa lên Tầng 6 (Phòng Vô Tuyến Ngầm) liền xoay mở.`,
            },
          ]);
        }}
        onWaveSolved={() => {
          setActiveModal(null);
          addClue('clue_intercept');
          setProgress((prev) => ({ ...prev, ch6WaveSolved: true }));
          showToast('success', 'Cửa Lên Tầng 7 Đã Mở Toang!', 'Đã giải mã cuộc gọi 23:12 của Trần Vỹ — bước lên Bệnh Xá Tầng 7!');
          setDialogue([
            {
              speaker: 'radio',
              speakerName: 'Bản ghi chặn thu 23:12 · Trần Vỹ',
              text: '"Tàu Sông Hậu đã va đá! Cho tàu kéo không số hiệu Hải Ưng áp sát mạn trái vớt ngay 6 hòm vàng, tuyệt đối không để sót nhân chứng!"',
            },
            {
              speaker: 'minh',
              speakerName: 'Minh · Lưu trữ Hàng hải',
              text: 'Tàu kéo Hải Ưng là đồng phạm! Cửa lên Tầng 7 vừa bật mở, đi tiếp ngay thôi!',
            },
          ]);
        }}
        onChemSolved={() => {
          const ml = progress.randomConfig.ch7ChemTarget;
          setActiveModal(null);
          addItem('acid_flask');
          setProgress((prev) => ({ ...prev, ch7ChemSolved: true }));
          showToast('success', 'Cửa Lên Tầng 8 Đã Mở Toang!', `Dung dịch ${ml} ml đã đánh tan chốt rỉ — bước lên Khoang Két Sắt!`);
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Chốt Thép Tan Rỉ',
              text: `Bạn đổ chính xác ${ml} ml dung dịch tẩy rỉ vào ổ khóa rỉ sét. Tiếng tách khô khốc vang lên — cánh cửa lên Khoang Két Sắt Tầng 8 bật mở!`,
            },
          ]);
        }}
        onVaultSolved={() => {
          setActiveModal(null);
          addClue('clue_vault_ledger');
          addItem('gold_seal');
          setProgress((prev) => ({ ...prev, ch8VaultSolved: true }));
          showToast('success', 'Két Sắt & Cửa Lên Tầng 9 Đã Mở!', 'Thu được Sổ Cái Hối Lộ & Lệnh Niêm Phong Vàng của Trần Vỹ!');
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Két Sắt Sông Hậu Mở Toang',
              text: 'Bên trong két sắt là cuốn Sổ Cái Hối Lộ kèm Lệnh Niêm Phong Vàng mang chữ ký tươi của Thanh tra Trần Vỹ! Đồng thời cánh cửa lên Tầng 9 (Buồng Máy Đồng Hồ) cũng bật mở.',
            },
          ]);
        }}
        onPlaqueSolved={() => {
          setActiveModal(null);
          addItem('tower_key');
          setProgress((prev) => ({ ...prev, ch9PlaqueSolved: true }));
          showToast('success', 'Cửa Lên Trạm Điện Báo Tầng 10 Đã Mở!', 'Bạn đã nhận Chìa Khóa Thiên Văn — tiếp tục lên nửa sau 20 tầng!');
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Cửa Lên Trạm Trung Chuyển Tầng 10 Mở Ra',
              text: 'Tám mảnh Bia Đồng Thiên Văn khớp lại tạo nên Chìa Khóa Thiên Văn! Cánh cửa góc trên phải bật mở dẫn lên Tầng 10 (Trạm Điện Báo Mật) — cánh cổng bước vào 10 tầng tháp cao đầy bí ẩn!',
            },
          ]);
        }}
        onMorseSolved={() => {
          const word = progress.randomConfig.ch10MorseWord;
          setActiveModal(null);
          addItem('morse_ribbon');
          setProgress((prev) => ({ ...prev, ch10MorseSolved: true }));
          showToast('success', `Giải mã ${word} thành công — Cửa Lên Tầng 11 Đã Mở!`, 'Bước qua cửa lên Cầu Đá Cổ Sụp Lở!');
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Điện Báo Mật Được Xác Thực',
              text: `Dải băng giấy in rõ 4 chữ cái "${word.split('').join(' - ')}" — mật khẩu trục nâng lên Thân Tháp Cao! Cánh cửa lên Tầng 11 lập tức xoay mở.`,
            },
          ]);
        }}
        onRgbSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch12RgbSolved: true }));
          showToast('success', 'Quang Phổ RGB Hoàn Hảo — Cửa Lên Tầng 13 Đã Mở!', 'Bước qua cửa lên Phòng Mật Mã Hàng Hải!');
        }}
        onCaesarSolved={() => {
          const { ch13CipherWord, ch13PlainWord, ch13Shift } = progress.randomConfig;
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch13CipherSolved: true }));
          showToast('success', `Giải mã ${ch13PlainWord} thành công — Cửa Lên Tầng 14 Đã Mở!`, 'Bước lên Trạm Radar Định Vị!');
          setDialogue([
            {
              speaker: 'minh',
              speakerName: 'Minh · Lưu trữ Hàng hải',
              text: `${ch13CipherWord} dịch ngược ${ch13Shift} chữ chính là ${ch13PlainWord}! Mật khẩu phòng mật mã đã xác thực. Cửa lên Tầng 14 vừa bật mở!`,
            },
          ]);
        }}
        onRadarSolved={() => {
          const coord = formatRadarCoord(progress.randomConfig.ch14Target);
          setActiveModal(null);
          addClue('clue_sonar_d3');
          addItem('black_box_chip');
          setProgress((prev) => ({ ...prev, ch14RadarSolved: true }));
          showToast('success', `Đã Định Vị Hộp Đen Tại ${coord} — Cửa Lên Tầng 15 Đã Mở!`, `Đã lưu tọa độ ${coord} vào Sổ tay phá án!`);
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Khóa Tọa Độ Hộp Đen Sông Hậu',
              text: `Màn hình Radar bừng sáng tại tọa độ ${coord}! Ghi nhớ tọa độ ${coord} này cho bản điện báo phá án trên Đỉnh Tháp. Cửa lên Tầng 15 (Khoang Điều Áp) đã mở!`,
            },
          ]);
        }}
        onPressureSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch15PressureSolved: true }));
          showToast('success', 'Cân Bằng Áp Suất 3×3 — Cửa Lên Tầng 16 Đã Mở!', 'Bước lên Phòng Tác Chiến Hải Quân!');
        }}
        onFleetSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch16FleetSolved: true }));
          showToast('success', 'Giải Mã Đội Hình 5 Tàu — Cửa Lên Tầng 17 Đã Mở!', 'Bước lên Lò Cộng Hưởng Điện Từ!');
        }}
        onPulseSolved={() => {
          setActiveModal(null);
          addItem('core_capacitor');
          setProgress((prev) => ({ ...prev, ch17PulseSolved: true }));
          showToast('success', 'Vượt Qua 3 Đợt Xung — Cửa Lên Tầng 18 Đã Mở!', 'Đã thu Lõi Tụ Cộng Hưởng Cao Áp!');
        }}
        onHanoiSolved={() => {
          setActiveModal(null);
          setProgress((prev) => ({ ...prev, ch18HanoiSolved: true }));
          showToast('success', 'Tháp Hà Nội 4 Đĩa Hoàn Tất — Cửa Lên Tầng 19 Đã Mở!', 'Chỉ còn Hành Lang Áp Mái trước Đỉnh Tháp Tầng 20!');
        }}
        onGemSolved={() => {
          setActiveModal(null);
          addItem('crown_sigil');
          setProgress((prev) => ({ ...prev, ch19GemSolved: true }));
          showToast('success', 'Phá Khóa Tứ Sắc — Cửa Lên Đỉnh Tháp Tầng 20 Đã Mở!', 'Leo lên tầng cao nhất (20/20) ngay!');
          setDialogue([
            {
              speaker: 'narrator',
              speakerName: 'Cánh Cổng Đỉnh Tháp Tối Thượng Mở Ra',
              text: 'Bốn viên ngọc sáng bừng khi khớp đúng thứ tự! Ấn Ngọc Tứ Sắc bật ra mở cánh cổng cuối cùng dẫn lên Vòm Kính 360° Tầng 20!',
            },
          ]);
        }}
        onMegaSolved={() => {
          const chId = progressRef.current.chapter;
          const spec = MEGA_FLOOR_BY_ID[chId];
          setActiveModal(null);
          setProgress((prev) => ({
            ...prev,
            megaSolved: {
              ...prev.megaSolved,
              [chId]: true,
            },
          }));
          if (spec?.isGrandFinale) {
            showToast(
              'success',
              'Khóa Thiên Cực 50/50 Đã Mở Bừng!',
              'Tiến tới Đài Điện Báo Đại Kết Cục ở góc trên phải để hoàn tất phá án!'
            );
            setDialogue([
              {
                speaker: 'narrator',
                speakerName: 'Cột Sáng Đỉnh Thiên Cực Bừng Cháy',
                text: 'Chín phiến ngọc Thiên Cực khóa khít vào nhau! Đài Điện Báo Đại Kết Cục góc trên phải đã có đủ năng lượng — hãy gửi đi 6 kết luận phá án trọn vẹn!',
              },
            ]);
          } else {
            showToast(
              'success',
              `Vượt qua Tầng ${chId} thành công!`,
              `${spec?.doorLabel ?? `Cửa Lên Tầng ${chId + 1}`} ở góc trên phải đã mở toang!`
            );
          }
        }}
        onDeductionSubmit={(allCorrect) => {
          setActiveModal(null);
          setProgress((prev) => ({
            ...prev,
            endingType: allCorrect ? 'true' : 'unfinished',
          }));
          setScreen('ENDING');
        }}
      />
    </div>
  );
}
