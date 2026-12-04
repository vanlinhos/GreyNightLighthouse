import { ChapterDefinition, ClueEntry, InventoryItem, TileCoord } from './types';

/* -------- FLOOR 10 CONSTANTS (Secret Morse Station — Redesigned) -------- */
export const CH10_ARC_X = 9;
export const CH10_MORSE_SOLUTION = 'SONG';

/* -------- FLOOR 11 CONSTANTS (3D Hamiltonian 1-Stroke Stone Bridge) -------- */
export const CH11_BRIDGE_TILES: TileCoord[] = [
  { x: 5, y: 4 }, { x: 6, y: 4 }, { x: 7, y: 4 }, { x: 8, y: 4 },
  { x: 5, y: 5 }, { x: 6, y: 5 }, { x: 7, y: 5 }, { x: 8, y: 5 },
  { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 7, y: 6 }, { x: 8, y: 6 },
];

export function isCh11BridgeTile(x: number, y: number): boolean {
  return x >= 5 && x <= 8 && y >= 4 && y <= 6;
}

/* -------- FLOOR 20 CONSTANTS (3D Astronomical Gyroscope Rings) -------- */
// Initial angles (0..3 in steps of 90°). Target: [0, 0, 0]
// Sun pedestal: (+1, +1, 0) | Tide pedestal: (0, +1, +1) | North pedestal: (+1, 0, +2)
// Verified 4-move solution from [1, 1, 1]: Sun x2, Tide x1, North x1 -> [0, 0, 0]
export const CH20_INITIAL_RINGS: [number, number, number] = [1, 1, 1];

export const EXTENDED_ITEMS: Record<string, InventoryItem> = {
  morse_ribbon: {
    id: 'morse_ribbon',
    name: 'Băng Giấy Điện Báo SONG',
    description: 'Bản giải mã Morse mật của tàu Sông Hậu mở khóa trục tháp trên.',
    icon: 'note',
  },
  black_box_chip: {
    id: 'black_box_chip',
    name: 'Tọa Độ Hộp Đen D3',
    description: 'Bản ghi định vị Sonar xác nhận nơi tàu Hải Ưng đánh chìm bằng chứng tại ô D3.',
    icon: 'compass',
  },
  core_capacitor: {
    id: 'core_capacitor',
    name: 'Lõi Tụ Cộng Hưởng Cao Áp',
    description: 'Pin tụ điện ổn áp thu từ Tầng 17 dùng để kích sáng đỉnh tháp tối thượng.',
    icon: 'chip',
  },
  crown_sigil: {
    id: 'crown_sigil',
    name: 'Ấn Ngọc Tứ Sắc Đỉnh Tháp',
    description: 'Chìa khóa sinh trắc 4 ngọc mở cánh cửa cuối cùng lên Vòm Kính Tầng 20.',
    icon: 'gem',
  },
};

export const EXTENDED_CLUES: Record<string, ClueEntry> = {
  clue_morse_table: {
    id: 'clue_morse_table',
    title: 'Bảng tra mã Morse hàng hải 1987',
    chapter: 10,
    summary: 'Bảng mã chữ cái chấm-gạch quốc tế dùng để giải bản tin cầu cứu 4 chữ cái viết tắt tên tàu.',
    excerpt: '"A(·-) · E(·) · G(--·) · H(····) · L(·-··) · M(--) · N(-·) · O(---) · R(·-·) · S(···) · T(-) · U(··-)."',
  },
  clue_stone_oath: {
    id: 'clue_stone_oath',
    title: 'Bia khắc Cầu Đá Cổ',
    chapter: 11,
    summary: 'Bước liền một nét qua đủ 12/12 phiến đá giữa vực mà không lặp lại ô nào để khóa cầu.',
    excerpt: '"Mỗi phiến đá cổ chỉ chịu sức nặng một lần duy nhất. Khi đủ 12 phiến cùng tỏa sáng, bờ bên kia sẽ mở."',
  },
  clue_rgb_spectrum: {
    id: 'clue_rgb_spectrum',
    title: 'Nhật ký pha quang phổ đèn pha',
    chapter: 12,
    summary: 'Pha trộn ánh sáng cộng từ 3 bước sóng Đỏ (650nm), Lục (530nm) và Lam (460nm).',
    excerpt: '"Đỏ kết hợp Lục tạo sắc Vàng ấm; Lục kết hợp Lam tạo sắc Ngọc Lam; hội tụ cả ba tạo Ánh Sáng Trắng tinh khiết."',
  },
  clue_caesar_shift: {
    id: 'clue_caesar_shift',
    title: 'Sổ khóa dịch chuyển Caesar',
    chapter: 13,
    summary: 'Mọi điện tín mật của Trần Vỹ đều mã hóa bằng đĩa Caesar dịch tiến +3 chữ cái.',
    excerpt: '"Quy ước nội bộ 1987: xoay đĩa giải mã về nấc dịch +3 để trả từng chữ cái về văn bản gốc."',
  },
  clue_caesar_cable: {
    id: 'clue_caesar_cable',
    title: 'Bức điện tín mã hóa 1987',
    chapter: 13,
    summary: 'Bản tin chứa mật danh kiện hàng 4 chữ cái bị mã hóa: "YDQJ".',
    excerpt: '"CHUYEN HANG TUYET MAT: 6 HOM [ Y D Q J ] — CAN DUNG DIA CAESAR DE GIAI MA."',
  },
  clue_sonar_d3: {
    id: 'clue_sonar_d3',
    title: 'Hồ sơ định vị Hộp Đen D3',
    chapter: 14,
    summary: 'Giao điểm 3 trạm Sonar xác định chính xác vị trí Hộp Đen tàu Sông Hậu tại tọa độ D3.',
    excerpt: '"Hộp Đen tàu Sông Hậu nằm dưới rạn Đá Đen tại tọa độ D3 — cần đính kèm vào bản điện báo phá án!"',
  },
  clue_boiler_pressure: {
    id: 'clue_boiler_pressure',
    title: 'Bản vẽ áp suất thủy tĩnh',
    chapter: 15,
    summary: 'Mở đúng tổ hợp van áp suất 3×3 sao cho tổng từng hàng và từng cột khớp đồng hồ đích.',
    excerpt: '"Chỉ khi áp suất cân bằng đồng thời cả 3 hàng lẫn 3 cột, van xả chính lên phòng tác chiến mới mở."',
  },
  clue_haiung_tactics: {
    id: 'clue_haiung_tactics',
    title: 'Kế hoạch phong tỏa rạn Đá Đen',
    chapter: 16,
    summary: '5 tàu tuần tra chia đội hình 5×5 sao cho không 2 tàu nào cùng hàng, cột hoặc đường chéo.',
    excerpt: '"Tàu chỉ huy Hải Ưng neo cố định ở Hàng 1 · Cột 2. Bốn tàu còn lại tỏa ra khóa sạch mọi lối thoát."',
  },
  clue_surge_sequence: {
    id: 'clue_surge_sequence',
    title: 'Quy trình kích lõi cộng hưởng',
    chapter: 17,
    summary: 'Đóng 2 cầu dao chống sét rồi lặp lại chính xác 3 đợt xung điện tăng dần (4 → 5 → 6 nhịp).',
    excerpt: '"Lò cộng hưởng chỉ truyền năng lượng lên đỉnh tháp khi mạch ghi nhớ đạt đủ 3 chu kỳ liên tiếp."',
  },
  clue_hanoi_archive: {
    id: 'clue_hanoi_archive',
    title: 'Ghi chép Tháp Đĩa Đồng Cổ',
    chapter: 18,
    summary: 'Chuyển 4 đĩa đồng từ Trục A sang Trục C, không bao giờ đặt đĩa lớn lên trên đĩa nhỏ.',
    excerpt: '"Ổ khóa cơ cổ nhất trong tháp đèn được chế tạo năm 1924 theo nguyên lý Tháp Hà Nội."',
  },
  clue_gem_cipher: {
    id: 'clue_gem_cipher',
    title: 'Dấu vết khóa tứ sắc áp mái',
    chapter: 19,
    summary: 'Khóa gồm 4 viên ngọc KHÁC MÀU NHAU hoàn toàn; viên #1 chắc chắn là Ngọc Lam.',
    excerpt: '"Ông Lâm khắc dòng chữ nhỏ dưới tay nắm: Bắt đầu bằng sắc biển Ngọc Lam, không có màu nào lặp lại."',
  },
  clue_final_testament: {
    id: 'clue_final_testament',
    title: 'Di thư cuối trên Đỉnh Tháp Tầng 20',
    chapter: 20,
    summary: 'Ông Lâm đã kịp trốn lên bè cứu sinh phụ sau khi gài toàn bộ chứng cứ qua 20 tầng tháp.',
    excerpt: '"Cháu đã vượt qua trọn vẹn 20 tầng thử thách! Hãy căn chỉnh 3 Vòng Thiên Văn 3D và gửi toàn bộ 6 kết luận phá án!"',
  },
};

export const EXTENDED_CHAPTERS: Record<number, ChapterDefinition> = {
  10: {
    id: 10,
    mechanicId: 'battery_morse_cipher',
    title: 'Trạm Điện Báo Mật · Tầng 10',
    subtitle: 'Tầng Trung Chuyển · Tường Hồ Quang & Máy Giải Mã Morse',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Bật 2 Ắc Quy Dự Phòng tắt tường hồ quang điện, rồi giải mã tín hiệu Morse tại Bàn Điện Báo.',
    introQuote: 'Bạn đã chạm mốc nửa hành trình 20 tầng! Trước khi bước vào 10 tầng tháp cao đầy hiểm hóc, một bức tường hồ quang sét xanh lam đang chặn lối tới Trạm Điện Báo Mật.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 10 là Trạm Trung Chuyển nối lên Thân Tháp Cao! Bức tường tia sét hồ quang xanh đang chặn cứng lối sang bên phải.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy bật 2 Ắc Quy Dự Phòng bên trái để ngắt hồ quang, đọc Bảng Mã Morse rồi nghe tín hiệu tít-tè giải mật mã 4 chữ cái mở cửa lên Tầng 11!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'iron',
    objects: [
      { id: 'morse_sheet', label: 'Bảng Tra Mã Morse', x: 3, y: 8, solid: true, kind: 'letter' },
      { id: 'bat_1', label: 'Ắc Quy Dự Phòng A', x: 3, y: 3, solid: true, kind: 'battery_cell', meta: { batteryIndex: 0 } },
      { id: 'bat_2', label: 'Ắc Quy Dự Phòng B', x: 6, y: 7, solid: true, kind: 'battery_cell', meta: { batteryIndex: 1 } },
      { id: 'pillar_10a', label: 'Trụ Cách Điện', x: 5, y: 4, solid: true, kind: 'pillar' },
      { id: 'morse_console', label: 'Máy Giải Mã Morse 1987', x: 11, y: 5, solid: true, kind: 'morse_console' },
      { id: 'hatch_ch10', label: 'Cửa Lên Tháp Cao (T11)', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Kích hoạt cả 2 Ắc Quy Dự Phòng (A ở trên trái, B ở dưới giữa) để ngắt bức tường hồ quang xanh lam.',
      'Tại Máy Giải Mã Morse, nhấn "Phát lại tín hiệu" để nghe và nhìn dãy chấm-gạch rồi đối chiếu với bảng chữ cái ngay bên dưới.',
      '4 chữ cái Morse lần lượt là ··· (S) · --- (O) · -· (N) · --· (G) → nhập SONG để mở cửa lên Tầng 11!',
    ],
  },

  11: {
    id: 11,
    mechanicId: 'hamiltonian_floor_path',
    title: 'Cầu Đá Cổ Sụp Lở · Tầng 11',
    subtitle: 'Khoang Vực Sâu · Thử Thách Bước Đi Một Nét Liền 3D',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Bước qua đủ 12/12 phiến đá ma thuật giữa vực trong 1 nét liền không lặp lại ô cũ.',
    introQuote: 'Mười hai phiến đá khắc cổ treo lơ lửng trên vực gió rít. Mỗi phiến đá chỉ bật sáng khi bạn bước qua đúng một lần duy nhất.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 11 thật khác biệt — giữa phòng là một cây cầu gồm 12 phiến đá cổ bắc qua vực sâu!',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Khi bước lên phiến đá nào, nó sẽ sáng ngọc lam và khóa lại không cho bước lần 2. Hãy tìm đường đi một nét liền phủ đủ 12/12 phiến đá để mở cửa lên Tầng 12!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'crypt',
    objects: [
      { id: 'stone_altar', label: 'Bia Khắc Cầu Đá Cổ', x: 3, y: 3, solid: true, kind: 'stone_altar' },
      { id: 'hatch_ch11', label: 'Cửa Lên Tầng 12', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Bước vào cầu từ ô góc trên trái (5,4) hoặc dưới trái (5,6) để có thể đi hết 4 cột × 3 hàng mà không bị cụt đường.',
      'Nếu đi nhầm, chỉ cần bước lùi lại bờ trái hoặc nhấn nút "Đặt lại sàn đá" ở thanh điều khiển phía dưới.',
      'Đường đi chữ S chuẩn 12/12 ô: Vào (5,4) → xuống (5,5) → xuống (5,6) → phải (6,6) → lên (6,5) → lên (6,4) → phải (7,4) → xuống (7,5) → xuống (7,6) → phải (8,6) → lên (8,5) → lên (8,4)!',
    ],
  },

  12: {
    id: 12,
    mechanicId: 'rgb_prism_mixer',
    title: 'Xưởng Quang Phổ RGB · Tầng 12',
    subtitle: 'Phòng Chế Tạo Kính Màu & Pha Trộn Ánh Sáng Cộng',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Kiểm tra 3 Kính Lọc Đỏ-Lục-Lam, rồi pha đúng 3 sắc độ ánh sáng tại Máy Pha Quang Phổ.',
    introQuote: 'Ánh sáng đỏ, lục và lam giao thoa xuyên qua bụi ẩm. Không phải phản xạ gương — lần này bạn phải pha trộn đúng bước sóng ánh sáng!',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 12 là Xưởng Quang Phổ! Ba trụ kính lọc Đỏ, Lục, Lam đang tỏa sáng ở bên trái phòng.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Mình cần kiểm tra đủ 3 trụ kính lọc màu để nạp dữ liệu quang phổ, sau đó tới Máy Pha Quang Phổ bên phải căn chỉnh 3 màu ánh sáng!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'prism',
    objects: [
      { id: 'filter_red', label: 'Kính Lọc Đỏ (650nm)', x: 3, y: 3, solid: true, kind: 'prism_filter', meta: { filterColor: 'red' } },
      { id: 'filter_green', label: 'Kính Lọc Lục (530nm)', x: 6, y: 2, solid: true, kind: 'prism_filter', meta: { filterColor: 'green' } },
      { id: 'filter_blue', label: 'Kính Lọc Lam (460nm)', x: 4, y: 8, solid: true, kind: 'prism_filter', meta: { filterColor: 'blue' } },
      { id: 'rgb_mixer', label: 'Máy Pha Quang Phổ RGB', x: 10, y: 5, solid: true, kind: 'rgb_mixer' },
      { id: 'hatch_ch12', label: 'Cửa Lên Tầng 13', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Đi tới kiểm tra cả 3 trụ Kính Lọc Đỏ, Lục và Lam để kích hoạt Máy Pha Quang Phổ ở bên phải.',
      'Trong Máy Pha Quang Phổ, bạn cần pha khớp lần lượt 3 màu ánh sáng cộng (Đỏ + Lục = Vàng; Lục + Lam = Ngọc Lam; Đỏ + Lục + Lam = Trắng).',
      'Công thức chính xác 3 nấc (Đỏ, Lục, Lam): Nấc 1 Vàng Hổ Phách = (4, 3, 0) · Nấc 2 Ngọc Lam = (0, 4, 4) · Nấc 3 Trắng Quang Phổ = (4, 4, 4)!',
    ],
  },

  13: {
    id: 13,
    mechanicId: 'caesar_cipher_wheel',
    title: 'Phòng Mật Mã Hàng Hải · Tầng 13',
    subtitle: 'Khoang Giải Mã Điện Tín & Đĩa Xoay Caesar Cổ',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Đọc Sổ Dịch Chuyển & Bản Tin Mã Hóa, rồi xoay Đĩa Mật Mã Caesar giải ra từ khóa 4 chữ.',
    introQuote: 'Trên bàn đồng đặt một đĩa chữ cái hai vòng sáng bóng. Mọi bức điện tín mật giữa Trần Vỹ và tàu Hải Ưng đều được mã hóa tại đây.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 13 là Phòng Mật Mã Hàng Hải! Trần Vỹ dùng Đĩa Xoay Caesar để giấu tên kiện hàng mật trong điện tín.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy kiểm tra Sổ Dịch Chuyển và Bức Điện Tín Mã Hóa trước, rồi tiến tới Bệ Đĩa Mật Mã bên phải để giải mã mở cửa lên Tầng 14!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'oak',
    objects: [
      { id: 'cipher_book', label: 'Sổ Dịch Chuyển Caesar', x: 3, y: 3, solid: true, kind: 'desk' },
      { id: 'encoded_cable', label: 'Bức Điện Tín Mã Hóa', x: 6, y: 8, solid: true, kind: 'letter' },
      { id: 'cipher_pedestal', label: 'Bệ Đĩa Mật Mã Caesar', x: 11, y: 5, solid: true, kind: 'cipher_pedestal' },
      { id: 'hatch_ch13', label: 'Cửa Lên Tầng 14', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Đọc Sổ Dịch Chuyển (trên trái) và Bức Điện Tín Mã Hóa (dưới giữa) để biết chuỗi mã hóa là "YDQJ" với khóa dịch +3.',
      'Tại Bệ Đĩa Mật Mã, xoay đĩa chữ sang độ lệch +3 rồi đối chiếu từng chữ mã Y, D, Q, J ngược về chữ gốc (dịch lùi 3 chữ cái).',
      'Y → V · D → A · Q → N · J → G. Nhập từ khóa VANG để giải mã thành công và mở cửa lên Tầng 14!',
    ],
  },

  14: {
    id: 14,
    mechanicId: 'sonar_triangulation',
    title: 'Trạm Radar Định Vị · Tầng 14',
    subtitle: 'Phòng Dò Sóng Âm Đáy Biển & Truy Tìm Hộp Đen',
    yearLabel: '14/09/1994',
    difficulty: 4,
    objectiveDefault: 'Kích hoạt 3 Phao Sonar thu dữ liệu khoảng cách, sau đó định vị chính xác Hộp Đen trên Bàn Radar 6×6.',
    introQuote: 'Tiếng bíp sóng âm trầm đục vang lên trong bóng tối. Dưới đáy rạn Đá Đen, hộp đen của tàu Sông Hậu vẫn đang phát tín hiệu yếu ớt.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 14 là Trạm Radar Sonar! Mình cần định vị chính xác tọa độ Hộp Đen tàu Sông Hậu để bổ sung vào hồ sơ phá án.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy chạm vào 3 Phao Sonar ở các góc phòng để thu khoảng cách, rồi dùng Bàn Radar 6×6 giữa phòng thả đầu dò xác định đúng tọa độ mục tiêu!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'radar',
    objects: [
      { id: 'buoy_1', label: 'Phao Sonar A1', x: 3, y: 2, solid: true, kind: 'sonar_buoy', meta: { buoyIndex: 0 } },
      { id: 'buoy_2', label: 'Phao Sonar F1', x: 5, y: 8, solid: true, kind: 'sonar_buoy', meta: { buoyIndex: 1 } },
      { id: 'buoy_3', label: 'Phao Sonar A6', x: 12, y: 8, solid: true, kind: 'sonar_buoy', meta: { buoyIndex: 2 } },
      { id: 'radar_table', label: 'Bàn Radar Định Vị 6×6', x: 8, y: 5, solid: true, kind: 'radar_table' },
      { id: 'hatch_ch14', label: 'Cửa Lên Tầng 15', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Kiểm tra đủ 3 Phao Sonar quanh phòng để nạp bán kính tam giác đạc vào Bàn Radar.',
      'Trên lưới 6×6 (cột A→F, hàng 1→6), bạn có thể nhấn thả đầu dò để xem khoảng cách trực tiếp (số bước ngang + dọc) tới Hộp Đen.',
      'Ô duy nhất cách A1 đúng 5 bước, cách F1 đúng 4 bước và cách A6 đúng 6 bước chính là tọa độ D3 (Cột D, Hàng 3)!',
    ],
  },

  15: {
    id: 15,
    mechanicId: 'pressure_sum_matrix',
    title: 'Khoang Điều Áp Thủy Tĩnh · Tầng 15',
    subtitle: 'Trạm Nồi Hơi Cao Áp & Ma Trận Van Tổng Hàng-Cột',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Đọc Bản Vẽ Áp Suất rồi bật các van số trên Bảng Điều Áp 3×3 khớp đúng tổng từng hàng và cột.',
    introQuote: 'Áp suất khí nén ở độ cao 45 mét rung bần bật đường ống thép. Mọi hàng và cột trên bảng van đều phải cân bằng từng bar một.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 15 là Khoang Điều Áp Thủy Tĩnh! Đây không còn là van tắt mở đơn giản nữa — mỗi van mang một chỉ số áp suất riêng.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy xem Bản Vẽ Áp Suất rồi tới Bảng Điều Áp 3×3 bên phải để chọn đúng các van sao cho tổng mỗi hàng và mỗi cột khớp chuẩn đồng hồ đỏ!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'iron',
    objects: [
      { id: 'pressure_blueprint', label: 'Bản Vẽ Áp Suất 3×3', x: 3, y: 3, solid: true, kind: 'diagram' },
      { id: 'pressure_panel', label: 'Bảng Điều Áp Thủy Tĩnh', x: 9, y: 5, solid: true, kind: 'pressure_panel' },
      { id: 'hatch_ch15', label: 'Cửa Lên Tầng 16', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Trong Bảng Điều Áp 3×3, nhấn từng ô để BẬT hoặc TẮT chỉ số bar của van đó. Mục tiêu: Hàng 1=6, Hàng 2=5, Hàng 3=7 và Cột 1=5, Cột 2=7, Cột 3=6.',
      'Gợi ý Hàng 1 [2, 4, 3] cần tổng 6 → chỉ có thể bật 2 và 4 (ô H1·C1 và H1·C2)!',
      'Đáp án đầy đủ 6 van cần BẬT: Hàng 1 bật [2, 4] · Hàng 2 bật [3, 2] (C1 & C3) · Hàng 3 bật [3, 4] (C2 & C3)!',
    ],
  },

  16: {
    id: 16,
    mechanicId: 'fleet_5queens',
    title: 'Phòng Tác Chiến Hải Quân · Tầng 16',
    subtitle: 'Sa Bàn Đánh Chìm Sông Hậu · Đội Hình 5 Chiến Hạm',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Đọc Hồ Sơ Phong Tỏa rồi bố trí 5 chiến hạm trên Sa Bàn 5×5 không cắt đường đạn nhau.',
    introQuote: 'Giữa căn phòng gỗ sẫm là sa bàn mô phỏng toàn bộ vùng biển Mũi Đá Đen — nơi Trần Vỹ vạch kế hoạch phong tỏa đêm 14/09/1987.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 16 là Phòng Tác Chiến Bí Mật! Trên sa bàn 5×5 có dấu vết đội hình tàu tuần tra đêm hôm đó.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đặt đủ 5 tàu lên sa bàn sao cho không có 2 tàu nào nằm cùng hàng ngang, cùng cột dọc hay cùng đường chéo để mở khóa chốt cửa lên Tầng 17!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'oak',
    objects: [
      { id: 'fleet_dossier', label: 'Hồ Sơ Phong Tỏa Biển', x: 3, y: 3, solid: true, kind: 'desk' },
      { id: 'war_table', label: 'Sa Bàn Chiến Thuật 5×5', x: 8, y: 5, w: 2, h: 1, solid: true, kind: 'war_table' },
      { id: 'hatch_ch16', label: 'Cửa Lên Tầng 17', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Tàu chỉ huy Hải Ưng đã cố định ở Hàng 1 · Cột 2. Bạn cần đặt thêm 4 tàu nữa (mỗi hàng 1 tàu, mỗi cột 1 tàu, không cắt đường chéo).',
      'Khi đặt 2 tàu phạm luật, sa bàn sẽ lập tức cảnh báo đỏ các ô xung đột giúp bạn dễ dàng điều chỉnh.',
      'Tọa độ hoàn hảo 5 tàu (Hàng, Cột): (1,2) cố định · (2,4) · (3,1) · (4,3) · (5,5)!',
    ],
  },

  17: {
    id: 17,
    mechanicId: 'simon_pulse_memory',
    title: 'Lò Cộng Hưởng Điện Từ · Tầng 17',
    subtitle: 'Trạm Tụ Điện Cao Áp & Chuỗi Xung Ghi Nhớ 3 Đợt',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Đóng 2 Cầu Dao Chống Sét, sau đó lặp lại chính xác 3 đợt xung điện (4→5→6 nốt) tại Bảng Cộng Hưởng.',
    introQuote: 'Bốn trụ tụ điện cao áp gầm nhẹ, phát ra bốn dải màu rực rỡ. Chỉ cần một nhịp sai, toàn bộ xung điện sẽ phóng ngược lại!',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 17 là Lò Cộng Hưởng Điện Từ! Nguồn điện cung cấp cho Đỉnh Tháp Tầng 20 đi qua chính 4 lõi tụ điện này.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Đóng 2 Cầu Dao Chống Sét trước, rồi mở Bảng Cộng Hưởng để ghi nhớ và nhấn lại chính xác 3 đợt xung sáng (4, 5 và 6 nhịp)!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'vault',
    objects: [
      { id: 'surge_note', label: 'Quy Trình Kích Lõi', x: 3, y: 3, solid: true, kind: 'letter' },
      { id: 'surge_breaker_1', label: 'Cầu Dao Chống Sét 1', x: 2, y: 8, solid: true, kind: 'breaker_switch', meta: { breakerIndex: 0 } },
      { id: 'surge_breaker_2', label: 'Cầu Dao Chống Sét 2', x: 6, y: 8, solid: true, kind: 'breaker_switch', meta: { breakerIndex: 1 } },
      { id: 'coil_0', label: 'Lõi Tụ Vàng', x: 8, y: 3, solid: true, kind: 'capacitor_coil', meta: { coilIndex: 0 } },
      { id: 'coil_1', label: 'Lõi Tụ Ngọc Lam', x: 12, y: 3, solid: true, kind: 'capacitor_coil', meta: { coilIndex: 1 } },
      { id: 'coil_2', label: 'Lõi Tụ San Hô', x: 8, y: 8, solid: true, kind: 'capacitor_coil', meta: { coilIndex: 2 } },
      { id: 'coil_3', label: 'Lõi Tụ Tím Lam', x: 12, y: 8, solid: true, kind: 'capacitor_coil', meta: { coilIndex: 3 } },
      { id: 'pulse_console', label: 'Bảng Cộng Hưởng Xung', x: 10, y: 5, solid: true, kind: 'pulse_console' },
      { id: 'hatch_ch17', label: 'Cửa Lên Tầng 18', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Gạt cả 2 Cầu Dao Chống Sét (ở hàng dưới bên trái) để mở khóa Bảng Cộng Hưởng Xung ở giữa 4 trụ tụ điện.',
      'Trong Bảng Cộng Hưởng, lắng nghe âm thanh và nhìn thứ tự đèn nháy. Bạn có thể bấm "Phát lại đợt này" bất kỳ lúc nào.',
      'Thứ tự cố định 3 đợt (1=Vàng, 2=Ngọc Lam, 3=San Hô, 4=Tím): Đợt 1 [1-2-4-3] · Đợt 2 [2-3-1-4-2] · Đợt 3 [4-1-3-2-4-1]!',
    ],
  },

  18: {
    id: 18,
    mechanicId: 'tower_of_hanoi_4',
    title: 'Thư Viện Tháp Đồng · Tầng 18',
    subtitle: 'Kho Lưu Trữ Cổ 1924 & Cơ Cấu Tháp Hà Nội 4 Đĩa',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Chuyển toàn bộ 4 đĩa đồng từ Trục A sang Trục C theo quy tắc Tháp Hà Nội để mở cửa Tầng 19.',
    introQuote: 'Mùi giấy cổ và đồng thau bao trùm căn phòng hình tròn. Cơ cấu khóa cổ nhất ngọn hải đăng đòi hỏi sự kiên nhẫn và tư duy logic tuyệt đối.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 18 — Thư Viện Tháp Đồng! Chỉ còn hai tầng nữa là lên tới Đỉnh Tháp Tối Thượng rồi.',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Ở giữa phòng là Bệ Tháp Đĩa Đồng 4 tầng. Hãy chuyển sạch 4 đĩa từ Trục A sang Trục C mà không bao giờ đặt đĩa lớn đè lên đĩa nhỏ!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'right',
    floorTheme: 'brass',
    objects: [
      { id: 'hanoi_scroll', label: 'Cuộn Giấy Cổ 1924', x: 3, y: 3, solid: true, kind: 'letter' },
      { id: 'hanoi_pedestal', label: 'Bệ Tháp Đĩa Đồng (4 Đĩa)', x: 8, y: 5, solid: true, kind: 'hanoi_pedestal' },
      { id: 'hatch_ch18', label: 'Cửa Lên Tầng 19', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Quy tắc Tháp Hà Nội: chọn trụ nguồn để nhấc đĩa trên cùng, rồi chọn trụ đích. Không thể đặt đĩa lớn lên trên đĩa nhỏ hơn.',
      'Mẹo kinh điển cho 4 đĩa (số chẵn): bước đầu tiên đưa Đĩa 1 sang Trục B, gom 3 đĩa nhỏ nhất sang Trục B trước rồi đưa Đĩa 4 (lớn nhất) sang Trục C!',
      'Tóm tắt 3 chặng (15 bước tối ưu): (1) Chuyển 3 đĩa nhỏ từ A→B (7 bước) · (2) Chuyển Đĩa 4 từ A→C (1 bước) · (3) Chuyển 3 đĩa nhỏ từ B→C (7 bước)!',
    ],
  },

  19: {
    id: 19,
    mechanicId: 'mastermind_gem_lock',
    title: 'Hành Lang Bão Áp Mái · Tầng 19',
    subtitle: 'Cánh Cổng Cuối Cùng & Khóa Suy Luận Tứ Sắc',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Đọc Dấu Vết Áp Mái rồi phá giải Khóa Tứ Sắc (Mastermind) mở cánh cổng cuối lên Tầng 20.',
    introQuote: 'Sấm chớp rạch ngang cửa sổ áp mái. Cánh cổng thép kiên cố nhất tháp đèn chỉ chịu khuất phục trước óc suy luận sắc bén.',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Tầng 19 — Hành Lang Bão Áp Mái! Qua cánh cửa này là chạm tới Đỉnh Tháp Tầng 20 rồi!',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Kiểm tra Hồ Sơ Dấu Vết bên trái để lấy manh mối khởi đầu, rồi phá Khóa Suy Luận 4 Viên Ngọc Màu bằng các chấm gợi ý đúng vị trí / sai vị trí!',
      },
    ],
    spawn: { x: 2, y: 5 },
    spawnDir: 'right',
    floorTheme: 'storm',
    objects: [
      { id: 'storm_dossier', label: 'Hồ Sơ Dấu Vết Áp Mái', x: 3, y: 3, solid: true, kind: 'desk' },
      { id: 'gem_vault', label: 'Ổ Khóa Tứ Sắc Áp Mái', x: 10, y: 5, solid: true, kind: 'gem_vault' },
      { id: 'hatch_ch19', label: 'Cửa Lên Đỉnh Tháp (T20)', x: 13, y: 2, solid: true, kind: 'ladder' },
    ],
    hints: [
      'Đọc Hồ Sơ Dấu Vết: 4 viên ngọc có màu KHÁC NHAU hoàn toàn và vị trí số 1 chắc chắn là màu Ngọc Lam.',
      'Sau mỗi lượt thử, chấm Xanh báo số viên ĐÚNG MÀU + ĐÚNG VỊ TRÍ; chấm Vàng báo số viên ĐÚNG MÀU nhưng SAI VỊ TRÍ.',
      'Mật mã chính xác 4 viên ngọc từ trái sang phải: Ngọc Lam → Hổ Phách → Đỏ Thẫm → Tím Lam!',
    ],
  },

  20: {
    id: 20,
    mechanicId: 'gyro_rings_deduction',
    title: 'Đỉnh Tháp Tối Thượng · Tầng 20',
    subtitle: 'Vòm Kính 360° · 3 Vòng Thiên Văn 3D & Đài Điện Báo Phá Án',
    yearLabel: '14/09/1994',
    difficulty: 5,
    objectiveDefault: 'Dùng 3 Bệ Thiên Văn căn chỉnh 3 Vòng Đồng 3D về 0° để mở Thang Máy Lên Tháp Thiên Văn (Tầng 21)!',
    introQuote: 'Bạn đã chạm tới Vòm Kính Tầng 20! Ba vòng thiên văn khổng lồ đang lơ lửng quanh Siêu Lăng Kính — khai phóng cột sáng sẽ mở lối bí mật lên 30 tầng Tháp Thiên Văn (Tầng 21–50)!',
    introDialogue: [
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Chúng ta đã lên tới Vòm Kính Tầng 20/50! Ba Vòng Thiên Văn bằng vàng đang quay lệch trục quanh Siêu Lăng Kính!',
      },
      {
        speaker: 'minh',
        speakerName: 'Minh · Lưu trữ Hàng hải',
        text: 'Hãy dùng 3 Bệ Thiên Văn (Mặt Trời, Hải Lưu, Bắc Đẩu) xoay đồng phẳng cả 3 vòng 3D về góc 0° để khai phóng cột sáng và mở thang máy lên 30 tầng Tháp Thiên Văn phía trên!',
      },
    ],
    spawn: { x: 2, y: 8 },
    spawnDir: 'up',
    floorTheme: 'dome',
    objects: [
      { id: 'fresnel_crown', label: 'Siêu Lăng Kính & 3 Vòng Thiên Văn', x: 8, y: 5, solid: true, kind: 'fresnel' },
      { id: 'astro_sun', label: 'Bệ Thiên Văn Mặt Trời', x: 4, y: 3, solid: true, kind: 'astro_pedestal', meta: { astroIndex: 0 } },
      { id: 'astro_tide', label: 'Bệ Thiên Văn Hải Lưu', x: 12, y: 3, solid: true, kind: 'astro_pedestal', meta: { astroIndex: 1 } },
      { id: 'astro_north', label: 'Bệ Thiên Văn Bắc Đẩu', x: 8, y: 8, solid: true, kind: 'astro_pedestal', meta: { astroIndex: 2 } },
      { id: 'keeper_testament', label: 'Di Thư Tầng 20 Của Ông Lâm', x: 4, y: 8, solid: true, kind: 'keeper_box' },
      { id: 'telegraph_crown', label: 'Đài Điện Báo Trung Chuyển', x: 2, y: 5, solid: true, kind: 'telegraph' },
      { id: 'hatch_ch20', label: 'Thang Máy Lên Tháp Thiên Văn (T21)', x: 13, y: 2, solid: true, kind: 'stairs' },
    ],
    hints: [
      'Quy luật 3 Bệ Thiên Văn (mỗi vòng xoay theo bội 90° về 0°): Bệ Mặt Trời xoay Vòng 1 (+90°) & Vòng 2 (+90°) · Bệ Hải Lưu xoay Vòng 2 (+90°) & Vòng 3 (+90°) · Bệ Bắc Đẩu xoay Vòng 1 (+90°) & Vòng 3 (+180°).',
      'Mỗi bệ ảnh hưởng đồng thời 2 vòng. Hãy kết hợp xoay để triệt tiêu độ lệch về đúng 0° trên cả 3 vòng.',
      'Hướng dẫn tự động theo góc hiện tại của 3 vòng sẽ được tính toán chính xác ở bước này.',
    ],
  },
};
