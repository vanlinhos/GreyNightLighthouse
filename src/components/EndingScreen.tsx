import React from 'react';
import { formatRadarCoord } from '../game/randomizer';
import { ASSETS, TOTAL_CLUES_COUNT, TOTAL_FLOORS } from '../game/storyData';
import { GameProgress } from '../game/types';

interface EndingScreenProps {
  progress: GameProgress;
  onRetryDeduction: () => void;
  onStartChapter2: () => void;
  onPlayAgain: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  progress,
  onRetryDeduction,
  onStartChapter2,
  onPlayAgain,
}) => {
  const isTrueEnding = progress.endingType === 'true';
  const elapsedSec = Math.max(1, Math.floor((Date.now() - progress.startedAt) / 1000));
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(ellipse_at_top,_#182947_0%,_#0D1628_52%,_#080E1A_100%)] text-[#E9F0FA] flex items-center justify-center p-6">
      <div className="w-full max-w-4xl gilded-panel overflow-hidden">
        {/* Ending Illustration */}
        <div className="relative w-full aspect-[16/9] max-h-[420px] overflow-hidden bg-[#0A1120]">
          <img
            src={isTrueEnding ? ASSETS.endingDawn : ASSETS.titleBg}
            alt={isTrueEnding ? 'Bình minh trên Hải Đăng Đêm Xám' : 'Cơn bão vẫn bao trùm ngọn hải đăng'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0D1628] via-[#0D1628]/45 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute bottom-5 left-6 right-6">
            <p className="font-mono text-xs font-semibold text-[#F4C661] tracking-widest">
              {isTrueEnding
                ? `HOÀN THÀNH CHƯƠNG 1 · CHINH PHỤC ${TOTAL_FLOORS}/${TOTAL_FLOORS} TẦNG`
                : 'CHƯƠNG 1 · KẾT CỤC CHƯA TRỌN VẸN'}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#FAF2E1] mt-1 drop-shadow-[0_2px_10px_rgba(4,9,18,0.8)]">
              {isTrueEnding ? 'Bình Minh Trên Mũi Đá Đen' : 'Hồ Sơ Vẫn Còn Bỏ Ngỏ'}
            </h1>
          </div>
        </div>

        {/* Epilogue Story Copy */}
        <div className="p-6 sm:p-8 space-y-6">
          {isTrueEnding ? (
            <div className="space-y-3 text-sm sm:text-base leading-relaxed text-[#D7E2F2]">
              <p>
                Từ Đỉnh Thiên Cực Tối Thượng Tầng {TOTAL_FLOORS}, Khóa Thiên Cực mở bừng khai phóng cột sáng ngọc lam xuyên qua bão đêm, còn bức điện báo tổng hợp trọn vẹn 6 kết luận qua hành trình {TOTAL_FLOORS} tầng chứng cứ của bạn đã tới thẳng Cục Hàng hải ngay trước bình minh.
              </p>
              <p>
                Sáng hôm sau, tàu công vụ cập bến Mũi Đá Đen và trục vớt thành công Hộp Đen tại tọa độ {progress.randomConfig ? formatRadarCoord(progress.randomConfig.ch14Target) : 'D3'}. Thanh tra cảng Trần Vỹ cùng đồng phạm tàu kéo Hải Ưng bị bắt giữ cùng toàn bộ sổ cái hối lộ và 6 hòm vàng niêm phong. Người gác đèn Ông Lâm trở về an toàn sau bảy năm ẩn náu và được trả lại trọn vẹn danh dự.
              </p>
              <p className="text-[#9EB2CC]">
                Hành trình Chương 1 khép lại — nhưng khi thủy triều rút dưới chân hải đăng, một con thuyền cổ bị mắc cạn đang chờ bạn bước vào Chương 2 để phục hồi và ra khơi!
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-sm sm:text-base leading-relaxed text-[#D7E2F2]">
              <p>
                Bức điện báo đã được gửi đi trong đêm bão, nhưng một số chi tiết quan trọng trong 6 kết luận chưa khớp với các bằng chứng thu thập dọc {TOTAL_FLOORS} tầng.
              </p>
              <p>
                Cục Hàng hải tạm đình chỉ điều tra vì thiếu cơ sở pháp lý. Ánh đèn xanh tắt dần vào rạng sáng, còn bí mật thật sự của Ông Lâm vẫn chờ được giải mã trọn vẹn.
              </p>
            </div>
          )}

          {/* Clean Tabular Summary Row */}
          <div className="gilded-callout px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-[#9CB0C9]">Thời gian</div>
              <div className="font-mono tabular-nums text-lg font-bold text-[#FAF2E1] mt-0.5">
                {formattedTime}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9CB0C9]">Số bước chân</div>
              <div className="font-mono tabular-nums text-lg font-bold text-[#FAF2E1] mt-0.5">
                {progress.steps}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9CB0C9]">Manh mối</div>
              <div className="font-mono tabular-nums text-lg font-bold text-[#4AE8CA] mt-0.5">
                {progress.clues.length}/{TOTAL_CLUES_COUNT}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9CB0C9]">Gợi ý đã dùng</div>
              <div className="font-mono tabular-nums text-lg font-bold text-[#F4C661] mt-0.5">
                {progress.hintsUsed}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {!isTrueEnding && (
              <button
                type="button"
                onClick={onRetryDeduction}
                className="gilded-btn-dark px-6 py-2.5 font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                Xem lại suy luận
              </button>
            )}
            <button
              type="button"
              onClick={onPlayAgain}
              className="gilded-btn-dark px-6 py-2.5 font-bold text-sm cursor-pointer whitespace-nowrap"
            >
              Chơi lại Chương 1
            </button>
            <button
              type="button"
              onClick={onStartChapter2}
              className="gilded-btn-primary px-6 py-2.5 font-bold text-sm cursor-pointer whitespace-nowrap"
            >
              Sang Chương 2 · Con Thuyền Mắc Cạn
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
