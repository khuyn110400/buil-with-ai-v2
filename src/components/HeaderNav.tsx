import React from 'react';
import { Camera, Volume2, VolumeX, BookOpen, RotateCcw, Heart } from 'lucide-react';
import { GameState } from '../types';

interface HeaderNavProps {
  gameState: GameState;
  onOpenKnowledgeModal: () => void;
  onToggleCamera: () => void;
  onToggleAudio: () => void;
  onResetGame: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  gameState,
  onOpenKnowledgeModal,
  onToggleCamera,
  onToggleAudio,
  onResetGame
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#E4E3E0] border-b-2 border-[#141414] pb-3 mb-4 pt-1 flex flex-wrap items-center justify-between gap-3">
      {/* Brand & Loop Counter */}
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 bg-[#141414] text-[#E4E3E0] font-serif italic text-base font-bold flex items-center justify-center border border-[#141414]">
          Huế
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-mono tracking-widest opacity-60">HỆ THỐNG KÝ ỨC</span>
            <span className="hd-badge bg-[#141414] text-[#E4E3E0]">
              LOOP_v{gameState.loop}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tighter uppercase font-sans leading-none mt-0.5">
            NGÀY ẤY <span className="font-serif italic font-normal text-sm lowercase font-mono">:: cứu bằng sự hiện diện</span>
          </h1>
        </div>
      </div>

      {/* Attention Score & Action Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Heart / Attention Gauge in High Density Style */}
        <div className="flex items-center space-x-2 border border-[#141414] bg-white px-3 py-1 font-mono text-xs">
          <Heart className="w-3.5 h-3.5 text-red-600 fill-red-600 animate-pulse" />
          <span className="text-[10px] uppercase opacity-70 font-serif italic">Chú Tâm:</span>
          <div className="w-16 sm:w-24 h-2.5 bg-[#E4E3E0] border border-[#141414] p-0.5">
            <div
              className="h-full bg-[#141414] transition-all duration-300"
              style={{ width: `${Math.min(100, gameState.attentionScore)}%` }}
            />
          </div>
          <span className="font-bold">{gameState.attentionScore}%</span>
        </div>

        {/* Knowledge Log Button */}
        <button
          onClick={onOpenKnowledgeModal}
          className="relative flex items-center space-x-1.5 px-3 py-1.5 border border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0] text-xs font-mono font-bold transition duration-150"
          title="Nhật ký ký ức & Dấu hiệu"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden md:inline uppercase text-[11px]">Ký Ức ({gameState.knowledge.length})</span>
          {gameState.knowledge.length > 0 && (
            <span className="md:hidden w-4 h-4 rounded-none bg-red-600 text-white font-mono text-[9px] flex items-center justify-center font-bold">
              {gameState.knowledge.length}
            </span>
          )}
        </button>

        {/* Camera Toggle */}
        <button
          onClick={onToggleCamera}
          className={`p-1.5 border border-[#141414] text-xs font-mono flex items-center justify-center transition duration-150 ${
            gameState.isCameraActive
              ? 'bg-[#141414] text-[#E4E3E0]'
              : 'bg-white text-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0]'
          }`}
          title={gameState.isCameraActive ? 'Tắt Webcam' : 'Bật Webcam'}
        >
          <Camera className="w-3.5 h-3.5" />
        </button>

        {/* Audio Toggle */}
        <button
          onClick={onToggleAudio}
          className="p-1.5 border border-[#141414] bg-white hover:bg-[#141414] hover:text-[#E4E3E0] text-[#141414] transition duration-150"
          title={gameState.isAudioMuted ? 'Mở âm thanh Nhã nhạc Huế' : 'Tắt âm thanh'}
        >
          {gameState.isAudioMuted ? <VolumeX className="w-3.5 h-3.5 opacity-50" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        {/* Reset Button */}
        <button
          onClick={onResetGame}
          className="p-1.5 border border-[#141414] bg-white hover:bg-red-600 hover:text-white text-[#141414] transition duration-150"
          title="Bắt đầu lại Vòng lặp mới"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
