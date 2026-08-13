import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, CheckCircle2, Hand, Info, Heart, ArrowRight } from 'lucide-react';
import { CraftTrial, GestureType } from '../types';
import { WebcamGestureTracker } from './WebcamGestureTracker';

interface CraftGameViewProps {
  craft: CraftTrial;
  onCraftComplete: (craftId: string) => void;
  onTriggerAttentionBeat: (beatId: string) => void;
  triggeredBeatIds: string[];
  isCameraActive: boolean;
  onToggleCamera: () => void;
}

export const CraftGameView: React.FC<CraftGameViewProps> = ({
  craft,
  onCraftComplete,
  onTriggerAttentionBeat,
  triggeredBeatIds,
  isCameraActive,
  onToggleCamera
}) => {
  const [currentGesture, setCurrentGesture] = useState<GestureType>('None');
  const [progressMs, setProgressMs] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const lastTickTimeRef = useRef<number>(Date.now());

  const isGestureMatching = currentGesture === craft.gestureRequired;

  // Crafting progress holding loop (`runCraftTick`)
  useEffect(() => {
    let animId: number;

    const tick = () => {
      const now = Date.now();
      const delta = now - lastTickTimeRef.current;
      lastTickTimeRef.current = now;

      if (!isCompleted) {
        if (isGestureMatching) {
          setProgressMs((prev) => {
            const next = prev + delta;

            // Check if an Attention Beat should trigger
            for (const beat of craft.attentionBeats) {
              if (!(triggeredBeatIds || []).includes(beat.id) && next >= beat.triggerTimeMs) {
                onTriggerAttentionBeat(beat.id);
                break;
              }
            }

            if (next >= craft.holdRequiredMs) {
              setIsCompleted(true);
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 }
              });
              return craft.holdRequiredMs;
            }
            return next;
          });
        }
      }

      animId = requestAnimationFrame(tick);
    };

    lastTickTimeRef.current = Date.now();
    animId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animId);
  }, [isGestureMatching, isCompleted, craft, triggeredBeatIds, onTriggerAttentionBeat]);

  const percentage = Math.min(100, Math.round((progressMs / craft.holdRequiredMs) * 100));

  return (
    <div className="w-full p-2 sm:p-4 text-[#141414] flex flex-col items-center justify-between">
      <div className="max-w-5xl w-full mx-auto space-y-4">
        {/* Village & Craft Title Header */}
        <div className="border-2 border-[#141414] bg-white p-4 text-center space-y-1 shadow-[4px_4px_0px_#141414]">
          <div className="flex justify-between items-center border-b border-[#141414] pb-2 mb-2">
            <span className="text-[10px] uppercase font-mono tracking-widest opacity-60">LÀNG NGHỀ TRUYỀN THỐNG HUẾ</span>
            <span className="hd-badge bg-[#141414] text-[#E4E3E0]">{craft.villageName}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight uppercase font-sans text-[#141414]">
            {craft.name}
          </h2>
          <p className="text-xs text-[#141414] font-serif italic max-w-2xl mx-auto">
            {craft.description}
          </p>
        </div>

        {/* Main Crafting Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Column: Crafting Workspace & Progress Gauge */}
          <div className="lg:col-span-7 border-2 border-[#141414] bg-white p-5 shadow-[4px_4px_0px_#141414] flex flex-col items-center space-y-5">
            {/* Gesture Instruction Box */}
            <div className="w-full border border-[#141414] bg-[#E4E3E0] p-3 flex items-center space-x-3">
              <div className="w-10 h-10 bg-[#141414] text-[#E4E3E0] border border-[#141414] flex items-center justify-center text-xl shrink-0 font-mono font-bold">
                {craft.gestureRequired === 'Open_Palm' && '✋'}
                {craft.gestureRequired === 'Victory' && '✌️'}
                {craft.gestureRequired === 'Pointing' && '☝️'}
                {craft.gestureRequired === 'Closed_Fist' && '✊'}
              </div>
              <div className="space-y-0.5">
                <div className="font-mono font-bold text-[#141414] text-xs uppercase">
                  CỬ CHỈ YÊU CẦU: {craft.gestureNameVi}
                </div>
                <p className="text-xs text-[#141414] opacity-80">{craft.gestureDescription}</p>
              </div>
            </div>

            {/* High Density Progress Gauge Box */}
            <div className="w-full border border-[#141414] bg-[#E4E3E0] p-4 flex flex-col items-center justify-center space-y-3">
              <div className="flex justify-between w-full font-mono text-xs border-b border-[#141414] pb-1">
                <span className="font-bold uppercase opacity-70">TIẾN TRÌNH THỦ CÔNG</span>
                <span className="font-bold">{percentage}%</span>
              </div>

              {/* Progress Bar Container */}
              <div className="w-full h-8 bg-white border-2 border-[#141414] p-1 relative overflow-hidden">
                <div
                  className="h-full bg-[#141414] transition-all duration-150 ease-out"
                  style={{ width: `${percentage}%` }}
                />
              </div>

              <div className="font-mono text-xs text-center font-bold">
                {isCompleted ? (
                  <span className="text-green-700 uppercase font-extrabold flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> HOÀN THÀNH TÁC PHẨM!
                  </span>
                ) : isGestureMatching ? (
                  <span className="text-orange-600 animate-pulse">► ĐANG GIỮ CỬ CHỈ ĐÚNG...</span>
                ) : (
                  <span className="opacity-60">► HÃY THỰC HIỆN VÀ GIỮ CỬ CHỈ TAY</span>
                )}
              </div>
            </div>

            {/* Cultural Lore Card */}
            <div className="w-full border border-[#141414] bg-white p-3 flex items-start space-x-2.5 text-xs text-[#141414] font-serif italic">
              <Info className="w-4 h-4 text-[#141414] shrink-0 mt-0.5" />
              <span>"{craft.culturalLore}"</span>
            </div>

            {/* Complete Step Button */}
            {isCompleted && (
              <button
                onClick={() => onCraftComplete(craft.id)}
                className="w-full py-3 px-4 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] hover:bg-white hover:text-[#141414] font-mono font-bold text-xs uppercase flex items-center justify-center space-x-2 transition duration-150 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>HOÀN THÀNH LÀNG NGHỀ • TIẾP TỤC HÀNH TRÌNH</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right Column: AI Gesture Camera & Observation Window */}
          <div className="lg:col-span-5 space-y-4">
            <WebcamGestureTracker
              targetGesture={craft.gestureRequired}
              onGestureDetected={(g) => setCurrentGesture(g)}
              isActive={isCameraActive}
              onToggleCamera={onToggleCamera}
            />

            {/* Father Observation Reminder Box */}
            <div className="border-2 border-[#141414] bg-white p-4 space-y-2 shadow-[4px_4px_0px_#141414]">
              <div className="flex items-center space-x-2 text-red-600 font-mono font-bold text-xs uppercase tracking-wider border-b border-[#141414] pb-1">
                <Heart className="w-3.5 h-3.5 fill-red-600" />
                <span>GIÁM SÁT DẤU HIỆU BA</span>
              </div>
              <p className="text-xs text-[#141414] font-serif italic leading-relaxed">
                Trong lúc làm nghề, hãy luôn chú ý từng cử chỉ nhỏ của Ba. Bàn tay Ba run hay nhịp thở dốc đều là thông điệp quan trọng!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
