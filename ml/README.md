# Pipeline huấn luyện cử chỉ làng nghề — PILOT LÀNG SÌNH

Nhận diện **chuyển động nguyên thủy (motion primitive)** của **cả hai tay** từ
webcam, để game xâu chuỗi thành các bước làm tranh mộc bản làng Sình.

> **Thiết kế 3 tầng:** Làng nghề = chuỗi **bước** có thứ tự · mỗi bước = **dụng
> cụ + cử chỉ** · model chỉ học **cử chỉ (primitive)**. Game + dụng cụ + thứ tự
> bước phân biệt bước nào — nên model không cần tách các bước có chuyển động
> giống nhau (vd F01 cưa ≈ F09 lăn mực).

## Primitive trong pilot (5 + idle)

| Primitive | Map tới Frame | Mô tả tay |
|---|---|---|
| `circle_XY` | F03 | phải xoay chày quanh tâm, trái giữ cối |
| `tap_Z` | F04·F06·F07 | phải gõ búa lên-xuống, trái giữ đục |
| `spiral_out` | F11 | phải miết xoắn ốc từ tâm ra, trái đè giấy |
| `pinch_place` | F10 | **cả hai tay** kẹp mép giấy, nâng-đặt |
| `sweep` | F02·F08·F13 | phải quét qua lại, trái giữ mép |
| `idle` | — | tay nghỉ / linh tinh |

## 0. Môi trường

```bash
cd ml
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

## 1. Thu dữ liệu (#collect)

- Mở `http://localhost:<port>/#collect`.
- Nhập `participant_id` (mỗi người một mã), chọn primitive.
- **Giữ nút để ghi** → thực hiện trọn động tác bằng **cả hai tay** → **thả** để lưu.
  Thời lượng tuỳ động tác (2–10s đều được); clip quá ngắn bị bỏ.
- Xanh lá = tay phải, Vàng = tay trái. Cố gắng để cả hai tay trong khung khi
  động tác cần hai tay (vd `pinch_place`).
- **XUẤT FILE JSON** → chép vào `ml/data/raw/`.

Chỉ tiêu: ≥5–10 người, ~30–50 mẫu/primitive/người, đủ cả `idle`.

## 2–4. Xử lý → train → xuất

```bash
python preprocess.py   # resample về T=48, chuẩn hoá 2 tay, chia theo người
python train.py        # thêm vận tốc, augment, train 1D-CNN, in confusion matrix
python export.py       # -> TensorFlow.js trong models/tfjs/
```

## Biểu diễn dữ liệu

- Mỗi clip độ dài biến thiên → **resample về T=48 frame** (nội suy theo các frame
  có mặt của từng tay → vừa lấp khoảng trống vừa chuẩn hoá độ dài).
- Chuẩn hoá **từng tay**: tịnh tiến theo cổ tay frame đầu (giữ quỹ đạo), chia tỉ
  lệ theo cỡ tay. **Không lật gương** (giữ vai trò trái/phải).
- `preprocess` xuất **chỉ vị trí**: layout mỗi frame `[ R63 | L63 | presR | presL ]`
  = **128**. `train.py` thêm **vận tốc** → `[ pos126 | vel126 | pres2 ]` = **254**.
- Tay vắng → toàn số 0 + cờ hiện diện = 0.

## 5. Nhúng vào game (inference) — phải LẶP LẠI Y HỆT

1. HandLandmarker `numHands:2`, mỗi frame lấy tay R/L theo handedness → buffer trượt.
2. Khi đủ cửa sổ, **resample về 48 frame**, chuẩn hoá từng tay như trên, ghép
   `[R63|L63|presR|presL]`, rồi thêm vận tốc → `(48, 254)`.
3. `model.predict` → softmax các primitive (`labels.json`). Lọc theo ngưỡng +
   bỏ phiếu thời gian.
4. **Game (máy trạng thái):** mỗi bước của làng Sình khai báo primitive cần làm;
   nếu primitive dự đoán == primitive của bước hiện tại → cộng tiến trình, sang bước sau.

Thứ tự nhãn = chỉ số lớp:
`["circle_XY","tap_Z","spiral_out","pinch_place","sweep","idle"]`

## Ghi chú pilot

- Đây là **subset để validate** toàn bộ vòng thu→train→chơi. Khi 5 primitive này
  tách tốt (xem confusion matrix), mở rộng dần sang các primitive/bước còn lại.
- Nếu 2 primitive hay bị nhầm → thiết kế động tác khác biệt hơn hoặc thu thêm data.
