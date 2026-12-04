import {
  ChapterDefinition,
  ClueEntry,
  GameProgress,
  InventoryItem,
  MirrorAngle,
  TileCoord,
} from './types';
import {
  CH10_ARC_X,
  CH11_BRIDGE_TILES,
  CH20_INITIAL_RINGS,
  EXTENDED_CHAPTERS,
  EXTENDED_CLUES,
  EXTENDED_ITEMS,
  isCh11BridgeTile,
} from './extendedFloorsData';
import {
  ANTENNA_LABELS,
  BELL_LABELS,
  FAN_LABELS,
  FLEET_SAMPLE_SOLUTIONS,
  formatRadarCoord,
  GEM_LABELS,
  generateRunRandomConfig,
  getRadarBuoyDistances,
  LANTERN_LABELS,
  RunRandomConfig,
  solveBeakerHint,
  solveScaleBalance,
  wordToMorseGroups,
} from './randomizer';

import {
  MEGA_CHAPTERS,
  MEGA_CLUES,
  MEGA_DECK_LEVELS,
  MEGA_FLOOR_BY_ID,
} from './megaFloorsData';
import { getMegaPuzzleData, getMegaPuzzleSolutionHint } from './megaRandomizer';
import {
  getMegaSequenceOrder,
  getMegaSideQuest,
  getMegaSideQuestHint,
  getMegaSideState,
  isMegaSideQuestDone,
} from './megaSideQuests';

export {
  CH10_ARC_X,
  CH11_BRIDGE_TILES,
  CH20_INITIAL_RINGS,
  isCh11BridgeTile,
};

export const GRID_COLS = 16;
export const GRID_ROWS = 11;
export const TOTAL_FLOORS = 50;

export const ASSETS = {
  titleBg: '/src/assets/images/title_lighthouse_pixel_1796225338500.jpg',
  portraitMinh: '/src/assets/images/portrait_minh_pixel_1796225335741.jpg',
  portraitKeeper: '/src/assets/images/portrait_keeper_pixel_1796225336487.jpg',
  endingDawn: '/src/assets/images/ending_dawn_pixel_1796225337588.jpg',
} as const;

/* -------- FLOOR 1 CONSTANTS -------- */
export const CH1_PLATES: TileCoord[] = [
  { x: 5, y: 4 },
  { x: 11, y: 4 },
];

export const CH1_INITIAL_CRATES: TileCoord[] = [
  { x: 4, y: 6 },
  { x: 10, y: 6 },
];

/* -------- FLOOR 2 CONSTANTS -------- */
export const CH2_STEAM_COORDS: TileCoord[] = [
  { x: 8, y: 5 },
  { x: 9, y: 5 },
  { x: 10, y: 5 },
];

/* -------- FLOOR 3 CONSTANTS -------- */
export const CH3_LANTERN_SOLUTION = [
  'lantern_west',
  'lantern_north',
  'lantern_east',
  'lantern_south',
];

/* -------- FLOOR 4 CONSTANTS (Unique 3D Mirror Beam Floor) -------- */
export const CH4_MIRROR_COORDS: TileCoord[] = [
  { x: 12, y: 3 },
  { x: 12, y: 8 },
  { x: 5, y: 8 },
  { x: 5, y: 5 },
];

/* -------- FLOOR 5 CONSTANTS (3-Crate Sokoban + Hydraulic Scale) -------- */
export const CH5_PLATES: TileCoord[] = [
  { x: 4, y: 3 },
  { x: 7, y: 3 },
  { x: 10, y: 3 },
];

export const CH5_INITIAL_CRATES: TileCoord[] = [
  { x: 3, y: 6 },
  { x: 6, y: 6 },
  { x: 11, y: 6 },
];

/* -------- FLOOR 6 CONSTANTS (4 Radio Antennas) -------- */
export const CH6_ANTENNA_SOLUTION = ['ant_72', 'ant_88', 'ant_104', 'ant_118'];

/* -------- FLOOR 7 CONSTANTS (Toxic Gas + 3 Exhaust Fans) -------- */
export const CH7_GAS_X = 8;
export const CH7_GAS_COORDS: TileCoord[] = [
  { x: 8, y: 3 },
  { x: 8, y: 5 },
  { x: 8, y: 7 },
  { x: 8, y: 8 },
];
export const CH7_FAN_SOLUTION = ['fan_1', 'fan_2', 'fan_3'];

/* -------- FLOOR 8 CONSTANTS (Laser Barrier) -------- */
export const CH8_LASER_X = 9;

/* -------- FLOOR 9 CONSTANTS (5 Musical Bells) -------- */
export const CH9_BELL_SOLUTION = ['bell_3', 'bell_1', 'bell_5', 'bell_2', 'bell_4'];

export const DECK_LEVELS = [
  ...[...MEGA_DECK_LEVELS].reverse(),
  { id: 20, shortTitle: 'T20 · Vòm Kính 3 Vòng Thiên Văn' },
  { id: 19, shortTitle: 'T19 · Hành Lang Bão Áp Mái' },
  { id: 18, shortTitle: 'T18 · Thư Viện Tháp Đồng' },
  { id: 17, shortTitle: 'T17 · Lò Cộng Hưởng Điện Từ' },
  { id: 16, shortTitle: 'T16 · Phòng Tác Chiến 5×5' },
  { id: 15, shortTitle: 'T15 · Khoang Điều Áp 3×3' },
  { id: 14, shortTitle: 'T14 · Trạm Radar Định Vị' },
  { id: 13, shortTitle: 'T13 · Phòng Mật Mã Caesar' },
  { id: 12, shortTitle: 'T12 · Xưởng Quang Phổ RGB' },
  { id: 11, shortTitle: 'T11 · Cầu Đá Cổ Một Nét' },
  { id: 10, shortTitle: 'T10 · Trạm Điện Báo Morse' },
  { id: 9, shortTitle: 'T9 · Buồng Máy Đồng Hồ' },
  { id: 8, shortTitle: 'T8 · Khoang Két Sắt' },
  { id: 7, shortTitle: 'T7 · Phòng Hóa Chất' },
  { id: 6, shortTitle: 'T6 · Phòng Vô Tuyến' },
  { id: 5, shortTitle: 'T5 · Kho Dự Trữ Cầu Nối' },
  { id: 4, shortTitle: 'T4 · Boong Quang Học' },
  { id: 3, shortTitle: 'T3 · Phòng Hải Đồ' },
  { id: 2, shortTitle: 'T2 · Khoang Máy Hơi' },
  { id: 1, shortTitle: 'T1 · Khoang Hầm Tàu' },
] as const;

export const ALL_ITEMS: Record<string, InventoryItem> = {
  keeper_tape: {
    id: 'keeper_tape',
    name: 'Cuộn Băng Ghi Âm 1987',
    description: 'Lời thú nhận cuối cùng của Ông Lâm về kẻ đã tắt đèn hải đăng.',
    icon: 'tape',
  },
  blue_lens: {
    id: 'blue_lens',
    name: 'Thấu Kính Xanh Fresnel',
    description: 'Mảnh kính xanh hiếm dùng để phát tín hiệu cấp cứu xuyên qua bão biển.',
    icon: 'lens',
  },
  spring_note: {
    id: 'spring_note',
    name: 'Bản Vẽ Dây Cót 7 Năm',
    description: 'Cơ chế hẹn giờ tự động bật đèn xanh sau đúng 7 năm để gọi người tìm sự thật.',
    icon: 'note',
  },
  acid_flask: {
    id: 'acid_flask',
    name: 'Dung Dịch Tẩy Rỉ 40ml',
    description: 'Hỗn hợp hóa chất pha chuẩn xác giúp mở chốt khóa cửa thép lên khoang két sắt.',
    icon: 'flask',
  },
  gold_seal: {
    id: 'gold_seal',
    name: 'Lệnh Niêm Phong Vàng',
    description: 'Chứng từ mang dấu sáp đỏ và chữ ký trực tiếp của Thanh tra cảng Trần Vỹ.',
    icon: 'seal',
  },
  tower_key: {
    id: 'tower_key',
    name: 'Chìa Khóa Thiên Văn Tầng 10',
    description: 'Mảnh chìa đồng mở cánh cửa lên Trạm Điện Báo Mật Tầng 10.',
    icon: 'key',
  },
  ...EXTENDED_ITEMS,
};

export const ALL_CLUES: Record<string, ClueEntry> = {
  clue_logbook: {
    id: 'clue_logbook',
    title: 'Nhật ký trực khoang 14/09/1987',
    chapter: 1,
    summary: 'Tàu Sông Hậu gặp nạn lúc 23 giờ trong cơn bão số 09.',
    excerpt: '"Đêm 14/09/1987. Tàu Sông Hậu phát tín hiệu cầu cứu lúc 23 giờ. Cơn bão số 09 ập thẳng vào rạn Đá Đen..."',
  },
  clue_clock: {
    id: 'clue_clock',
    title: 'Đồng hồ tàu ngừng chạy',
    chapter: 1,
    summary: 'Kim đồng hồ chết cứng tại 23:09 — đúng khoảnh khắc con tàu va đá.',
    excerpt: 'Mặt kính rạn nứt, hai kim đồng hồ kẹt cứng ở mốc 23 giờ 09 phút.',
  },
  clue_radio_code: {
    id: 'clue_radio_code',
    title: 'Tín hiệu Radio của Ông Lâm',
    chapter: 1,
    summary: 'Mật mã cửa khoang trên gồm giờ tàu gặp nạn (2 số) + số hiệu cơn bão (2 số).',
    excerpt: '"Mật mã mở cửa lên tầng trên là bốn chữ số: giờ tàu Sông Hậu gọi cứu nạn ghép với số hiệu cơn bão."',
  },
  clue_pipe_diagram: {
    id: 'clue_pipe_diagram',
    title: 'Sơ đồ 3 van hơi nước',
    chapter: 2,
    summary: 'Van A: Ống 1&2 · Van B: Ống 2&3 · Van C: Cả 3 ống.',
    excerpt: 'Cầu sắt bị chặn bởi 3 vòi hơi nóng. Tắt sạch cả 3 vòi để sang khu vực máy phát và cửa lên boong trên.',
  },
  clue_tape_confession: {
    id: 'clue_tape_confession',
    title: 'Cuộn băng thú nhận của Ông Lâm',
    chapter: 2,
    summary: 'Thanh tra cảng Trần Vỹ phá đèn để cướp kiện vàng mật trên tàu Sông Hậu.',
    excerpt: '"Tàu Sông Hậu chở kiện vàng mật bị biển thủ. Thanh tra Trần Vỹ đã phá bánh răng đèn để xóa nhân chứng và nhốt tôi lại."',
  },
  clue_burned_letter: {
    id: 'clue_burned_letter',
    title: 'Bức thư cháy dở',
    chapter: 3,
    summary: 'Thứ tự la bàn dẫn đường bị chỉnh sửa: Tây → Bắc → Đông → Nam.',
    excerpt: '"Hải trình giả được khắc quanh phòng hải đồ theo vòng: Tây, rồi Bắc, sang Đông, và cuối cùng về Nam."',
  },
  clue_sea_chart: {
    id: 'clue_sea_chart',
    title: 'Hải đồ rạn Đá Đen',
    chapter: 3,
    summary: 'Tàu Sông Hậu bị dẫn cố ý lao vào bãi đá ngầm thay vì luồng an toàn.',
    excerpt: 'Vết bút mực đỏ gạch bỏ luồng biển phía Đông, chuyển hướng tàu đâm thẳng vào rạn Đá Đen.',
  },
  clue_spring_timer: {
    id: 'clue_spring_timer',
    title: 'Cơ chế dây cót 7 năm',
    chapter: 4,
    summary: 'Ông Lâm cài dây cót tự phát ánh sáng xanh sau đúng 7 năm để gọi người điều tra.',
    excerpt: '"Nếu không ai cứu tôi đêm nay, bộ dây cót này sẽ tự bật thấu kính xanh sau đúng 7 năm. Hãy leo tiếp lên thân tháp!"',
  },
  clue_manifest: {
    id: 'clue_manifest',
    title: 'Bảng kê hàng hóa tuyệt mật',
    chapter: 5,
    summary: '6 hòm vàng thỏi niêm phong bị đổi tên thành "hàng cứu trợ bão" trước giờ khởi hành.',
    excerpt: '"Số kiện 06, tổng trọng lượng 240 kg. Ký duyệt vận chuyển đặc biệt: Phòng Thanh Tra Cảng."',
  },
  clue_freq_guide: {
    id: 'clue_freq_guide',
    title: 'Sổ mã sóng ngắn 1987',
    chapter: 6,
    summary: 'Kích hoạt 4 trụ ăng-ten theo tần số tăng dần: 72 → 88 → 104 → 118 kHz.',
    excerpt: '"Phải dò sóng từ tần số thấp lên cao mới bắt lại được bản ghi cuộc gọi bí mật lúc 23:12."',
  },
  clue_intercept: {
    id: 'clue_intercept',
    title: 'Bản ghi chặn thu 23:12',
    chapter: 6,
    summary: 'Trần Vỹ điều tàu kéo không số hiệu "Hải Ưng" áp sát rạn Đá Đen vớt vàng.',
    excerpt: '"Tàu Sông Hậu đã va đá. Cho tàu Hải Ưng cập mạn trái ngay, không để sót bất kỳ nhân chứng nào!"',
  },
  clue_medical_log: {
    id: 'clue_medical_log',
    title: 'Sổ y tế & quy trình lọc khí',
    chapter: 7,
    summary: 'Khởi động 3 quạt thông gió đúng thứ tự áp suất: Đỏ (1) → Vàng (2) → Xanh (3).',
    excerpt: '"Bình lưu huỳnh vỡ ngăn lối sang bàn pha chế. Cần pha đúng 40 ml dung dịch tẩy rỉ để mở chốt cửa tầng 8."',
  },
  clue_laser_note: {
    id: 'clue_laser_note',
    title: 'Mật thư hệ thống bảo vệ két',
    chapter: 8,
    summary: 'Gạt đồng thời 2 cầu dao an ninh A & B để ngắt hàng rào tia bảo vệ phòng két.',
    excerpt: '"Két sắt lưu giữ toàn bộ sổ cái chia chác tại cảng. Bảng khóa điện từ cần sáng đủ 9 ô xanh."',
  },
  clue_vault_ledger: {
    id: 'clue_vault_ledger',
    title: 'Sổ cái hối lộ tại cảng',
    chapter: 8,
    summary: 'Bằng chứng không thể chối cãi: Trần Vỹ câu kết với chủ tàu Hải Ưng biển thủ kho bạc.',
    excerpt: 'Trang cuối kẹp lệnh chuyển vàng có chữ ký tươi của Trần Vỹ và dấu đỏ của thuyền trưởng tàu Hải Ưng.',
  },
  clue_bell_melody: {
    id: 'clue_bell_melody',
    title: 'Bản nhạc chuông báo bão',
    chapter: 9,
    summary: 'Gõ 5 chuông đồng theo giai điệu: Chuông III → I → V → II → IV.',
    excerpt: '"Âm giai cổ của người gác đèn sẽ nhả chốt Bia Đồng Thiên Văn giữa buồng máy đồng hồ."',
  },
  ...EXTENDED_CLUES,
  ...MEGA_CLUES,
};

export const TOTAL_CLUES_COUNT = Object.keys(ALL_CLUES).length;

export const CHAPTERS: Record<number, ChapterDefinition> = {
  1: {
    id: 1,
    mechanicId: 'sokoban_2_padlock',
    title: 'Khoang Hầm Tàu · Tầng 1',
    subtitle: 'Đáy Tàu Sông Hậu · Khoang Hàng & Trực Gác',
    yearLabel: '14/09/1994',
    difficulty: 1,
    objectiveDefault: 'Đẩy 2 thùng gỗ lên công tắc sàn, tìm mã 4 số và mở cửa lên Tầng 2.',
    introQuote: 'Bạn chui qua lỗ thủng mạn đáy bước vào hầm tàu Sông Hậu. Hành trình 20 tầng thử thách độc bản từ đáy tàu lên tới Đỉnh Tháp Hải Đăng bắt đầu từ đây.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Mình đang ở Khoang Hầm Tàu (Tầng 1/20). Cánh cửa sắt góc trên bên phải dẫn lên Tầng 2 đang khóa bằng ổ khóa đồng 4 chữ số.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy đẩy 2 thùng gỗ lên 2 tấm công tắc vàng trên sàn để cấp điện cho chiếc Radio, rồi đọc Nhật ký tìm mật mã mở cửa lên khoang trên!',
      },
    ],
    spawn: { x: 7, y: 8 },
    spawnDir: 'up',
    floorTheme: 'stone',
    objects: [
      { id: 'desk_log', label: 'Bàn Nhật Ký', x: 2, y: 3, solid: true, kind: 'desk' },
      { id: 'photo_frame', label: 'Ảnh Tàu Sông Hậu', x: 4, y: 2, solid: true, kind: 'photo' },
      { id: 'clock_wall', label: 'Đồng Hồ Quả Lắc', x: 7, y: 2, solid: true, kind: 'clock' },
      { id: 'radio_set', label: 'Radio Khẩn Cấp', x: 10, y: 2, solid: true, kind: 'radio' },
      { id: 'hatch_ch1', label: 'Cửa Lên Tầng 2', x: 13, y: 2, solid: true, kind: 'hatch' },
    ],
    hints: [
      'Đẩy 2 thùng gỗ nặng đè lên 2 tấm công tắc đồng trên sàn để bật điện cho Radio.',
      'Kiểm tra Bàn Nhật Ký (góc trái) và Radio Khẩn Cấp sau khi có điện để biết công thức ghép mã 4 số.',
      'Giờ tàu gọi cứu nạn là 23, số hiệu cơn bão là 09 → nhập 2309 tại Cửa Lên Tầng 2.',
    ],
  },

  2: {
    id: 2,
    mechanicId: 'steam_xor_gears',
    title: 'Khoang Máy Hơi Nước · Tầng 2',
    subtitle: 'Tầng Giữa · Động Cơ & Cầu Sắt',
    yearLabel: '14/09/1994',
    difficulty: 2,
    objectiveDefault: 'Ngắt 3 vòi hơi nóng chặn cầu sắt, sửa bánh răng động cơ và mở cửa lên Tầng 3.',
    introQuote: 'Cánh cửa hầm bật mở dẫn bạn lên Khoang Máy Hơi Nước. Luồng hơi nóng rít gào chặn ngang lối sang khu vực động cơ chính.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 2 là Khoang Máy Hơi Nước! Cây cầu sắt bắc qua rãnh máy đang bị luồng hơi nóng phun chặn ngay chính giữa.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Xem Sơ Đồ Đường Ống rồi vặn 3 chiếc van đỏ bên trái để tắt sạch hơi nước, sau đó qua cầu sửa Tủ Bánh Răng mở cửa lên Tầng 3!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'iron',
    objects: [
      { id: 'pipe_diagram', label: 'Sơ Đồ Đường Ống', x: 5, y: 2, solid: true, kind: 'diagram' },
      { id: 'valve_a', label: 'Van A (Ống 1 & 2)', x: 3, y: 3, solid: true, kind: 'valve', meta: { valveIndex: 0 } },
      { id: 'valve_b', label: 'Van B (Ống 2 & 3)', x: 3, y: 8, solid: true, kind: 'valve', meta: { valveIndex: 1 } },
      { id: 'valve_c', label: 'Van C (Cả 3 Ống)', x: 6, y: 7, solid: true, kind: 'valve', meta: { valveIndex: 2 } },
      { id: 'tape_recorder', label: 'Máy Ghi Âm Cũ', x: 12, y: 8, solid: true, kind: 'tape_recorder' },
      { id: 'gear_box', label: 'Tủ Bánh Răng Động Cơ', x: 13, y: 5, solid: true, kind: 'gear_box' },
      { id: 'stairs_ch2', label: 'Cửa Lên Tầng 3', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Mỗi van đảo trạng thái (bật/tắt) các ống hơi: Van A (1&2), Van B (2&3), Van C (1&2&3).',
      'Từ trạng thái ban đầu (chỉ Ống 2 phun hơi), vặn cả ba van A, B và C mỗi van đúng 1 lần để tắt sạch cả 3 ống!',
      'Trong Tủ Bánh Răng, từ vị trí ban đầu [4, 5, 3], nhấn Bánh Răng I (2 lần), II (1 lần) và III (2 lần) để đưa cả 3 vòng về 0.',
    ],
  },

  3: {
    id: 3,
    mechanicId: 'compass_lanterns_circuit',
    title: 'Phòng Hải Đồ · Tầng 3',
    subtitle: 'Boong Thuyền Trưởng · Thư Viện Hải Đồ',
    yearLabel: '14/09/1994',
    difficulty: 2,
    objectiveDefault: 'Thắp 4 đèn la bàn, nối mạch cầu chì lấy Thấu Kính Xanh và mở cửa lên Tầng 4.',
    introQuote: 'Bạn leo lên Boong Thuyền Trưởng ngập mùi gỗ sồi ẩm. Bí mật về tuyến hải trình bị phá hoại nằm ngay trên bàn bản đồ.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đã lên tới Phòng Hải Đồ (Tầng 3)! Mảnh Thấu Kính Xanh Fresnel đang phát sáng trong Tủ Kính ở góc dưới trái.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đọc Bức Thư Cháy Dở để thắp 4 ngọn đèn la bàn theo đúng hướng, nối Hộp Mạch Cầu Chì rồi lấy Thấu Kính lên Tầng 4!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'oak',
    objects: [
      { id: 'burned_letter', label: 'Bức Thư Cháy Dở', x: 3, y: 3, solid: true, kind: 'letter' },
      { id: 'map_table', label: 'Bàn Hải Đồ Lớn', x: 7, y: 5, w: 2, h: 1, solid: true, kind: 'map_table' },
      { id: 'lantern_north', label: 'Đèn Hướng Bắc', x: 7, y: 2, solid: true, kind: 'lantern', meta: { directionTag: 'Bắc' } },
      { id: 'lantern_east', label: 'Đèn Hướng Đông', x: 13, y: 6, solid: true, kind: 'lantern', meta: { directionTag: 'Đông' } },
      { id: 'lantern_south', label: 'Đèn Hướng Nam', x: 7, y: 9, solid: true, kind: 'lantern', meta: { directionTag: 'Nam' } },
      { id: 'lantern_west', label: 'Đèn Hướng Tây', x: 2, y: 5, solid: true, kind: 'lantern', meta: { directionTag: 'Tây' } },
      { id: 'circuit_box', label: 'Hộp Mạch Cầu Chì', x: 10, y: 2, solid: true, kind: 'circuit_box' },
      { id: 'display_case', label: 'Tủ Kính Trưng Bày', x: 4, y: 8, solid: true, kind: 'display_case' },
      { id: 'ladder_ch3', label: 'Cửa Lên Tầng 4', x: 13, y: 2, solid: true, kind: 'ladder' },
    ],
    hints: [
      'Đọc Bức Thư Cháy Dở (góc trên trái) để biết thứ tự thắp 4 ngọn đèn la bàn.',
      'Thắp 4 ngọn đèn theo đúng thứ tự: Tây → Bắc → Đông → Nam để mở khóa Hộp Mạch Cầu Chì.',
      'Xoay dây đồng dẫn điện từ trái trên xuống phải dưới, sau đó lấy Thấu Kính Xanh ở Tủ Kính để mở Cửa Lên Tầng 4.',
    ],
  },

  4: {
    id: 4,
    mechanicId: 'mirror_laser_4',
    title: 'Boong Quang Học Mũi Tàu · Tầng 4',
    subtitle: 'Trạm Đèn Pha Mũi Tàu · Cổng Nối Sang Tháp Đèn',
    yearLabel: '14/09/1994',
    difficulty: 3,
    objectiveDefault: 'Lắp Thấu Kính Xanh, xoay 4 gương dẫn chùm sáng 3D vào Lăng Kính để mở Cầu Nối lên Tầng 5.',
    introQuote: 'Bạn bước lên boong mũi tàu nơi lăng kính phụ kết nối thẳng sang thân Tháp Hải Đăng Đêm Xám. Hãy kích hoạt chùm sáng đầu tiên để mở cổng cầu nối!',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đây là Boong Quang Học Mũi Tàu (Tầng 4)! Từ đây có cầu nối sắt sang 16 tầng bí mật bên trong thân Tháp Hải Đăng.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy lắp Thấu Kính Xanh vào Lăng Kính trung tâm và xoay 4 gương đồng dẫn tia sáng chiếu trúng vào giữa để bật khóa cửa lên Tầng 5!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'up',
    floorTheme: 'dome',
    objects: [
      { id: 'emitter_lamp', label: 'Đèn Nguồn Chính', x: 2, y: 3, solid: true, kind: 'emitter' },
      { id: 'fresnel_core', label: 'Lăng Kính Fresnel', x: 8, y: 5, solid: true, kind: 'fresnel' },
      { id: 'keeper_box', label: 'Hộp Đồng Dây Cót', x: 3, y: 2, solid: true, kind: 'keeper_box' },
      { id: 'mirror_0', label: 'Gương Đồng 1', x: 12, y: 3, solid: true, kind: 'mirror', meta: { mirrorIndex: 0 } },
      { id: 'mirror_1', label: 'Gương Đồng 2', x: 12, y: 8, solid: true, kind: 'mirror', meta: { mirrorIndex: 1 } },
      { id: 'mirror_2', label: 'Gương Đồng 3', x: 5, y: 8, solid: true, kind: 'mirror', meta: { mirrorIndex: 2 } },
      { id: 'mirror_3', label: 'Gương Đồng 4', x: 5, y: 5, solid: true, kind: 'mirror', meta: { mirrorIndex: 3 } },
      { id: 'hatch_ch4', label: 'Cửa Cầu Nối Lên Tầng 5', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Đi đến Lăng Kính Fresnel giữa phòng và tương tác để lắp Thấu Kính Xanh từ túi đồ.',
      'Chạm vào từng tấm gương đồng để xoay góc nghiêng ( / hoặc \\ ) dẫn chùm sáng 3D vòng quanh phòng vào giữa.',
      'Góc gương chính xác: Gương 1 = \\ · Gương 2 = / · Gương 3 = \\ · Gương 4 = /. Đừng quên đọc Hộp Đồng Dây Cót!',
    ],
  },

  5: {
    id: 5,
    mechanicId: 'sokoban_pillars_scale',
    title: 'Kho Dự Trữ Cầu Nối · Tầng 5',
    subtitle: 'Khoang Bếp & Thang Tời Thủy Lực',
    yearLabel: '14/09/1994',
    difficulty: 3,
    objectiveDefault: 'Đẩy 3 thùng hàng lên 3 tấm cân sàn, sau đó giải Cân Thủy Lực để mở cửa lên Tầng 6.',
    introQuote: 'Vượt qua cầu nối sắt giữa gió bão, bạn bước vào kho dự trữ đầu tiên của Tháp Hải Đăng. Ba kiện hàng nặng đang nằm rải rác quanh các trụ thép.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Mình đã sang được thân Tháp Hải Đăng (Tầng 5)! Lần này có tới 3 thùng hàng nặng và 2 trụ thép cản đường.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy đẩy đủ 3 thùng lên 3 tấm đồng phía trên để cấp áp lực cho Cân Thủy Lực bên phải, rồi cân bằng quả tạ để mở cửa lên Tầng 6!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'oak',
    objects: [
      { id: 'manifest_desk', label: 'Sổ Kê Hàng Tuyệt Mật', x: 2, y: 3, solid: true, kind: 'desk' },
      { id: 'pillar_5a', label: 'Trụ Thép Chống Sàn', x: 5, y: 5, solid: true, kind: 'pillar' },
      { id: 'pillar_5b', label: 'Trụ Thép Chống Sàn', x: 9, y: 5, solid: true, kind: 'pillar' },
      { id: 'scale_station', label: 'Cân Quả Tạ Thủy Lực', x: 12, y: 5, solid: true, kind: 'scale_station' },
      { id: 'hatch_ch5', label: 'Cửa Lên Tầng 6', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Đẩy lần lượt từng thùng gỗ né 2 trụ thép lên 3 tấm cân đồng (có mũi tên vàng phía trên). Có nút "Đặt lại thùng" nếu bị kẹt.',
      'Sau khi đủ 3 thùng trên tấm đồng, tới Cân Quả Tạ Thủy Lực bên phải để mở khóa cơ chế cân đòn.',
      'Cân Thủy Lực có sẵn 4 kg bên Trái. Đặt quả 7 kg (hoặc 2+5 kg) sang Trái và phần còn lại sang Phải để hai đĩa cùng đạt 11 kg!',
    ],
  },

  6: {
    id: 6,
    mechanicId: 'antenna_wave_oscilloscope',
    title: 'Phòng Vô Tuyến Ngầm · Tầng 6',
    subtitle: 'Trạm Chặn Thu Sóng Ngắn 1987',
    yearLabel: '14/09/1994',
    difficulty: 3,
    objectiveDefault: 'Kích hoạt 4 trụ ăng-ten từ tần số thấp đến cao, rồi dò sóng 1987 tại Máy Dò Sóng.',
    introQuote: 'Tiếng nhiễu sóng ngắn rè rè vang khắp khoang đồng cổ. Bốn trụ ăng-ten phát sáng âm ỉ như đang giữ lại một cuộc gọi tuyệt mật đêm bão.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 6 là Phòng Vô Tuyến Ngầm! Ở đây lưu trữ thiết bị chặn thu sóng biển từ năm 1987.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Kiểm tra Bảng Tần Số trước, bật 4 trụ ăng-ten theo thứ tự tần số tăng dần, rồi dùng Máy Dò Sóng giải mã cuộc gọi bí mật để mở cửa lên Tầng 7!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'iron',
    objects: [
      { id: 'freq_board', label: 'Bảng Tần Số Sóng Ngắn', x: 3, y: 3, solid: true, kind: 'diagram' },
      { id: 'ant_72', label: 'Trụ Ăng-ten 72 kHz', x: 11, y: 8, solid: true, kind: 'antenna_tower', meta: { freqLabel: '72 kHz' } },
      { id: 'ant_88', label: 'Trụ Ăng-ten 88 kHz', x: 2, y: 5, solid: true, kind: 'antenna_tower', meta: { freqLabel: '88 kHz' } },
      { id: 'ant_104', label: 'Trụ Ăng-ten 104 kHz', x: 12, y: 5, solid: true, kind: 'antenna_tower', meta: { freqLabel: '104 kHz' } },
      { id: 'ant_118', label: 'Trụ Ăng-ten 118 kHz', x: 6, y: 3, solid: true, kind: 'antenna_tower', meta: { freqLabel: '118 kHz' } },
      { id: 'wave_console', label: 'Máy Dò Sóng 1987', x: 8, y: 6, solid: true, kind: 'wave_console' },
      { id: 'hatch_ch6', label: 'Cửa Lên Tầng 7', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Đọc Bảng Tần Số (góc trên trái) rồi bật 4 trụ ăng-ten theo thứ tự tăng dần: 72 kHz → 88 kHz → 104 kHz → 118 kHz.',
      'Khi cả 4 trụ ăng-ten chuyển xanh, tiến tới Máy Dò Sóng 1987 ở giữa khoang.',
      'Trong Máy Dò Sóng, chỉnh 3 thanh trượt đến đúng thông số mục tiêu: Tần số = 4 · Biên độ = 3 · Pha lệch = 2 để khóa sóng 100%!',
    ],
  },

  7: {
    id: 7,
    mechanicId: 'toxic_fans_beakers',
    title: 'Bệnh Xá & Phòng Hóa Chất · Tầng 7',
    subtitle: 'Khoang Lọc Khí Lưu Huỳnh & Bàn Pha Chế',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Bật 3 quạt hút khí theo đúng thứ tự áp suất, rồi chiết chính xác 40 ml dung dịch tẩy rỉ.',
    introQuote: 'Màn khí lưu huỳnh xanh lục cuồn cuộn cắt đôi căn phòng bệnh xá. Phía bên kia là bàn thí nghiệm chứa bình hóa chất duy nhất phá được ổ khóa rỉ sét.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Cẩn thận! Bức tường khí độc lưu huỳnh đang chắn ngang Tầng 7, không thể đi trực tiếp qua bên phải được.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đọc Sổ Tay Y Tế để khởi động 3 Quạt Hút Khí đúng trình tự làm tan khí độc, sau đó pha chính xác 40 ml dung dịch tại Bàn Hóa Chất!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'lab',
    objects: [
      { id: 'vent_manual', label: 'Sổ Tay Y Tế & Quạt Hút', x: 3, y: 2, solid: true, kind: 'letter' },
      { id: 'fan_1', label: 'Quạt Hút Đỏ', x: 3, y: 8, solid: true, kind: 'vent_fan', meta: { fanLevel: 1 } },
      { id: 'fan_2', label: 'Quạt Hút Vàng', x: 5, y: 3, solid: true, kind: 'vent_fan', meta: { fanLevel: 2 } },
      { id: 'fan_3', label: 'Quạt Hút Xanh', x: 6, y: 7, solid: true, kind: 'vent_fan', meta: { fanLevel: 3 } },
      { id: 'chem_bench', label: 'Bàn Pha Chế Hóa Chất', x: 11, y: 6, solid: true, kind: 'chem_bench' },
      { id: 'hatch_ch7', label: 'Cửa Lên Tầng 8', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Khởi động 3 Quạt Hút Khí theo thứ tự mức áp suất tăng dần: Đỏ (Mức 1) → Vàng (Mức 2) → Xanh (Mức 3).',
      'Khi khí độc tan hết, qua phải tương tác với Bàn Pha Chế Hóa Chất để chiết dung dịch từ bình 80ml sang 50ml và 30ml.',
      'Cách đong 40ml nhanh nhất: 80→50 (30,50,0) · 50→30 (30,20,30) · 30→80 (60,20,0) · 50→30 (60,0,20) · 80→50 (10,50,20) · 50→30 (10,40,30)!',
    ],
  },

  8: {
    id: 8,
    mechanicId: 'laser_breakers_lightsout',
    title: 'Khoang Két Sắt & Kế Toán · Tầng 8',
    subtitle: 'Phòng Lưu Trữ Hồ Sơ Mật & Hàng Rào Tia Bảo Vệ',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Gạt 2 cầu dao an ninh tắt hàng rào tia đỏ, sau đó giải ma trận 3×3 mở Két Sắt.',
    introQuote: 'Dung dịch tẩy rỉ làm bung chốt cửa thép. Bên trong là khoang két sắt kiên cố được bảo vệ bởi hàng rào cảm biến đỏ rực.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 8 — Khoang Két Sắt! Đường tới Két Sắt khổng lồ bên phải đang bị chặn bởi 3 tia bảo vệ điện áp cao.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Mình cần gạt cả 2 Cầu Dao An Ninh bên trái để tắt hàng rào tia đỏ, rồi giải bảng khóa điện từ 3×3 lấy bằng chứng tội ác của Trần Vỹ!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'vault',
    objects: [
      { id: 'ledger_desk', label: 'Tủ Hồ Sơ Kế Toán', x: 3, y: 3, solid: true, kind: 'desk' },
      { id: 'breaker_1', label: 'Cầu Dao An Ninh A', x: 2, y: 5, solid: true, kind: 'breaker_switch', meta: { breakerIndex: 0 } },
      { id: 'breaker_2', label: 'Cầu Dao An Ninh B', x: 6, y: 8, solid: true, kind: 'breaker_switch', meta: { breakerIndex: 1 } },
      { id: 'vault_door', label: 'Két Sắt Điện Từ Sông Hậu', x: 12, y: 6, solid: true, kind: 'vault_door' },
      { id: 'hatch_ch8', label: 'Cửa Lên Tầng 9', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Gạt cả hai Cầu Dao An Ninh A (trên trái) và Cầu Dao B (dưới giữa) để ngắt toàn bộ hàng rào tia đỏ.',
      'Trong bảng khóa 3×3 của Két Sắt, nhấn 1 ô sẽ đảo bật/tắt ô đó cùng các ô kề ngang-dọc. Mục tiêu: thắp sáng cả 9 ô xanh.',
      'Lời giải 4 bước chuẩn xác cho bảng Két Sắt (từ trạng thái ban đầu): nhấn 4 ô (Hàng 1 Cột 1), (Hàng 1 Cột 3), (Hàng 3 Cột 2), và (Hàng 3 Cột 1)!',
    ],
  },

  9: {
    id: 9,
    mechanicId: 'musical_bells_sliding',
    title: 'Buồng Máy Đồng Hồ · Tầng 9',
    subtitle: 'Trái Tim Cơ Khí Tháp Đèn & Dàn Chuông Đồng',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Gõ 5 chuông đồng đúng giai điệu báo bão, sau đó ghép hoàn chỉnh Bia Đồng Thiên Văn 3×3.',
    introQuote: 'Bánh răng đồng khổng lồ quay chậm rãi dưới chân bạn. Qua cánh cửa tầng này là trục dẫn thẳng lên nửa trên đầy bí ẩn của Tháp Hải Đăng.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 9 — Buồng Máy Đồng Hồ! Năm quả chuông đồng cổ treo quanh trục tháp tạo nên bản nhạc báo bão bí truyền.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đọc Bản Nhạc Chuông để gõ đúng 5 chuông theo giai điệu, nhả chốt Bia Đồng Thiên Văn ở giữa phòng và ghép mảnh mở cửa lên Tầng 10!',
      },
    ],
    spawn: { x: 7, y: 9 },
    spawnDir: 'up',
    floorTheme: 'brass',
    objects: [
      { id: 'bell_score', label: 'Bản Nhạc Chuông Báo Bão', x: 3, y: 8, solid: true, kind: 'letter' },
      { id: 'bell_1', label: 'Chuông I (Đồ)', x: 3, y: 3, solid: true, kind: 'brass_bell', meta: { bellIndex: 0 } },
      { id: 'bell_2', label: 'Chuông II (Rê)', x: 6, y: 2, solid: true, kind: 'brass_bell', meta: { bellIndex: 1 } },
      { id: 'bell_3', label: 'Chuông III (Mi)', x: 10, y: 2, solid: true, kind: 'brass_bell', meta: { bellIndex: 2 } },
      { id: 'bell_4', label: 'Chuông IV (Sol)', x: 13, y: 5, solid: true, kind: 'brass_bell', meta: { bellIndex: 3 } },
      { id: 'bell_5', label: 'Chuông V (La)', x: 11, y: 8, solid: true, kind: 'brass_bell', meta: { bellIndex: 4 } },
      { id: 'plaque_altar', label: 'Bia Đồng Thiên Văn', x: 7, y: 5, solid: true, kind: 'plaque_altar' },
      { id: 'hatch_ch9', label: 'Cửa Lên Tầng 10', x: 13, y: 2, solid: true, kind: 'ladder' },
    ],
    hints: [
      'Đọc Bản Nhạc Chuông Báo Bão (góc dưới trái) rồi gõ 5 chuông theo đúng thứ tự: Chuông III → Chuông I → Chuông V → Chuông II → Chuông IV.',
      'Sau khi 5 chuông đồng ngân vang mở chốt, tiến tới Bia Đồng Thiên Văn giữa phòng để giải trò trượt mảnh 3×3 (xếp số 1 → 8 theo hàng).',
      'Thứ tự bấm 8 ô trượt từ vị trí ban đầu để hoàn thành Bia Đồng ngay lập tức: 7 → 8 → 2 → 5 → 3 → 2 → 5 → 6!',
    ],
  },

  ...EXTENDED_CHAPTERS,
  ...MEGA_CHAPTERS,
};

/** Registry verifying every floor has a unique puzzle mechanic ID */
export const UNIQUE_MECHANIC_IDS: string[] = Object.values(CHAPTERS).map((c) => c.mechanicId);

export interface DeductionQuestion {
  id: string;
  question: string;
  options: { id: string; label: string; correct: boolean }[];
}

export const FINAL_DEDUCTION_QUESTIONS: DeductionQuestion[] = [
  {
    id: 'culprit',
    question: '1. Ai là kẻ chủ mưu phá đèn hải đăng trong đêm bão số 09 năm 1987?',
    options: [
      { id: 'captain', label: 'Thuyền trưởng tàu Sông Hậu', correct: false },
      { id: 'tran_vy', label: 'Thanh tra cảng Trần Vỹ', correct: true },
      { id: 'ong_lam', label: 'Người gác đèn Ông Lâm', correct: false },
    ],
  },
  {
    id: 'cargo',
    question: '2. Qua bảng kê Tầng 5 và mật mã Caesar Tầng 13, tàu Sông Hậu bí mật chở thứ gì?',
    options: [
      { id: 'relief', label: 'Lương thực và thuốc men cứu trợ bão', correct: false },
      { id: 'gold', label: '6 hòm VÀNG thỏi niêm phong (240 kg) bị biển thủ', correct: true },
      { id: 'parts', label: 'Phụ tùng thay thế cho động cơ tàu', correct: false },
    ],
  },
  {
    id: 'accomplice',
    question: '3. Qua bản chặn thu vô tuyến Tầng 6 và sa bàn Tầng 16, tàu nào dẫn đầu đội hình phong tỏa vớt vàng?',
    options: [
      { id: 'hai_ung', label: 'Tàu kéo không số hiệu Hải Ưng', correct: true },
      { id: 'cuu_ho', label: 'Tàu tuần duyên Cứu Hộ 09', correct: false },
      { id: 'bac_hai', label: 'Tàu buôn Bắc Hải', correct: false },
    ],
  },
  {
    id: 'blackbox',
    question: '4. Tại Trạm Radar Sonar Tầng 14, Hộp Đen tàu Sông Hậu được định vị chính xác tại tọa độ nào?',
    options: [
      { id: 'a1', label: 'Tọa độ A1 (góc Tây Bắc)', correct: false },
      { id: 'd3', label: 'Tọa độ D3 (giao điểm 3 trạm Sonar)', correct: true },
      { id: 'f6', label: 'Tọa độ F6 (góc Đông Nam)', correct: false },
    ],
  },
  {
    id: 'evidence',
    question: '5. Cuốn Sổ Cái Hối Lộ có chữ ký tươi của Trần Vỹ được tìm thấy ở đâu?',
    options: [
      { id: 'ham_tau', label: 'Dưới đáy thùng gỗ ở Khoang Hầm Tàu Tầng 1', correct: false },
      { id: 'ket_sat', label: 'Trong Két Sắt Điện Từ ở Phòng Kế Toán Tầng 8', correct: true },
      { id: 'benh_xa', label: 'Trong tủ thuốc Bệnh Xá Tầng 7', correct: false },
    ],
  },
  {
    id: 'signal',
    question: '6. Vì sao ngọn hải đăng tự phát tia sáng xanh sau đúng 7 năm bỏ hoang?',
    options: [
      { id: 'spring', label: 'Bộ dây cót hẹn giờ 7 năm do Ông Lâm cài đặt trước khi thoát đi', correct: true },
      { id: 'lightning', label: 'Sét đánh trúng tủ mạch điện làm đèn tự sáng', correct: false },
      { id: 'saboteur', label: 'Trần Vỹ quay lại tháp để mở đèn tìm kho báu', correct: false },
    ],
  },
];

export function getFinalDeductionQuestions(cfg: RunRandomConfig): DeductionQuestion[] {
  const targetLabel = formatRadarCoord(cfg.ch14Target);
  const wrongA = targetLabel === 'A1' ? 'B6' : 'A1';
  const wrongB = targetLabel === 'F6' ? 'E1' : 'F6';

  return FINAL_DEDUCTION_QUESTIONS.map((q) => {
    if (q.id === 'culprit') {
      return {
        ...q,
        question: `1. Ai là kẻ chủ mưu phá đèn hải đăng trong đêm bão số ${cfg.ch1Storm} năm 1987?`,
      };
    }
    if (q.id === 'blackbox') {
      return {
        ...q,
        options: [
          { id: 'wrong_a', label: `Tọa độ ${wrongA} (góc Tây Bắc)`, correct: false },
          { id: 'target', label: `Tọa độ ${targetLabel} (giao điểm 3 trạm Sonar)`, correct: true },
          { id: 'wrong_b', label: `Tọa độ ${wrongB} (góc Đông Nam)`, correct: false },
        ],
      };
    }
    return q;
  });
}

export function getClueEntryForProgress(clueId: string, p: GameProgress): ClueEntry | null {
  const base = ALL_CLUES[clueId];
  if (!base) return null;
  const cfg = p.randomConfig;
  if (!cfg) return base;

  switch (clueId) {
    case 'clue_logbook':
      return {
        ...base,
        summary: `Tàu Sông Hậu cầu cứu lúc ${cfg.ch1Hour}h trong cơn bão số ${cfg.ch1Storm}.`,
        excerpt: `"Tàu Sông Hậu phát tín hiệu lúc ${cfg.ch1Hour} giờ. Cơn bão số ${cfg.ch1Storm} ập thẳng vào rạn Đá Đen..."`,
      };
    case 'clue_clock':
      return {
        ...base,
        summary: `Kim đồng hồ dừng chết cứng ở ${cfg.ch1Hour}:${cfg.ch1Storm}.`,
        excerpt: `Hai kim đồng hồ vỡ nứt dừng đúng ${cfg.ch1Hour} giờ ${cfg.ch1Storm} phút.`,
      };
    case 'clue_burned_letter': {
      const seq = cfg.ch3LanternSolution.map((id) => LANTERN_LABELS[id] ?? id).join(' → ');
      return {
        ...base,
        summary: `Thứ tự thắp 4 đèn la bàn: ${seq}.`,
        excerpt: `"Muốn mở ngăn mạch ẩn, hãy thắp 4 ngọn đèn la bàn theo vòng: ${seq}."`,
      };
    }
    case 'clue_freq_guide': {
      const seq = cfg.ch6AntennaSolution.map((id) => ANTENNA_LABELS[id] ?? id).join(' → ');
      return {
        ...base,
        summary: `Thứ tự 4 trụ ăng-ten: ${seq}.`,
        excerpt: `"Kích hoạt 4 trụ ăng-ten theo thứ tự: ${seq} để cấp tín hiệu cho Máy Dò Sóng."`,
      };
    }
    case 'clue_medical_log': {
      const seq = cfg.ch7FanSolution.map((id) => FAN_LABELS[id] ?? id).join(' → ');
      return {
        ...base,
        summary: `Thứ tự 3 Quạt Hút Khí: ${seq}.`,
        excerpt: `"Bật lần lượt: ${seq} để hút sạch khí lưu huỳnh, sau đó pha đúng ${cfg.ch7ChemTarget} ml dung dịch."`,
      };
    }
    case 'clue_bell_melody': {
      const seq = cfg.ch9BellSolution.map((id) => BELL_LABELS[id] ?? id).join(' → ');
      return {
        ...base,
        summary: `Giai điệu 5 chuông: ${seq}.`,
        excerpt: `"Gõ đúng 5 quả chuông theo thứ tự: ${seq} để mở chốt Bia Đồng."`,
      };
    }
    case 'clue_caesar_shift':
      return {
        ...base,
        summary: `Khóa dịch chuyển mật mã Caesar là +${cfg.ch13Shift} chữ cái.`,
        excerpt: `"Mọi điện tín mật đều mã hóa dịch tiến +${cfg.ch13Shift} chữ cái trong bảng Latin."`,
      };
    case 'clue_caesar_cable':
      return {
        ...base,
        summary: `Chuỗi mã hóa trên bức điện tín: ${cfg.ch13CipherWord.split('').join(' ')}.`,
        excerpt: `"CHUYEN HANG BI MAT: [ ${cfg.ch13CipherWord.split('').join(' ')} ] — NIEM PHONG PHONG THANH TRA CANG."`,
      };
    case 'clue_sonar_d3': {
      const coord = formatRadarCoord(cfg.ch14Target);
      return {
        ...base,
        title: `Tọa độ Hộp Đen ${coord}`,
        summary: `Hộp Đen tàu Sông Hậu được định vị chính xác tại tọa độ ${coord}.`,
        excerpt: `Màn hình Radar Tầng 14 khóa chặt giao điểm 3 trạm Sonar tại ô ${coord}.`,
      };
    }
    case 'clue_boiler_pressure':
      return {
        ...base,
        summary: `Hàng: ${cfg.ch15RowTargets.join(', ')} bar · Cột: ${cfg.ch15ColTargets.join(', ')} bar.`,
        excerpt: `"Tổng áp suất bắt buộc — 3 Hàng: ${cfg.ch15RowTargets.join(', ')} bar · 3 Cột: ${cfg.ch15ColTargets.join(', ')} bar."`,
      };
    case 'clue_haiung_tactics':
      return {
        ...base,
        summary: `Tàu Hải Ưng chốt cố định tại Hàng 1 · Cột ${cfg.ch16FixedCol + 1}.`,
        excerpt: `"Tàu kéo Hải Ưng chốt cố định tại Hàng 1 · Cột ${cfg.ch16FixedCol + 1}; 4 tàu còn lại không chung hàng, cột hay đường chéo."`,
      };
    case 'clue_hanoi_archive': {
      const targetPegLabel = cfg.ch18TargetPeg === 1 ? 'Trục B' : 'Trục C';
      return {
        ...base,
        summary: `Chuyển toàn bộ 4 đĩa đồng từ Trục A sang ${targetPegLabel}.`,
        excerpt: `"Chuyển 4 đĩa đồng từ Trục A sang ${targetPegLabel}, không đặt đĩa lớn lên trên đĩa nhỏ."`,
      };
    }
    case 'clue_gem_cipher': {
      const firstGem = GEM_LABELS[cfg.ch19SecretGems[0]];
      return {
        ...base,
        summary: `4 viên ngọc khác màu nhau · Viên #1 chắc chắn là ${firstGem}.`,
        excerpt: `"Ổ khóa Tầng 19 dùng 4 viên ngọc KHÁC MÀU NHAU, vị trí #1 chắc chắn là ${firstGem}!"`,
      };
    }
    default: {
      if (base.chapter >= 21 && base.chapter <= 50) {
        const sq = getMegaSideQuest(base.chapter);
        if (sq?.type === 'sequence' && sq.items) {
          const order = getMegaSequenceOrder(base.chapter, p.megaSeed ?? 1337);
          const seqText = order.map((idx) => sq.items![idx]?.label ?? `#${idx + 1}`).join(' → ');
          return {
            ...base,
            summary: `Thứ tự kích hoạt: ${seqText}. ${base.summary}`,
            excerpt: `"Thứ tự lượt này: ${seqText}." ${base.excerpt}`,
          };
        }
      }
      return base;
    }
  }
}

export function createInitialProgress(startChapter: number = 1): GameProgress {
  const randomConfig = generateRunRandomConfig();
  const safeStart = CHAPTERS[startChapter] ? startChapter : 1;
  const startingAct2 = safeStart >= 21;
  const starterClues = startingAct2
    ? [
        'clue_logbook',
        'clue_keeper_tape',
        'clue_spring_timer',
        'clue_intercept',
        'clue_vault_ledger',
        'clue_sonar_d3',
        'clue_final_testament',
      ]
    : [];
  const starterInventory = startingAct2
    ? ['keeper_tape', 'blue_lens', 'spring_note', 'gold_seal', 'black_box_chip', 'crown_sigil']
    : safeStart >= 4
    ? ['blue_lens']
    : [];

  return {
    chapter: safeStart,
    randomConfig,
    playerPos: { ...CHAPTERS[safeStart].spawn },
    playerDir: CHAPTERS[safeStart].spawnDir,
    steps: 0,
    hintsUsed: 0,
    startedAt: Date.now(),
    clues: starterClues,
    inventory: starterInventory,
    ch1Crates: CH1_INITIAL_CRATES.map((c) => ({ ...c })),
    ch1PowerRestored: startingAct2,
    ch1HatchUnlocked: startingAct2,
    ch2LanternOrder: [],
    ch2LanternsSolved: startingAct2,
    ch2CircuitSolved: startingAct2,
    ch2LensTaken: startingAct2,
    ch3SteamJets: startingAct2 ? [false, false, false] : [...randomConfig.ch2SteamInitial],
    ch3TapeHeard: startingAct2,
    ch3GearsSolved: startingAct2,
    ch4LensInstalled: startingAct2,
    ch4Mirrors: [...randomConfig.ch4InitialMirrors],
    ch4PrismLit: startingAct2,
    ch4KeeperMet: startingAct2,
    ch5Crates: CH5_INITIAL_CRATES.map((c) => ({ ...c })),
    ch5LiftPowered: startingAct2,
    ch5ScaleSolved: startingAct2,
    ch6AntennaOrder: [],
    ch6AntennasSolved: startingAct2,
    ch6WaveSolved: startingAct2,
    ch7FanOrder: [],
    ch7GasCleared: startingAct2,
    ch7ChemSolved: startingAct2,
    ch8Breakers: [startingAct2, startingAct2],
    ch8LaserDisabled: startingAct2,
    ch8VaultSolved: startingAct2,
    ch9BellOrder: [],
    ch9BellsSolved: startingAct2,
    ch9PlaqueSolved: startingAct2,
    // Floors 10-20
    ch10Batteries: [startingAct2, startingAct2],
    ch10MorseSolved: startingAct2,
    ch11VisitedTiles: [],
    ch11BridgeSolved: startingAct2,
    ch12FiltersChecked: [startingAct2, startingAct2, startingAct2],
    ch12RgbSolved: startingAct2,
    ch13CipherSolved: startingAct2,
    ch14BuoysChecked: [startingAct2, startingAct2, startingAct2],
    ch14RadarSolved: startingAct2,
    ch15PressureSolved: startingAct2,
    ch16FleetSolved: startingAct2,
    ch17Breakers: [startingAct2, startingAct2],
    ch17PulseSolved: startingAct2,
    ch18HanoiSolved: startingAct2,
    ch19GemSolved: startingAct2,
    ch20AstroRings: startingAct2 ? [0, 0, 0] : [...randomConfig.ch20InitialRings],
    ch20CrownLit: startingAct2,
    // Floors 21-50
    megaSeed: Math.floor(Math.random() * 0x7fffffff) + 1,
    megaPrereqDone: {},
    megaSideState: {},
    megaSolved: {},
    megaRollNonces: {},
    endingType: null,
  };
}

export function isPitTile(chapter: number, x: number, y: number): boolean {
  if (chapter === 2) {
    if (x >= 8 && x <= 10 && y >= 2 && y <= 9 && y !== 5) {
      return true;
    }
  }
  if (chapter === 11) {
    // Deep chasm along x = 5..8 EXCEPT the 4x3 stone bridge (y = 4..6)
    if (x >= 5 && x <= 8 && y >= 2 && y <= 9 && !isCh11BridgeTile(x, y)) {
      return true;
    }
  }
  return false;
}

export function isDoorUnlockedForChapter(p: GameProgress): boolean {
  if (p.chapter >= 21 && p.chapter <= 49) {
    return Boolean(p.megaSolved?.[p.chapter]);
  }
  switch (p.chapter) {
    case 1: return p.ch1HatchUnlocked;
    case 2: return p.ch3GearsSolved;
    case 3: return p.ch2LensTaken;
    case 4: return p.ch4PrismLit;
    case 5: return p.ch5ScaleSolved;
    case 6: return p.ch6WaveSolved;
    case 7: return p.ch7ChemSolved;
    case 8: return p.ch8VaultSolved;
    case 9: return p.ch9PlaqueSolved;
    case 10: return p.ch10MorseSolved;
    case 11: return p.ch11BridgeSolved;
    case 12: return p.ch12RgbSolved;
    case 13: return p.ch13CipherSolved;
    case 14: return p.ch14RadarSolved;
    case 15: return p.ch15PressureSolved;
    case 16: return p.ch16FleetSolved;
    case 17: return p.ch17PulseSolved;
    case 18: return p.ch18HanoiSolved;
    case 19: return p.ch19GemSolved;
    case 20: return p.ch20CrownLit;
    default: return false;
  }
}

export function getDoorIdForChapter(chapter: number): string | null {
  if (chapter === 1) return 'hatch_ch1';
  if (chapter === 2) return 'stairs_ch2';
  if (chapter === 3) return 'ladder_ch3';
  if (chapter >= 4 && chapter <= 49) return `hatch_ch${chapter}`;
  return null;
}

/**
 * Returns the primary 3D objective target IDs for floating golden/teal guide diamonds.
 */
export function getActiveObjectiveTargetIds(p: GameProgress): string[] {
  switch (p.chapter) {
    case 1:
      if (!p.ch1PowerRestored) return [];
      if (!p.clues.includes('clue_radio_code')) return ['radio_set', 'desk_log'];
      return ['hatch_ch1'];
    case 2:
      if (p.ch3SteamJets.some(Boolean)) return ['valve_a', 'valve_b', 'valve_c'];
      if (!p.ch3TapeHeard) return ['tape_recorder', 'gear_box'];
      if (!p.ch3GearsSolved) return ['gear_box'];
      return ['stairs_ch2'];
    case 3:
      if (!p.ch2LanternsSolved) {
        if (!p.clues.includes('clue_burned_letter')) return ['burned_letter'];
        return p.randomConfig.ch3LanternSolution.filter((id) => !p.ch2LanternOrder.includes(id));
      }
      if (!p.ch2CircuitSolved) return ['circuit_box'];
      if (!p.ch2LensTaken) return ['display_case'];
      return ['ladder_ch3'];
    case 4:
      if (!p.ch4LensInstalled) return ['fresnel_core'];
      if (!p.ch4PrismLit) return ['mirror_0', 'mirror_1', 'mirror_2', 'mirror_3'];
      if (!p.clues.includes('clue_spring_timer')) return ['keeper_box', 'hatch_ch4'];
      return ['hatch_ch4'];
    case 5:
      if (!p.ch5LiftPowered) return [];
      if (!p.ch5ScaleSolved) return ['scale_station'];
      return ['hatch_ch5'];
    case 6:
      if (!p.ch6AntennasSolved) {
        if (!p.clues.includes('clue_freq_guide')) return ['freq_board'];
        return p.randomConfig.ch6AntennaSolution.filter((id) => !p.ch6AntennaOrder.includes(id));
      }
      if (!p.ch6WaveSolved) return ['wave_console'];
      return ['hatch_ch6'];
    case 7:
      if (!p.ch7GasCleared) {
        if (!p.clues.includes('clue_medical_log')) return ['vent_manual'];
        return p.randomConfig.ch7FanSolution.filter((id) => !p.ch7FanOrder.includes(id));
      }
      if (!p.ch7ChemSolved) return ['chem_bench'];
      return ['hatch_ch7'];
    case 8:
      if (!p.ch8LaserDisabled) {
        const rem: string[] = [];
        if (!p.ch8Breakers[0]) rem.push('breaker_1');
        if (!p.ch8Breakers[1]) rem.push('breaker_2');
        return rem;
      }
      if (!p.ch8VaultSolved) return ['vault_door'];
      return ['hatch_ch8'];
    case 9:
      if (!p.ch9BellsSolved) {
        if (!p.clues.includes('clue_bell_melody')) return ['bell_score'];
        return p.randomConfig.ch9BellSolution.filter((id) => !p.ch9BellOrder.includes(id));
      }
      if (!p.ch9PlaqueSolved) return ['plaque_altar'];
      return ['hatch_ch9'];
    case 10: {
      if (!p.ch10Batteries[0] || !p.ch10Batteries[1]) {
        const rem: string[] = [];
        if (!p.ch10Batteries[0]) rem.push('bat_1');
        if (!p.ch10Batteries[1]) rem.push('bat_2');
        return rem;
      }
      if (!p.ch10MorseSolved) return ['morse_console'];
      return ['hatch_ch10'];
    }
    case 11:
      if (!p.ch11BridgeSolved) return p.clues.includes('clue_stone_oath') ? [] : ['stone_altar'];
      return ['hatch_ch11'];
    case 12: {
      const remF: string[] = [];
      if (!p.ch12FiltersChecked[0]) remF.push('filter_red');
      if (!p.ch12FiltersChecked[1]) remF.push('filter_green');
      if (!p.ch12FiltersChecked[2]) remF.push('filter_blue');
      if (remF.length > 0) return remF;
      if (!p.ch12RgbSolved) return ['rgb_mixer'];
      return ['hatch_ch12'];
    }
    case 13: {
      const needClues: string[] = [];
      if (!p.clues.includes('clue_caesar_shift')) needClues.push('cipher_book');
      if (!p.clues.includes('clue_caesar_cable')) needClues.push('encoded_cable');
      if (needClues.length > 0) return needClues;
      if (!p.ch13CipherSolved) return ['cipher_pedestal'];
      return ['hatch_ch13'];
    }
    case 14: {
      const remB: string[] = [];
      if (!p.ch14BuoysChecked[0]) remB.push('buoy_1');
      if (!p.ch14BuoysChecked[1]) remB.push('buoy_2');
      if (!p.ch14BuoysChecked[2]) remB.push('buoy_3');
      if (remB.length > 0) return remB;
      if (!p.ch14RadarSolved) return ['radar_table'];
      return ['hatch_ch14'];
    }
    case 15:
      if (!p.clues.includes('clue_boiler_pressure')) return ['pressure_blueprint', 'pressure_panel'];
      if (!p.ch15PressureSolved) return ['pressure_panel'];
      return ['hatch_ch15'];
    case 16:
      if (!p.clues.includes('clue_haiung_tactics')) return ['fleet_dossier', 'war_table'];
      if (!p.ch16FleetSolved) return ['war_table'];
      return ['hatch_ch16'];
    case 17: {
      if (!p.ch17Breakers[0] || !p.ch17Breakers[1]) {
        const rem: string[] = [];
        if (!p.ch17Breakers[0]) rem.push('surge_breaker_1');
        if (!p.ch17Breakers[1]) rem.push('surge_breaker_2');
        return rem;
      }
      if (!p.ch17PulseSolved) return ['pulse_console'];
      return ['hatch_ch17'];
    }
    case 18:
      if (!p.ch18HanoiSolved) return ['hanoi_pedestal'];
      return ['hatch_ch18'];
    case 19:
      if (!p.clues.includes('clue_gem_cipher')) return ['storm_dossier', 'gem_vault'];
      if (!p.ch19GemSolved) return ['gem_vault'];
      return ['hatch_ch19'];
    case 20:
      if (!p.ch20CrownLit) return ['astro_sun', 'astro_tide', 'astro_north'];
      if (!p.clues.includes('clue_final_testament')) return ['keeper_testament', 'hatch_ch20'];
      return ['hatch_ch20'];
    default: {
      const spec = MEGA_FLOOR_BY_ID[p.chapter];
      if (!spec) return [];
      const sq = getMegaSideQuest(p.chapter);
      if (sq && !isMegaSideQuestDone(p, p.chapter)) {
        const st = getMegaSideState(p, p.chapter);
        if (sq.type === 'sequence') {
          if (!p.clues.includes(spec.clueId)) {
            return [`m${spec.id}_scroll`];
          }
          const order = getMegaSequenceOrder(p.chapter, p.megaSeed ?? 1337);
          const stepIdx = st.seqProgress?.length ?? 0;
          const nextItemIdx = order[stepIdx];
          return nextItemIdx !== undefined ? [`m${spec.id}_sq_${nextItemIdx}`] : [];
        }
        if (sq.type === 'collect') {
          const collected = st.collected ?? [];
          return (sq.items ?? [])
            .map((_, idx) => idx)
            .filter((idx) => !collected.includes(idx))
            .map((idx) => `m${spec.id}_sq_${idx}`);
        }
        if (sq.type === 'valves') {
          return (sq.items ?? []).map((_, idx) => `m${spec.id}_sq_${idx}`);
        }
        if (sq.type === 'mirrors_3d') {
          const angles = st.beaconAngles ?? [0, 0, 0];
          if (!sq.coupledBeacons) {
            return (sq.items ?? [])
              .map((_, idx) => idx)
              .filter((idx) => angles[idx] !== 0)
              .map((idx) => `m${spec.id}_sq_${idx}`);
          }
          return (sq.items ?? []).map((_, idx) => `m${spec.id}_sq_${idx}`);
        }
        // 'crates' and 'floor_runes' highlight directly on the 3D floor beacons/runes
        return [];
      }
      if (!p.megaSolved?.[p.chapter]) {
        return [`m${spec.id}_console`];
      }
      return spec.isGrandFinale ? ['telegraph_final_50'] : [`hatch_ch${spec.id}`];
    }
  }
}

export interface RaySegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Floor 4 exclusive 4-mirror optical light beam raytracer
 */
export function computeCh4LightBeam(
  mirrors: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle]
): { segments: RaySegment[]; hitsFresnel: boolean } {
  let cx = 2;
  let cy = 3;
  let dir: 'right' | 'left' | 'up' | 'down' = 'right';
  const segments: RaySegment[] = [];
  let hitsFresnel = false;

  for (let bounce = 0; bounce < 10; bounce++) {
    const segStartX = cx;
    const segStartY = cy;
    let dx = 0;
    let dy = 0;
    if (dir === 'right') dx = 1;
    if (dir === 'left') dx = -1;
    if (dir === 'up') dy = -1;
    if (dir === 'down') dy = 1;

    let hitSomething = false;
    while (true) {
      cx += dx;
      cy += dy;

      if (cx === 8 && cy === 5) {
        segments.push({ x1: segStartX, y1: segStartY, x2: cx, y2: cy });
        hitsFresnel = true;
        return { segments, hitsFresnel };
      }

      if (cx <= 0 || cx >= GRID_COLS - 1 || cy <= 1 || cy >= GRID_ROWS - 1) {
        segments.push({ x1: segStartX, y1: segStartY, x2: cx, y2: cy });
        return { segments, hitsFresnel };
      }

      const mIdx = CH4_MIRROR_COORDS.findIndex((m) => m.x === cx && m.y === cy);
      if (mIdx !== -1) {
        segments.push({ x1: segStartX, y1: segStartY, x2: cx, y2: cy });
        const angle = mirrors[mIdx];
        if (angle === '/') {
          if (dir === 'right') dir = 'up';
          else if (dir === 'left') dir = 'down';
          else if (dir === 'up') dir = 'right';
          else if (dir === 'down') dir = 'left';
        } else {
          if (dir === 'right') dir = 'down';
          else if (dir === 'left') dir = 'up';
          else if (dir === 'up') dir = 'left';
          else if (dir === 'down') dir = 'right';
        }
        hitSomething = true;
        break;
      }
    }

    if (!hitSomething) break;
  }

  return { segments, hitsFresnel };
}

/**
 * Computes live, state-aware and randomized-run-aware progressive hints across ALL 20 floors.
 */
export function getDynamicHintsForChapter(p: GameProgress): string[] {
  const ch = CHAPTERS[p.chapter];
  if (!ch) return [];
  const hints = [...ch.hints];
  const cfg = p.randomConfig;
  if (!cfg) return hints;

  if (p.chapter === 1) {
    hints[2] = `Mật mã cửa hầm ở lượt chơi ngẫu nhiên này là: ${cfg.ch1PadlockCode} (Giờ cầu cứu ${cfg.ch1Hour} + Số hiệu bão ${cfg.ch1Storm}).`;
    return hints;
  }

  if (p.chapter === 2) {
    const [j0, j1, j2] = p.ch3SteamJets;
    if (!j0 && !j1 && !j2) {
      hints[1] =
        'Cả 3 vòi hơi nóng đã tắt! Hãy băng qua cầu sắt để nghe Máy Ghi Âm và mở Tủ Bánh Răng Động Cơ.';
    } else {
      let solution: [number, number, number] | null = null;
      for (let a = 0; a <= 1; a++) {
        for (let b = 0; b <= 1; b++) {
          for (let c = 0; c <= 1; c++) {
            const n0 = (j0 ? 1 : 0) ^ a ^ c;
            const n1 = (j1 ? 1 : 0) ^ a ^ b ^ c;
            const n2 = (j2 ? 1 : 0) ^ b ^ c;
            if (n0 === 0 && n1 === 0 && n2 === 0) {
              solution = [a, b, c];
            }
          }
        }
      }
      if (solution) {
        const needed = [
          solution[0] ? 'Van A' : null,
          solution[1] ? 'Van B' : null,
          solution[2] ? 'Van C' : null,
        ].filter(Boolean);
        hints[1] = `Từ trạng thái vòi hơi hiện tại, bạn chỉ cần vặn mỗi van sau đúng 1 lần để tắt sạch cả 3 ống: ${needed.join(', ')}!`;
      }
    }

    // Solve exact lever pulls from initial randomized gears
    const [g0, g1, g2] = cfg.ch2GearsInitial;
    let bestG: [number, number, number] = [0, 0, 0];
    let bestSum = Infinity;
    for (let a = 0; a < 8; a++) {
      for (let b = 0; b < 8; b++) {
        for (let c = 0; c < 8; c++) {
          if (
            (g0 + a + c) % 8 === 0 &&
            (g1 + a + b) % 8 === 0 &&
            (g2 + b + 2 * c) % 8 === 0
          ) {
            const tot = a + b + c;
            if (tot < bestSum) {
              bestSum = tot;
              bestG = [a, b, c];
            }
          }
        }
      }
    }
    const gParts: string[] = [];
    if (bestG[0] > 0) gParts.push(`Gạt Bánh Răng I: ${bestG[0]} lần`);
    if (bestG[1] > 0) gParts.push(`Gạt Bánh Răng II: ${bestG[1]} lần`);
    if (bestG[2] > 0) gParts.push(`Gạt Bánh Răng III: ${bestG[2]} lần`);
    hints[2] = `Trong Tủ Bánh Răng (từ trạng thái Đặt lại ${g0}/8 · ${g1}/8 · ${g2}/8): ${gParts.join(' · ')} để cả 3 vòng về đúng 0/8!`;
    return hints;
  }

  if (p.chapter === 3) {
    const seq = cfg.ch3LanternSolution.map((id) => LANTERN_LABELS[id] ?? id).join(' → ');
    hints[0] = `Đọc Bức Thư Cháy Dở trên sàn. Thứ tự thắp 4 đèn la bàn ngẫu nhiên của lượt này là: ${seq}.`;
    return hints;
  }

  if (p.chapter === 4) {
    const target: [MirrorAngle, MirrorAngle, MirrorAngle, MirrorAngle] = ['\\', '/', '\\', '/'];
    if (p.ch4PrismLit) {
      hints[2] =
        'Chùm sáng 3D đã hội tụ và Cửa Cầu Nối đã mở! Đọc Hộp Đồng Dây Cót rồi bước qua cửa lên Tầng 5.';
    } else {
      const toFlip = target
        .map((ang, i) => (p.ch4Mirrors[i] !== ang ? `Gương Đồng ${i + 1} (đưa về ${ang})` : null))
        .filter(Boolean);
      if (toFlip.length === 0) {
        hints[2] =
          'Cả 4 gương đã khớp góc chuẩn! Hãy tới Lăng Kính giữa phòng để lắp Thấu Kính Xanh.';
      } else {
        hints[2] = `Góc chuẩn: Gương 1 (\\) · Gương 2 (/) · Gương 3 (\\) · Gương 4 (/). Từ vị trí hiện tại, chỉ cần chạm xoay 1 lần: ${toFlip.join(', ')}.`;
      }
    }
    return hints;
  }

  if (p.chapter === 5) {
    const sol = solveScaleBalance(cfg.ch5ScaleFixedLeft, cfg.ch5ScaleWeights);
    hints[2] = `Cân Quả Tạ (Đĩa Trái có sẵn ${cfg.ch5ScaleFixedLeft} kg, mục tiêu mỗi bên ${sol.target} kg): đặt thêm [${sol.leftAdd.map((w) => `${w}kg`).join(' + ')}] lên Đĩa Trái, và [${sol.right.map((w) => `${w}kg`).join(' + ')}] lên Đĩa Phải!`;
    return hints;
  }

  if (p.chapter === 6) {
    const seq = cfg.ch6AntennaSolution.map((id) => ANTENNA_LABELS[id] ?? id).join(' → ');
    hints[0] = `Đọc Bảng Tần Số góc trên trái. Thứ tự kích hoạt 4 trụ ăng-ten lượt này là: ${seq}.`;
    hints[2] = `Trên Máy Dò Sóng 1987, chỉnh đúng 3 thông số mục tiêu: Tần số = ${cfg.ch6TargetWave.freq} · Biên độ = ${cfg.ch6TargetWave.amp} · Pha = ${cfg.ch6TargetWave.phase}!`;
    return hints;
  }

  if (p.chapter === 7) {
    const seq = cfg.ch7FanSolution.map((id) => FAN_LABELS[id] ?? id).join(' → ');
    hints[0] = `Đọc Sổ Tay Y Tế góc trên trái. Thứ tự bật 3 Quạt Hút Khí lượt này là: ${seq}.`;
    hints[1] = `Sau khi khí độc tan, qua bên phải dùng Bàn Pha Chế (bình 80, 50, 30 ml) để chiết đúng ${cfg.ch7ChemTarget} ml dung dịch.`;
    hints[2] = `Cách rót nhanh đạt ${cfg.ch7ChemTarget} ml (từ trạng thái 80-0-0): ${solveBeakerHint(cfg.ch7ChemTarget)}!`;
    return hints;
  }

  if (p.chapter === 8) {
    const moveLabels = cfg.ch8VaultSolutionMoves
      .map(([x, y]) => `H${y + 1}·C${x + 1}`)
      .join(', ');
    hints[2] = `Từ trạng thái "Đặt lại" của Két Sắt 3×3 lượt này, bấm đúng ${cfg.ch8VaultSolutionMoves.length} ô (thứ tự bất kỳ): ${moveLabels}!`;
    return hints;
  }

  if (p.chapter === 9) {
    const seq = cfg.ch9BellSolution.map((id) => BELL_LABELS[id] ?? id).join(' → ');
    hints[0] = `Đọc Bản Nhạc Chuông Báo Bão. Giai điệu 5 chuông ngẫu nhiên lượt này: ${seq}.`;
    hints[2] = `Bia Đồng 3×3 (từ nút "Đặt lại"), bấm lần lượt các số sau để hoàn thành ngay: ${cfg.ch9PlaqueHintMoves.join(' → ')}!`;
    return hints;
  }

  if (p.chapter === 10) {
    const groups = wordToMorseGroups(cfg.ch10MorseWord);
    const pairs = cfg.ch10MorseWord
      .split('')
      .map((ch, i) => `${groups[i]}=${ch}`)
      .join(' · ');
    hints[2] = `Từ khóa Morse 4 chữ của lượt này là "${cfg.ch10MorseWord}" (${pairs}).`;
    return hints;
  }

  if (p.chapter === 12) {
    const desc = cfg.ch12RgbStages
      .map((st, i) => `Nấc ${i + 1}: R=${st.target[0]}, G=${st.target[1]}, B=${st.target[2]}`)
      .join(' · ');
    hints[2] = `Thông số chuẩn 3 nấc quang phổ RGB của lượt này: ${desc}!`;
    return hints;
  }

  if (p.chapter === 13) {
    hints[1] = `Sổ Dịch Chuyển ghi khóa dịch là +${cfg.ch13Shift}. Bức điện tín mã hóa là "${cfg.ch13CipherWord}". Xoay Đĩa Caesar về Khóa +${cfg.ch13Shift} rồi tra từng chữ.`;
    hints[2] = `Dịch ngược -${cfg.ch13Shift} từ "${cfg.ch13CipherWord}" sẽ ra từ gốc: "${cfg.ch13PlainWord}"!`;
    return hints;
  }

  if (p.chapter === 14) {
    const [dA1, dF1, dA6] = getRadarBuoyDistances(cfg.ch14Target);
    const coord = formatRadarCoord(cfg.ch14Target);
    hints[1] = `Ba phao Sonar lượt này báo khoảng cách: A1 cách ${dA1} bước · F1 cách ${dF1} bước · A6 cách ${dA6} bước.`;
    hints[2] = `Giao điểm duy nhất của 3 phao Sonar là tọa độ ${coord}! Hãy bấm đúng ô ${coord} trên Bàn Radar 6×6.`;
    return hints;
  }

  if (p.chapter === 15) {
    const activeCells: string[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (cfg.ch15SolutionMask[r][c]) {
          activeCells.push(`H${r + 1}·C${c + 1} (${cfg.ch15Values[r][c]})`);
        }
      }
    }
    hints[1] = `Mục tiêu Hàng: ${cfg.ch15RowTargets.join(' · ')} bar | Mục tiêu Cột: ${cfg.ch15ColTargets.join(' · ')} bar.`;
    hints[2] = `Một tổ hợp mở van chuẩn cho bảng lượt này: ${activeCells.join(', ')}!`;
    return hints;
  }

  if (p.chapter === 16) {
    hints[1] = `Tàu kéo Hải Ưng khóa cố định tại Hàng 1 · Cột ${cfg.ch16FixedCol + 1}. Đặt thêm 4 tàu sao cho mỗi hàng và mỗi cột có đúng 1 tàu, không cùng đường chéo.`;
    hints[2] = `Một đội hình 5 tàu hợp lệ cho lượt này: ${FLEET_SAMPLE_SOLUTIONS[cfg.ch16FixedCol]}!`;
    return hints;
  }

  if (p.chapter === 17) {
    const rText = cfg.ch17PulseRounds
      .map((seq, i) => `Đợt ${i + 1}: ${seq.map((v) => v + 1).join('-')}`)
      .join(' · ');
    hints[2] = `Chuỗi số 3 đợt xung ngẫu nhiên của lượt này (1=Vàng, 2=Ngọc Lam, 3=San Hô, 4=Tím Lam): ${rText}!`;
    return hints;
  }

  if (p.chapter === 18) {
    const dest = cfg.ch18TargetPeg === 1 ? 'Trục B' : 'Trục C';
    const aux = cfg.ch18TargetPeg === 1 ? 'Trục C' : 'Trục B';
    hints[1] = `Mục tiêu lượt này là chuyển cả 4 đĩa sang ${dest} (dùng ${aux} làm trung gian). Trước tiên gom 3 đĩa nhỏ (1, 2, 3) sang ${aux}, đưa Đĩa 4 sang ${dest}, rồi chuyển 3 đĩa nhỏ lên trên.`;
    hints[2] = `Bước mở đầu: Đĩa 1→${aux}, Đĩa 2→${dest}, Đĩa 1→${dest}, Đĩa 3→${aux}, Đĩa 1→A, Đĩa 2→${aux}, Đĩa 1→${aux}, Đĩa 4→${dest} (còn 7 bước đối xứng là hoàn tất!).`;
    return hints;
  }

  if (p.chapter === 19) {
    const first = GEM_LABELS[cfg.ch19SecretGems[0]];
    const full = cfg.ch19SecretGems.map((g) => GEM_LABELS[g]).join(' → ');
    hints[1] = `Hồ Sơ Dấu Vết cho biết 4 viên hoàn toàn khác màu và vị trí #1 chắc chắn là ${first}.`;
    hints[2] = `Đáp án 4 viên ngọc của lượt chơi ngẫu nhiên này: ${full}!`;
    return hints;
  }

  if (p.chapter === 20) {
    const [r0, r1, r2] = p.ch20AstroRings;
    if (p.ch20CrownLit || (r0 === 0 && r1 === 0 && r2 === 0)) {
      hints[1] = 'Cả 3 Vòng Thiên Văn 3D đã về chuẩn 0° và Cột Ánh Sáng Đỉnh Tháp đã bùng nổ!';
      hints[2] = `Đọc Di Thư Cuối của Ông Lâm rồi tới Đài Điện Báo Tối Thượng gửi 6 kết luận (nhớ tọa độ Hộp Đen lượt này là ${formatRadarCoord(cfg.ch14Target)}!).`;
      return hints;
    }

    let best: [number, number, number] = [0, 0, 0];
    let bestTotal = Infinity;
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        for (let c = 0; c < 4; c++) {
          if (
            (r0 + a + c) % 4 === 0 &&
            (r1 + a + b) % 4 === 0 &&
            (r2 + b + 2 * c) % 4 === 0
          ) {
            const total = a + b + c;
            if (total < bestTotal) {
              bestTotal = total;
              best = [a, b, c];
            }
          }
        }
      }
    }

    const [sunTurns, tideTurns, northTurns] = best;
    hints[1] = `Góc hiện tại: Vòng 1 = ${r0 * 90}° · Vòng 2 = ${r1 * 90}° · Vòng 3 = ${r2 * 90}°. Từ trạng thái này, bạn chỉ cần thêm tổng cộng ${bestTotal} lần nhấn (thứ tự nhấn không quan trọng).`;

    const parts: string[] = [];
    if (sunTurns > 0) parts.push(`Bệ Mặt Trời: quay ${sunTurns} lần`);
    if (tideTurns > 0) parts.push(`Bệ Hải Lưu: quay ${tideTurns} lần`);
    if (northTurns > 0) parts.push(`Bệ Bắc Đẩu: quay ${northTurns} lần`);

    hints[2] = `Lời giải chính xác từ góc hiện tại (${r0 * 90}° · ${r1 * 90}° · ${r2 * 90}°): ${parts.join(' · ')} (không cần theo thứ tự, đủ số lần là cả 3 vòng về đúng 0°!).`;
    return hints;
  }

  if (p.chapter >= 21 && p.chapter <= 50) {
    const spec = MEGA_FLOOR_BY_ID[p.chapter];
    if (spec) {
      const sqHint = getMegaSideQuestHint(p, p.chapter);
      if (sqHint) {
        hints[0] = sqHint;
      }
      hints[1] = `${spec.clueSummary} ${spec.clueExcerpt.replace(/^"|"$/g, '')}`;
      const nonce = p.megaRollNonces?.[p.chapter] ?? 0;
      const data = getMegaPuzzleData(p.megaSeed ?? 1337, p.chapter, nonce);
      hints[2] = getMegaPuzzleSolutionHint(data);
    }
    return hints;
  }

  return hints;
}

