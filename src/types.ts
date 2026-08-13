export type GestureType = 'Open_Palm' | 'Victory' | 'Pointing' | 'Closed_Fist' | 'None';

export interface AttentionBeat {
  id: string;
  triggerTimeMs: number; // Time into crafting when sign appears
  fatherSignTitle: string;
  fatherSignDescription: string;
  choices: {
    label: string;
    attentionGranted: number;
    knowledgeIdUnlocked?: string;
    fatherReaction: string;
  }[];
}

export interface CraftTrial {
  id: string;
  name: string;
  villageName: string;
  gestureRequired: GestureType;
  gestureNameVi: string;
  gestureDescription: string;
  holdRequiredMs: number;
  description: string;
  culturalLore: string;
  bgGradient: string;
  accentColor: string;
  attentionBeats: AttentionBeat[];
}

export interface KnowledgeItem {
  id: string;
  title: string;
  category: 'health_sign' | 'father_memory' | 'craft_lore';
  description: string;
  loopFirstDiscovered?: number;
}

export interface Scene {
  id: string;
  type: 'narrative' | 'craft' | 'loop_end';
  title: string;
  location: string;
  storyText: string;
  fatherDialogue: string;
  craftId?: string;
  illustrationUrl?: string;
  choices?: {
    text: string;
    nextSceneId?: string;
    action?: 'start_craft' | 'end_loop' | 'check_ending';
    knowledgeId?: string;
  }[];
}

export interface Ending {
  id: string;
  title: string;
  subtitle: string;
  emotionTone: string;
  description: string;
  quote: string;
  bgStyle: string;
}

export interface GameState {
  loop: number;
  currentSceneId: string;
  phase: 'intro' | 'narrative' | 'craft' | 'attention_pause' | 'loop_summary' | 'ending';
  knowledge: string[];
  attentionCaught: string[];
  attentionScore: number; // 0 to 100
  craftsCompleted: string[];
  unlockedEndings: string[];
  currentEndingId: string | null;
  activeAttentionBeat: AttentionBeat | null;
  activeCraftId: string | null;
  isCameraActive: boolean;
  isAudioMuted: boolean;
}
