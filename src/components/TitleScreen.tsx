import React, { useState } from 'react';
import { Film, LayoutGrid, Sailboat, UserCog, Volume2, VolumeX } from 'lucide-react';
import { CharacterAppearance } from '../game/characterConfig';
import { ASSETS, CHAPTERS, TOTAL_FLOORS } from '../game/storyData';
import { LevelSelectModal } from './LevelSelectModal';

interface TitleScreenProps {
  hasSave: boolean;
  savedChapter: number;
  completedStars: Record<number, number>;
  characterAppearance: CharacterAppearance;
  muted: boolean;
  onToggleMute: () => void;
  onStartNew: () => void;
  onSelectFloor: (floorId: number) => void;
  onContinue: () => void;
  onCustomizeCharacter: () => void;
  onWatchIntro: () => void;
  onStartChapter2: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  savedChapter,
  completedStars,
  characterAppearance,
  muted,
  onToggleMute,
  onStartNew,
  onSelectFloor,
  onContinue,
  onCustomizeCharacter,
  onWatchIntro,
  onStartChapter2,
}) => {
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const savedChapterInfo = CHAPTERS[savedChapter];
  const completedCount = Object.values(completedStars).filter((s) => s > 0).length;
  const genderLabel = characterAppearance.gender === 'female' ? 'Nữ' : 'Nam';

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(ellipse_at_top,_#182947_0%,_#0D1628_52%,_#080E1A_100%)] text-[#E9F0FA] flex flex-col">
      {/* Minimal Gilded Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-wide text-[#FAF2E1] whitespace-nowrap shrink-0">
          Hải Đăng Đêm Xám
        </span>
        <div className="hidden sm:flex items-center gap-3 text-xs text-[#A3B6CF]">
          <span>Chương 1: {TOTAL_FLOORS} Tầng Hải Đăng</span>
          <span className="text-[#C99D4A]" aria-hidden="true">·</span>
          <span>Chương 2: Con Thuyền Mắc Cạn</span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          className="gilded-btn-dark inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#9CB0C9]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#F4C661]" />
          )}
          <span>{muted ? 'Đang tắt tiếng' : 'Âm thanh bật'}</span>
        </button>
      </header>

      {/* Main Focal Title Stage */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 pb-10 flex flex-col justify-center">
        <div className="relative w-full aspect-[16/9] max-h-[560px] gilded-panel overflow-hidden">
          <img
            src={ASSETS.titleBg}
            alt="Ngọn Hải Đăng Đêm Xám trong cơn bão đêm"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0A1120] via-[#0D182C]/55 to-[#162D52]/20"
            aria-hidden="true"
          />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs font-mono font-semibold text-[#F4C661] tracking-widest mb-2">
                MŨI ĐÁ ĐEN · BÍ ẨN ĐÊM BÃO · 1987 — 1994
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#FAF2E1] leading-tight text-balance drop-shadow-[0_2px_14px_rgba(6,12,24,0.8)]">
                Hải Đăng Đêm Xám 3D
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#D7E2F2] leading-relaxed">
                Sau bảy năm chìm trong bóng tối, ngọn hải đăng Mũi Đá Đen bất ngờ phát đi tín hiệu xanh giữa đêm bão. Hãy cùng {characterAppearance.name} bắt đầu từ khoang hầm con tàu đắm, vượt qua 50 tầng tháp đầy bí ẩn để giải mã từng dấu vết và đưa sự thật ra ánh sáng.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
              {hasSave && savedChapterInfo && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="gilded-btn-primary px-6 py-3 font-bold text-sm cursor-pointer whitespace-nowrap"
                >
                  Tiếp tục · Tầng {savedChapter}/{TOTAL_FLOORS}
                </button>
              )}
              <button
                type="button"
                onClick={onStartNew}
                className={`px-6 py-2.5 font-bold text-sm cursor-pointer whitespace-nowrap ${
                  hasSave ? 'gilded-btn-dark' : 'gilded-btn-primary'
                }`}
              >
                {hasSave ? 'Chơi mới từ Tầng 1' : 'Bắt đầu hành trình'}
              </button>
              <button
                type="button"
                onClick={onCustomizeCharacter}
                className="gilded-btn-dark inline-flex items-center justify-center gap-2 px-6 py-2.5 font-semibold text-xs sm:text-sm text-[#FCE7B3] cursor-pointer whitespace-nowrap"
              >
                <UserCog className="w-4 h-4 text-[#F4C661]" />
                <span>
                  Chọn Nhân Vật ({characterAppearance.name} · {genderLabel})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowLevelSelect(true)}
                className="gilded-btn-dark inline-flex items-center justify-center gap-2 px-6 py-2.5 font-semibold text-xs sm:text-sm text-[#FCE7B3] cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 text-[#F4C661]" />
                <span>
                  Chương 1 · Chọn Màn ({completedCount}/{TOTAL_FLOORS})
                </span>
              </button>
              <button
                type="button"
                onClick={onStartChapter2}
                className="gilded-btn-dark inline-flex items-center justify-center gap-2 px-6 py-2.5 font-semibold text-xs sm:text-sm text-[#9BF5E4] border-[#4AE8CA]/45 cursor-pointer whitespace-nowrap"
              >
                <Sailboat className="w-4 h-4 text-[#4AE8CA]" />
                <span>Chương 2 · Con Thuyền Mắc Cạn</span>
              </button>
              <button
                type="button"
                onClick={onWatchIntro}
                className="gilded-btn-dark inline-flex items-center justify-center gap-2 px-6 py-2 font-semibold text-xs text-[#C7D7EC] cursor-pointer whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5 text-[#F4C661]" />
                <span>Xem video mở đầu</span>
              </button>
            </div>
          </div>
        </div>

        {/* Clean Controls & Overview Strip */}
        <div className="mt-7">
          <div className="gilded-divider mb-6" aria-hidden="true" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h2 className="font-display text-sm font-bold text-[#FAF2E1]">
                <span className="font-mono text-[#F4C661] mr-1.5">01.</span>
                Khám Phá Tự Do Trong 3D
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9EB2CC]">
                Dùng phím WASD / Mũi tên hoặc nhấp trực tiếp lên sàn và đồ vật để di chuyển qua từng căn phòng. Nhấn phím C để đổi góc nhìn.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#FAF2E1]">
                <span className="font-mono text-[#F4C661] mr-1.5">02.</span>
                Giải Đố &amp; Mở Lối Lên Tầng Trên
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9EB2CC]">
                Mỗi tầng ẩn chứa những cơ cấu khóa và thử thách riêng biệt, biến hóa mới mẻ qua từng lượt chơi để bạn thỏa sức suy luận.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#FAF2E1]">
                <span className="font-mono text-[#F4C661] mr-1.5">03.</span>
                Thu Thập Dấu Vết &amp; Phá Án
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9EB2CC]">
                Ghi chép manh mối vào Sổ tay, chinh phục từng tầng để đạt trọn 3 sao và chọn chơi lại bất kỳ màn nào bạn yêu thích.
              </p>
            </div>
          </div>
        </div>
      </main>

      {showLevelSelect && (
        <LevelSelectModal
          currentChapter={hasSave ? savedChapter : undefined}
          completedStars={completedStars}
          onSelectFloor={(floorId) => {
            setShowLevelSelect(false);
            onSelectFloor(floorId);
          }}
          onClose={() => setShowLevelSelect(false)}
        />
      )}
    </div>
  );
};
