import React from 'react';
import { X, BookOpen, Heart, Sparkles, AlertTriangle } from 'lucide-react';
import { KNOWLEDGE_ITEMS } from '../data/gameContent';

interface KnowledgeJournalModalProps {
  unlockedKnowledgeIds: string[];
  onClose: () => void;
}

export const KnowledgeJournalModal: React.FC<KnowledgeJournalModalProps> = ({
  unlockedKnowledgeIds,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#141414]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-3xl w-full max-h-[85vh] bg-white border-2 border-[#141414] shadow-[6px_6px_0px_#141414] flex flex-col text-[#141414]">
        {/* Modal Header */}
        <div className="bg-[#141414] text-[#E4E3E0] px-5 py-3.5 flex items-center justify-between border-b-2 border-[#141414]">
          <div className="flex items-center space-x-3">
            <BookOpen className="w-5 h-5 text-red-500" />
            <div>
              <h2 className="font-mono font-bold text-xs uppercase tracking-wider">
                NHẬT KÝ KÝ ỨC VỀ BA :: KNOWLEDGE_LOG
              </h2>
              <p className="text-[10px] text-[#E4E3E0] opacity-80 font-mono">
                NHỮNG MẢNH KIẾN THỨC & DẤU HIỆU TÍCH LUỸ XUYÊN VÒNG LẶP
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 border border-[#E4E3E0] text-[#E4E3E0] hover:bg-[#E4E3E0] hover:text-[#141414] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body / Node Grid */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
            {KNOWLEDGE_ITEMS.map((item, idx) => {
              const isUnlocked = (unlockedKnowledgeIds || []).includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 border transition duration-150 flex flex-col justify-between space-y-2 ${
                    isUnlocked
                      ? 'bg-white border-[#141414] shadow-[2px_2px_0px_#141414]'
                      : 'bg-[#E4E3E0] border-[#141414] opacity-50'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#141414] pb-1">
                    <span className="hd-badge bg-[#141414] text-[#E4E3E0]">
                      {item.category === 'health_sign'
                        ? 'SỨC KHỎE'
                        : item.category === 'father_memory'
                        ? 'KÝ ỨC BA'
                        : 'LÀNG NGHỀ'}
                    </span>
                    {isUnlocked ? (
                      <Sparkles className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    ) : (
                      <span className="text-[9px] uppercase opacity-70">[ẨN]</span>
                    )}
                  </div>

                  <h3 className="font-bold text-[#141414] uppercase text-xs">
                    {isUnlocked ? item.title : '??? [MẢNH KÝ ỨC CÒN ẨN]'}
                  </h3>

                  <p className="font-serif text-xs leading-relaxed text-[#141414]">
                    {isUnlocked
                      ? item.description
                      : 'Hãy chú ý hơn tới cử chỉ và biểu hiện của Ba ở các làng nghề trong vòng lặp sau.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-[#E4E3E0] px-5 py-3 border-t-2 border-[#141414] flex items-center justify-between text-xs text-[#141414] font-mono font-bold">
          <span>
            ĐÃ MỞ KHÓA: <span className="text-red-600">{unlockedKnowledgeIds.length}</span> / {KNOWLEDGE_ITEMS.length} MẢNH KÝ ỨC
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 border border-[#141414] bg-[#141414] text-[#E4E3E0] hover:bg-white hover:text-[#141414] uppercase text-xs font-bold transition cursor-pointer"
          >
            ĐÓNG LOG
          </button>
        </div>
      </div>
    </div>
  );
};
