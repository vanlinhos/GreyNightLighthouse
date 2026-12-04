import React, { useEffect, useState } from 'react';
import { Radio } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ASSETS } from '../game/storyData';
import { DialogueLine } from '../game/types';

interface DialogueBoxProps {
  lines: DialogueLine[];
  onFinish: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({ lines, onFinish }) => {
  const [lineIdx, setLineIdx] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  const currentLine = lines[lineIdx];

  useEffect(() => {
    setLineIdx(0);
    setVisibleChars(0);
  }, [lines]);

  useEffect(() => {
    if (!currentLine) return;
    if (visibleChars >= currentLine.text.length) return;

    const timer = window.setTimeout(() => {
      const next = visibleChars + 2;
      setVisibleChars(Math.min(next, currentLine.text.length));
      if (visibleChars % 6 === 0) {
        soundEngine.playBlip(currentLine.speaker);
      }
    }, 18);

    return () => window.clearTimeout(timer);
  }, [currentLine, visibleChars]);

  const advance = () => {
    if (!currentLine) return;
    if (visibleChars < currentLine.text.length) {
      setVisibleChars(currentLine.text.length);
      return;
    }
    if (lineIdx + 1 < lines.length) {
      setLineIdx((i) => i + 1);
      setVisibleChars(0);
    } else {
      onFinish();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.code === 'Enter' ||
        e.code === 'Space' ||
        e.code === 'KeyE' ||
        e.key === 'Enter' ||
        e.key === ' '
      ) {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!currentLine) return null;

  const isTyping = visibleChars < currentLine.text.length;
  const shownText = currentLine.text.slice(0, visibleChars);

  return (
    <div
      onClick={advance}
      role="button"
      tabIndex={0}
      aria-label="Tiếp tục hội thoại"
      className="w-full gilded-panel p-4 sm:p-4.5 flex items-start gap-4 cursor-pointer hover:!border-[#F5CA68] transition-colors select-none"
    >
      {/* Crisp Gold-Framed Portrait */}
      {currentLine.speaker === 'minh' && (
        <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-[4px] bg-[#0B1220] border border-[#D4A44B]/70 overflow-hidden shadow-md">
          <img
            src={ASSETS.portraitMinh}
            alt="Chân dung Minh"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {currentLine.speaker === 'keeper' && (
        <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-[4px] bg-[#0B1220] border border-[#D4A44B]/70 overflow-hidden shadow-md">
          <img
            src={ASSETS.portraitKeeper}
            alt="Chân dung Ông Lâm"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.15]"
          />
        </div>
      )}

      {currentLine.speaker === 'radio' && (
        <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-[4px] bg-[#0D2129] border border-[#4AE8CA]/70 flex items-center justify-center text-[#4AE8CA]">
          <Radio className="w-7 h-7" />
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-display text-xs sm:text-sm font-bold text-[#F4C661] tracking-wide">
            {currentLine.speakerName}
          </span>
          <span className="font-mono text-xs text-[#8CA2BE] tabular-nums">
            {lineIdx + 1}/{lines.length}
          </span>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#EDF3FC] min-h-[2.5rem]">
          {shownText}
          {isTyping && <span className="inline-block w-2 h-3.5 bg-[#F4C661] ml-1 align-middle" />}
        </p>
        <div className="mt-2 pt-1.5 border-t border-[#C99D4A]/20 flex items-center justify-between gap-2 text-[11px] text-[#9CB0C9]">
          <span>Nhấn phím di chuyển để bỏ qua và đi ngay</span>
          <span className="text-[#F5CA68] font-semibold">
            {isTyping ? 'Space / Nhấp: Hiện nhanh' : lineIdx + 1 < lines.length ? 'Space / Nhấp: Tiếp tục' : 'Space / Nhấp: Đóng'}
          </span>
        </div>
      </div>
    </div>
  );
};
