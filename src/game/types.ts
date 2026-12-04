import type { RunRandomConfig } from './randomizer';

export type GameScreen =
  | 'TITLE_MENU'
  | 'CHARACTER_SELECT'
  | 'INTRO_CUTSCENE'
  | 'PLAYING'
  | 'CHAPTER_TRANSITION'
  | 'ENDING'
  | 'CHAPTER2_INTRO'
  | 'CHAPTER2_PLAY';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type SpeakerId = 'minh' | 'keeper' | 'narrator' | 'radio';

export interface DialogueLine {
  speaker: SpeakerId;
  speakerName: string;
  text: string;
}

export interface ClueEntry {
  id: string;
  chapter: number;
  title: string;
  summary: string;
  excerpt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  icon: 'lens' | 'tape' | 'key' | 'note' | 'flask' | 'seal' | 'compass' | 'gem' | 'chip';
}

export type ObjectVisualKind =
  | 'desk'
  | 'clock'
  | 'radio'
  | 'photo'
  | 'hatch'
  | 'map_table'
  | 'letter'
  | 'display_case'
  | 'circuit_box'
  | 'ladder'
  | 'lantern'
  | 'valve'
  | 'diagram'
  | 'tape_recorder'
  | 'gear_box'
  | 'stairs'
  | 'emitter'
  | 'fresnel'
  | 'mirror'
  | 'keeper_box'
  | 'telegraph'
  // Floors 5-9 composite 3D props
  | 'pillar'
  | 'scale_station'
  | 'antenna_tower'
  | 'wave_console'
  | 'vent_fan'
  | 'chem_bench'
  | 'breaker_switch'
  | 'vault_door'
  | 'brass_bell'
  | 'plaque_altar'
  // Floors 10-20 unique composite 3D props
  | 'battery_cell'
  | 'morse_console'
  | 'stone_altar'
  | 'prism_filter'
  | 'rgb_mixer'
  | 'cipher_pedestal'
  | 'sonar_buoy'
  | 'radar_table'
  | 'pressure_panel'
  | 'war_table'
  | 'capacitor_coil'
  | 'pulse_console'
  | 'hanoi_pedestal'
  | 'gem_vault'
  | 'astro_pedestal';

export interface RoomObject {
  id: string;
  label: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  solid: boolean;
  kind: ObjectVisualKind;
  meta?: {
    directionTag?: 'Bắc' | 'Đông' | 'Nam' | 'Tây';
    valveIndex?: number;
    mirrorIndex?: number;
    freqLabel?: string;
    fanLevel?: number;
    breakerIndex?: number;
    bellIndex?: number;
    batteryIndex?: number;
    filterColor?: 'red' | 'green' | 'blue';
    buoyIndex?: number;
    coilIndex?: number;
    astroIndex?: number;
  };
}

export interface TileCoord {
  x: number;
  y: number;
}

export interface ChapterDefinition {
  id: number;
  /** Unique core puzzle mechanic identifier to prevent duplicate levels across expansions */
  mechanicId: string;
  title: string;
  subtitle: string;
  yearLabel: string;
  difficulty: number; // 1..5 stars
  objectiveDefault: string;
  introQuote: string;
  introDialogue: DialogueLine[];
  spawn: TileCoord;
  spawnDir: Direction;
  floorTheme:
    | 'stone'
    | 'oak'
    | 'iron'
    | 'dome'
    | 'brass'
    | 'lab'
    | 'vault'
    | 'crypt'
    | 'prism'
    | 'radar'
    | 'storm';
  objects: RoomObject[];
  hints: string[];
}

export type PuzzleModalType =
  | null
  | 'padlock'
  | 'circuit'
  | 'gears'
  | 'scale'
  | 'wave_tuner'
  | 'chemistry'
  | 'lights_out'
  | 'sliding_plaque'
  | 'morse_decoder'
  | 'rgb_prism'
  | 'caesar_wheel'
  | 'sonar_radar'
  | 'pressure_matrix'
  | 'fleet_tactics'
  | 'memory_pulse'
  | 'hanoi_tower'
  | 'mastermind_gem'
  | 'mega_puzzle'
  | 'deduction';

export type MirrorAngle = '/' | '\\';

export interface MegaFloorSideState {
  done: boolean;
  crates?: TileCoord[];
  seqProgress?: number[];
  valveNodes?: [boolean, boolean, boolean];
  collected?: number[];
  visitedRunes?: string[];
  beaconAngles?: [number, number, number];
}

export interface GameProgress {
  chapter: number; // 1..50
  randomConfig: RunRandomConfig;
  playerPos: TileCoord;
  playerDir: Direction;
  steps: number;
  hintsUsed: number;
  startedAt: number;
  clues: string[];
  inventory: string[];
  // Floor 1: Cargo Hold (2-Crate Sokoban + Padlock)
  ch1Crates: TileCoord[];
  ch1PowerRestored: boolean;
  ch1HatchUnlocked: boolean;
  // Floor 2: Steam Engine Hold (3 XOR Valves + Concentric Gears)
  ch3SteamJets: [boolean, boolean, boolean];
  ch3TapeHeard: boolean;
  ch3GearsSolved: boolean;
  // Floor 3: Chart Room (4 Compass Lanterns + 4x4 Circuit)
  ch2LanternOrder: string[];
  ch2LanternsSolved: boolean;
  ch2CircuitSolved: boolean;
  ch2LensTaken: boolean;
  // Floor 4: Bow Optics Deck (Blue Lens + 4-Mirror Laser Beam)
  ch4LensInstalled: boolean;
  ch4Mirrors: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle];
  ch4PrismLit: boolean;
  ch4KeeperMet: boolean;
  // Floor 5: Galley & Cargo Lift (3-Crate Sokoban + Hydraulic Scale)
  ch5Crates: TileCoord[];
  ch5LiftPowered: boolean;
  ch5ScaleSolved: boolean;
  // Floor 6: Secret Radio Deck (4 Antenna Towers + Wave Tuner)
  ch6AntennaOrder: string[];
  ch6AntennasSolved: boolean;
  ch6WaveSolved: boolean;
  // Floor 7: Infirmary & Chemical Lab (3 Exhaust Fans + 80/50/30 Beaker Mixing)
  ch7FanOrder: string[];
  ch7GasCleared: boolean;
  ch7ChemSolved: boolean;
  // Floor 8: Accounting & Vault Deck (2 Breakers + 3x3 Lights-Out Vault)
  ch8Breakers: [boolean, boolean];
  ch8LaserDisabled: boolean;
  ch8VaultSolved: boolean;
  // Floor 9: Clockwork Chamber (5 Bronze Bells + 3x3 Sliding Plaque)
  ch9BellOrder: string[];
  ch9BellsSolved: boolean;
  ch9PlaqueSolved: boolean;
  // Floor 10 (Redesigned - No Mirrors!): Secret Morse Station (2 Batteries + Audio/Visual Morse Decoder)
  ch10Batteries: [boolean, boolean];
  ch10MorseSolved: boolean;
  // Floor 11: Ancient Stone Bridge (3D Hamiltonian 1-Stroke 12-Tile Floor Path)
  ch11VisitedTiles: string[];
  ch11BridgeSolved: boolean;
  // Floor 12: Spectral Optics Workshop (3 RGB Filters + Additive Color Mixing)
  ch12FiltersChecked: [boolean, boolean, boolean];
  ch12RgbSolved: boolean;
  // Floor 13: Maritime Cipher Chamber (Caesar Cipher Wheel Decoder)
  ch13CipherSolved: boolean;
  // Floor 14: Sonar & Black-Box Deck (3 Sonar Buoys + 6x6 Triangulation Radar)
  ch14BuoysChecked: [boolean, boolean, boolean];
  ch14RadarSolved: boolean;
  // Floor 15: Hydrostatic Boiler Manifold (3x3 Row/Col Target Sum Pressure Valves)
  ch15PressureSolved: boolean;
  // Floor 16: Naval Strategy Room (5x5 Fleet Tactics / 5-Queens)
  ch16FleetSolved: boolean;
  // Floor 17: Electromagnetic Core (2 Surge Breakers + 3-Round Simon-Says Memory Pulse)
  ch17Breakers: [boolean, boolean];
  ch17PulseSolved: boolean;
  // Floor 18: Bronze Spire Library (4-Disc Tower of Hanoi)
  ch18HanoiSolved: boolean;
  // Floor 19: Storm Gallery (4-Gem Logic Codebreaker / Mastermind)
  ch19GemSolved: boolean;
  // Floor 20: Astronomical Gyroscope Crown
  ch20AstroRings: [number, number, number];
  ch20CrownLit: boolean;
  // Floors 21-50: Ascended Sky Spire (30 randomized floors across 10 new puzzle engines + 6 varied 3D side-quests)
  megaSeed: number;
  megaPrereqDone: Record<number, number[]>;
  megaSideState: Record<number, MegaFloorSideState>;
  megaSolved: Record<number, boolean>;
  megaRollNonces: Record<number, number>;
  // Ending
  endingType: null | 'true' | 'unfinished';
}
