import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, AlertCircle, Circle, Download, Trash2, Undo2, Hand } from 'lucide-react';
import { initHandLandmarker } from '../services/handLandmarkService';
import { drawHandLandmarks } from '../services/handGestureService';

// ---------------------------------------------------------------------------
// CHẾ ĐỘ THU DỮ LIỆU — PILOT LÀNG SÌNH (in mộc bản)
// Thu CHUYỂN ĐỘNG NGUYÊN THỦY (motion primitive) của CẢ HAI TAY, thời lượng
// biến thiên (bấm giữ để ghi, thả ra là xong). preprocess.py sẽ resample về T
// cố định. Model học primitive; game + dụng cụ + thứ tự bước phân biệt bước nào.
// ---------------------------------------------------------------------------
const SCHEMA_VERSION = 2;
const CAMERA_VIEW = 'front';   // luôn thu ở góc webcam trước mặt (giống lúc chơi)
const MIN_FRAMES = 12;         // clip ngắn hơn ngưỡng này bị bỏ
const MAX_FRAMES = 300;        // ~10s @30fps, chặn trên an toàn

// 5 primitive khác biệt nhất của làng Sình (để validate pipeline) + idle.
const PRIMITIVES = [
  { id: 'circle_XY',   emoji: '🌀', vi: 'Xoay tròn — pha màu',        maps: 'F03',        hint: 'Tay phải cầm chày xoay tròn quanh tâm cối; tay trái giữ cối.' },
  { id: 'tap_Z',       emoji: '🔨', vi: 'Gõ/đập lên-xuống — đục',      maps: 'F04·F06·F07', hint: 'Tay phải cầm búa gõ nhịp lên xuống; tay trái giữ đục/gỗ.' },
  { id: 'spiral_out',  emoji: '🍥', vi: 'Xoắn ốc miết — chà nét in',   maps: 'F11',        hint: 'Tay phải miết xoắn ốc từ tâm ra mép; tay trái đè giấy.' },
  { id: 'pinch_place', emoji: '🤏', vi: 'Hai tay kẹp-đặt giấy',        maps: 'F10',        hint: 'CẢ HAI tay nhón kẹp mép giấy, nâng lên rồi đặt xuống song song.' },
  { id: 'sweep',       emoji: '🧹', vi: 'Quét qua lại — chổi/cọ',      maps: 'F02·F08·F13', hint: 'Tay phải quét dọc/ngang qua lại; tay trái giữ mép.' },
  { id: 'idle',        emoji: '✋', vi: 'Nghỉ / tay linh tinh',        maps: '—',          hint: 'Tay để yên hoặc chuyển động ngẫu nhiên không thuộc nghề.' }
] as const;

type PrimId = (typeof PRIMITIVES)[number]['id'];

type Point = [number, number, number];
type HandFrame = Point[];                    // 21 điểm của 1 tay
interface Frame { L: HandFrame | null; R: HandFrame | null; }

interface Sample {
  primitive: PrimId;
  step_hint: string;         // các Frame ID gốc (F0x) để tra cứu
  participant_id: string;
  camera_view: string;
  duration_ms: number;
  fps_est: number;
  captured_at: string;
  frames: Frame[];           // độ dài biến thiên; mỗi frame có tối đa 2 tay
}

export const DataCollectionView: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);

  const [modelLoading, setModelLoading] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [participantId, setParticipantId] = useState('p01');
  const [prim, setPrim] = useState<PrimId>('circle_XY');
  const [handsSeen, setHandsSeen] = useState<{ L: boolean; R: boolean }>({ L: false, R: false });

  const [recording, setRecording] = useState(false);
  const [recFrames, setRecFrames] = useState(0);
  const [samples, setSamples] = useState<Sample[]>([]);

  // Refs cho vòng lặp rAF.
  const recordingRef = useRef(false);
  const bufferRef = useRef<Frame[]>([]);
  const recStartRef = useRef(0);
  const primRef = useRef<PrimId>(prim);
  const participantRef = useRef(participantId);

  useEffect(() => { primRef.current = prim; }, [prim]);
  useEffect(() => { participantRef.current = participantId; }, [participantId]);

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
          video: { width: 640, height: 480, facingMode: 'user' }, audio: false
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

            // Gán landmark cho tay trái / phải theo handedness.
            let L: HandFrame | null = null;
            let R: HandFrame | null = null;
            const lmList = res.landmarks || [];
            const handed = res.handednesses || [];
            for (let i = 0; i < lmList.length; i++) {
              const name = handed[i]?.[0]?.categoryName || 'Right';
              const pts: HandFrame = lmList[i].map((p: any) => [p.x, p.y, p.z] as Point);
              if (name.toLowerCase().startsWith('left')) L = pts; else R = pts;
            }

            setHandsSeen((prev) => (prev.L === !!L && prev.R === !!R ? prev : { L: !!L, R: !!R }));

            // Vẽ: xoá 1 lần, rồi vẽ từng tay (không xoá tiếp).
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              if (res.landmarks?.[0]) drawHandLandmarks(ctx, res.landmarks[0], canvas.width, canvas.height, '#10b981', false);
              if (res.landmarks?.[1]) drawHandLandmarks(ctx, res.landmarks[1], canvas.width, canvas.height, '#f59e0b', false);
            }

            // Ghi frame khi đang recording.
            if (recordingRef.current && (L || R) && bufferRef.current.length < MAX_FRAMES) {
              bufferRef.current.push({ L, R });
              setRecFrames(bufferRef.current.length);
            }
          }
          animRef.current = requestAnimationFrame(loop);
        };
        loop();
      } catch (err: any) {
        console.error(err);
        if (mounted) { setCameraError(err.message || 'Không mở được Webcam'); setModelLoading(false); }
      }
    }

    setup();
    return () => {
      mounted = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startRecording = () => {
    if (recording || modelLoading) return;
    bufferRef.current = [];
    recStartRef.current = performance.now();
    recordingRef.current = true;
    setRecFrames(0);
    setRecording(true);
  };

  const stopRecording = () => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    setRecording(false);
    const frames = bufferRef.current;
    const durationMs = performance.now() - recStartRef.current;
    bufferRef.current = [];

    if (frames.length < MIN_FRAMES) {
      // Clip quá ngắn → bỏ.
      setRecFrames(0);
      return;
    }
    const sample: Sample = {
      primitive: primRef.current,
      step_hint: PRIMITIVES.find((p) => p.id === primRef.current)?.maps || '',
      participant_id: participantRef.current.trim() || 'unknown',
      camera_view: CAMERA_VIEW,
      duration_ms: Math.round(durationMs),
      fps_est: Math.round((frames.length / durationMs) * 1000),
      captured_at: new Date().toISOString(),
      frames
    };
    setSamples((prev) => [...prev, sample]);
    setRecFrames(0);
  };

  const undoLast = () => setSamples((prev) => prev.slice(0, -1));
  const clearAll = () => { if (confirm('Xoá toàn bộ mẫu trong phiên này?')) setSamples([]); };

  const exportJson = () => {
    if (samples.length === 0) return;
    const payload = {
      schema_version: SCHEMA_VERSION,
      craft: 'lang_sinh',
      camera_view: CAMERA_VIEW,
      num_hands: 2,
      variable_length: true,
      exported_at: new Date().toISOString(),
      samples
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    a.href = url;
    a.download = `langsinh_${participantId.trim() || 'unknown'}_${stamp}_${samples.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts: Record<string, number> = {};
  for (const s of samples) counts[s.primitive] = (counts[s.primitive] || 0) + 1;

  const active = PRIMITIVES.find((p) => p.id === prim)!;
  const elapsed = recording ? (recFrames > 0 ? (recFrames / 30).toFixed(1) : '0.0') : null;

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] p-4 font-mono">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414]">
          <h1 className="text-xl font-bold uppercase tracking-tight">THU DỮ LIỆU · PILOT LÀNG SÌNH</h1>
          <p className="text-xs mt-1 opacity-70">
            Thu chuyển động NGUYÊN THỦY của CẢ HAI TAY · góc webcam trước mặt · giữ nút để ghi (thời lượng tuỳ động tác).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Webcam */}
          <div className="lg:col-span-7 border-2 border-[#141414] bg-black shadow-[4px_4px_0px_#141414] relative aspect-video overflow-hidden">
            <video ref={videoRef} playsInline muted
              className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-80" />
            <canvas ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none" />

            {modelLoading && (
              <div className="absolute inset-0 bg-[#E4E3E0] flex flex-col items-center justify-center gap-2 z-10">
                <RefreshCw className="w-6 h-6 animate-spin" />
                <span className="text-xs font-bold uppercase">ĐANG TẢI MODEL 2 TAY...</span>
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 bg-[#E4E3E0] p-4 flex flex-col items-center justify-center text-center text-red-600 gap-2 z-10">
                <AlertCircle className="w-8 h-8" />
                <p className="text-xs font-bold">{cameraError}</p>
              </div>
            )}

            {recording && (
              <div className="absolute top-2 left-2 z-20 flex items-center gap-2 bg-red-600 text-white px-2.5 py-1 text-xs font-bold animate-pulse">
                <Circle className="w-3 h-3 fill-white" /> GHI · {recFrames} frame · {elapsed}s
              </div>
            )}
            {/* Trạng thái 2 tay */}
            <div className="absolute bottom-2 right-2 z-20 flex gap-1.5">
              <span className={`px-2 py-1 text-[10px] font-bold border ${handsSeen.R ? 'bg-emerald-600 text-white border-white' : 'bg-[#141414] text-white/50 border-[#141414]'}`}>PHẢI</span>
              <span className={`px-2 py-1 text-[10px] font-bold border ${handsSeen.L ? 'bg-amber-500 text-black border-white' : 'bg-[#141414] text-white/50 border-[#141414]'}`}>TRÁI</span>
            </div>
          </div>

          {/* Bảng điều khiển */}
          <div className="lg:col-span-5 space-y-4">
            <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414] space-y-3">
              <div>
                <label className="text-[10px] uppercase font-bold opacity-70">Mã người tham gia</label>
                <input value={participantId} onChange={(e) => setParticipantId(e.target.value)}
                  className="w-full mt-1 border-2 border-[#141414] px-2 py-1.5 text-sm bg-[#E4E3E0]" placeholder="vd: p01" />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold opacity-70">Chuyển động nguyên thủy</label>
                <div className="grid grid-cols-1 gap-1.5 mt-1">
                  {PRIMITIVES.map((p) => (
                    <button key={p.id} onClick={() => setPrim(p.id)}
                      className={`flex items-center gap-2 border-2 border-[#141414] px-2 py-1.5 text-xs text-left transition ${
                        prim === p.id ? 'bg-[#141414] text-[#E4E3E0] font-bold' : 'bg-white hover:bg-[#E4E3E0]'}`}>
                      <span className="text-base">{p.emoji}</span>
                      <span className="flex-1 leading-tight">{p.vi}<br /><span className="opacity-50 text-[10px]">{p.maps}</span></span>
                      <span className="text-[10px] opacity-70 tabular-nums">{counts[p.id] || 0}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] mt-2 italic opacity-80 flex gap-1"><Hand className="w-3.5 h-3.5 shrink-0 mt-0.5" />{active.hint}</p>
              </div>
            </div>

            <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414] space-y-3">
              <button
                onPointerDown={startRecording}
                onPointerUp={stopRecording}
                onPointerLeave={stopRecording}
                onPointerCancel={stopRecording}
                disabled={modelLoading}
                className={`w-full py-4 border-2 border-[#141414] font-bold text-sm uppercase flex items-center justify-center gap-2 select-none touch-none disabled:opacity-40 transition ${
                  recording ? 'bg-red-700 text-white' : 'bg-red-600 text-white hover:bg-red-700'}`}>
                <Circle className="w-4 h-4 fill-white" />
                {recording ? 'ĐANG GHI — THẢ ĐỂ LƯU' : 'GIỮ ĐỂ GHI 1 MẪU'}
              </button>
              <p className="text-[11px] opacity-70">
                Bấm <b>giữ</b> nút → thực hiện trọn động tác (cả 2 tay) → <b>thả</b> tay để lưu. Clip &lt; {MIN_FRAMES} frame sẽ bị bỏ.
              </p>
            </div>

            <div className="border-2 border-[#141414] bg-white p-4 shadow-[4px_4px_0px_#141414] space-y-3">
              <div className="flex items-center justify-between text-xs font-bold uppercase">
                <span>Tổng số mẫu</span><span className="text-lg tabular-nums">{samples.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={undoLast} disabled={samples.length === 0}
                  className="py-2 border-2 border-[#141414] bg-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-[#E4E3E0]">
                  <Undo2 className="w-3.5 h-3.5" /> HOÀN TÁC
                </button>
                <button onClick={clearAll} disabled={samples.length === 0}
                  className="py-2 border-2 border-[#141414] bg-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-red-50 text-red-600">
                  <Trash2 className="w-3.5 h-3.5" /> XOÁ HẾT
                </button>
              </div>
              <button onClick={exportJson} disabled={samples.length === 0}
                className="w-full py-3 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] font-bold text-sm uppercase flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-white hover:text-[#141414] transition">
                <Download className="w-4 h-4" /> XUẤT FILE JSON
              </button>
            </div>
          </div>
        </div>

        <div className="border-2 border-[#141414] bg-white p-3 text-[11px] opacity-70 flex items-center gap-2">
          <Camera className="w-3.5 h-3.5" /> Mở bằng <code className="bg-[#E4E3E0] px-1">#collect</code> · Xanh lá = tay phải, Vàng = tay trái · Chép JSON vào <code className="bg-[#E4E3E0] px-1">ml/data/raw/</code>.
        </div>
      </div>
    </div>
  );
};
