import React from 'react';
import { RotateCcw, Heart, BookOpen, Sparkles } from 'lucide-react';
import { KNOWLEDGE_ITEMS } from '../data/gameContent';

interface LoopSummaryViewProps {
  loop: number;
  attentionScore: number;
  unlockedKnowledgeIds: string[];
  onStartNextLoop: () => void;
}

export const LoopSummaryView: React.FC<LoopSummaryViewProps> = ({
  loop,
  attentionScore,
  unlockedKnowledgeIds,
  onStartNextLoop
}) => {
  const unlockedKnowledge = KNOWLEDGE_ITEMS.filter((k) => (unlockedKnowledgeIds || []).includes(k.id));

  return (
    <div className="w-full p-2 sm:p-6 text-[#141414] flex flex-col items-center justify-center">
      <div className="max-w-2xl w-full bg-white border-2 border-[#141414] p-6 sm:p-8 space-y-6 text-center shadow-[6px_6px_0px_#141414]">
        <div className="w-14 h-14 bg-[#141414] text-[#E4E3E0] border-2 border-[#141414] flex items-center justify-center mx-auto">
          <RotateCcw className="w-7 h-7 text-red-500 animate-spin duration-3000" />
        </div>

        <div className="space-y-1">
          <span className="hd-badge bg-[#141414] text-[#E4E3E0]">
            VÒNG LẶP THỜI GIAN :: LOOP_{loop}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight uppercase font-sans text-[#141414] pt-2">
            NGÀY CŨ KHÉP LẠI...
          </h2>
          <p className="text-xs text-[#141414] font-serif italic max-w-md mx-auto">
            Thời gian trôi qua, nhưng sự chú tâm và ký ức con dành cho Ba sẽ vĩnh viễn không phai mờ.
          </p>
        </div>

        {/* Loop Stats Box */}
        <div className="grid grid-cols-2 gap-3 border border-[#141414] bg-[#E4E3E0] p-4 font-mono">
          <div className="flex flex-col items-center space-y-1">
            <Heart className="w-4 h-4 text-red-600 fill-red-600" />
            <span className="text-[10px] text-[#141414] uppercase tracking-wider opacity-70">
              MỨC CHÚ TÂM
            </span>
            <span className="text-xl font-bold text-[#141414]">{attentionScore}%</span>
          </div>

          <div className="flex flex-col items-center space-y-1">
            <BookOpen className="w-4 h-4 text-[#141414]" />
            <span className="text-[10px] text-[#141414] uppercase tracking-wider opacity-70">
              KÝ ỨC ĐÃ NHỚ
            </span>
            <span className="text-xl font-bold text-[#141414]">
              {unlockedKnowledgeIds.length} MẢNH
            </span>
          </div>
        </div>

        {/* Unlocked Knowledge List */}
        {unlockedKnowledge.length > 0 && (
          <div className="space-y-2 text-left border border-[#141414] bg-white p-4 font-mono text-xs">
            <h3 className="font-bold text-[#141414] uppercase tracking-wider flex items-center gap-1.5 border-b border-[#141414] pb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-red-600" />
              <span>KÝ ỨC MANG THEO VÒNG LẶP SANG:</span>
            </h3>
            <ul className="space-y-1.5 text-[#141414] pt-1">
              {unlockedKnowledge.map((item) => (
                <li key={item.id} className="flex items-start space-x-2">
                  <span className="text-red-600 font-bold">►</span>
                  <span className="font-sans">
                    <strong className="font-mono text-[#141414] uppercase">{item.title}:</strong> {item.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Wake Up Next Loop Button */}
        <button
          onClick={onStartNextLoop}
          className="w-full py-3.5 px-6 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] hover:bg-white hover:text-[#141414] font-mono font-bold text-xs uppercase flex items-center justify-center space-x-2 transition duration-150 cursor-pointer"
        >
          <span>TỈNH DẬY Ở BUỔI SÁNG HÔM ĐÓ (VÒNG LẶP #{loop + 1})</span>
        </button>
      </div>
    </div>
  );
};
