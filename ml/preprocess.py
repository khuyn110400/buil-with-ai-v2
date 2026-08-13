"""
Tiền xử lý dữ liệu cử chỉ làng nghề.

Đọc toàn bộ file JSON do "Data Collection Mode" xuất ra (ml/data/raw/*.json),
chuẩn hoá landmark, thêm đặc trưng vận tốc, chia train/val/test THEO NGƯỜI,
rồi lưu ra ml/data/processed/{train,val,test}.npz.

QUAN TRỌNG: mọi công thức chuẩn hoá ở đây PHẢI được lặp lại y hệt khi suy luận
trong trình duyệt (xem hàm normalizeSequence phía JS). Các hằng số nằm ở CONFIG.

Cách chạy:
    python ml/preprocess.py
"""

import glob
import json
import os

import numpy as np
from sklearn.model_selection import GroupShuffleSplit

# --------------------------------------------------------------------------- #
# CONFIG — phải khớp với DataCollectionView.tsx và bước inference
# --------------------------------------------------------------------------- #
RAW_DIR = os.path.join(os.path.dirname(__file__), "data", "raw")
OUT_DIR = os.path.join(os.path.dirname(__file__), "data", "processed")
SEQ_LEN = 30            # T: số khung hình mỗi mẫu
NUM_LANDMARKS = 21
WRIST = 0               # landmark gốc để tịnh tiến
MIDDLE_MCP = 9          # landmark để đo kích thước bàn tay (chuẩn hoá tỉ lệ)
USE_VELOCITY = True     # ghép thêm vận tốc (delta giữa 2 frame)

# Nhãn — thứ tự này quyết định chỉ số lớp, phải khớp với train/inference.
LABELS = ["press_woodblock", "roll_flower", "slice_candy", "roll_incense", "idle"]
LABEL_TO_IDX = {name: i for i, name in enumerate(LABELS)}

VAL_FRACTION = 0.15
TEST_FRACTION = 0.15
SEED = 42


# --------------------------------------------------------------------------- #
# Chuẩn hoá 1 chuỗi
# --------------------------------------------------------------------------- #
def pad_or_truncate(frames: np.ndarray, T: int) -> np.ndarray:
    """Đưa chuỗi về đúng T frame: cắt bớt hoặc lặp frame cuối để pad."""
    n = frames.shape[0]
    if n == T:
        return frames
    if n > T:
        start = (n - T) // 2  # lấy cửa sổ giữa
        return frames[start:start + T]
    pad = np.repeat(frames[-1:], T - n, axis=0)
    return np.concatenate([frames, pad], axis=0)


def normalize_sequence(frames: np.ndarray, handedness: str) -> np.ndarray:
    """
    frames: (T, 21, 3) toạ độ landmark chuẩn hoá theo ảnh (0..1).
    Trả về (T, 21, 3) đã:
      - Tịnh tiến: trừ vị trí cổ tay của FRAME ĐẦU (giữ nguyên quỹ đạo chuyển
        động của cả bàn tay theo thời gian — thứ phân biệt "ấn xuống" với
        "xẻ ngang").
      - Tỉ lệ: chia cho kích thước bàn tay (trung vị khoảng cách cổ tay↔MCP giữa)
        để bất biến với khoảng cách tới camera.
      - Lật gương tay trái về chuẩn tay phải (đồng nhất handedness).
    """
    frames = frames.astype(np.float32).copy()

    # Tịnh tiến theo cổ tay của frame đầu.
    origin = frames[0, WRIST, :].copy()
    frames -= origin

    # Tỉ lệ theo kích thước bàn tay (ổn định bằng trung vị qua các frame).
    sizes = np.linalg.norm(frames[:, MIDDLE_MCP, :] - frames[:, WRIST, :], axis=-1)
    scale = np.median(sizes)
    if scale < 1e-6:
        scale = 1.0
    frames /= scale

    # Lật gương: mọi tay trái -> tay phải (đảo trục x sau khi đã căn giữa).
    if handedness.lower().startswith("left"):
        frames[:, :, 0] *= -1.0

    return frames


def build_features(frames: np.ndarray) -> np.ndarray:
    """
    frames: (T, 21, 3) đã chuẩn hoá.
    Trả về (T, F): làm phẳng 21*3, ghép thêm vận tốc nếu USE_VELOCITY.
    """
    T = frames.shape[0]
    pos = frames.reshape(T, -1)                       # (T, 63)
    if not USE_VELOCITY:
        return pos
    vel = np.zeros_like(pos)
    vel[1:] = pos[1:] - pos[:-1]                       # delta giữa 2 frame
    return np.concatenate([pos, vel], axis=-1)        # (T, 126)


# --------------------------------------------------------------------------- #
# Nạp dữ liệu thô
# --------------------------------------------------------------------------- #
def load_samples():
    files = sorted(glob.glob(os.path.join(RAW_DIR, "*.json")))
    if not files:
        raise SystemExit(f"Không tìm thấy file JSON nào trong {RAW_DIR}. "
                         f"Hãy thu dữ liệu bằng chế độ #collect và chép file vào đó.")

    X, y, groups = [], [], []
    skipped = 0
    per_label = {name: 0 for name in LABELS}

    for path in files:
        with open(path, "r", encoding="utf-8") as f:
            payload = json.load(f)
        for s in payload.get("samples", []):
            label = s.get("label")
            if label not in LABEL_TO_IDX:
                skipped += 1
                continue
            frames = np.array(s["frames"], dtype=np.float32)  # (n, 21, 3)
            if frames.ndim != 3 or frames.shape[1] != NUM_LANDMARKS:
                skipped += 1
                continue
            frames = pad_or_truncate(frames, SEQ_LEN)
            frames = normalize_sequence(frames, s.get("handedness", "Right"))
            feats = build_features(frames)                    # (T, F)

            X.append(feats)
            y.append(LABEL_TO_IDX[label])
            groups.append(str(s.get("participant_id", "unknown")))
            per_label[label] += 1

    print(f"Đã nạp {len(X)} mẫu từ {len(files)} file (bỏ qua {skipped}).")
    for name in LABELS:
        print(f"  - {name}: {per_label[name]}")

    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int64), np.array(groups)


# --------------------------------------------------------------------------- #
# Chia tập THEO NGƯỜI (tránh rò rỉ dữ liệu)
# --------------------------------------------------------------------------- #
def split_by_group(X, y, groups):
    n_groups = len(set(groups))
    if n_groups < 3:
        print(f"⚠️  Chỉ có {n_groups} người — nên có ≥3 người để chia sạch. "
              f"Tạm chia ngẫu nhiên (có thể rò rỉ, điểm số lạc quan).")
        idx = np.arange(len(X))
        rng = np.random.default_rng(SEED)
        rng.shuffle(idx)
        n_test = max(1, int(len(idx) * TEST_FRACTION))
        n_val = max(1, int(len(idx) * VAL_FRACTION))
        test_idx = idx[:n_test]
        val_idx = idx[n_test:n_test + n_val]
        train_idx = idx[n_test + n_val:]
        return train_idx, val_idx, test_idx

    # Tách test theo nhóm người trước.
    gss = GroupShuffleSplit(n_splits=1, test_size=TEST_FRACTION, random_state=SEED)
    trainval_idx, test_idx = next(gss.split(X, y, groups))

    # Rồi tách val từ phần còn lại, vẫn theo nhóm.
    val_ratio = VAL_FRACTION / (1.0 - TEST_FRACTION)
    gss2 = GroupShuffleSplit(n_splits=1, test_size=val_ratio, random_state=SEED)
    tr_rel, val_rel = next(gss2.split(X[trainval_idx], y[trainval_idx], groups[trainval_idx]))
    train_idx = trainval_idx[tr_rel]
    val_idx = trainval_idx[val_rel]
    return train_idx, val_idx, test_idx


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    X, y, groups = load_samples()
    train_idx, val_idx, test_idx = split_by_group(X, y, groups)

    print(f"\nChia tập: train={len(train_idx)}  val={len(val_idx)}  test={len(test_idx)}")
    print(f"Người ở train: {sorted(set(groups[train_idx]))}")
    print(f"Người ở val  : {sorted(set(groups[val_idx]))}")
    print(f"Người ở test : {sorted(set(groups[test_idx]))}")

    meta = dict(
        seq_len=SEQ_LEN,
        num_landmarks=NUM_LANDMARKS,
        use_velocity=USE_VELOCITY,
        feature_dim=X.shape[-1],
        labels=LABELS,
    )
    for name, idx in [("train", train_idx), ("val", val_idx), ("test", test_idx)]:
        np.savez_compressed(os.path.join(OUT_DIR, f"{name}.npz"),
                            X=X[idx], y=y[idx], groups=groups[idx])
    with open(os.path.join(OUT_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Đã lưu vào {OUT_DIR}: train.npz / val.npz / test.npz / meta.json")
    print(f"   Shape mỗi mẫu: (T={SEQ_LEN}, F={X.shape[-1]})")


if __name__ == "__main__":
    main()
