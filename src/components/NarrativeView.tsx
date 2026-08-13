import React from 'react';
import { Compass, MessageCircle, ArrowRight, Sparkles, MapPin } from 'lucide-react';
import { Scene } from '../types';

interface NarrativeViewProps {
  scene: Scene;
  loop: number;
  knowledgeCount: number;
  onChoiceSelect: (choice: Scene['choices'][number]) => void;
}

export const NarrativeView: React.FC<NarrativeViewProps> = ({
  scene,
  loop,
  knowledgeCount,
  onChoiceSelect
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-2 sm:p-6 text-[#141414]">
      <div className="max-w-3xl w-full border-2 border-[#141414] bg-white bg-opacity-80 p-6 sm:p-8 space-y-6 shadow-[4px_4px_0px_#141414]">
        {/* Scene Meta Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#141414] pb-3">
          <div className="flex items-center space-x-2 text-[#141414] font-mono text-xs">
            <MapPin className="w-4 h-4 text-red-600" />
            <span className="font-bold uppercase tracking-wider">{scene.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hd-badge bg-[#141414] text-[#E4E3E0]">
              LOOP_{loop}
            </span>
            <span className="hd-badge bg-white text-[#141414]">
              KÝ ỨC: {knowledgeCount}
            </span>
          </div>
        </div>

        {/* Scene Title */}
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-mono tracking-widest opacity-60">PHÂN CẢNH DẪN CHUYỆN</span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight uppercase font-sans text-[#141414]">
            {scene.title}
          </h2>
        </div>

        {/* Story Narrative Text */}
        <div className="border-l-2 border-[#141414] pl-4 py-1">
          <p className="font-serif text-sm sm:text-base text-[#141414] leading-relaxed italic">
            "{scene.storyText}"
          </p>
        </div>

        {/* Father Speech Bubble / Terminal Log style */}
        <div className="border border-[#141414] bg-[#E4E3E0] p-4 space-y-2">
          <div className="flex items-center space-x-2 text-[#141414] font-mono font-bold text-xs uppercase tracking-wider border-b border-[#141414] pb-1">
            <MessageCircle className="w-3.5 h-3.5 text-red-600" />
            <span>THOẠI_BA_NÓI :: DIRECT_LOG</span>
          </div>
          <p className="font-serif text-sm sm:text-base text-[#141414] leading-relaxed italic font-medium">
            "{scene.fatherDialogue}"
          </p>
        </div>

        {/* Action Choices */}
        <div className="space-y-2 pt-2">
          <span className="text-[10px] uppercase font-mono tracking-widest opacity-60">LỰA CHỌN TÁC ĐỘNG</span>
          {scene.choices?.map((choice, index) => (
            <button
              key={index}
              onClick={() => onChoiceSelect(choice)}
              className="w-full p-3.5 border border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0] font-mono text-xs sm:text-sm font-bold flex items-center justify-between group transition-all duration-150 text-left cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <span className="hd-badge bg-[#141414] text-[#E4E3E0] group-hover:bg-white group-hover:text-[#141414]">
                  0{index + 1}
                </span>
                <span>{choice.text}</span>
              </div>
              <ArrowRight className="w-4 h-4 text-red-600 group-hover:text-[#E4E3E0] group-hover:translate-x-1 transition" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
