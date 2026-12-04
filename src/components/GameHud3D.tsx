import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  HelpCircle,
  Home,
  Info,
  LayoutGrid,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CH1_PLATES,
  CH5_PLATES,
  CHAPTERS,
  DECK_LEVELS,
  TOTAL_CLUES_COUNT,
  TOTAL_FLOORS,
} from '../game/storyData';
import { MEGA_FLOOR_BY_ID } from '../game/megaFloorsData';
import {
  getMegaSideQuest,
  getMegaSideQuestProgressText,
  isMegaSideQuestDone,
} from '../game/megaSideQuests';
import { formatRadarCoord } from '../game/randomizer';
import { GameProgress } from '../game/types';
import { CameraMode } from '../three/Room3DViewport';
import { SidePanel } from './SidePanel';

export interface HudToast {
  id: number;
  tone: 'clue' | 'success' | 'warning';
  title: string;
  detail?: string;
}

export type DrawerTab = null | 'clues' | 'inventory' | 'guide' | 'hints';

interface GameHud3DProps {
  progress: GameProgress;
  cameraMode: CameraMode;
  muted: boolean;
  dockCollapsed: boolean;
  activeDrawer: DrawerTab;
  toast: HudToast | null;
  revealedHintsForChapter: number;
  onToggleDock: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onOpenDrawer: (tab: DrawerTab) => void;
  onResetCrates: () => void;
  onOpenLevelSelect: () => void;
  onReturnTitle: () => void;
  onRevealHint: () => void;
}

interface MissionStep {
  label: string;
  done: boolean;
}

function getMissionChecklist(p: GameProgress): { steps: MissionStep[]; nextAction: string } {
  if (p.chapter === 1) {
    const cratesOnPlates = CH1_PLATES.filter((pl) =>
      p.ch1Crates.some((c) => c.x === pl.x && c.y === pl.y)
    ).length;
    const radioReady = p.clues.includes('clue_logbook') && p.clues.includes('clue_radio_code');
    const nextAction = !p.ch1PowerRestored
      ? 'Đẩy 2 thùng gỗ lên 2 công tắc vàng trên sàn'
      : !radioReady
      ? 'Kiểm tra Bàn Nhật Ký & Radio để lấy mã 4 số'
      : !p.ch1HatchUnlocked
      ? 'Mở khóa Cửa Lên Tầng 2 (góc trên bên phải)'
      : 'Cửa đã mở! Bước vào cửa để lên Tầng 2';
    return {
      nextAction,
      steps: [
        {
          label: `Đẩy 2 thùng gỗ lên công tắc sàn (${p.ch1PowerRestored ? 2 : cratesOnPlates}/2)`,
          done: p.ch1PowerRestored,
        },
        { label: 'Đọc Nhật ký & Nghe Radio tìm mật mã', done: radioReady },
        { label: 'Mở Cửa Lên Tầng 2 (góc trên phải)', done: p.ch1HatchUnlocked },
      ],
    };
  }

  if (p.chapter === 2) {
    const offCount = p.ch3SteamJets.filter((on) => !on).length;
    const nextAction =
      offCount < 3
        ? 'Vặn 3 van đỏ bên trái để tắt cả 3 vòi hơi nóng'
        : !p.ch3TapeHeard
        ? 'Qua cầu sắt nghe Máy Ghi Âm & sửa Tủ Bánh Răng'
        : !p.ch3GearsSolved
        ? 'Căn chỉnh 3 vòng bánh răng tại Tủ Động Cơ'
        : 'Cửa đã mở! Bước vào cửa để lên Tầng 3';
    return {
      nextAction,
      steps: [
        { label: `Tắt cả 3 vòi hơi nóng chặn cầu sắt (${offCount}/3)`, done: offCount === 3 },
        { label: 'Nghe cuộn băng thú nhận của Ông Lâm', done: p.ch3TapeHeard },
        { label: 'Sửa Tủ Bánh Răng để mở Cửa Lên Tầng 3', done: p.ch3GearsSolved },
      ],
    };
  }

  if (p.chapter === 3) {
    const nextAction = !p.ch2LanternsSolved
      ? 'Đọc Bức Thư Cháy Dở & thắp đủ 4 đèn la bàn đúng thứ tự'
      : !p.ch2CircuitSolved
      ? 'Nối thông dây đồng trong Hộp Mạch Cầu Chì'
      : !p.ch2LensTaken
      ? 'Mở Tủ Kính Trưng Bày lấy Thấu Kính Xanh'
      : 'Cửa đã mở! Bước lên Tầng 4';
    return {
      nextAction,
      steps: [
        {
          label: `Thắp 4 đèn la bàn đúng thứ tự (${p.ch2LanternsSolved ? 4 : p.ch2LanternOrder.length}/4)`,
          done: p.ch2LanternsSolved,
        },
        { label: 'Nối thông mạch điện Hộp Cầu Chì', done: p.ch2CircuitSolved },
        { label: 'Lấy Thấu Kính Xanh mở Cửa Lên Tầng 4', done: p.ch2LensTaken },
      ],
    };
  }

  if (p.chapter === 4) {
    const nextAction = !p.ch4LensInstalled
      ? 'Đi tới Lăng Kính giữa phòng để lắp Thấu Kính Xanh'
      : !p.ch4PrismLit
      ? 'Xoay 4 gương đồng dẫn chùm sáng 3D vào trung tâm'
      : 'Cửa Cầu Nối đã mở! Bước vào cửa lên Tháp Đèn (Tầng 5)';
    return {
      nextAction,
      steps: [
        { label: 'Lắp Thấu Kính Xanh vào Lăng Kính Fresnel', done: p.ch4LensInstalled },
        { label: 'Xoay 4 gương đồng hội tụ chùm sáng 3D', done: p.ch4PrismLit },
        { label: 'Đọc Hộp Đồng & bước qua Cửa lên Tầng 5', done: p.clues.includes('clue_spring_timer') && p.ch4PrismLit },
      ],
    };
  }

  if (p.chapter === 5) {
    const onPlates = CH5_PLATES.filter((pl) =>
      p.ch5Crates.some((c) => c.x === pl.x && c.y === pl.y)
    ).length;
    const nextAction = !p.ch5LiftPowered
      ? 'Đẩy 3 thùng gỗ né trụ thép lên 3 tấm cân đồng'
      : !p.ch5ScaleSolved
      ? 'Cân bằng 5 quả tạ tại Cân Thủy Lực bên phải'
      : 'Cửa đã mở! Bước vào cửa để lên Tầng 6';
    return {
      nextAction,
      steps: [
        {
          label: `Đẩy 3 thùng hàng lên 3 tấm cân (${p.ch5LiftPowered ? 3 : onPlates}/3)`,
          done: p.ch5LiftPowered,
        },
        { label: 'Đọc Sổ Kê Hàng Tuyệt Mật (góc trên trái)', done: p.clues.includes('clue_manifest') },
        { label: 'Giải Cân Quả Tạ Thủy Lực mở Cửa Lên Tầng 6', done: p.ch5ScaleSolved },
      ],
    };
  }

  if (p.chapter === 6) {
    const nextAction = !p.ch6AntennasSolved
      ? 'Đọc Bảng Tần Số & kích hoạt 4 trụ ăng-ten đúng thứ tự'
      : !p.ch6WaveSolved
      ? 'Chỉnh sóng trùng khớp trên Máy Dò Sóng 1987'
      : 'Cửa đã mở! Bước vào cửa để lên Tầng 7';
    return {
      nextAction,
      steps: [
        {
          label: `Kích hoạt 4 trụ ăng-ten đúng mã (${p.ch6AntennasSolved ? 4 : p.ch6AntennaOrder.length}/4)`,
          done: p.ch6AntennasSolved,
        },
        { label: 'Khóa tần số & giải mã cuộc gọi 1987', done: p.ch6WaveSolved },
        { label: 'Bước qua Cửa mở để lên Tầng 7', done: p.ch6WaveSolved },
      ],
    };
  }

  if (p.chapter === 7) {
    const targetMl = p.randomConfig?.ch7ChemTarget ?? 40;
    const nextAction = !p.ch7GasCleared
      ? 'Đọc Sổ Tay Y Tế & bật 3 Quạt Hút Khí đúng trình tự'
      : !p.ch7ChemSolved
      ? `Qua phải chiết đúng ${targetMl} ml dung dịch tại Bàn Hóa Chất`
      : 'Cửa đã mở! Bước vào cửa để lên Tầng 8';
    return {
      nextAction,
      steps: [
        {
          label: `Khởi động 3 Quạt Hút Khí Độc (${p.ch7GasCleared ? 3 : p.ch7FanOrder.length}/3)`,
          done: p.ch7GasCleared,
        },
        { label: `Pha chính xác ${targetMl} ml dung dịch tẩy rỉ`, done: p.ch7ChemSolved },
        { label: 'Mở chốt Cửa Lên Khoang Két Sắt (Tầng 8)', done: p.ch7ChemSolved },
      ],
    };
  }

  if (p.chapter === 8) {
    const bCount = p.ch8Breakers.filter(Boolean).length;
    const nextAction = !p.ch8LaserDisabled
      ? 'Gạt cả 2 Cầu Dao An Ninh bên trái để tắt hàng rào tia đỏ'
      : !p.ch8VaultSolved
      ? 'Giải ma trận khóa điện từ 3×3 mở Két Sắt bên phải'
      : 'Cửa đã mở! Bước vào cửa để lên Tầng 9';
    return {
      nextAction,
      steps: [
        { label: `Gạt 2 Cầu Dao An Ninh tắt tia đỏ (${bCount}/2)`, done: p.ch8LaserDisabled },
        { label: 'Mở Két Sắt Điện Từ 3×3 lấy bằng chứng', done: p.ch8VaultSolved },
        { label: 'Bước qua Cửa mở lên Buồng Máy Đồng Hồ (T9)', done: p.ch8VaultSolved },
      ],
    };
  }

  if (p.chapter === 9) {
    const nextAction = !p.ch9BellsSolved
      ? 'Đọc Bản Nhạc & gõ đủ 5 chuông đồng đúng giai điệu'
      : !p.ch9PlaqueSolved
      ? 'Ghép mảnh Bia Đồng Thiên Văn 3×3 ở giữa buồng máy'
      : 'Cửa Lên Tầng 10 đã mở! Bước lên Trạm Điện Báo Mật!';
    return {
      nextAction,
      steps: [
        {
          label: `Gõ 5 chuông đồng đúng giai điệu (${p.ch9BellsSolved ? 5 : p.ch9BellOrder.length}/5)`,
          done: p.ch9BellsSolved,
        },
        { label: 'Xếp đúng 8 mảnh Bia Đồng Thiên Văn', done: p.ch9PlaqueSolved },
        { label: 'Mở Cửa Lên Trạm Điện Báo Mật (T10)', done: p.ch9PlaqueSolved },
      ],
    };
  }

  if (p.chapter === 10) {
    const batCount = p.ch10Batteries.filter(Boolean).length;
    const nextAction =
      batCount < 2
        ? 'Kích hoạt 2 Ắc Quy Dự Phòng bên trái để ngắt tường hồ quang'
        : !p.ch10MorseSolved
        ? 'Qua phải giải mã tín hiệu Morse 4 chữ tại Máy Giải Mã'
        : 'Cửa Lên Tháp Cao đã mở! Bước lên Tầng 11';
    return {
      nextAction,
      steps: [
        { label: `Bật 2 Ắc Quy ngắt tường hồ quang (${batCount}/2)`, done: batCount === 2 },
        { label: 'Giải mã chuỗi tín hiệu Morse 1987', done: p.ch10MorseSolved },
        { label: 'Mở Cửa Lên Tháp Cao (Tầng 11)', done: p.ch10MorseSolved },
      ],
    };
  }

  if (p.chapter === 11) {
    const count = p.ch11BridgeSolved ? 12 : p.ch11VisitedTiles.length;
    const nextAction = !p.ch11BridgeSolved
      ? `Bước liền 1 nét phủ đủ 12/12 phiến đá giữa vực (${count}/12)`
      : 'Cầu đá đã khóa sáng! Bước qua Cửa Lên Tầng 12';
    return {
      nextAction,
      steps: [
        { label: 'Đọc Bia Khắc Cầu Đá Cổ bên trái', done: p.clues.includes('clue_stone_oath') },
        { label: `Đi 1 nét phủ đủ 12 phiến đá không lặp (${count}/12)`, done: p.ch11BridgeSolved },
        { label: 'Bước qua Cửa mở lên Tầng 12', done: p.ch11BridgeSolved },
      ],
    };
  }

  if (p.chapter === 12) {
    const fCount = p.ch12FiltersChecked.filter(Boolean).length;
    const nextAction =
      fCount < 3
        ? 'Kiểm tra đủ 3 Kính Lọc Đỏ - Lục - Lam bên trái phòng'
        : !p.ch12RgbSolved
        ? 'Pha đúng 3 nấc ánh sáng tại Máy Pha Quang Phổ RGB'
        : 'Cửa Lên Tầng 13 đã mở! Bước lên Phòng Mật Mã';
    return {
      nextAction,
      steps: [
        { label: `Kiểm tra 3 trụ Kính Lọc RGB (${fCount}/3)`, done: fCount >= 3 },
        { label: 'Pha chuẩn 3 dải màu quang phổ cộng', done: p.ch12RgbSolved },
        { label: 'Mở Cửa Lên Phòng Mật Mã (T13)', done: p.ch12RgbSolved },
      ],
    };
  }

  if (p.chapter === 13) {
    const readBoth =
      p.clues.includes('clue_caesar_shift') && p.clues.includes('clue_caesar_cable');
    const nextAction = !readBoth
      ? 'Đọc Sổ Dịch Chuyển & Bức Điện Tín Mã Hóa bên trái'
      : !p.ch13CipherSolved
      ? 'Xoay Đĩa Mật Mã Caesar giải mã bức điện tín tại bệ bên phải'
      : 'Cửa Lên Tầng 14 đã mở! Bước lên Trạm Radar';
    return {
      nextAction,
      steps: [
        { label: 'Đọc Sổ Dịch Chuyển & Bản Tin Mã Hóa', done: readBoth },
        { label: 'Giải mã Đĩa Xoay Caesar tìm từ khóa', done: p.ch13CipherSolved },
        { label: 'Mở Cửa Lên Trạm Radar Định Vị (T14)', done: p.ch13CipherSolved },
      ],
    };
  }

  if (p.chapter === 14) {
    const bCount = p.ch14BuoysChecked.filter(Boolean).length;
    const nextAction =
      bCount < 3
        ? 'Chạm vào cả 3 Phao Sonar quanh phòng để thu khoảng cách'
        : !p.ch14RadarSolved
        ? 'Định vị chính xác tọa độ Hộp Đen trên Bàn Radar 6×6'
        : `Đã thu tọa độ Hộp Đen ${p.randomConfig ? formatRadarCoord(p.randomConfig.ch14Target) : 'D3'}! Bước lên Tầng 15`;
    return {
      nextAction,
      steps: [
        { label: `Thu tín hiệu từ 3 Phao Sonar (${bCount}/3)`, done: bCount === 3 },
        { label: 'Định vị chính xác Hộp Đen trên Radar 6×6', done: p.ch14RadarSolved },
        { label: 'Mở Cửa Lên Khoang Điều Áp (T15)', done: p.ch14RadarSolved },
      ],
    };
  }

  if (p.chapter === 15) {
    const nextAction = !p.ch15PressureSolved
      ? 'Xem Bản Vẽ Áp Suất & giải Bảng Điều Áp 3×3 bên phải'
      : 'Áp suất đã cân bằng! Bước qua cửa lên Tầng 16';
    return {
      nextAction,
      steps: [
        { label: 'Đọc Bản Vẽ Áp Suất Thủy Tĩnh', done: p.clues.includes('clue_boiler_pressure') },
        { label: 'Cân bằng tổng hàng-cột Bảng Điều Áp 3×3', done: p.ch15PressureSolved },
        { label: 'Mở Cửa Lên Phòng Tác Chiến (T16)', done: p.ch15PressureSolved },
      ],
    };
  }

  if (p.chapter === 16) {
    const nextAction = !p.ch16FleetSolved
      ? 'Đọc Hồ Sơ Phong Tỏa & xếp 5 tàu không cắt đường đạn trên Sa Bàn 5×5'
      : 'Cửa Lên Tầng 17 đã mở! Bước lên Lò Cộng Hưởng';
    return {
      nextAction,
      steps: [
        { label: 'Đọc Hồ Sơ Phong Tỏa Biển', done: p.clues.includes('clue_haiung_tactics') },
        { label: 'Xếp đội hình 5 chiến hạm trên Sa Bàn 5×5', done: p.ch16FleetSolved },
        { label: 'Mở Cửa Lên Lò Cộng Hưởng (T17)', done: p.ch16FleetSolved },
      ],
    };
  }

  if (p.chapter === 17) {
    const brCount = p.ch17Breakers.filter(Boolean).length;
    const nextAction =
      brCount < 2
        ? 'Đóng 2 Cầu Dao Chống Sét ở góc dưới trái'
        : !p.ch17PulseSolved
        ? 'Ghi nhớ và nhập lại 3 đợt xung điện tại Bảng Cộng Hưởng'
        : 'Đã thu Lõi Tụ Cao Áp! Bước lên Tầng 18';
    return {
      nextAction,
      steps: [
        { label: `Đóng 2 Cầu Dao Chống Sét (${brCount}/2)`, done: brCount === 2 },
        { label: 'Vượt qua 3 đợt xung ghi nhớ (4→5→6 nhịp)', done: p.ch17PulseSolved },
        { label: 'Mở Cửa Lên Thư Viện Tháp Đồng (T18)', done: p.ch17PulseSolved },
      ],
    };
  }

  if (p.chapter === 18) {
    const nextAction = !p.ch18HanoiSolved
      ? `Chuyển đủ 4 đĩa đồng từ Trục A sang ${p.randomConfig?.ch18TargetPeg === 1 ? 'Trục B' : 'Trục C'} tại Bệ Tháp Đĩa`
      : 'Cửa Lên Hành Lang Áp Mái Tầng 19 đã mở!';
    return {
      nextAction,
      steps: [
        { label: 'Đọc Cuộn Giấy Cổ 1924 bên trái', done: p.clues.includes('clue_hanoi_archive') },
        { label: 'Giải cơ cấu Tháp Hà Nội 4 đĩa đồng', done: p.ch18HanoiSolved },
        { label: 'Mở Cửa Lên Hành Lang Áp Mái (T19)', done: p.ch18HanoiSolved },
      ],
    };
  }

  if (p.chapter === 19) {
    const nextAction = !p.ch19GemSolved
      ? 'Đọc Hồ Sơ Dấu Vết & phá Khóa Tứ Sắc Áp Mái bên phải'
      : 'Cánh cổng cuối đã mở! Leo lên Đỉnh Tháp Tối Thượng (T20)!';
    return {
      nextAction,
      steps: [
        { label: 'Đọc Hồ Sơ Dấu Vết Áp Mái', done: p.clues.includes('clue_gem_cipher') },
        { label: 'Phá giải Khóa Suy Luận Tứ Sắc (Mastermind)', done: p.ch19GemSolved },
        { label: 'Mở Cửa Lên Đỉnh Tháp Tối Thượng (T20)', done: p.ch19GemSolved },
      ],
    };
  }

  if (p.chapter === 20) {
    const alignedCount = p.ch20AstroRings.filter((v) => v === 0).length;
    const nextAction = !p.ch20CrownLit
      ? `Dùng 3 Bệ Thiên Văn căn chỉnh 3 Vòng Đồng 3D về 0° (${alignedCount}/3 vòng khớp)`
      : 'Cột sáng đã bắn lên trời! Bước qua Thang Máy Lên Tháp Thiên Văn (Tầng 21)!';
    return {
      nextAction,
      steps: [
        { label: `Căn chỉnh 3 Vòng Thiên Văn 3D về 0° (${p.ch20CrownLit ? 3 : alignedCount}/3)`, done: p.ch20CrownLit },
        { label: 'Đọc Di Thư Tầng 20 của Ông Lâm', done: p.clues.includes('clue_final_testament') },
        { label: 'Bước vào Thang Máy Lên 30 Tầng Tháp Thiên Văn (T21)', done: false },
      ],
    };
  }

  const megaSpec = MEGA_FLOOR_BY_ID[p.chapter];
  if (megaSpec) {
    const sq = getMegaSideQuest(p.chapter);
    const sqProg = getMegaSideQuestProgressText(p, p.chapter);
    const sideDone = isMegaSideQuestDone(p, p.chapter);
    const solved = Boolean(p.megaSolved?.[p.chapter]);

    const nextAction = !sideDone
      ? `${sq ? `${sq.badge}: ` : ''}${sqProg.label}`
      : !solved
      ? `Giải ${megaSpec.consoleLabel} ở giữa phòng`
      : megaSpec.isGrandFinale
      ? 'Khóa Thiên Cực đã mở! Tới Đài Điện Báo Đại Kết Cục (50/50) phá án!'
      : `Cửa Lên Tầng ${p.chapter + 1} đã mở! Bước qua cửa góc trên phải`;

    const steps: MissionStep[] = [
      {
        label: sqProg.label,
        done: sideDone,
      },
      {
        label: `Hoàn tất ${megaSpec.consoleLabel}`,
        done: solved,
      },
      {
        label: megaSpec.isGrandFinale
          ? 'Gửi Điện Báo Đại Kết Cục phá án 50 tầng'
          : `Mở ${megaSpec.doorLabel}`,
        done: megaSpec.isGrandFinale ? Boolean(p.endingType) : solved,
      },
    ];

    return { nextAction, steps };
  }

  return { nextAction: 'Khám phá căn phòng hiện tại', steps: [] };
}

export const GameHud3D: React.FC<GameHud3DProps> = ({
  progress,
  cameraMode,
  muted,
  dockCollapsed,
  activeDrawer,
  toast,
  revealedHintsForChapter,
  onToggleDock,
  onToggleCamera,
  onToggleMute,
  onOpenDrawer,
  onResetCrates,
  onOpenLevelSelect,
  onReturnTitle,
  onRevealHint,
}) => {
  const [missionMinimized, setMissionMinimized] = useState(false);
  const [towerExpanded, setTowerExpanded] = useState(false);
  const chapter = CHAPTERS[progress.chapter];
  const { steps, nextAction } = getMissionChecklist(progress);
  const megaSq = progress.chapter >= 21 ? getMegaSideQuest(progress.chapter) : undefined;
  const megaSideDone = progress.chapter >= 21 ? isMegaSideQuestDone(progress, progress.chapter) : true;
  const megaNeedsReset =
    Boolean(megaSq) &&
    !megaSideDone &&
    (megaSq?.type === 'crates' ||
      megaSq?.type === 'floor_runes' ||
      megaSq?.type === 'valves' ||
      megaSq?.type === 'mirrors_3d');

  const showResetFloor =
    (progress.chapter === 1 && !progress.ch1PowerRestored) ||
    (progress.chapter === 5 && !progress.ch5LiftPowered) ||
    (progress.chapter === 11 && !progress.ch11BridgeSolved) ||
    (progress.chapter === 20 && !progress.ch20CrownLit) ||
    megaNeedsReset;

  const resetFloorLabel =
    progress.chapter === 11 || megaSq?.type === 'floor_runes'
      ? 'Đặt lại sàn đá'
      : progress.chapter === 20
      ? 'Đặt lại 3 vòng'
      : megaSq?.type === 'valves'
      ? 'Đặt lại 3 van'
      : megaSq?.type === 'mirrors_3d'
      ? 'Đặt lại 3 trụ'
      : 'Đặt lại thùng';

  return (
    <>
      {/* Top-Left Ornate Gilded Mission Card */}
      <div className="pointer-events-auto fixed top-3 left-3 z-20 w-[290px] sm:w-[346px] gilded-panel px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[#C6D4E8]">
              <span className="font-mono font-semibold text-[#F4C661] tabular-nums">
                Tầng {chapter.id}/{TOTAL_FLOORS}
              </span>
              <span className="text-[#6F829E]" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#DCE6F5]">
                Manh mối {progress.clues.length}/{TOTAL_CLUES_COUNT}
              </span>
              <span className="text-[#6F829E]" aria-hidden="true">·</span>
              <span
                className="text-[#F6C85F] tracking-tight drop-shadow-[0_0_6px_rgba(246,200,95,0.45)]"
                title={`Độ khó ${chapter.difficulty}/5`}
              >
                {'★'.repeat(chapter.difficulty)}
              </span>
            </div>
            <h1 className="font-display text-[15px] sm:text-base font-bold text-[#FAF2E1] truncate mt-0.5 tracking-tight">
              {chapter.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setMissionMinimized((m) => !m)}
            aria-label={missionMinimized ? 'Mở bảng nhiệm vụ' : 'Thu gọn bảng nhiệm vụ'}
            className="p-1 text-[#A7B9D1] hover:text-[#F6CC6B] cursor-pointer shrink-0 transition-colors"
          >
            {missionMinimized ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        <div className="mt-2.5 gilded-callout px-2.5 py-2 flex items-start gap-2.5">
          <div
            className="w-6 h-6 rounded-full shrink-0 mt-0.5 flex items-center justify-center border border-[#EAB854]/80 bg-[#2E2519] text-[#F7CE6D] font-mono text-xs font-bold shadow-[0_0_8px_rgba(234,184,84,0.3)]"
            aria-hidden="true"
          >
            !
          </div>
          <div className="text-[11px] sm:text-xs text-[#F9E7BE] leading-snug">
            <span className="font-semibold text-[#F5C761]">Cần làm: </span>
            {nextAction}
          </div>
        </div>

        {!missionMinimized && (
          <ul className="mt-2.5 pt-2.5 border-t border-[#C99D4A]/25 space-y-1.5">
            {steps.map((st, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-2 text-[11px] sm:text-xs leading-snug ${
                  st.done ? 'text-[#7BEAD6]' : 'text-[#D3DFEF]'
                }`}
              >
                {st.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4BE8CA]" />
                ) : (
                  <Circle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8A7652]" />
                )}
                <span className={st.done ? 'line-through opacity-80' : ''}>{st.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Top-Right Ornate 20-Floor Tower Gauge (2x10 Luminous Cyan & Gold Bars) */}
      <div className="pointer-events-auto hidden sm:block fixed top-3 right-3 z-20 gilded-panel px-3.5 py-2.5 w-56">
        <button
          type="button"
          onClick={() => setTowerExpanded((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-mono font-semibold text-[#EDF3FC] hover:text-[#F6CC6B] cursor-pointer transition-colors"
        >
          <span className="inline-flex items-center gap-1.5 tracking-wide">
            <ArrowUp className="w-3.5 h-3.5 text-[#F4C661]" />
            <span>THÁP {TOTAL_FLOORS} TẦNG</span>
          </span>
          <span className="text-[#F4C661] tabular-nums">
            {progress.chapter}/{TOTAL_FLOORS}
          </span>
        </button>

        <div className="mt-2 grid grid-cols-10 gap-1" aria-hidden="true">
          {Array.from({ length: TOTAL_FLOORS }, (_, i) => i + 1).map((lvl) => (
            <div
              key={lvl}
              className={`h-1.5 rounded-[2px] transition-all ${
                lvl < progress.chapter
                  ? 'bg-[#4AE8CA] shadow-[0_0_5px_rgba(74,232,202,0.5)]'
                  : lvl === progress.chapter
                  ? 'bg-[#F5C356] shadow-[0_0_6px_rgba(245,195,86,0.7)]'
                  : 'bg-[#1D2B42] border border-[#2D405F]/60'
              }`}
            />
          ))}
        </div>

        {towerExpanded && (
          <div className="mt-2.5 pt-2.5 border-t border-[#C99D4A]/25 space-y-1 max-h-64 overflow-y-auto">
            {DECK_LEVELS.map((deck) => {
              const isCurrent = deck.id === progress.chapter;
              const isCleared = deck.id < progress.chapter;
              return (
                <div
                  key={deck.id}
                  className={`flex items-center justify-between px-2 py-1 text-[10px] rounded-[3px] border ${
                    isCurrent
                      ? 'bg-[#252B3D] border-[#E8B854] text-[#FCE7B3] font-semibold'
                      : isCleared
                      ? 'bg-[#10262B] border-[#31756B] text-[#83F0DC]'
                      : 'bg-[#0C1423] border-[#213048] text-[#7389A6]'
                  }`}
                >
                  <span className="truncate">{deck.shortTitle}</span>
                  {isCleared && <CheckCircle2 className="w-2.5 h-2.5 shrink-0 text-[#4AE8CA]" />}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Top-Center Ornate Notification Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-30 max-w-md w-[88vw] sm:w-auto px-4 py-2.5 gilded-panel flex items-start gap-3 ${
            toast.tone === 'success'
              ? '!border-[#4AE8CA]/85 text-[#D8FFF7]'
              : toast.tone === 'warning'
              ? '!border-[#E3675E]/85 text-[#FFE0DD]'
              : '!border-[#F0C05A]/85 text-[#FDF0CC]'
          }`}
        >
          {toast.tone === 'success' && (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4AE8CA]" />
          )}
          {toast.tone === 'warning' && (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#EE7A72]" />
          )}
          {toast.tone === 'clue' && (
            <BookOpen className="w-4 h-4 shrink-0 mt-0.5 text-[#F4C661]" />
          )}
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold leading-tight">
              {toast.title}
            </div>
            {toast.detail && (
              <div className="text-[11px] sm:text-xs opacity-90 mt-0.5 leading-snug">
                {toast.detail}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Gilded Control Dock */}
      <div
        className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ${
          dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={onToggleDock}
          className="px-3.5 py-1 rounded-t-[5px] bg-[#111C30]/96 border border-b-0 border-[#C99D4A]/65 text-[11px] font-medium text-[#C5D3E6] hover:text-[#F6CC6B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#F4C661]" />
              <span>Hiện điều khiển (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#F4C661]" />
              <span>Ẩn điều khiển (H)</span>
            </>
          )}
        </button>

        <div className="gilded-panel px-2.5 py-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-[95vw]">
          <button
            type="button"
            onClick={() => onOpenDrawer(activeDrawer === 'clues' ? null : 'clues')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeDrawer === 'clues' ? 'gilded-btn-primary' : 'gilded-btn-dark'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Sổ tay ({progress.clues.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDrawer(activeDrawer === 'inventory' ? null : 'inventory')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeDrawer === 'inventory' ? 'gilded-btn-primary' : 'gilded-btn-dark'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Túi đồ ({progress.inventory.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDrawer(activeDrawer === 'guide' ? null : 'guide')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeDrawer === 'guide' ? 'gilded-btn-primary' : 'gilded-btn-dark'
            }`}
            title="Xem hướng dẫn cách chơi tầng hiện tại (K)"
          >
            <Info className={`w-3.5 h-3.5 ${activeDrawer === 'guide' ? '' : 'text-[#4AE8CA]'}`} />
            <span>Cách chơi</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDrawer(activeDrawer === 'hints' ? null : 'hints')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeDrawer === 'hints' ? 'gilded-btn-primary' : 'gilded-btn-dark'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Gợi ý</span>
          </button>

          <div className="hidden sm:block w-px h-5 bg-[#C99D4A]/35 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleCamera}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              cameraMode === 'first_person' ? 'gilded-btn-primary' : 'gilded-btn-dark'
            }`}
          >
            <Camera className={`w-3.5 h-3.5 ${cameraMode === 'first_person' ? '' : 'text-[#F4C661]'}`} />
            <span>
              {cameraMode === 'first_person'
                ? 'Góc nhìn: Thứ 1 [V]'
                : cameraMode === 'chase'
                ? 'Góc nhìn: Thứ 3 [V]'
                : 'Góc nhìn: Toàn cảnh'}
            </span>
          </button>

          {showResetFloor && (
            <button
              type="button"
              onClick={onResetCrates}
              className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#F4C661]" />
              <span>{resetFloorLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="gilded-btn-dark inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#F4C661]" />
            <span>Chọn màn</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="gilded-btn-dark inline-flex items-center justify-center px-2.5 py-1.5 text-xs cursor-pointer whitespace-nowrap"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#F4C661]" />}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            aria-label="Về màn hình chính"
            className="gilded-btn-dark inline-flex items-center justify-center px-2.5 py-1.5 text-xs cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Ornate Notebook / Inventory / Guide / Hints Drawer Modal */}
      {activeDrawer && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#050A14]/75 p-3 sm:p-4"
          onClick={() => onOpenDrawer(null)}
        >
          <div
            className="w-full max-w-lg h-[min(86dvh,680px)] gilded-panel flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#C99D4A]/35 bg-[#0C1424]/90">
              <span className="font-display text-sm font-bold text-[#FAF2E1]">
                Hồ Sơ Điều Tra · Tầng {chapter.id}/{TOTAL_FLOORS}
              </span>
              <button
                type="button"
                onClick={() => onOpenDrawer(null)}
                aria-label="Đóng sổ tay"
                className="p-1 text-[#A7B9D1] hover:text-[#F6CC6B] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <SidePanel
              progress={progress}
              initialTab={activeDrawer}
              revealedHintsForChapter={revealedHintsForChapter}
              onRevealHint={onRevealHint}
            />
          </div>
        </div>
      )}
    </>
  );
};
