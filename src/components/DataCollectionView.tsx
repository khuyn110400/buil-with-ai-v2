import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, AlertCircle, Circle, Download, Trash2, Undo2 } from 'lucide-react';
import { initHandLandmarker } from '../services/handLandmarkService';
import { drawHandLandmarks } from '../services/handGestureService';

// ---------------------------------------------------------------------------
// CẤU HÌNH THU DỮ LIỆU
// Các hằng số này PHẢI khớp với bước tiền xử lý (preprocess.py) sau này.
// ---------------------------------------------------------------------------
const SEQ_LEN = 30; // T: số khung hình mỗi mẫu (~1s @30fps)
const TARGET_FPS = 30; // fps mục tiêu khi ghi
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
const COUNTDOWN_SEC = 3;
const SCHEMA_VERSION = 1;

// 4 thao tác làng nghề + lớp nghỉ (idle) để giảm nhận nhầm.
const LABELS = [
  { id: 'press_woodblock', vi: 'Ấn mộc bản (Làng Sình)', emoji: '✋', hint: 'Xoè bàn tay, ấn phẳng xuống ép mộc bản.' },
  { id: 'roll_flower', vi: 'Vê cánh hoa (Thanh Tiên)', emoji: '✌️', hint: 'Hai ngón vê / uốn nhấp nhô cánh hoa giấy.' },
  { id: 'slice_candy', vi: 'Xẻ kẹo cau', emoji: '☝️', hint: 'Ngón trỏ kéo ngang xẻ miếng kẹo.' },
  { id: 'roll_incense', vi: 'Se hương (Thủy Xuân)', emoji: '✊', hint: 'Nắm tay lăn tròn se chân hương.' },
  { id: 'idle', vi: 'Nghỉ / tay ngẫu nhiên', emoji: '🖐️', hint: 'Tay để yên hoặc chuyển động không thuộc nghề nào.' }
] as const;

type LabelId = (typeof LABELS)[number]['id'];

type Point = [number, number, number];
type Frame = Point[]; // 21 điểm

interface Sample {
  label: LabelId;
  participant_id: string;
  handedness: string;
  fps: number;
  captured_at: string;
  frames: Frame[]; // landmarks chuẩn hoá theo ảnh (0..1)
  world: Frame[]; // worldLandmarks (mét, gốc ở cổ tay)
}

type RecPhase = 'idle' | 'countdown' | 'recording';

export const DataCollectionView: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);

  const [modelLoading, setModelLoading] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [participantId, setParticipantId] = useState('p01');
  const [label, setLabel] = useState<LabelId>('press_woodblock');
  const [handedness, setHandedness] = useState<string>('—');

  const [phase, setPhase] = useState<RecPhase>('idle');
  const [countdown, setCountdown] = useState(0);
  const [recordProgress, setRecordProgress] = useState(0); // số frame đã ghi trong mẫu hiện tại

  const [samples, setSamples] = useState<Sample[]>([]);

  // Refs dùng trong vòng lặp rAF (không kích hoạt re-render).
  const phaseRef = useRef<RecPhase>('idle');
  const recBufferRef = useRef<Frame[]>([]);
  const recWorldBufferRef = useRef<Frame[]>([]);
  const lastCaptureRef = useRef<number>(0);
  const labelRef = useRef<LabelId>(label);
  const participantRef = useRef<string>(participantId);
  const handednessRef = useRef<string>('—');

  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { labelRef.current = label; }, [label]);
  useEffect(() => { participantRef.current = participantId; }, [participantId]);

  // Thiết lập camera + model + vòng lặp phát hiện.
  useEffect(() => {
    let landmarker: any = null;
    let stream: MediaStream | null = null;
    let mounted = true;

    async function setup() {
      setModelLoading(true);
      setCameraError(null);
      try {
        landmarker = await initHandLandmarker();
        if (!mounted) return;
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Trình duyệt không hỗ trợ Webcam');

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: false
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setModelLoading(false);

        const loop = () => {
          if (!mounted || !videoRef.current || !canvasRef.current || !landmarker) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');

          if (video.readyState >= 2) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
            const res = landmarker.detectForVideo(video, performance.now());

            const lm = res.landmarks?.[0];
            const world = res.worldLandmarks?.[0];
            const hand = res.handednesses?.[0]?.[0]?.categoryName;

            if (hand && hand !== handednessRef.current) {
              handednessRef.current = hand;
              setHandedness(hand);
            }

            if (ctx) {
              if (lm) drawHandLandmarks(ctx, lm, canvas.width, canvas.height, '#10b981');
              else ctx.clearRect(0, 0, canvas.width, canvas.height);
            }

            // Ghi khung hình khi đang ở phase 'recording' và đủ nhịp fps.
            if (phaseRef.current === 'recording' && lm && world) {
              const now = performance.now();
              if (now - lastCaptureRef.current >= FRAME_INTERVAL_MS) {
                lastCaptureRef.current = now;
                recBufferRef.current.push(lm.map((p: any) => [p.x, p.y, p.z] as Point));
                recWorldBufferRef.current.push(world.map((p: any) => [p.x, p.y, p.z] as Point));
                setRecordProgress(recBufferRef.current.length);

                if (recBufferRef.current.length >= SEQ_LEN) {
                  finalizeSample();
                }
              }
            }
          }
          animRef.current = requestAnimationFrame(loop);
        };
        loop();
      } catch (err: any) {
        console.error(err);
        if (mounted) {
          setCameraError(err.message || 'Không mở được Webcam');
          setModelLoading(false);
        }
      }
    }

    setup();
    return () => {
      mounted = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finalizeSample = () => {
    const frames = recBufferRef.current;
    const world = recWorldBufferRef.current;
    recBufferRef.current = [];
    recWorldBufferRef.current = [];

    const sample: Sample = {
      label: labelRef.current,
      participant_id: participantRef.current.trim() || 'unknown',
      handedness: handednessRef.current,
      fps: TARGET_FPS,
      captured_at: new Date().toISOString(),
      frames,
      world
    };
    setSamples((prev) => [...prev, sample]);
    setPhase('idle');
    setRecordProgress(0);
  };

  const startRecording = () => {
    if (phase !== 'idle' || modelLoading) return;
    setPhase('countdown');
    setCountdown(COUNTDOWN_SEC);

    let c = COUNTDOWN_SEC;
    const timer = setInterval(() => {
      c -= 1;
      if (c <= 0) {
        clearInterval(timer);
        recBufferRef.current = [];
        recWorldBufferRef.current = [];
        lastCaptureRef.current = 0;
        setRecordProgress(0);
        setPhase('recording');
      } else {
        setCountdown(c);
      }
    }, 1000);
  };

  const undoLast = () => setSamples((prev) => prev.slice(0, -1));
  const clearAll = () => {
    if (confirm('Xoá toàn bộ mẫu đã ghi trong phiên này?')) setSamples([]);
  };

  const exportJson = () => {
    if (samples.length === 0) return;
    const payload = {
      schema_version: SCHEMA_VERSION,
      seq_len: SEQ_LEN,
      fps: TARGET_FPS,
      exported_at: new Date().toISOString(),
      samples
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    a.href = url;
    a.download = `${participantId.trim() || 'unknown'}_${stamp}_${samples.length}samples.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Đếm số mẫu theo từng label.
  const counts: Record<string, number> = {};
  for (const s of samples) counts[s.label] = (counts[s.label] || 0) + 1;

  const activeLabel = LABELS.find((l) => l.id === label)!;
  const recPct = Math.round((recordProgress / SEQ_LEN) * 100);

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] p-4 font-mono">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414]">
          <h1 className="text-xl font-bold uppercase tracking-tight">CHẾ ĐỘ THU DỮ LIỆU CỬ CHỈ LÀNG NGHỀ</h1>
          <p className="text-xs mt-1 opacity-70">
            Ghi chuỗi {SEQ_LEN} khung landmark bàn tay cho mỗi thao tác → xuất JSON để huấn luyện model.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Webcam */}
          <div className="lg:col-span-7 border-2 border-[#141414] bg-black shadow-[4px_4px_0px_#141414] relative aspect-video overflow-hidden">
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

            {modelLoading && (
              <div className="absolute inset-0 bg-[#E4E3E0] flex flex-col items-center justify-center gap-2 z-10">
                <RefreshCw className="w-6 h-6 animate-spin" />
                <span className="text-xs font-bold uppercase">ĐANG TẢI MODEL...</span>
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 bg-[#E4E3E0] p-4 flex flex-col items-center justify-center text-center text-red-600 gap-2 z-10">
                <AlertCircle className="w-8 h-8" />
                <p className="text-xs font-bold">{cameraError}</p>
              </div>
            )}

            {/* Overlay trạng thái ghi */}
            {phase === 'countdown' && (
              <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/40">
                <span className="text-8xl font-extrabold text-white drop-shadow-lg">{countdown}</span>
              </div>
            )}
            {phase === 'recording' && (
              <div className="absolute top-2 left-2 z-20 flex items-center gap-2 bg-red-600 text-white px-2.5 py-1 text-xs font-bold animate-pulse">
                <Circle className="w-3 h-3 fill-white" /> ĐANG GHI {recordProgress}/{SEQ_LEN}
              </div>
            )}
            <div className="absolute bottom-2 right-2 z-20 bg-[#141414] text-[#E4E3E0] px-2 py-1 text-[10px]">
              TAY: {handedness}
            </div>
          </div>

          {/* Bảng điều khiển */}
          <div className="lg:col-span-5 space-y-4">
            {/* Người tham gia + label */}
            <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414] space-y-3">
              <div>
                <label className="text-[10px] uppercase font-bold opacity-70">Mã người tham gia</label>
                <input
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  className="w-full mt-1 border-2 border-[#141414] px-2 py-1.5 text-sm bg-[#E4E3E0]"
                  placeholder="vd: p01"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold opacity-70">Thao tác cần ghi</label>
                <div className="grid grid-cols-1 gap-1.5 mt-1">
                  {LABELS.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => setLabel(l.id)}
                      className={`flex items-center gap-2 border-2 border-[#141414] px-2 py-1.5 text-xs text-left transition ${
                        label === l.id ? 'bg-[#141414] text-[#E4E3E0] font-bold' : 'bg-white hover:bg-[#E4E3E0]'
                      }`}
                    >
                      <span className="text-base">{l.emoji}</span>
                      <span className="flex-1">{l.vi}</span>
                      <span className="text-[10px] opacity-70 tabular-nums">{counts[l.id] || 0}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] mt-2 italic opacity-80">💡 {activeLabel.hint}</p>
              </div>
            </div>

            {/* Nút ghi */}
            <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414] space-y-3">
              <button
                onClick={startRecording}
                disabled={phase !== 'idle' || modelLoading}
                className="w-full py-3 border-2 border-[#141414] bg-red-600 text-white font-bold text-sm uppercase flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-red-700 transition"
              >
                <Circle className="w-4 h-4 fill-white" />
                {phase === 'idle' ? 'GHI 1 MẪU' : phase === 'countdown' ? 'CHUẨN BỊ...' : 'ĐANG GHI...'}
              </button>
              {phase === 'recording' && (
                <div className="w-full h-2 border border-[#141414] bg-[#E4E3E0]">
                  <div className="h-full bg-red-600 transition-all" style={{ width: `${recPct}%` }} />
                </div>
              )}
              <p className="text-[11px] opacity-70">
                Nhấn ghi → đếm ngược {COUNTDOWN_SEC}s → thực hiện thao tác lặp lại trong ~1 giây → tự lưu mẫu.
              </p>
            </div>

            {/* Tổng kết + xuất */}
            <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414] space-y-3">
              <div className="flex items-center justify-between text-xs font-bold uppercase">
                <span>Tổng số mẫu</span>
                <span className="text-lg tabular-nums">{samples.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={undoLast}
                  disabled={samples.length === 0}
                  className="py-2 border-2 border-[#141414] bg-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-[#E4E3E0]"
                >
                  <Undo2 className="w-3.5 h-3.5" /> HOÀN TÁC
                </button>
                <button
                  onClick={clearAll}
                  disabled={samples.length === 0}
                  className="py-2 border-2 border-[#141414] bg-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-red-50 text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" /> XOÁ HẾT
                </button>
              </div>
              <button
                onClick={exportJson}
                disabled={samples.length === 0}
                className="w-full py-3 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] font-bold text-sm uppercase flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-white hover:text-[#141414] transition"
              >
                <Download className="w-4 h-4" /> XUẤT FILE JSON
              </button>
            </div>
          </div>
        </div>

        <div className="border-2 border-[#141414] bg-white p-3 text-[11px] opacity-70 flex items-center gap-2">
          <Camera className="w-3.5 h-3.5" /> Mở chế độ này bằng cách thêm <code className="bg-[#E4E3E0] px-1">#collect</code> vào URL. Bỏ đi để quay lại game.
        </div>
      </div>
    </div>
  );
};
