import React from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, RotateCcw, Heart, BookOpen, Quote } from 'lucide-react';
import { ENDINGS } from '../data/gameContent';

interface EndingViewProps {
  endingId: string;
  loop: number;
  attentionScore: number;
  knowledgeCount: number;
  unlockedEndings: string[];
  onReplay: () => void;
}

export const EndingView: React.FC<EndingViewProps> = ({
  endingId,
  loop,
  attentionScore,
  knowledgeCount,
  unlockedEndings,
  onReplay
}) => {
  const ending = ENDINGS[endingId] || ENDINGS['ending_infinite_loop'];

  React.useEffect(() => {
    if (endingId === 'ending_in_time' || endingId === 'ending_peaceful_release' || endingId === 'ending_wholeness') {
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.5 }
      });
    }
  }, [endingId]);

  return (
    <div className="w-full p-2 sm:p-6 text-[#141414] flex flex-col items-center justify-center">
      <div className="max-w-3xl w-full bg-white border-2 border-[#141414] p-6 sm:p-10 space-y-6 shadow-[6px_6px_0px_#141414]">
        {/* Ending Badge Header */}
        <div className="text-center space-y-2 border-b-2 border-[#141414] pb-4">
          <span className="hd-badge bg-[#141414] text-[#E4E3E0]">
            KẾT CỤC :: {ending.title}
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight uppercase font-sans text-[#141414]">
            {ending.subtitle}
          </h2>
          <p className="text-xs text-[#141414] font-mono opacity-70 uppercase">
            SẮC THÁI CẢM XÚC: {ending.emotionTone}
          </p>
        </div>

        {/* Ending Quote */}
        <div className="border border-[#141414] bg-[#E4E3E0] p-5 space-y-2 text-center">
          <Quote className="w-6 h-6 text-[#141414] mx-auto opacity-40" />
          <p className="font-serif text-sm sm:text-base text-[#141414] leading-relaxed italic font-medium">
            "{ending.quote}"
          </p>
        </div>

        {/* Narrative Description */}
        <div className="text-center font-serif text-sm sm:text-base text-[#141414] leading-relaxed border-l-2 border-[#141414] pl-4 py-1 text-left">
          <p>
            {ending.description}
          </p>
        </div>

        {/* Journey Statistics */}
        <div className="grid grid-cols-3 gap-2 border border-[#141414] bg-[#E4E3E0] p-3 text-center font-mono">
          <div className="space-y-0.5">
            <span className="text-[9px] text-[#141414] uppercase opacity-60">
              VÒNG LẶP CHƠI
            </span>
            <div className="text-base font-bold text-[#141414]">#{loop}</div>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-[#141414] uppercase opacity-60">
              MỨC CHÚ TÂM
            </span>
            <div className="text-base font-bold text-red-600">{attentionScore}%</div>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-[#141414] uppercase opacity-60">
              KÝ ỨC MỞ KHÓA
            </span>
            <div className="text-base font-bold text-[#141414]">{knowledgeCount}/8</div>
          </div>
        </div>

        {/* Unlocked Endings Archive Progress */}
        <div className="border border-[#141414] bg-white p-4 space-y-2 text-xs font-mono">
          <div className="flex items-center justify-between text-[#141414] font-bold border-b border-[#141414] pb-1.5">
            <div className="flex items-center space-x-1.5">
              <BookOpen className="w-4 h-4 text-red-600" />
              <span>BỘ SƯU TẬP KẾT CỤC:</span>
            </div>
            <span>{(unlockedEndings || []).length}/5</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {Object.values(ENDINGS).map((e) => {
              const isUnlocked = (unlockedEndings || []).includes(e.id);
              return (
                <div
                  key={e.id}
                  className={`p-2 border flex items-center space-x-2 ${
                    isUnlocked
                      ? 'bg-[#E4E3E0] border-[#141414] text-[#141414] font-bold'
                      : 'bg-white border-[#141414] text-[#141414] opacity-40'
                  }`}
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isUnlocked ? 'text-red-600' : 'text-[#141414]'}`} />
                  <span className="truncate text-[11px] uppercase">{isUnlocked ? e.title : '??? [CHƯA MỞ]'}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Replay Button */}
        <button
          onClick={onReplay}
          className="w-full py-3.5 px-6 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] hover:bg-white hover:text-[#141414] font-mono font-bold text-xs uppercase flex items-center justify-center space-x-2 transition duration-150 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>SỐNG LẠI MỘT NGÀY ẤY & TÌM KẾT CỤC MỚI</span>
        </button>
      </div>
    </div>
  );
};
