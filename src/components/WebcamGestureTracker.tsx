import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';
import { GestureType } from '../types';
import {
  initGestureRecognizer,
  drawHandLandmarks,
  mapMediaPipeGestureToApp
} from '../services/handGestureService';

interface WebcamGestureTrackerProps {
  targetGesture: GestureType;
  onGestureDetected: (gesture: GestureType) => void;
  isActive: boolean;
  onToggleCamera: () => void;
}

export const WebcamGestureTracker: React.FC<WebcamGestureTrackerProps> = ({
  targetGesture,
  onGestureDetected,
  isActive,
  onToggleCamera
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [detectedGesture, setDetectedGesture] = useState<GestureType>('None');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isModelLoading, setIsModelLoading] = useState<boolean>(true);
  const animFrameIdRef = useRef<number | null>(null);

  // Initialize MediaPipe and Camera
  useEffect(() => {
    let recognizer: any = null;
    let stream: MediaStream | null = null;
    let isMounted = true;

    async function setupTracker() {
      if (!isActive) return;

      setIsModelLoading(true);
      setCameraError(null);

      try {
        recognizer = await initGestureRecognizer();
        if (!isMounted) return;

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Trình duyệt không hỗ trợ truy cập Webcam');
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setIsModelLoading(false);

        // Continuous recognition loop
        const processFrame = () => {
          if (!isMounted || !videoRef.current || !canvasRef.current || !recognizer) return;

          if (videoRef.current.readyState >= 2) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');

            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;

            const results = recognizer.recognizeForVideo(video, Date.now());

            let currentGesture: GestureType = 'None';

            if (results.gestures && results.gestures.length > 0) {
              const topCat = results.gestures[0][0];
              const landmarks = results.landmarks ? results.landmarks[0] : undefined;
              currentGesture = mapMediaPipeGestureToApp(topCat.categoryName, landmarks);
            } else if (results.landmarks && results.landmarks.length > 0) {
              currentGesture = mapMediaPipeGestureToApp('', results.landmarks[0]);
            }

            setDetectedGesture(currentGesture);
            onGestureDetected(currentGesture);

            if (ctx && results.landmarks && results.landmarks[0]) {
              drawHandLandmarks(
                ctx,
                results.landmarks[0],
                canvas.width,
                canvas.height,
                currentGesture === targetGesture ? '#10b981' : '#f59e0b'
              );
            } else if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
          }

          animFrameIdRef.current = requestAnimationFrame(processFrame);
        };

        processFrame();
      } catch (err: any) {
        console.error('Camera/Gesture Error:', err);
        if (isMounted) {
          setCameraError(err.message || 'Không thể mở Webcam. Bạn có thể dùng phím thử bên dưới.');
          setIsModelLoading(false);
        }
      }
    }

    setupTracker();

    return () => {
      isMounted = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isActive, targetGesture]);

  const getGestureIcon = (g: GestureType) => {
    switch (g) {
      case 'Open_Palm':
        return '✋';
      case 'Victory':
        return '✌️';
      case 'Pointing':
        return '☝️';
      case 'Closed_Fist':
        return '✊';
      default:
        return '🖐️';
    }
  };

  const isMatch = detectedGesture === targetGesture;

  return (
    <div className="border-2 border-[#141414] bg-white shadow-[4px_4px_0px_#141414] flex flex-col">
      {/* Tracker Header */}
      <div className="px-3 py-2 bg-[#141414] text-[#E4E3E0] font-mono text-xs flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Camera className="w-3.5 h-3.5 text-red-500" />
          <span className="font-bold uppercase tracking-wider text-[11px]">WEBCAM_FEED :: MEDIAPIPE.v1</span>
        </div>
        <button
          onClick={onToggleCamera}
          className="text-[10px] uppercase font-bold underline hover:text-white cursor-pointer"
        >
          {isActive ? '[TẮT CAM]' : '[BẬT CAM]'}
        </button>
      </div>

      {/* Video & Canvas Container */}
      <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden border-b border-[#141414]">
        {isActive ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-80"
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none"
            />

            {isModelLoading && (
              <div className="absolute inset-0 bg-[#E4E3E0] text-[#141414] flex flex-col items-center justify-center space-y-2 z-10 font-mono">
                <RefreshCw className="w-6 h-6 animate-spin text-[#141414]" />
                <span className="text-xs font-bold uppercase">LOADING_MEDIAPIPE_MODEL...</span>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 bg-[#E4E3E0] p-4 flex flex-col items-center justify-center text-center text-red-600 space-y-2 z-10 font-mono">
                <AlertCircle className="w-8 h-8 text-red-600" />
                <p className="text-xs font-bold">{cameraError}</p>
                <p className="text-[10px] text-[#141414] opacity-80">
                  Dùng các nút mô phỏng bên dưới để chơi không cần webcam!
                </p>
              </div>
            )}

            {/* Live Gesture Badge */}
            <div className="absolute bottom-2 left-2 z-10 bg-[#141414] text-[#E4E3E0] border border-[#141414] px-2.5 py-1 flex items-center space-x-2 font-mono">
              <span className="text-base">{getGestureIcon(detectedGesture)}</span>
              <div className="flex flex-col">
                <span className="text-[9px] uppercase tracking-widest opacity-60">PHÁT HIỆN</span>
                <span className={`text-xs font-bold ${isMatch ? 'text-green-400' : 'text-[#E4E3E0]'}`}>
                  {detectedGesture !== 'None' ? detectedGesture : 'NO_GESTURE'}
                </span>
              </div>
            </div>

            {/* Target Gesture Prompt */}
            <div
              className={`absolute top-2 right-2 z-10 px-2.5 py-1 text-xs font-mono font-bold border shadow flex items-center gap-1.5 transition-all ${
                isMatch
                  ? 'bg-green-600 text-white border-white animate-pulse'
                  : 'bg-[#141414] text-[#E4E3E0] border-[#141414]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>CẦN: {getGestureIcon(targetGesture)}</span>
            </div>
          </>
        ) : (
          <div className="p-6 text-center text-[#E4E3E0] flex flex-col items-center space-y-3 font-mono">
            <Camera className="w-8 h-8 text-white/50" />
            <p className="text-xs max-w-xs">
              Webcam đang tắt. Bạn có thể bật camera hoặc dùng phím cử chỉ thủ công dưới đây.
            </p>
            <button
              onClick={onToggleCamera}
              className="px-3 py-1.5 bg-[#E4E3E0] text-[#141414] text-xs font-bold border border-[#141414] hover:bg-white cursor-pointer"
            >
              BẬT WEBCAM NHẬN DIỆN
            </button>
          </div>
        )}
      </div>

      {/* Manual Gesture Simulator / Fallback Bar */}
      <div className="p-3 bg-[#E4E3E0] flex flex-col space-y-2">
        <div className="flex items-center justify-between text-[10px] text-[#141414] font-mono font-bold uppercase tracking-wider">
          <span>MÔ PHỎNG CỬ CHỈ (ẤN GIỮ NÚT):</span>
          {isMatch && <span className="text-green-700 font-extrabold">✓ ĐÚNG CỬ CHỈ</span>}
        </div>
        <div className="grid grid-cols-4 gap-1.5 font-mono">
          <button
            onMouseDown={() => {
              setDetectedGesture('Open_Palm');
              onGestureDetected('Open_Palm');
            }}
            onMouseUp={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            onTouchStart={() => {
              setDetectedGesture('Open_Palm');
              onGestureDetected('Open_Palm');
            }}
            onTouchEnd={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            className={`py-2 px-1 border text-xs flex flex-col items-center transition select-none cursor-pointer ${
              targetGesture === 'Open_Palm'
                ? 'bg-[#141414] text-[#E4E3E0] border-[#141414] font-bold'
                : 'bg-white text-[#141414] border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0]'
            }`}
          >
            <span className="text-base">✋</span>
            <span className="text-[9px] uppercase mt-0.5">Làng Sình</span>
          </button>

          <button
            onMouseDown={() => {
              setDetectedGesture('Victory');
              onGestureDetected('Victory');
            }}
            onMouseUp={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            onTouchStart={() => {
              setDetectedGesture('Victory');
              onGestureDetected('Victory');
            }}
            onTouchEnd={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            className={`py-2 px-1 border text-xs flex flex-col items-center transition select-none cursor-pointer ${
              targetGesture === 'Victory'
                ? 'bg-[#141414] text-[#E4E3E0] border-[#141414] font-bold'
                : 'bg-white text-[#141414] border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0]'
            }`}
          >
            <span className="text-base">✌️</span>
            <span className="text-[9px] uppercase mt-0.5">Hoa Giấy</span>
          </button>

          <button
            onMouseDown={() => {
              setDetectedGesture('Pointing');
              onGestureDetected('Pointing');
            }}
            onMouseUp={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            onTouchStart={() => {
              setDetectedGesture('Pointing');
              onGestureDetected('Pointing');
            }}
            onTouchEnd={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            className={`py-2 px-1 border text-xs flex flex-col items-center transition select-none cursor-pointer ${
              targetGesture === 'Pointing'
                ? 'bg-[#141414] text-[#E4E3E0] border-[#141414] font-bold'
                : 'bg-white text-[#141414] border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0]'
            }`}
          >
            <span className="text-base">☝️</span>
            <span className="text-[9px] uppercase mt-0.5">Kẹo Cau</span>
          </button>

          <button
            onMouseDown={() => {
              setDetectedGesture('Closed_Fist');
              onGestureDetected('Closed_Fist');
            }}
            onMouseUp={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            onTouchStart={() => {
              setDetectedGesture('Closed_Fist');
              onGestureDetected('Closed_Fist');
            }}
            onTouchEnd={() => {
              setDetectedGesture('None');
              onGestureDetected('None');
            }}
            className={`py-2 px-1 border text-xs flex flex-col items-center transition select-none cursor-pointer ${
              targetGesture === 'Closed_Fist'
                ? 'bg-[#141414] text-[#E4E3E0] border-[#141414] font-bold'
                : 'bg-white text-[#141414] border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0]'
            }`}
          >
            <span className="text-base">✊</span>
            <span className="text-[9px] uppercase mt-0.5">Se Hương</span>
          </button>
        </div>
      </div>
    </div>
  );
};
