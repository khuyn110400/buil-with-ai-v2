import React, { useState } from 'react';
import { Heart, Sparkles, MessageCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { AttentionBeat } from '../types';

interface AttentionModalProps {
  attentionBeat: AttentionBeat;
  loop: number;
  sceneId: string;
  attentionScore: number;
  knowledge: string[];
  onSelectChoice: (choiceIndex: number, reactionText: string) => void;
}

export const AttentionModal: React.FC<AttentionModalProps> = ({
  attentionBeat,
  loop,
  sceneId,
  attentionScore,
  knowledge,
  onSelectChoice
}) => {
  const [selectedChoiceIndex, setSelectedChoiceIndex] = useState<number | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [fatherReactionText, setFatherReactionText] = useState<string | null>(null);

  const handleChoiceClick = async (index: number) => {
    setSelectedChoiceIndex(index);
    const choice = attentionBeat.choices[index];
    setIsAiLoading(true);

    try {
      // Fetch dynamic NLP dialogue from Gemini server endpoint
      const response = await fetch('/api/father-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loop,
          sceneId,
          attentionLevel: Math.round(attentionScore / 10),
          knowledge,
          playerChoice: choice.label
        })
      });

      const data = await response.json();
      setFatherReactionText(data.dialogue || choice.fatherReaction);
    } catch (e) {
      console.warn('Fallback to static father reaction', e);
      setFatherReactionText(choice.fatherReaction);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleContinue = () => {
    if (selectedChoiceIndex !== null && fatherReactionText) {
      onSelectChoice(selectedChoiceIndex, fatherReactionText);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#141414]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white border-2 border-[#141414] shadow-[6px_6px_0px_#141414] overflow-hidden text-[#141414]">
        {/* Banner Header */}
        <div className="bg-[#141414] text-[#E4E3E0] px-5 py-3.5 flex items-center justify-between border-b-2 border-[#141414]">
          <div className="flex items-center space-x-2.5">
            <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse" />
            <div>
              <h2 className="font-mono font-bold text-xs uppercase tracking-wider">
                KHOẢNH KHẮC CHÚ TÂM :: MINDFUL_EVENT
              </h2>
              <p className="text-[10px] text-[#E4E3E0] opacity-80 font-mono">
                HÃY NHÌN BA LÚC NÀY — BẠN NHẬN RA ĐIỀU GÌ?
              </p>
            </div>
          </div>
          <span className="hd-badge bg-[#E4E3E0] text-[#141414]">
            DẤU HIỆU BA
          </span>
        </div>

        {/* Sign Description */}
        <div className="p-5 space-y-4">
          <div className="border border-[#141414] bg-[#E4E3E0] p-4 space-y-1.5">
            <div className="flex items-center space-x-2 text-red-600 font-mono font-bold text-xs uppercase">
              <AlertTriangle className="w-4 h-4" />
              <span>{attentionBeat.fatherSignTitle}</span>
            </div>
            <p className="text-xs text-[#141414] leading-relaxed font-serif italic">
              "{attentionBeat.fatherSignDescription}"
            </p>
          </div>

          {!fatherReactionText ? (
            /* Choices List */
            <div className="space-y-2.5">
              <span className="text-[10px] uppercase font-mono tracking-widest opacity-60">
                BẠN CHỌN LÀM GÌ ĐỂ THỂ HIỆN SỰ HIỆN DIỆN VỚI BA?
              </span>
              <div className="space-y-2">
                {attentionBeat.choices.map((choice, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleChoiceClick(idx)}
                    disabled={isAiLoading}
                    className="w-full text-left p-3 border border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0] text-xs font-mono font-bold transition duration-150 flex items-start space-x-2.5 group cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-red-600 mt-0.5 shrink-0 group-hover:text-[#E4E3E0]" />
                    <span className="flex-1 leading-tight">{choice.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Father Reaction Box */
            <div className="space-y-4">
              <div className="border border-[#141414] bg-[#E4E3E0] p-4 space-y-2">
                <div className="flex items-center space-x-2 text-[#141414] font-mono font-bold text-xs uppercase border-b border-[#141414] pb-1">
                  <MessageCircle className="w-4 h-4 text-red-600" />
                  <span>LỜI THÌ THẦM CỦA BA</span>
                </div>
                {isAiLoading ? (
                  <div className="py-2 text-center text-xs text-[#141414] italic font-mono uppercase">
                    ► Ba đang nhìn con với ánh mắt xúc động...
                  </div>
                ) : (
                  <p className="text-xs font-serif text-[#141414] leading-relaxed italic font-medium">
                    "{fatherReactionText}"
                  </p>
                )}
              </div>

              <button
                onClick={handleContinue}
                className="w-full py-3 px-4 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] hover:bg-white hover:text-[#141414] font-mono font-bold text-xs uppercase flex items-center justify-center space-x-2 transition cursor-pointer"
              >
                <span>GHI NHỚ KHOẢNH KHẮC • TIẾP TỤC</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
