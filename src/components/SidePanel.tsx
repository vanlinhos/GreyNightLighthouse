import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Compass,
  Cpu,
  Disc,
  FileText,
  FlaskConical,
  Gem,
  HelpCircle,
  Info,
  KeyRound,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { getFloorHowToPlay } from '../game/howToPlayData';
import {
  ALL_ITEMS,
  CHAPTERS,
  getClueEntryForProgress,
  getDynamicHintsForChapter,
} from '../game/storyData';
import { ClueEntry, GameProgress } from '../game/types';

export type PanelTab = 'clues' | 'inventory' | 'guide' | 'hints';

interface SidePanelProps {
  progress: GameProgress;
  initialTab?: PanelTab;
  revealedHintsForChapter: number;
  onRevealHint: () => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  progress,
  initialTab = 'clues',
  revealedHintsForChapter,
  onRevealHint,
}) => {
  const [tab, setTab] = useState<PanelTab>(initialTab);
  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const chapter = CHAPTERS[progress.chapter];
  const chapterHints = getDynamicHintsForChapter(progress);
  const floorGuide = getFloorHowToPlay(progress.chapter);
  const collectedClues = progress.clues
    .map((id) => getClueEntryForProgress(id, progress))
    .filter((entry): entry is ClueEntry => Boolean(entry))
    .reverse();

  const collectedItems = progress.inventory
    .map((id) => ALL_ITEMS[id])
    .filter(Boolean);

  return (
    <aside className="w-full bg-[#10192A]/95 flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="shrink-0 grid grid-cols-4 border-b border-[#C99D4A]/30 bg-[#0B1220]">
        <button
          type="button"
          onClick={() => setTab('clues')}
          className={`flex items-center justify-center gap-1 py-3 px-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'clues'
              ? 'bg-[#17243A] text-[#FAF2E1] border-b-2 border-[#F4C661]'
              : 'text-[#8FA4BE] hover:text-[#E6EEF9]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Sổ tay ({collectedClues.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('inventory')}
          className={`flex items-center justify-center gap-1 py-3 px-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'inventory'
              ? 'bg-[#17243A] text-[#FAF2E1] border-b-2 border-[#F4C661]'
              : 'text-[#8FA4BE] hover:text-[#E6EEF9]'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 shrink-0" />
          <span>Túi ({collectedItems.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('guide')}
          className={`flex items-center justify-center gap-1 py-3 px-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'guide'
              ? 'bg-[#17243A] text-[#FAF2E1] border-b-2 border-[#4AE8CA]'
              : 'text-[#8FA4BE] hover:text-[#E6EEF9]'
          }`}
        >
          <Info className="w-3.5 h-3.5 shrink-0 text-[#4AE8CA]" />
          <span>Cách chơi</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('hints')}
          className={`flex items-center justify-center gap-1 py-3 px-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'hints'
              ? 'bg-[#17243A] text-[#FAF2E1] border-b-2 border-[#F4C661]'
              : 'text-[#8FA4BE] hover:text-[#E6EEF9]'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Gợi ý</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 space-y-4">
        {tab === 'clues' && (
          <>
            <div className="pb-3 border-b border-[#C99D4A]/25">
              <div className="text-xs font-mono font-semibold text-[#F4C661] mb-1">
                Mục tiêu Tầng {chapter.id}
              </div>
              <p className="text-xs leading-relaxed text-[#DCE6F5]">
                {chapter.objectiveDefault}
              </p>
            </div>

            {collectedClues.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#9CB0C9]">Chưa ghi nhận manh mối nào.</p>
                <p className="text-xs text-[#6F84A1] mt-1">
                  Hãy tiến lại gần bàn nhật ký, đồng hồ hoặc các đồ vật trong phòng để kiểm tra.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {collectedClues.map((clue) => (
                  <article
                    key={clue.id}
                    className="gilded-card p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#9CB0C9]">
                      <span className="font-mono text-[#F4C661]">Tầng {clue.chapter}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{clue.title}</span>
                    </div>
                    <p className="text-xs font-semibold text-[#FAF2E1] leading-snug">
                      {clue.summary}
                    </p>
                    <p className="text-xs text-[#B5C6DC] italic leading-relaxed">
                      {clue.excerpt}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'inventory' && (
          <>
            {collectedItems.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#9CB0C9]">Túi đồ hiện đang trống.</p>
                <p className="text-xs text-[#6F84A1] mt-1">
                  Các vật phẩm quan trọng thu thập qua 50 tầng sẽ xuất hiện tại đây.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {collectedItems.map((item) => (
                  <div
                    key={item.id}
                    className="gilded-card p-3.5 flex items-start gap-3"
                  >
                    <div className="w-10 h-10 shrink-0 rounded-[4px] bg-[#0B1322] border border-[#C99D4A]/55 flex items-center justify-center text-[#4AE8CA]">
                      {item.icon === 'lens' && <Sparkles className="w-5 h-5" />}
                      {item.icon === 'tape' && <Disc className="w-5 h-5" />}
                      {item.icon === 'flask' && <FlaskConical className="w-5 h-5" />}
                      {item.icon === 'seal' && <Award className="w-5 h-5" />}
                      {item.icon === 'key' && <KeyRound className="w-5 h-5" />}
                      {item.icon === 'note' && <FileText className="w-5 h-5" />}
                      {item.icon === 'compass' && <Compass className="w-5 h-5" />}
                      {item.icon === 'chip' && <Cpu className="w-5 h-5" />}
                      {item.icon === 'gem' && <Gem className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-[#FAF2E1]">{item.name}</h4>
                      <p className="text-xs text-[#A5B8D0] mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'guide' && (
          <div className="space-y-4">
            <div className="pb-2.5 border-b border-[#C99D4A]/25">
              <div className="text-[11px] font-mono font-semibold text-[#4AE8CA] uppercase tracking-wider">
                Hướng dẫn · Tầng {chapter.id}
              </div>
              <h4 className="font-display text-sm font-bold text-[#FAF2E1] mt-0.5">
                {floorGuide.floorTitle}
              </h4>
            </div>

            <div className="gilded-card p-3.5 space-y-2">
              <div className="text-[11px] font-mono font-semibold text-[#F4C661] uppercase tracking-wide">
                1. Các bước trong phòng 3D
              </div>
              <ol className="space-y-1.5 text-xs text-[#DCE6F5] leading-relaxed">
                {floorGuide.roomSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#1C2C46] border border-[#C99D4A]/50 text-[#F4C661] font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="gilded-card p-3.5 space-y-2.5">
              <div className="text-[11px] font-mono font-semibold text-[#4AE8CA] uppercase tracking-wide">
                2. Luật trò giải đố của tầng này
              </div>
              <h5 className="text-xs font-bold text-[#FCE7B3]">
                {floorGuide.puzzleGuide.title}
              </h5>

              <div className="gilded-callout px-3 py-2 text-xs text-[#F5ECD9] leading-relaxed">
                <span className="font-semibold text-[#F4C661]">Mục tiêu: </span>
                {floorGuide.puzzleGuide.goal}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#7BEAD6]">Cách thao tác:</div>
                <ul className="space-y-1 text-xs text-[#DCE6F5] leading-relaxed">
                  {floorGuide.puzzleGuide.controls.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-[#4AE8CA] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#F4C661]">Quy tắc chính:</div>
                <ul className="space-y-1 text-xs text-[#DCE6F5] leading-relaxed">
                  {floorGuide.puzzleGuide.rules.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-[#F4C661] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[#C99D4A]/20 flex items-start gap-2 text-xs text-[#C6D8EE] leading-relaxed">
                <Lightbulb className="w-3.5 h-3.5 text-[#F4C661] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#FCE7B3]">Mẹo nhỏ: </strong>
                  {floorGuide.puzzleGuide.tip}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#7D92AE] text-center">
              Mẹo: Khi đang mở bảng giải đố, bạn cũng có thể nhấn nút <strong className="text-[#FCE7B3]">Cách chơi</strong> ngay ở góc trên bảng.
            </p>
          </div>
        )}

        {tab === 'hints' && (
          <div className="space-y-4">
            <p className="text-xs text-[#A5B8D0] leading-relaxed">
              Nếu bạn gặp khó khăn ở <strong className="text-[#FAF2E1]">{chapter.title}</strong>, có thể mở từng nấc gợi ý từ nhẹ đến chi tiết.
            </p>

            <div className="space-y-2.5">
              {chapterHints.slice(0, revealedHintsForChapter).map((hint, idx) => (
                <div
                  key={idx}
                  className="gilded-callout p-3.5 space-y-1"
                >
                  <div className="text-[11px] font-mono font-semibold text-[#F4C661]">
                    Gợi ý {idx + 1} / {chapterHints.length}
                  </div>
                  <p className="text-xs text-[#F5ECD9] leading-relaxed">{hint}</p>
                </div>
              ))}
            </div>

            {revealedHintsForChapter < chapterHints.length ? (
              <button
                type="button"
                onClick={onRevealHint}
                className="w-full py-2.5 px-4 gilded-btn-primary text-xs font-bold cursor-pointer"
              >
                Mở gợi ý tiếp theo ({revealedHintsForChapter + 1}/{chapterHints.length})
              </button>
            ) : (
              <p className="text-xs text-[#7990AE] text-center">
                Bạn đã mở toàn bộ gợi ý cho tầng này.
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
