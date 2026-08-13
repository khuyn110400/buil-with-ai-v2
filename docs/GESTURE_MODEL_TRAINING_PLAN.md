# Kế hoạch huấn luyện Model Nhận diện Cử chỉ Làng nghề

> Mục tiêu: Nâng cấp game từ chỗ chỉ **giữ 1 tư thế tĩnh** (Open_Palm / Victory / Pointing / Closed_Fist)
> sang **nhận diện thao tác thật của từng làng nghề** — ấn mộc bản (Làng Sình), vê cánh hoa giấy
> (Thanh Tiên), xẻ kẹo cau, se hương trầm (Thủy Xuân).

---

## 0. Tóm tắt hiện trạng

| Thành phần | Hiện tại |
|---|---|
| Model | `gesture_recognizer.task` (model **có sẵn** của Google, 7 cử chỉ tĩnh) |
| Bài toán | Phân loại **1 khung hình** (static pose classification) |
| Cơ chế chơi | Giữ nguyên tư thế 6–7 giây → thanh tiến trình đầy |
| File liên quan | `src/services/handGestureService.ts`, `src/components/WebcamGestureTracker.tsx`, `src/components/CraftGameView.tsx` |

**Điểm mấu chốt:** thao tác nghề là **chuyển động theo thời gian** (dynamic gesture), không phải tư thế
tĩnh. Vì vậy phải đổi bài toán sang **nhận diện chuỗi landmark theo thời gian** (temporal sequence
classification). MediaPipe vẫn dùng để trích 21 landmark bàn tay mỗi khung hình; mình huấn luyện một
model *riêng* chạy trên chuỗi các landmark đó.

---

## 1. Chiến lược 2 giai đoạn (khuyến nghị)

### Giai đoạn 1 — MVP nhanh: Custom **static** gestures (MediaPipe Model Maker)
- Vẫn là tư thế tĩnh nhưng là tư thế **do mình định nghĩa** (ví dụ "bàn tay ấn phẳng nghiêng", "hai
  ngón vê", "ngón trỏ xẻ ngang", "nắm tay se") thay vì 7 pose mặc định.
- Ưu điểm: MediaPipe Model Maker huấn luyện rất nhanh, chỉ cần ~100–300 ảnh/lớp, **xuất ra file
  `.task` cắm thẳng** vào `initGestureRecognizer` (chỉ đổi `modelAssetPath`). Không phải sửa nhiều code.
- Nhược điểm: **không bắt được chuyển động** (ấn xuống, lăn, xẻ ngang). Chỉ là bước đệm để có kết quả sớm.

### Giai đoạn 2 — Đích thực: Dynamic gesture (temporal model)
- Ghi lại **chuỗi 21 landmark × T khung hình** (~1–1.5s) cho mỗi thao tác, huấn luyện model chuỗi
  (1D-CNN / GRU / Transformer nhỏ), chạy real-time trong trình duyệt.
- Đây là phần cho phép "thực hiện theo thao tác trong làng nghề" đúng nghĩa.

> Toàn bộ tài liệu dưới đây tập trung vào **Giai đoạn 2** (cả pipeline data + train), và ghi chú Giai
> đoạn 1 ở những chỗ có thể tái dùng.

---

## 2. Định nghĩa lớp cử chỉ (label schema)

Đề xuất mỗi làng nghề = 1 lớp thao tác động, cộng thêm lớp `idle` (không làm gì / tay nghỉ) để giảm
false-positive:

| Label | Làng nghề | Thao tác thật cần mô phỏng |
|---|---|---|
| `press_woodblock` | Làng Sình | Xoè bàn tay, **ấn phẳng xuống** ép mộc bản lên giấy điệp |
| `roll_flower` | Thanh Tiên | Hai ngón **vê / uốn nhấp nhô** cánh hoa giấy |
| `slice_candy` | Kẹo cau | Ngón trỏ **kéo ngang** xẻ miếng kẹo |
| `roll_incense` | Thủy Xuân | Nắm tay **lăn tròn** se chân hương |
| `idle` | — | Tay để yên / chuyển động ngẫu nhiên không thuộc nghề nào |

> Bắt đầu với 4 + 1 lớp. Có thể mở rộng thêm biến thể (ví dụ ấn nhẹ/mạnh) sau.

Mỗi mẫu (sample) = một **cửa sổ thời gian** gồm `T` khung hình liên tiếp, mỗi khung 21 điểm × (x, y, z).

---

## 3. Thu thập dữ liệu (Collect)

### 3.1. Công cụ ghi dữ liệu — tận dụng chính app hiện có
Lợi thế lớn: pipeline MediaPipe HandLandmarker **đã có sẵn**. Xây một **"Data Collection Mode"** ngay
trong app (hoặc trang standalone dùng lại `handGestureService`):

- Chọn label từ dropdown → đếm ngược 3s → ghi `T` khung landmark → lưu 1 sample vào mảng.
- Nút "Save session" → xuất **1 file JSON** (hoặc NDJSON) chứa nhiều sample.
- Hiển thị số sample đã ghi theo từng label để cân bằng dữ liệu.

### 3.2. Định dạng lưu (schema JSON)
```jsonc
{
  "label": "press_woodblock",
  "participant_id": "p01",
  "handedness": "Right",          // MediaPipe trả về Left/Right
  "fps": 30,
  "captured_at": "2026-08-13T10:00:00Z",
  "frames": [
    // mỗi frame: 21 điểm, mỗi điểm [x, y, z] đã chuẩn hoá 0..1 theo khung hình
    [[0.51,0.62,0.0], [0.49,0.58,-0.01], /* ... 21 điểm ... */],
    // ... T frames ...
  ]
}
```
Lưu kèm `world_landmarks` (toạ độ mét, gốc ở cổ tay) nếu có — bất biến với vị trí camera, rất tốt cho
model. MediaPipe `HandLandmarker` cung cấp cả `landmarks` (chuẩn hoá theo ảnh) và `worldLandmarks`.

### 3.3. Chỉ tiêu số lượng & đa dạng
- **Số lượng:** tối thiểu ~150–300 sample/label để bắt đầu; ~500+/label để ổn định.
- **Đa dạng (rất quan trọng, tránh overfit):**
  - Nhiều **người** (≥ 5–10), tay to/nhỏ, nam/nữ, cả **tay trái và tay phải**.
  - Nhiều **điều kiện ánh sáng, phông nền, khoảng cách camera, góc nghiêng**.
  - Nhiều **tốc độ** thao tác (nhanh/chậm) và biên độ.
- **Ghi rõ `participant_id`** để sau này chia train/val/test **theo người** (tránh rò rỉ dữ liệu —
  cùng một người xuất hiện ở cả train lẫn test sẽ làm điểm số ảo cao).
- Nhớ thu **lớp `idle`** đủ nhiều: tay để yên, vẫy linh tinh, chuyển giữa các pose.

### 3.4. Tổ chức thư mục
```
ml/
  data/
    raw/            # JSON gốc theo session, đặt tên: {participant}_{label}_{timestamp}.json
    processed/      # .npy / .npz sau tiền xử lý (X, y, groups)
  collect/          # (tuỳ chọn) trang web ghi dữ liệu standalone
  train/
    preprocess.py
    train.py
    export.py
  models/           # checkpoint + model đã export (tfjs / onnx)
```

---

## 4. Xử lý dữ liệu (Preprocess)

Thứ tự pipeline `preprocess.py`:

1. **Lọc khung hỏng:** bỏ frame không phát hiện tay; nếu khoảng trống ngắn (1–2 frame) thì nội suy
   tuyến tính, nếu dài thì cắt sample.
2. **Chuẩn độ dài chuỗi về `T` cố định** (đề xuất `T = 30`, ~1s @30fps):
   - Chuỗi dài hơn → cắt cửa sổ giữa hoặc lấy nhiều cửa sổ trượt (sliding window, stride 5–10).
   - Chuỗi ngắn hơn → pad (lặp frame cuối) hoặc bỏ nếu quá ngắn.
3. **Chuẩn hoá không gian (bất biến vị trí & tỉ lệ):**
   - **Tịnh tiến:** trừ toạ độ cổ tay (landmark 0) khỏi mọi điểm.
   - **Tỉ lệ:** chia cho một độ dài xương tham chiếu (ví dụ khoảng cách cổ tay → khớp giữa gốc ngón
     giữa, landmark 9) để bất biến với khoảng cách tới camera.
   - **Tay trái ↔ phải:** lật trục x (mirror) để gộp handedness về một chuẩn (hoặc thêm `handedness`
     làm feature).
4. **Đặc trưng chuyển động (motion features):** ghép thêm **vận tốc** = hiệu landmark giữa 2 frame kề
   (Δ) — cực kỳ hữu ích cho gesture động (ấn xuống, lăn, xẻ ngang phân biệt nhau chủ yếu qua hướng
   chuyển động).
5. **Xây tensor:** `X` có shape `(N, T, F)` với `F = 21*3` (vị trí) hoặc `21*3*2` (vị trí + vận tốc).
6. **Chia tập theo người:** dùng `GroupShuffleSplit` / `StratifiedGroupKFold` theo `participant_id`
   → train / val / test (ví dụ 70/15/15), đảm bảo **không người nào nằm ở 2 tập**.
7. **Augmentation (chỉ trên tập train):** làm phong phú, chống overfit:
   - Nhiễu Gauss nhỏ vào toạ độ (jitter).
   - Co giãn tỉ lệ ±10–20%, xoay nhẹ ±15°.
   - **Time-warp / đổi tốc độ** (resample chuỗi nhanh/chậm), drop ngẫu nhiên vài frame.
   - Lật gương (mirror) tay trái/phải.
8. Lưu ra `processed/train.npz`, `val.npz`, `test.npz`.

---

## 5. Huấn luyện model (Train)

### 5.1. Kiến trúc đề xuất (ưu tiên nhẹ để chạy real-time trong browser)
Xếp theo khuyến nghị:
1. **1D-CNN / TCN (Temporal Conv)** — nhanh, ít tham số, rất hợp landmark time-series. **Ưu tiên #1.**
2. **GRU / LSTM 1–2 lớp** — bắt phụ thuộc thời gian tốt, vẫn nhẹ.
3. **Transformer encoder nhỏ** — mạnh hơn nhưng nặng hơn, chỉ dùng nếu 1 & 2 chưa đủ.

Input: `(T, F)`. Output: softmax trên 5 lớp.

```python
# Ví dụ Keras — 1D-CNN gọn nhẹ
import tensorflow as tf
from tensorflow.keras import layers, models

def build_model(T, F, n_classes=5):
    m = models.Sequential([
        layers.Input(shape=(T, F)),
        layers.Conv1D(64, 3, padding="same", activation="relu"),
        layers.BatchNormalization(),
        layers.Conv1D(64, 3, padding="same", activation="relu"),
        layers.MaxPooling1D(2),
        layers.Conv1D(128, 3, padding="same", activation="relu"),
        layers.GlobalAveragePooling1D(),
        layers.Dropout(0.4),
        layers.Dense(64, activation="relu"),
        layers.Dense(n_classes, activation="softmax"),
    ])
    m.compile(optimizer="adam",
              loss="sparse_categorical_crossentropy",
              metrics=["accuracy"])
    return m
```

### 5.2. Cấu hình huấn luyện
- Loss: cross-entropy; nếu dữ liệu lệch lớp → dùng `class_weight`.
- `EarlyStopping` theo `val_loss`, `ModelCheckpoint` lưu model tốt nhất.
- Theo dõi: **accuracy, confusion matrix, precision/recall từng lớp** trên **tập test theo người**.
- Chống overfit: dropout, augmentation, giảm số tham số nếu val kém xa train.

### 5.3. Xuất model để chạy trong web (rất quan trọng vì app là React/Vite trình duyệt)
Hai đường:
- **TensorFlow → TensorFlow.js**: `tensorflowjs_converter` ra `model.json` + shard `.bin`, load bằng
  `@tensorflow/tfjs`.
- **PyTorch → ONNX → onnxruntime-web**: export `.onnx`, chạy bằng `onnxruntime-web` (WASM/WebGL).

> Cân nhắc: giữ **cùng một runtime** với MediaPipe. MediaPipe Tasks đã kéo WASM; thêm TFJS hay ORT-web
> đều được. TFJS thường tích hợp mượt hơn cho model Keras.

---

## 6. Tích hợp lại vào game (Inference real-time)

Trong `WebcamGestureTracker` / `handGestureService`, thay vì phân loại từng frame tĩnh:

1. Mỗi frame: MediaPipe HandLandmarker → 21 landmark → **đẩy vào buffer trượt** (giữ `T` frame gần nhất).
2. Khi buffer đủ `T`: tiền xử lý **y hệt lúc train** (chuẩn hoá cổ tay + tỉ lệ + vận tốc) → chạy model
   → xác suất 5 lớp.
3. **Làm mượt đầu ra:** ngưỡng tin cậy (ví dụ > 0.7) + bỏ phiếu theo thời gian (majority vote trên vài
   lần suy luận) / hysteresis để tránh nhấp nháy.
4. Nếu lớp dự đoán == thao tác của làng nghề hiện tại → cộng tiến trình (`CraftGameView`). Có thể đổi
   cơ chế "giữ tĩnh N giây" thành "**lặp lại thao tác đúng** → tiến trình tăng dần" cho khớp nghề thật.

Thay đổi kiểu dữ liệu:
- `GestureType` chuyển từ enum tĩnh sang các lớp thao tác (`press_woodblock`, ...), hoặc thêm trường
  `motionRequired` vào `CraftTrial`.
- Giữ **nút mô phỏng thủ công** làm fallback khi model chưa sẵn / không có webcam.

---

## 7. Lộ trình thực thi (checklist)

- [ ] **B1.** Chốt label schema (5 lớp) & định nghĩa rõ động tác chuẩn cho từng nghề (quay video mẫu).
- [ ] **B2.** Xây "Data Collection Mode" trong app (ghi landmark → xuất JSON theo schema §3.2).
- [ ] **B3.** Thu dữ liệu: ≥ 5–10 người, đa dạng điều kiện, ghi `participant_id`, cân bằng lớp + idle.
- [ ] **B4.** Viết `preprocess.py`: lọc, chuẩn độ dài, chuẩn hoá, motion features, augmentation, chia
      tập **theo người**.
- [ ] **B5.** Viết `train.py`: 1D-CNN trước; đánh giá confusion matrix trên test theo người.
- [ ] **B6.** `export.py`: TFJS (hoặc ONNX). Đo kích thước model + độ trễ suy luận trong browser.
- [ ] **B7.** Tích hợp inference (buffer trượt + làm mượt) vào `WebcamGestureTracker`.
- [ ] **B8.** Đổi cơ chế chơi từ "giữ tĩnh" sang "lặp thao tác đúng"; giữ fallback thủ công.
- [ ] **B9.** Playtest, tinh chỉnh ngưỡng, thu thêm dữ liệu cho lớp hay nhầm.

---

## 8. Rủi ro & lưu ý

- **Rò rỉ dữ liệu:** phải chia train/test **theo người**, nếu không điểm số ảo cao.
- **Mất cân bằng lớp:** đặc biệt `idle` — dùng `class_weight` / thu thêm.
- **Preprocess phải khớp 100% giữa train (Python) và inference (JS)** — cùng công thức chuẩn hoá, cùng
  `T`, cùng thứ tự feature. Đây là lỗi phổ biến nhất khi triển khai.
- **Hiệu năng browser:** giữ model nhỏ (1D-CNN vài trăm K tham số), suy luận có thể chạy mỗi 2–3 frame
  thay vì mỗi frame.
- **Quyền riêng tư:** nếu thu dữ liệu từ người khác, chỉ lưu **landmark** (không lưu ảnh/khuôn mặt), xin
  phép rõ ràng.

---

## Phụ lục A — Chỉ số MediaPipe landmark (21 điểm)
```
0 wrist
1-4  thumb (cmc, mcp, ip, tip)
5-8  index (mcp, pip, dip, tip)
9-12 middle
13-16 ring
17-20 pinky
```
Dùng landmark 0 (cổ tay) làm gốc tịnh tiến, khoảng cách 0↔9 làm tỉ lệ chuẩn hoá.
