import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';

// Dedicated HandLandmarker for the Data Collection Mode.
// Unlike the GestureRecognizer used in gameplay, this exposes raw 21-point
// landmarks + worldLandmarks + handedness, which is exactly what we record
// as training data for the craft-motion model.

let handLandmarker: HandLandmarker | null = null;

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

async function create(delegate: 'GPU' | 'CPU'): Promise<HandLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  return HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numHands: 1
  });
}

export async function initHandLandmarker(): Promise<HandLandmarker | null> {
  if (handLandmarker) return handLandmarker;
  try {
    handLandmarker = await create('GPU');
    return handLandmarker;
  } catch (err) {
    console.warn('HandLandmarker GPU init failed, retrying with CPU...', err);
    try {
      handLandmarker = await create('CPU');
      return handLandmarker;
    } catch (e) {
      console.error('Failed to initialize HandLandmarker:', e);
      return null;
    }
  }
}

export type { HandLandmarkerResult };
