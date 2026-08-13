import React, { useState, useEffect } from 'react';
import { GameState, AttentionBeat } from './types';
import { SCENES, CRAFT_TRIALS, ENDINGS } from './data/gameContent';
import { HeaderNav } from './components/HeaderNav';
import { NarrativeView } from './components/NarrativeView';
import { CraftGameView } from './components/CraftGameView';
import { AttentionModal } from './components/AttentionModal';
import { LoopSummaryView } from './components/LoopSummaryView';
import { EndingView } from './components/EndingView';
import { KnowledgeJournalModal } from './components/KnowledgeJournalModal';

const LOCAL_STORAGE_KEY = 'ngay_ay_game_state_v1';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          loop: parsed.loop || 1,
          currentSceneId: 'prologue',
          phase: 'narrative',
          knowledge: Array.isArray(parsed.knowledge) ? parsed.knowledge : [],
          attentionCaught: Array.isArray(parsed.attentionCaught) ? parsed.attentionCaught : [],
          attentionScore: typeof parsed.attentionScore === 'number' ? parsed.attentionScore : 0,
          craftsCompleted: Array.isArray(parsed.craftsCompleted) ? parsed.craftsCompleted : [],
          unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
          currentEndingId: null,
          activeAttentionBeat: null,
          activeCraftId: null,
          isCameraActive: typeof parsed.isCameraActive === 'boolean' ? parsed.isCameraActive : true,
          isAudioMuted: typeof parsed.isAudioMuted === 'boolean' ? parsed.isAudioMuted : false
        };
      }
    } catch (e) {
      console.warn('Failed to parse saved game state', e);
    }
    return {
      loop: 1,
      currentSceneId: 'prologue',
      phase: 'narrative',
      knowledge: [],
      attentionCaught: [],
      attentionScore: 0,
      craftsCompleted: [],
      unlockedEndings: [],
      currentEndingId: null,
      activeAttentionBeat: null,
      activeCraftId: null,
      isCameraActive: true,
      isAudioMuted: false
    };
  });

  const [isKnowledgeModalOpen, setIsKnowledgeModalOpen] = useState<boolean>(false);

  // Save meta-progression to localStorage
  useEffect(() => {
    try {
      const dataToSave = {
        loop: gameState.loop,
        knowledge: gameState.knowledge,
        unlockedEndings: gameState.unlockedEndings,
        isAudioMuted: gameState.isAudioMuted
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(dataToSave));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [gameState.loop, gameState.knowledge, gameState.unlockedEndings, gameState.isAudioMuted]);

  // Audio BGM loop simulation
  useEffect(() => {
    const audio = new Audio(
      'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=meditation-zen-relaxing-114882.mp3'
    );
    audio.loop = true;
    audio.volume = 0.25;

    if (!gameState.isAudioMuted) {
      audio.play().catch(() => {
        // Browser autoplay policy catch
      });
    } else {
      audio.pause();
    }

    return () => {
      audio.pause();
    };
  }, [gameState.isAudioMuted]);

  // Handle Narrative Choice selection
  const handleNarrativeChoiceSelect = (choice: any) => {
    if (choice.action === 'check_ending') {
      determineEnding();
      return;
    }

    if (choice.nextSceneId) {
      const nextScene = SCENES[choice.nextSceneId];
      if (!nextScene) return;

      if (nextScene.type === 'craft' && nextScene.craftId) {
        setGameState((prev) => ({
          ...prev,
          currentSceneId: nextScene.id,
          activeCraftId: nextScene.craftId!,
          phase: 'craft'
        }));
      } else {
        setGameState((prev) => ({
          ...prev,
          currentSceneId: nextScene.id,
          phase: 'narrative'
        }));
      }
    }
  };

  // Trigger Attention Beat pause during crafting
  const handleTriggerAttentionBeat = (beatId: string) => {
    const currentCraft = gameState.activeCraftId ? CRAFT_TRIALS[gameState.activeCraftId] : null;
    if (!currentCraft) return;

    const beat = currentCraft.attentionBeats.find((b) => b.id === beatId);
    if (beat) {
      setGameState((prev) => ({
        ...prev,
        phase: 'attention_pause',
        activeAttentionBeat: beat
      }));
    }
  };

  // Select choice in Attention Modal
  const handleSelectAttentionChoice = (choiceIndex: number, _reactionText: string) => {
    const beat = gameState.activeAttentionBeat;
    if (!beat) return;

    const choice = beat.choices[choiceIndex];

    setGameState((prev) => {
      const newKnowledge = [...(prev.knowledge || [])];
      if (choice.knowledgeIdUnlocked && !newKnowledge.includes(choice.knowledgeIdUnlocked)) {
        newKnowledge.push(choice.knowledgeIdUnlocked);
      }

      const newAttentionScore = Math.min(100, prev.attentionScore + choice.attentionGranted);

      return {
        ...prev,
        attentionScore: newAttentionScore,
        attentionCaught: [...(prev.attentionCaught || []), beat.id],
        knowledge: newKnowledge,
        phase: 'craft',
        activeAttentionBeat: null
      };
    });
  };

  // Craft completed
  const handleCraftComplete = (craftId: string) => {
    setGameState((prev) => {
      const currentCrafts = prev.craftsCompleted || [];
      const updatedCrafts = currentCrafts.includes(craftId)
        ? currentCrafts
        : [...currentCrafts, craftId];

      const currentScene = SCENES[prev.currentSceneId];
      const defaultChoice = currentScene?.choices?.[0];

      if (defaultChoice && defaultChoice.nextSceneId) {
        const nextScene = SCENES[defaultChoice.nextSceneId];
        return {
          ...prev,
          craftsCompleted: updatedCrafts,
          currentSceneId: nextScene.id,
          phase: nextScene.type === 'craft' ? 'craft' : 'narrative',
          activeCraftId: nextScene.craftId || null
        };
      }

      return {
        ...prev,
        craftsCompleted: updatedCrafts,
        phase: 'narrative'
      };
    });
  };

  // Calculate & determine ending
  const determineEnding = () => {
    const score = gameState.attentionScore;
    const crafts = gameState.craftsCompleted || [];
    const craftsCount = crafts.length;

    let targetEndingId = 'ending_infinite_loop';

    if (score >= 70 && craftsCount >= 3) {
      targetEndingId = 'ending_wholeness';
    } else if (score >= 50 && crafts.includes('thanh_tien')) {
      targetEndingId = 'ending_peaceful_release';
    } else if (score >= 40) {
      targetEndingId = 'ending_in_time';
    } else if (score >= 15) {
      targetEndingId = 'ending_delayed';
    } else {
      targetEndingId = 'ending_infinite_loop';
    }

    setGameState((prev) => {
      const endings = prev.unlockedEndings || [];
      return {
        ...prev,
        currentEndingId: targetEndingId,
        unlockedEndings: endings.includes(targetEndingId)
          ? endings
          : [...endings, targetEndingId],
        phase: 'ending'
      };
    });
  };

  // Start next loop
  const handleStartNextLoop = () => {
    setGameState((prev) => ({
      ...prev,
      loop: prev.loop + 1,
      currentSceneId: 'prologue',
      phase: 'narrative',
      attentionScore: 0,
      attentionCaught: [],
      craftsCompleted: [],
      activeAttentionBeat: null,
      activeCraftId: null,
      currentEndingId: null
    }));
  };

  // Reset entire game
  const handleResetGame = () => {
    if (window.confirm('Bạn có chắc muốn làm mới lại từ Vòng lặp 1? (Tiến trình ký ức vẫn sẽ được lưu)')) {
      setGameState((prev) => ({
        ...prev,
        loop: 1,
        currentSceneId: 'prologue',
        phase: 'narrative',
        attentionScore: 0,
        attentionCaught: [],
        craftsCompleted: [],
        activeAttentionBeat: null,
        activeCraftId: null,
        currentEndingId: null
      }));
    }
  };

  const currentScene = SCENES[gameState.currentSceneId] || SCENES['prologue'];
  const currentCraft = gameState.activeCraftId ? CRAFT_TRIALS[gameState.activeCraftId] : null;

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0] antialiased flex flex-col p-2 sm:p-4 border-[6px] sm:border-[10px] border-[#141414] box-border">
      {/* Top Header Controls */}
      <HeaderNav
        gameState={gameState}
        onOpenKnowledgeModal={() => setIsKnowledgeModalOpen(true)}
        onToggleCamera={() =>
          setGameState((prev) => ({ ...prev, isCameraActive: !prev.isCameraActive }))
        }
        onToggleAudio={() =>
          setGameState((prev) => ({ ...prev, isAudioMuted: !prev.isAudioMuted }))
        }
        onResetGame={handleResetGame}
      />

      {/* Main Game Screen Routing */}
      <main className="w-full">
        {gameState.phase === 'narrative' && (
          <NarrativeView
            scene={currentScene}
            loop={gameState.loop}
            knowledgeCount={(gameState.knowledge || []).length}
            onChoiceSelect={handleNarrativeChoiceSelect}
          />
        )}

        {gameState.phase === 'craft' && currentCraft && (
          <CraftGameView
            craft={currentCraft}
            onCraftComplete={handleCraftComplete}
            onTriggerAttentionBeat={handleTriggerAttentionBeat}
            triggeredBeatIds={gameState.attentionCaught || []}
            isCameraActive={gameState.isCameraActive}
            onToggleCamera={() =>
              setGameState((prev) => ({ ...prev, isCameraActive: !prev.isCameraActive }))
            }
          />
        )}

        {gameState.phase === 'attention_pause' && gameState.activeAttentionBeat && (
          <AttentionModal
            attentionBeat={gameState.activeAttentionBeat}
            loop={gameState.loop}
            sceneId={gameState.currentSceneId}
            attentionScore={gameState.attentionScore}
            knowledge={gameState.knowledge || []}
            onSelectChoice={handleSelectAttentionChoice}
          />
        )}

        {gameState.phase === 'loop_summary' && (
          <LoopSummaryView
            loop={gameState.loop}
            attentionScore={gameState.attentionScore}
            unlockedKnowledgeIds={gameState.knowledge || []}
            onStartNextLoop={handleStartNextLoop}
          />
        )}

        {gameState.phase === 'ending' && gameState.currentEndingId && (
          <EndingView
            endingId={gameState.currentEndingId}
            loop={gameState.loop}
            attentionScore={gameState.attentionScore}
            knowledgeCount={(gameState.knowledge || []).length}
            unlockedEndings={gameState.unlockedEndings || []}
            onReplay={handleStartNextLoop}
          />
        )}
      </main>

      {/* Meta-Progression Knowledge Journal Modal */}
      {isKnowledgeModalOpen && (
        <KnowledgeJournalModal
          unlockedKnowledgeIds={gameState.knowledge || []}
          onClose={() => setIsKnowledgeModalOpen(false)}
        />
      )}
    </div>
  );
}
