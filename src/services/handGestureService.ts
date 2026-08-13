import { FilesetResolver, GestureRecognizer, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { GestureType } from '../types';

let gestureRecognizer: GestureRecognizer | null = null;

export async function initGestureRecognizer(): Promise<GestureRecognizer | null> {
  if (gestureRecognizer) return gestureRecognizer;

  try {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );
    
    gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 1
    });

    return gestureRecognizer;
  } catch (err) {
    console.warn('MediaPipe GPU initialization failed, retrying with CPU delegate...', err);
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
          delegate: 'CPU'
        },
        runningMode: 'VIDEO',
        numHands: 1
      });
      return gestureRecognizer;
    } catch (e) {
      console.error('Failed to initialize MediaPipe GestureRecognizer:', e);
      return null;
    }
  }
}

export function mapMediaPipeGestureToApp(mpCategoryName: string, landmarks?: NormalizedLandmark[]): GestureType {
  const name = mpCategoryName.toLowerCase();
  
  if (name.includes('open_palm')) return 'Open_Palm';
  if (name.includes('victory')) return 'Victory';
  if (name.includes('pointing_up') || name.includes('pointing')) return 'Pointing';
  if (name.includes('closed_fist')) return 'Closed_Fist';

  // Heuristic backup calculation from 21 landmarks if category is Unrecognized
  if (landmarks && landmarks.length >= 21) {
    const isIndexExtended = landmarks[8].y < landmarks[6].y;
    const isMiddleExtended = landmarks[12].y < landmarks[10].y;
    const isRingExtended = landmarks[16].y < landmarks[14].y;
    const isPinkyExtended = landmarks[20].y < landmarks[18].y;

    if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended) {
      return 'Open_Palm';
    }
    if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      return 'Victory';
    }
    if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      return 'Pointing';
    }
    if (!isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      return 'Closed_Fist';
    }
  }

  return 'None';
}

export function drawHandLandmarks(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  width: number,
  height: number,
  accentColor: string = '#f59e0b',
  clear: boolean = true
) {
  if (clear) ctx.clearRect(0, 0, width, height);

  if (!landmarks || landmarks.length < 21) return;

  // MediaPipe hand connections (21 nodes)
  const CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
    [0, 5], [5, 6], [6, 7], [7, 8],       // Index
    [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
    [9, 13], [13, 14], [14, 15], [15, 16],// Ring
    [13, 17], [17, 18], [18, 19], [19, 20],// Pinky
    [0, 17]                               // Palm base
  ];

  // Draw bone connection lines with glowing Vietnamese gold theme
  ctx.lineWidth = 3;
  ctx.strokeStyle = accentColor;
  ctx.shadowColor = accentColor;
  ctx.shadowBlur = 8;

  for (const [start, end] of CONNECTIONS) {
    const p1 = landmarks[start];
    const p2 = landmarks[end];
    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();
  }

  // Draw 21 landmark joint nodes
  for (let i = 0; i < landmarks.length; i++) {
    const pt = landmarks[i];
    const x = pt.x * width;
    const y = pt.y * height;

    ctx.beginPath();
    ctx.arc(x, y, i === 8 || i === 12 || i === 4 ? 6 : 4, 0, 2 * Math.PI);
    ctx.fillStyle = i === 0 ? '#ffffff' : '#fbbf24';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#78350f';
    ctx.stroke();
  }
}
