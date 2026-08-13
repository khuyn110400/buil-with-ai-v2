# Pipeline huấn luyện model cử chỉ làng nghề

Xử lý dữ liệu thu từ "Data Collection Mode" (`#collect`) → train → xuất TensorFlow.js
để nhúng lại vào game.

## 0. Chuẩn bị môi trường

```bash
cd ml
python -m venv .venv && source .venv/bin/activate   # (Windows: .venv\Scripts\activate)
pip install -r requirements.txt
```

## 1. Thu thập & đặt dữ liệu

- Chạy app, mở `http://localhost:<port>/#collect`, ghi mẫu, bấm **XUẤT FILE JSON**.
- Chép mọi file JSON vào `ml/data/raw/`.
- Mỗi người dùng một `participant_id` khác nhau (p01, p02, ...).

## 2. Tiền xử lý

```bash
python preprocess.py
```
Sinh ra `ml/data/processed/{train,val,test}.npz` + `meta.json`. Chia tập **theo người**
(cùng một người không nằm ở 2 tập → tránh rò rỉ, điểm số thực tế hơn).

## 3. Huấn luyện

```bash
python train.py
```
Train 1D-CNN, in `classification_report` + `confusion_matrix` trên tập test.
Lưu `ml/models/gesture_model.keras` + `labels.json`.

## 4. Xuất sang TensorFlow.js

```bash
python export.py
```
Sinh `ml/models/tfjs/` (model.json + .bin). Copy vào `public/tfjs/` của app.

## 5. Nhúng vào game (inference real-time)

Cần lặp lại **CHÍNH XÁC** bước chuẩn hoá của `preprocess.py` trong JS:

1. Mỗi frame: MediaPipe HandLandmarker → 21 điểm `[x,y,z]` → đẩy vào buffer trượt giữ
   `SEQ_LEN` (30) frame gần nhất.
2. Khi đủ 30 frame, chuẩn hoá:
   - **Tịnh tiến:** trừ vị trí cổ tay (landmark 0) của **frame đầu** khỏi mọi điểm ở mọi
     frame (giữ quỹ đạo chuyển động).
   - **Tỉ lệ:** chia cho **trung vị** khoảng cách cổ tay(0)↔MCP-giữa(9) qua các frame.
   - **Lật gương:** nếu tay trái → nhân trục x với −1.
   - **Vận tốc:** ghép thêm `delta = frame[t] − frame[t−1]` (frame đầu = 0).
   - Feature cuối: `[pos(63), vel(63)]` → F = 126, shape `(30, 126)`.
3. `model.predict` → softmax 5 lớp. Lấy `argmax`, chỉ nhận khi xác suất > ngưỡng (vd 0.7),
   thêm bỏ phiếu theo thời gian để đỡ nhấp nháy.
4. Nếu lớp == thao tác của làng nghề hiện tại → cộng tiến trình trong `CraftGameView`.

Thứ tự nhãn (từ `labels.json`), index = lớp:
`["press_woodblock", "roll_flower", "slice_candy", "roll_incense", "idle"]`

## Điều chỉnh

- Đổi `SEQ_LEN`, `USE_VELOCITY` trong `preprocess.py` — nhớ đổi đồng bộ ở JS.
- Lớp hay nhầm nhau (xem confusion matrix) → thu thêm dữ liệu cho lớp đó, hoặc
  làm động tác khác biệt rõ hơn khi thiết kế.
