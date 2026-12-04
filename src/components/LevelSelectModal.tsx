import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { CHAPTERS, TOTAL_FLOORS } from '../game/storyData';

interface LevelSelectModalProps {
  currentChapter?: number;
  completedStars: Record<number, number>;
  onSelectFloor: (floorId: number) => void;
  onClose: () => void;
}

const ZONE_TABS = [
  { id: 'all', label: 'Tất cả (1–50)', from: 1, to: 50 },
  { id: 'z1', label: 'Khu I · 1–10', from: 1, to: 10 },
  { id: 'z2', label: 'Khu II · 11–20', from: 11, to: 20 },
  { id: 'z3', label: 'Khu III · 21–30', from: 21, to: 30 },
  { id: 'z4', label: 'Khu IV · 31–40', from: 31, to: 40 },
  { id: 'z5', label: 'Khu V · 41–50', from: 41, to: 50 },
] as const;

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  currentChapter,
  completedStars,
  onSelectFloor,
  onClose,
}) => {
  const [activeZone, setActiveZone] = useState<(typeof ZONE_TABS)[number]['id']>('all');

  const zone = ZONE_TABS.find((z) => z.id === activeZone) ?? ZONE_TABS[0];
  const floors = Array.from({ length: zone.to - zone.from + 1 }, (_, i) => zone.from + i);
  const completedCount = Object.values(completedStars).filter((s) => s > 0).length;
  const totalStarsEarned = Object.values(completedStars).reduce((acc, s) => acc + Math.min(3, s), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A14]/82 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88dvh] gilded-panel flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#C99D4A]/35 bg-[#0C1424]/95">
          <div>
            <h2 className="font-display text-lg font-bold text-[#FAF2E1]">
              Chọn Màn Chơi · {TOTAL_FLOORS} Tầng Tháp Đèn
            </h2>
            <p className="text-xs text-[#9FB3CC] mt-0.5">
              Chọn bất kỳ tầng nào để chơi riêng · Đã hoàn thành{' '}
              <span className="font-mono font-semibold text-[#4AE8CA]">
                {completedCount}/{TOTAL_FLOORS}
              </span>{' '}
              tầng ·{' '}
              <span className="font-mono font-semibold text-[#F4C661]">
                ★ {totalStarsEarned}/{TOTAL_FLOORS * 3}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chọn màn"
            className="p-1.5 text-[#A7B9D1] hover:text-[#F6CC6B] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Zone Filter Bar */}
        <div className="shrink-0 px-5 py-2.5 border-b border-[#C99D4A]/20 bg-[#0B1220]/85 flex flex-wrap items-center gap-1.5">
          {ZONE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveZone(tab.id)}
              className={`px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                activeZone === tab.id ? 'gilded-btn-primary' : 'gilded-btn-dark'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 50-Floor Tile Grid */}
        <div className="flex-auto min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5">
          <div className="grid grid-cols-5 sm:grid-cols-5 md:grid-cols-5 gap-2.5">
            {floors.map((floorId) => {
              const ch = CHAPTERS[floorId];
              const stars = Math.min(3, completedStars[floorId] ?? 0);
              const isCleared = stars > 0;
              const isCurrent = currentChapter === floorId;
              const shortName = ch ? ch.title.split('·')[0].trim() : `Tầng ${floorId}`;

              return (
                <button
                  key={floorId}
                  type="button"
                  onClick={() => onSelectFloor(floorId)}
                  title={`Tầng ${floorId}: ${ch?.title ?? ''}`}
                  className={`group flex flex-col items-center justify-between p-2.5 sm:p-3 rounded-[6px] border text-center transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[#262E44] border-[#F4C661] shadow-[0_0_12px_rgba(244,198,97,0.35)]'
                      : isCleared
                      ? 'bg-[#10262B] border-[#38A898]/75 hover:border-[#6CF2DC]'
                      : 'bg-[#101A2D] border-[#293B5A] hover:border-[#E5B350] hover:bg-[#17253F]'
                  }`}
                >
                  <span
                    className={`font-mono text-base sm:text-lg font-bold leading-none tabular-nums ${
                      isCurrent
                        ? 'text-[#FCE7B3]'
                        : isCleared
                        ? 'text-[#7BEAD6]'
                        : 'text-[#E9F0FA] group-hover:text-[#F4C661]'
                    }`}
                  >
                    {String(floorId).padStart(2, '0')}
                  </span>

                  <span className="mt-1.5 text-[10px] sm:text-[11px] text-[#A9BCD6] leading-tight line-clamp-1 w-full">
                    {shortName}
                  </span>

                  {/* 3 Stars Row Under Each Tile */}
                  <div
                    className="mt-2 flex items-center justify-center gap-0.5"
                    aria-label={isCleared ? `Hoàn thành ${stars} trên 3 sao` : 'Chưa hoàn thành'}
                  >
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx <= stars
                            ? 'text-[#F6C85F] fill-[#F6C85F] drop-shadow-[0_0_4px_rgba(246,200,95,0.6)]'
                            : 'text-[#3A4D6B] fill-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
