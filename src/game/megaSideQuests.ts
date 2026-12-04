import {
  GameProgress,
  MegaFloorSideState,
  ObjectVisualKind,
  RoomObject,
  TileCoord,
} from './types';

export type MegaSideQuestType =
  | 'crates'
  | 'sequence'
  | 'valves'
  | 'collect'
  | 'floor_runes'
  | 'mirrors_3d';

export interface MegaSideObjectSpec {
  label: string;
  x: number;
  y: number;
  kind: ObjectVisualKind;
  meta?: RoomObject['meta'];
  /** For 'valves': which of the 3 nodes (0,1,2) this valve toggles */
  toggles?: number[];
  /** For 'mirrors_3d': +90° step deltas applied to beacons [0,1,2] */
  deltas?: [number, number, number];
}

export interface MegaSideQuestDef {
  type: MegaSideQuestType;
  badge: string;
  taskSummary: string;
  unlockMessage: string;
  /** 'crates' */
  initialCrates?: [TileCoord, TileCoord];
  plates?: [TileCoord, TileCoord];
  obstaclePillar?: { label: string; x: number; y: number };
  /** 'sequence' | 'valves' | 'collect' | 'mirrors_3d' */
  items?: MegaSideObjectSpec[];
  /** 'valves' */
  nodeNames?: [string, string, string];
  initialValveNodes?: [boolean, boolean, boolean];
  /** 'floor_runes' */
  runes?: TileCoord[];
  runeName?: string;
  /** 'mirrors_3d' */
  initialAngles?: [number, number, number];
  coupledBeacons?: boolean;
}

const PAD_LOW_LEFT: TileCoord[] = [
  { x: 4, y: 6 },
  { x: 5, y: 6 },
  { x: 6, y: 6 },
  { x: 4, y: 7 },
  { x: 5, y: 7 },
  { x: 6, y: 7 },
];

const PAD_TOP_MID: TileCoord[] = [
  { x: 5, y: 3 },
  { x: 6, y: 3 },
  { x: 7, y: 3 },
  { x: 5, y: 4 },
  { x: 6, y: 4 },
  { x: 7, y: 4 },
];

const PAD_MID_LOW: TileCoord[] = [
  { x: 5, y: 6 },
  { x: 6, y: 6 },
  { x: 7, y: 6 },
  { x: 5, y: 7 },
  { x: 6, y: 7 },
  { x: 7, y: 7 },
];

export const MEGA_SIDE_QUESTS: Record<number, MegaSideQuestDef> = {
  /* ===================== ZONE 3 (T21–T30) ===================== */
  21: {
    type: 'crates',
    badge: 'Đẩy Thùng Đá',
    taskSummary: 'Đẩy 2 thùng đá lên 2 tấm cân đồng trên sàn',
    unlockMessage: 'Hai tấm cân đã kích hoạt! Bệ Khắc Đá Nonogram 4×4 đã mở khóa.',
    initialCrates: [
      { x: 4, y: 4 },
      { x: 5, y: 6 },
    ],
    plates: [
      { x: 6, y: 4 },
      { x: 7, y: 6 },
    ],
  },
  22: {
    type: 'sequence',
    badge: 'Thắp Đèn Thứ Tự',
    taskSummary: 'Đọc Cuộn Hải Đồ & thắp 3 đèn la bàn đúng thứ tự',
    unlockMessage: 'Cả 3 ngọn đèn la bàn cùng bừng sáng! Bảng Sudoku 4×4 đã mở.',
    items: [
      { label: 'Đèn Gió Đông', x: 4, y: 8, kind: 'lantern', meta: { directionTag: 'Đông' } },
      { label: 'Đèn Gió Nam', x: 7, y: 3, kind: 'lantern', meta: { directionTag: 'Nam' } },
      { label: 'Đèn Gió Bắc', x: 11, y: 7, kind: 'lantern', meta: { directionTag: 'Bắc' } },
    ],
  },
  23: {
    type: 'valves',
    badge: 'Cân Bằng 3 Rơ-le',
    taskSummary: 'Gạt 3 rơ-le liên kết để bật xanh cả 3 tụ nguồn (3/3)',
    unlockMessage: 'Cả 3 tụ nguồn đã ổn định xanh! Bảng Mạch Cổng Logic sẵn sàng.',
    nodeNames: ['Tụ Alpha', 'Tụ Beta', 'Tụ Gamma'],
    initialValveNodes: [false, true, false],
    items: [
      { label: 'Rơ-le I (Đảo 1 & 2)', x: 3, y: 7, kind: 'breaker_switch', toggles: [0, 1] },
      { label: 'Rơ-le II (Đảo 2 & 3)', x: 5, y: 8, kind: 'breaker_switch', toggles: [1, 2] },
      { label: 'Rơ-le III (Đảo cả 3)', x: 7, y: 7, kind: 'breaker_switch', toggles: [0, 1, 2] },
    ],
  },
  24: {
    type: 'collect',
    badge: 'Tìm 3 Ấn Đồng',
    taskSummary: 'Thu thập đủ 3 Ấn Hải Mã đồng rải rác quanh sảnh',
    unlockMessage: 'Đã gom đủ 3 Ấn Hải Mã! Bàn Cờ Hải Mã 4×4 đã mở chốt.',
    items: [
      { label: 'Ấn Hải Mã Đồng #1', x: 3, y: 8, kind: 'keeper_box' },
      { label: 'Ấn Hải Mã Đồng #2', x: 7, y: 2, kind: 'keeper_box' },
      { label: 'Ấn Hải Mã Đồng #3', x: 11, y: 8, kind: 'keeper_box' },
    ],
  },
  25: {
    type: 'floor_runes',
    badge: 'Sàn Quang 1 Nét',
    taskSummary: 'Bước liền 1 nét phủ sáng đủ 6 phiến quang trên sàn',
    unlockMessage: 'Mạch sàn quang học 6/6 đã khóa sáng! Bảng Nối Cáp Quang mở khóa.',
    runes: PAD_LOW_LEFT,
    runeName: 'phiến quang',
  },
  26: {
    type: 'crates',
    badge: 'Cân Thùng Hàng',
    taskSummary: 'Đẩy 2 hòm đồng lên 2 tấm cân sàn để bật Khóa Phương Trình',
    unlockMessage: 'Đủ trọng tải sàn! Khóa Phương Trình Đồng giữa phòng đã mở.',
    initialCrates: [
      { x: 4, y: 6 },
      { x: 6, y: 4 },
    ],
    plates: [
      { x: 7, y: 7 },
      { x: 8, y: 3 },
    ],
  },
  27: {
    type: 'mirrors_3d',
    badge: 'Xoay 3 Phao Sonar',
    taskSummary: 'Xoay 3 Trạm Phao Sonar quanh phòng cùng hướng về 0° Bắc',
    unlockMessage: 'Cả 3 trạm Sonar đã đồng bộ 0°! Bàn Rà Thủy Lôi 5×5 đã kích hoạt.',
    initialAngles: [2, 3, 1],
    coupledBeacons: false,
    items: [
      { label: 'Trạm Sonar Tây', x: 4, y: 8, kind: 'sonar_buoy', deltas: [1, 0, 0] },
      { label: 'Trạm Sonar Bắc', x: 7, y: 3, kind: 'sonar_buoy', deltas: [0, 1, 0] },
      { label: 'Trạm Sonar Đông', x: 11, y: 8, kind: 'sonar_buoy', deltas: [0, 0, 1] },
    ],
  },
  28: {
    type: 'sequence',
    badge: 'Kích Lọc Quang',
    taskSummary: 'Đọc Bản Vẽ Quang Học & kích hoạt 3 Kính Lọc đúng thứ tự',
    unlockMessage: 'Ba dải kính lọc đã cộng hưởng! Bàn Quang Học 5×5 mở sáng.',
    items: [
      { label: 'Kính Lọc Đỏ', x: 3, y: 8, kind: 'prism_filter', meta: { filterColor: 'red' } },
      { label: 'Kính Lọc Lục', x: 6, y: 3, kind: 'prism_filter', meta: { filterColor: 'green' } },
      { label: 'Kính Lọc Lam', x: 11, y: 8, kind: 'prism_filter', meta: { filterColor: 'blue' } },
    ],
  },
  29: {
    type: 'valves',
    badge: 'Xả 3 Van Hơi',
    taskSummary: 'Vặn 3 van đồng liên kết để hạ áp cả 3 chốt khóa tủ kỷ vật',
    unlockMessage: 'Áp suất tủ kính đã mở! Bàn Huy Hiệu 12 Thẻ sẵn sàng lật mở.',
    nodeNames: ['Chốt Trái', 'Chốt Giữa', 'Chốt Phải'],
    initialValveNodes: [false, true, true],
    items: [
      { label: 'Van Đồng A (Đảo 1 & 2)', x: 3, y: 7, kind: 'valve', toggles: [0, 1] },
      { label: 'Van Đồng B (Đảo 2 & 3)', x: 5, y: 8, kind: 'valve', toggles: [1, 2] },
      { label: 'Van Tổng C (Đảo cả 3)', x: 7, y: 7, kind: 'valve', toggles: [0, 1, 2] },
    ],
  },
  30: {
    type: 'mirrors_3d',
    badge: 'BOSS · 3 Trụ Thiên Thể',
    taskSummary: 'Căn chỉnh liên kết 3 Trụ Thiên Thể cùng chỉ về chuẩn 0°',
    unlockMessage: 'Cổng Boss Chặng 3 bừng sáng! Khóa 4 Cụm Xoay Thiên Thể đã mở!',
    initialAngles: [2, 2, 1],
    coupledBeacons: true,
    items: [
      { label: 'Trụ Mặt Trời (1&2 +90°)', x: 4, y: 7, kind: 'astro_pedestal', deltas: [1, 1, 0] },
      { label: 'Trụ Hải Lưu (2&3 +90°)', x: 7, y: 3, kind: 'astro_pedestal', deltas: [0, 1, 1] },
      { label: 'Trụ Bắc Đẩu (1+90° · 3+180°)', x: 11, y: 7, kind: 'astro_pedestal', deltas: [1, 0, 2] },
    ],
  },

  /* ===================== ZONE 4 (T31–T40) ===================== */
  31: {
    type: 'collect',
    badge: 'Thu 3 Lõi Tụ',
    taskSummary: 'Thu thập đủ 3 Lõi Tụ Nhị Phân quanh buồng điện tử',
    unlockMessage: 'Đã lắp đủ 3 Lõi Tụ! Bảng Mạch Logic 4-Bit đã có điện.',
    items: [
      { label: 'Lõi Tụ Nhị Phân #1', x: 3, y: 8, kind: 'battery_cell' },
      { label: 'Lõi Tụ Nhị Phân #2', x: 6, y: 2, kind: 'battery_cell' },
      { label: 'Lõi Tụ Nhị Phân #3', x: 12, y: 7, kind: 'battery_cell' },
    ],
  },
  32: {
    type: 'crates',
    badge: 'Đẩy Hòm Cát Vàng',
    taskSummary: 'Đẩy 2 hòm cát vòng qua trụ giữa lên 2 bệ đồng hồ',
    unlockMessage: 'Cát vàng bắt đầu chảy! Bàn Xoay 3 Dải Màu đã mở chốt.',
    initialCrates: [
      { x: 5, y: 4 },
      { x: 5, y: 6 },
    ],
    plates: [
      { x: 7, y: 3 },
      { x: 7, y: 7 },
    ],
    obstaclePillar: { label: 'Trụ Đồng Hồ Đá', x: 6, y: 5 },
  },
  33: {
    type: 'sequence',
    badge: 'Thắp 4 Đèn Sao',
    taskSummary: 'Đọc Bia Chòm Sao & thắp 4 Đèn Sao đúng thứ tự',
    unlockMessage: 'Bốn ngọn sao chiếu rọi bia đá! Nonogram 5×5 đã mở sáng.',
    items: [
      { label: 'Đèn Sao Đẩu', x: 3, y: 8, kind: 'lantern' },
      { label: 'Đèn Sao Khuê', x: 6, y: 3, kind: 'lantern' },
      { label: 'Đèn Sao Ngưu', x: 7, y: 8, kind: 'lantern' },
      { label: 'Đèn Sao Chức', x: 11, y: 7, kind: 'lantern' },
    ],
  },
  34: {
    type: 'floor_runes',
    badge: 'Mạch Sàn 6 Phiến',
    taskSummary: 'Bước liền 1 nét kích sáng cả 6 phiến năng lượng trên sàn',
    unlockMessage: 'Đường dẫn năng lượng 6/6 thông suốt! Bảng Nối Cáp 5×5 sẵn sàng.',
    runes: PAD_TOP_MID,
    runeName: 'phiến năng lượng',
  },
  35: {
    type: 'valves',
    badge: 'Mở 3 Chốt Két',
    taskSummary: 'Gạt 3 chốt thủy lực liên kết đưa cả 3 đồng hồ áp suất về xanh',
    unlockMessage: 'Khóa an toàn két sắt đã nhả! Két Sudoku Tinh Gọn 4×4 đã mở.',
    nodeNames: ['Khóa Thượng', 'Khóa Trung', 'Khóa Hạ'],
    initialValveNodes: [true, false, true],
    items: [
      { label: 'Chốt Két 1 (Đảo 1 & 2)', x: 3, y: 7, kind: 'valve', toggles: [0, 1] },
      { label: 'Chốt Két 2 (Đảo 2 & 3)', x: 5, y: 8, kind: 'valve', toggles: [1, 2] },
      { label: 'Chốt Tổng 3 (Đảo cả 3)', x: 7, y: 7, kind: 'valve', toggles: [0, 1, 2] },
    ],
  },
  36: {
    type: 'mirrors_3d',
    badge: 'Xoay 3 Trụ Hải Đăng',
    taskSummary: 'Xoay 3 Trụ Đèn Báo Đá Ngầm về chuẩn hướng 0° Bắc',
    unlockMessage: 'Rạn đá ngầm đã hiện rõ! Bàn Cờ Hải Mã 5×5 đã mở khóa.',
    initialAngles: [3, 1, 2],
    coupledBeacons: false,
    items: [
      { label: 'Đèn Báo Tây', x: 4, y: 8, kind: 'antenna_tower', deltas: [1, 0, 0] },
      { label: 'Đèn Báo Bắc', x: 6, y: 3, kind: 'antenna_tower', deltas: [0, 1, 0] },
      { label: 'Đèn Báo Đông', x: 11, y: 8, kind: 'antenna_tower', deltas: [0, 0, 1] },
    ],
  },
  37: {
    type: 'collect',
    badge: 'Tìm 3 Bình Chuẩn',
    taskSummary: 'Thu thập đủ 3 Bình Dung Dịch Chuẩn quanh phòng định lượng',
    unlockMessage: 'Đã đủ 3 bình mẫu chuẩn! Cân Hệ 2 Phương Trình đã mở.',
    items: [
      { label: 'Bình Mẫu Số I', x: 3, y: 8, kind: 'chem_bench' },
      { label: 'Bình Mẫu Số II', x: 7, y: 2, kind: 'display_case' },
      { label: 'Bình Mẫu Số III', x: 11, y: 8, kind: 'keeper_box' },
    ],
  },
  38: {
    type: 'crates',
    badge: 'Neo 2 Phao Nặng',
    taskSummary: 'Đẩy 2 khối phao né trụ giữa vào đúng 2 điểm neo sàn',
    unlockMessage: 'Hai phao định vị đã khóa neo! Radar Thủy Lôi 5×5 hoạt động.',
    initialCrates: [
      { x: 4, y: 5 },
      { x: 6, y: 6 },
    ],
    plates: [
      { x: 7, y: 4 },
      { x: 5, y: 7 },
    ],
    obstaclePillar: { label: 'Trụ Neo Thép', x: 5, y: 5 },
  },
  39: {
    type: 'sequence',
    badge: '4 Lăng Kính Thứ Tự',
    taskSummary: 'Đọc Sổ Quang Học & bật 4 trụ Lăng Kính đúng thứ tự',
    unlockMessage: 'Nguồn sáng mê cung đã hội tụ! Bàn Laser Mê Cung 5×5 sẵn sàng.',
    items: [
      { label: 'Lăng Kính Đỏ', x: 3, y: 8, kind: 'prism_filter', meta: { filterColor: 'red' } },
      { label: 'Lăng Kính Lục', x: 6, y: 3, kind: 'prism_filter', meta: { filterColor: 'green' } },
      { label: 'Lăng Kính Lam', x: 7, y: 8, kind: 'prism_filter', meta: { filterColor: 'blue' } },
      { label: 'Lăng Kính Vàng', x: 11, y: 7, kind: 'lantern' },
    ],
  },
  40: {
    type: 'floor_runes',
    badge: 'Sàn Chòm Sao 1 Nét',
    taskSummary: 'Bước liền 1 nét thắp sáng đủ 6 phiến sao đêm giữa thư viện',
    unlockMessage: 'Vòm sao Tầng 40 rực sáng! Bàn Thẻ Sao Đêm 16 Thẻ đã mở.',
    runes: PAD_MID_LOW,
    runeName: 'phiến sao đêm',
  },

  /* ===================== ZONE 5 (T41–T50) ===================== */
  41: {
    type: 'valves',
    badge: 'Chặn 3 Luồng Gió',
    taskSummary: 'Gạt 3 cầu dao gió liên kết để ổn định cả 3 mạch chống bão',
    unlockMessage: 'Gió bão đã dịu xuống! Khóa Ký Ức 18 Lượt đã mở sáng.',
    nodeNames: ['Mạch Đông', 'Mạch Giữa', 'Mạch Tây'],
    initialValveNodes: [true, true, false],
    items: [
      { label: 'Cầu Dao Gió 1 (Đảo 1 & 2)', x: 3, y: 7, kind: 'breaker_switch', toggles: [0, 1] },
      { label: 'Cầu Dao Gió 2 (Đảo 2 & 3)', x: 5, y: 8, kind: 'breaker_switch', toggles: [1, 2] },
      { label: 'Cầu Dao Tổng 3 (Đảo cả 3)', x: 7, y: 7, kind: 'breaker_switch', toggles: [0, 1, 2] },
    ],
  },
  42: {
    type: 'collect',
    badge: 'Thu 3 Tinh Thể',
    taskSummary: 'Thu thập đủ 3 Tinh Thể Tách Tia rải quanh Điện Quang',
    unlockMessage: 'Đã lắp đủ 3 Tinh Thể! Bàn Quang Tách Tia 5×5 bừng sáng.',
    items: [
      { label: 'Tinh Thể Quang #1', x: 3, y: 8, kind: 'prism_filter', meta: { filterColor: 'red' } },
      { label: 'Tinh Thể Quang #2', x: 7, y: 2, kind: 'prism_filter', meta: { filterColor: 'green' } },
      { label: 'Tinh Thể Quang #3', x: 12, y: 8, kind: 'prism_filter', meta: { filterColor: 'blue' } },
    ],
  },
  43: {
    type: 'sequence',
    badge: '4 Cầu Dao Lõi',
    taskSummary: 'Xem Sơ Đồ Mạch & đóng 4 Cầu Dao Lõi theo đúng mã thứ tự',
    unlockMessage: 'Lõi điện trung ương đã khởi động! Lõi Logic 3 Tầng sẵn sàng.',
    items: [
      { label: 'Cầu Dao Lõi A', x: 3, y: 8, kind: 'breaker_switch' },
      { label: 'Cầu Dao Lõi B', x: 6, y: 3, kind: 'breaker_switch' },
      { label: 'Cầu Dao Lõi C', x: 7, y: 8, kind: 'breaker_switch' },
      { label: 'Cầu Dao Lõi D', x: 11, y: 7, kind: 'breaker_switch' },
    ],
  },
  44: {
    type: 'crates',
    badge: 'Đẩy 2 Ấn Thạch',
    taskSummary: 'Đẩy 2 khối ấn thạch vượt trụ đá vào đúng 2 bệ khắc sàn',
    unlockMessage: 'Ấn thạch đã khớp bệ! Cổng Nonogram Mật Ấn 5×5 mở ra.',
    initialCrates: [
      { x: 4, y: 4 },
      { x: 6, y: 6 },
    ],
    plates: [
      { x: 8, y: 4 },
      { x: 4, y: 7 },
    ],
    obstaclePillar: { label: 'Trụ Ấn Thạch Cổ', x: 6, y: 4 },
  },
  45: {
    type: 'floor_runes',
    badge: 'Sàn Siêu Dẫn 1 Nét',
    taskSummary: 'Bước liền 1 nét nạp điện đủ 6 phiến siêu dẫn trên sàn',
    unlockMessage: 'Dòng siêu dẫn 6/6 hoàn hảo! Bảng Cáp Siêu Dẫn 5×5 mở khóa.',
    runes: PAD_LOW_LEFT,
    runeName: 'phiến siêu dẫn',
  },
  46: {
    type: 'valves',
    badge: 'Cân 3 Van Thiên Số',
    taskSummary: 'Vặn 3 van thiên số liên kết để cân bằng cả 3 trục số học',
    unlockMessage: 'Ba trục số học cân bằng! Ma Trận Sudoku 6×6 đã mở khóa.',
    nodeNames: ['Trục Nhất', 'Trục Nhị', 'Trục Tam'],
    initialValveNodes: [true, false, true],
    items: [
      { label: 'Van Thiên Số 1 (Đảo 1 & 2)', x: 3, y: 7, kind: 'valve', toggles: [0, 1] },
      { label: 'Van Thiên Số 2 (Đảo 2 & 3)', x: 5, y: 8, kind: 'valve', toggles: [1, 2] },
      { label: 'Van Thiên Số 3 (Đảo cả 3)', x: 7, y: 7, kind: 'valve', toggles: [0, 1, 2] },
    ],
  },
  47: {
    type: 'collect',
    badge: 'Thu 3 Huy Hiệu Bão',
    taskSummary: 'Thu thập 3 Huy Hiệu Kỵ Sĩ quanh sảnh bão tố',
    unlockMessage: 'Đã đủ 3 Huy Hiệu Kỵ Sĩ! Bàn Cờ Hải Mã Bão Tố 5×5 đã mở.',
    items: [
      { label: 'Huy Hiệu Sấm Sét', x: 3, y: 8, kind: 'capacitor_coil' },
      { label: 'Huy Hiệu Sóng Lớn', x: 6, y: 2, kind: 'capacitor_coil' },
      { label: 'Huy Hiệu Gió Bắc', x: 11, y: 8, kind: 'capacitor_coil' },
    ],
  },
  48: {
    type: 'sequence',
    badge: '4 Chuông Thiên Cực',
    taskSummary: 'Đọc Sổ Cân & gõ đúng giai điệu 4 Chuông Đồng quanh buồng',
    unlockMessage: 'Tiếng chuông ngân vang hòa hợp! Khóa Hệ Phương Trình 6 Thẻ đã mở.',
    items: [
      { label: 'Chuông Đồ', x: 3, y: 8, kind: 'brass_bell', meta: { bellIndex: 0 } },
      { label: 'Chuông Rê', x: 6, y: 3, kind: 'brass_bell', meta: { bellIndex: 1 } },
      { label: 'Chuông Mi', x: 7, y: 8, kind: 'brass_bell', meta: { bellIndex: 2 } },
      { label: 'Chuông Son', x: 11, y: 7, kind: 'brass_bell', meta: { bellIndex: 3 } },
    ],
  },
  49: {
    type: 'floor_runes',
    badge: 'Quét Sàn Sonar 6 Ô',
    taskSummary: 'Bước liền 1 nét quét sáng đủ 6 ô cảm biến Sonar trên sàn',
    unlockMessage: 'Cảm biến Sonar 6/6 đã sẵn sàng! Radar Thủy Lôi 6×6 mở khóa.',
    runes: PAD_TOP_MID,
    runeName: 'ô cảm biến Sonar',
  },
  50: {
    type: 'mirrors_3d',
    badge: 'ĐẠI KẾT · 3 Trụ Thiên Cực',
    taskSummary: 'Căn chỉnh liên kết 3 Trụ Sao Thiên Cực về chuẩn 0° khai phóng năng lượng',
    unlockMessage: 'Ba Trụ Sao Thiên Cực khóa đồng phẳng! Khóa Thiên Cực Master 3×3 đã bừng sáng!',
    initialAngles: [1, 2, 3],
    coupledBeacons: true,
    items: [
      { label: 'Trụ Bắc Đẩu (1&2 +90°)', x: 4, y: 7, kind: 'astro_pedestal', deltas: [1, 1, 0] },
      { label: 'Trụ Nam Tào (2&3 +90°)', x: 7, y: 3, kind: 'astro_pedestal', deltas: [0, 1, 1] },
      { label: 'Trụ Thiên Cực (1+90° · 3+180°)', x: 11, y: 7, kind: 'astro_pedestal', deltas: [1, 0, 2] },
    ],
  },
};

export function getMegaSideQuest(chapterId: number): MegaSideQuestDef | undefined {
  return MEGA_SIDE_QUESTS[chapterId];
}

/** Deterministic per-run randomized order for 'sequence' side-quests */
export function getMegaSequenceOrder(chapterId: number, megaSeed: number): number[] {
  const sq = MEGA_SIDE_QUESTS[chapterId];
  const count = sq?.items?.length ?? 3;
  const arr = Array.from({ length: count }, (_, i) => i);
  let s = ((megaSeed >>> 0) ^ Math.imul(chapterId, 0x9e3779b1)) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Avoid trivial [0, 1, 2...] so reading the scroll feels rewarding
  if (arr.every((v, idx) => v === idx) && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function createInitialMegaSideState(chapterId: number): MegaFloorSideState {
  const sq = MEGA_SIDE_QUESTS[chapterId];
  if (!sq) return { done: true };
  switch (sq.type) {
    case 'crates':
      return {
        done: false,
        crates: (sq.initialCrates ?? []).map((c) => ({ ...c })),
      };
    case 'sequence':
      return { done: false, seqProgress: [] };
    case 'valves':
      return {
        done: false,
        valveNodes: [...(sq.initialValveNodes ?? [false, true, false])] as [boolean, boolean, boolean],
      };
    case 'collect':
      return { done: false, collected: [] };
    case 'floor_runes':
      return { done: false, visitedRunes: [] };
    case 'mirrors_3d':
      return {
        done: false,
        beaconAngles: [...(sq.initialAngles ?? [2, 1, 3])] as [number, number, number],
      };
  }
}

export function getMegaSideState(p: GameProgress, chapterId: number): MegaFloorSideState {
  const existing = p.megaSideState?.[chapterId];
  if (existing) return existing;
  return createInitialMegaSideState(chapterId);
}

export function isMegaSideQuestDone(p: GameProgress, chapterId: number): boolean {
  if (!MEGA_SIDE_QUESTS[chapterId]) return true;
  return Boolean(getMegaSideState(p, chapterId).done);
}

export function isMegaFloorRuneTile(chapterId: number, x: number, y: number): boolean {
  const sq = MEGA_SIDE_QUESTS[chapterId];
  if (!sq || sq.type !== 'floor_runes' || !sq.runes) return false;
  return sq.runes.some((r) => r.x === x && r.y === y);
}

/** Exact solver for coupled 3-valve puzzle ([0,1], [1,2], [0,1,2]) -> [true, true, true] */
export function solveMegaValves(
  nodes: [boolean, boolean, boolean],
  items: MegaSideObjectSpec[]
): string {
  for (let mask = 0; mask < 8; mask++) {
    const cur = [...nodes] as [boolean, boolean, boolean];
    const used: string[] = [];
    for (let i = 0; i < 3; i++) {
      if ((mask >> i) & 1) {
        const toggles = items[i]?.toggles ?? [];
        for (const t of toggles) cur[t] = !cur[t];
        used.push(items[i]?.label.split('(')[0].trim() ?? `Van ${i + 1}`);
      }
    }
    if (cur[0] && cur[1] && cur[2]) {
      return used.length === 0 ? 'Đã cân bằng đủ 3/3!' : `Nhấn lần lượt: ${used.join(' → ')}.`;
    }
  }
  return 'Thử đảo lần lượt từng van và quan sát 3 tụ đèn.';
}

/** Exact solver for 3-beacon rotation puzzle -> [0, 0, 0] */
export function solveMegaBeacons(
  angles: [number, number, number],
  items: MegaSideObjectSpec[]
): string {
  let bestSum = 99;
  let bestCounts: [number, number, number] = [0, 0, 0];
  const d0 = items[0]?.deltas ?? [1, 0, 0];
  const d1 = items[1]?.deltas ?? [0, 1, 0];
  const d2 = items[2]?.deltas ?? [0, 0, 1];
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      for (let c = 0; c < 4; c++) {
        const r0 = (angles[0] + a * d0[0] + b * d1[0] + c * d2[0]) % 4;
        const r1 = (angles[1] + a * d0[1] + b * d1[1] + c * d2[1]) % 4;
        const r2 = (angles[2] + a * d0[2] + b * d1[2] + c * d2[2]) % 4;
        if (r0 === 0 && r1 === 0 && r2 === 0) {
          const sum = a + b + c;
          if (sum < bestSum) {
            bestSum = sum;
            bestCounts = [a, b, c];
          }
        }
      }
    }
  }
  if (bestSum === 0) return 'Cả 3 trụ đã chuẩn 0°!';
  const parts: string[] = [];
  bestCounts.forEach((cnt, idx) => {
    if (cnt > 0) {
      const name = items[idx]?.label.split('(')[0].trim() ?? `Trụ ${idx + 1}`;
      parts.push(`${name} (${cnt} lần)`);
    }
  });
  return `Từ góc hiện tại, nhấn: ${parts.join(' · ')}.`;
}

export function getMegaSideQuestProgressText(p: GameProgress, chapterId: number): {
  label: string;
  done: boolean;
} {
  const sq = MEGA_SIDE_QUESTS[chapterId];
  if (!sq) return { label: 'Sẵn sàng', done: true };
  const st = getMegaSideState(p, chapterId);
  if (sq.type === 'crates') {
    const plates = sq.plates ?? [];
    const crates = st.crates ?? [];
    const cnt = st.done
      ? plates.length
      : plates.filter((pl) => crates.some((c) => c.x === pl.x && c.y === pl.y)).length;
    return { label: `${sq.taskSummary} (${cnt}/${plates.length})`, done: st.done };
  }
  if (sq.type === 'sequence') {
    const total = sq.items?.length ?? 3;
    const cnt = st.done ? total : st.seqProgress?.length ?? 0;
    return { label: `${sq.taskSummary} (${cnt}/${total})`, done: st.done };
  }
  if (sq.type === 'valves') {
    const nodes = st.valveNodes ?? [false, false, false];
    const cnt = st.done ? 3 : nodes.filter(Boolean).length;
    return { label: `${sq.taskSummary} (${cnt}/3)`, done: st.done };
  }
  if (sq.type === 'collect') {
    const total = sq.items?.length ?? 3;
    const cnt = st.done ? total : st.collected?.length ?? 0;
    return { label: `${sq.taskSummary} (${cnt}/${total})`, done: st.done };
  }
  if (sq.type === 'floor_runes') {
    const total = sq.runes?.length ?? 6;
    const cnt = st.done ? total : st.visitedRunes?.length ?? 0;
    return { label: `${sq.taskSummary} (${cnt}/${total})`, done: st.done };
  }
  // mirrors_3d
  const angles = st.beaconAngles ?? [0, 0, 0];
  const cnt = st.done ? 3 : angles.filter((a) => a === 0).length;
  return { label: `${sq.taskSummary} (${cnt}/3)`, done: st.done };
}

export function getMegaSideQuestHint(p: GameProgress, chapterId: number): string {
  const sq = MEGA_SIDE_QUESTS[chapterId];
  if (!sq) return '';
  const st = getMegaSideState(p, chapterId);
  if (st.done) return 'Nhiệm vụ phụ trong phòng đã hoàn thành! Hãy tiến tới bệ giải đố chính giữa phòng.';
  switch (sq.type) {
    case 'crates': {
      const plates = sq.plates ?? [];
      return `Nhiệm vụ phụ: Đẩy 2 thùng gỗ tới đúng 2 tấm cân đồng tại ô (${plates
        .map((pl) => `Cột ${pl.x}·Hàng ${pl.y}`)
        .join(' và ')}). Nếu đẩy kẹt góc, nhấn "Đặt lại thùng" ở thanh điều khiển dưới.`;
    }
    case 'sequence': {
      const order = getMegaSequenceOrder(chapterId, p.megaSeed ?? 1337);
      const seqNames = order.map((idx) => sq.items?.[idx]?.label ?? `#${idx + 1}`).join(' → ');
      return `Thứ tự kích hoạt chính xác ở lượt này: ${seqNames}.`;
    }
    case 'valves':
      return `Gợi ý cân bằng 3 tụ nguồn: ${solveMegaValves(
        st.valveNodes ?? [false, false, false],
        sq.items ?? []
      )}`;
    case 'collect': {
      const rem = (sq.items ?? [])
        .filter((_, idx) => !(st.collected ?? []).includes(idx))
        .map((it) => it.label);
      return `Còn cần thu thập: ${rem.join(', ')}. Đi theo mũi tên vàng trên sàn để tới thẳng vị trí vật phẩm!`;
    }
    case 'floor_runes': {
      const runes = sq.runes ?? [];
      if (runes.length === 6) {
        return `Cách đi 1 nét 6 ô dễ nhất: bước vào góc trên-trái (${runes[0].x},${runes[0].y}) → đi hết hàng trên sang phải → xuống hàng dưới → đi ngược về bên trái (hình chữ U)!`;
      }
      return 'Đi theo hình chữ U qua đủ 6 phiến phát sáng không dẫm lại ô cũ.';
    }
    case 'mirrors_3d':
      return `Gợi ý xoay 3 trụ về 0°: ${solveMegaBeacons(
        st.beaconAngles ?? [0, 0, 0],
        sq.items ?? []
      )}`;
  }
}

export function getMegaSideQuestHowToSteps(chapterId: number): string[] {
  const sq = MEGA_SIDE_QUESTS[chapterId];
  if (!sq) return [];
  switch (sq.type) {
    case 'crates':
      return [
        `Nhiệm vụ phụ 3D (${sq.badge}): Đẩy 2 thùng hàng bằng cách đi áp sát vào mặt thùng (hoặc nhấp vào thùng khi đứng cạnh) để đưa cả 2 thùng lên 2 tấm cân đồng phát sáng.`,
        'Nếu lỡ đẩy kẹt vào góc, bạn có thể nhấn nút "Đặt lại thùng" ở thanh điều khiển phía dưới bất cứ lúc nào.',
      ];
    case 'sequence':
      return [
        `Nhiệm vụ phụ 3D (${sq.badge}): Đọc tài liệu ở góc trên trái để biết chính xác thứ tự kích hoạt ${sq.items?.length ?? 3} trụ trong phòng.`,
        'Chạm vào từng trụ theo đúng thứ tự đã ghi (nếu chạm sai thứ tự sẽ đặt lại chuỗi để thử lại ngay).',
      ];
    case 'valves':
      return [
        `Nhiệm vụ phụ 3D (${sq.badge}): Gạt 3 van/cầu dao liên kết quanh phòng — mỗi van sẽ đảo trạng thái (Đỏ ↔ Xanh) của 2 hoặc cả 3 tụ nguồn cùng lúc.`,
        'Khi cả 3 tụ nguồn cùng chuyển sang Xanh ✓, bệ giải đố chính giữa phòng sẽ tự mở khóa.',
      ];
    case 'collect':
      return [
        `Nhiệm vụ phụ 3D (${sq.badge}): Khám phá các góc phòng để thu thập đủ 3 vật phẩm phát sáng đang ẩn quanh sảnh.`,
        'Khi gom đủ 3/3 vật phẩm, bệ giải đố chính giữa phòng sẽ tự động cấp nguồn.',
      ];
    case 'floor_runes':
      return [
        `Nhiệm vụ phụ 3D (${sq.badge}): Bước lên cụm 6 ${sq.runeName ?? 'phiến đá'} trên sàn và đi liền 1 nét không bước lặp lại ô cũ cho đến khi cả 6/6 ô cùng sáng ngọc lam.`,
        'Mẹo: Đi theo hình chữ U (hết hàng 1 rồi quay ngược hết hàng 2) sẽ hoàn thành ngay! Bước ra khỏi cụm sàn hoặc nhấn "Đặt lại sàn đá" nếu muốn đi lại.',
      ];
    case 'mirrors_3d':
      return [
        `Nhiệm vụ phụ 3D (${sq.badge}): Tương tác với 3 trụ xoay quanh phòng để đưa góc lệch của cả 3 trụ cùng về 0° (sáng ngọc lam ✓).`,
        sq.coupledBeacons
          ? 'Lưu ý tầng Boss: mỗi trụ sẽ xoay liên kết 2 trụ cùng lúc! Nhấn "Đặt lại 3 trụ" ở thanh dưới nếu muốn thử lại từ đầu.'
          : 'Mỗi lần nhấn sẽ xoay trụ đó thêm +90° cho tới khi khớp chuẩn 0°.',
      ];
  }
}
