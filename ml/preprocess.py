"""
Tiền xử lý — PILOT LÀNG SÌNH (2 tay, thời lượng biến thiên).

Đọc file JSON schema_version=2 do Data Collection Mode xuất ra, resample mỗi
clip về T frame cố định, chuẩn hoá landmark từng tay, ghép 2 tay + cờ hiện diện,
chia train/val/test THEO NGƯỜI, lưu ml/data/processed/{train,val,test}.npz.

Đầu ra X CHỈ chứa VỊ TRÍ (chưa có vận tốc) — vận tốc được thêm ở train.py và ở
JS lúc suy luận, để augmentation và vận tốc luôn nhất quán.

Layout mỗi frame trong X: [ R(21*3=63) | L(63) | presenceR | presenceL ] = 128.

Chạy:  python ml/preprocess.py
"""

import glob
import json
import os

import numpy as np
from sklearn.model_selection import GroupShuffleSplit

RAW_DIR = os.path.join(os.path.dirname(__file__), "data", "raw")
OUT_DIR = os.path.join(os.path.dirname(__file__), "data", "processed")

SEQ_LEN = 48                 # T: mọi clip resample về 48 frame (~1.6s chuẩn hoá)
HAND_POINTS = 21
WRIST = 0
MIDDLE_MCP = 9
PRESENCE_MIN_RATIO = 0.30    # tay hiện diện < 30% số frame → coi như vắng
HAND_DIM = HAND_POINTS * 3   # 63

# Nhãn pilot — thứ tự = chỉ số lớp (phải khớp train.py & inference).
LABELS = ["circle_XY", "tap_Z", "spiral_out", "pinch_place", "sweep", "idle"]
LABEL_TO_IDX = {n: i for i, n in enumerate(LABELS)}

VAL_FRACTION = 0.15
TEST_FRACTION = 0.15
SEED = 42


def resample_hand(frames, hand_key):
    """
    frames: list[{'L':..|None, 'R':..|None}] độ dài n (biến thiên).
    Trả về (pos (SEQ_LEN,21,3), present: bool).
    Dùng CHÍNH các frame có mặt của tay để nội suy về SEQ_LEN — vừa lấp khoảng
    trống vừa chuẩn hoá độ dài trong một bước.
    """
    n = len(frames)
    present_idx = [i for i in range(n) if frames[i].get(hand_key) is not None]
    if n == 0 or len(present_idx) < max(2, int(n * PRESENCE_MIN_RATIO)):
        return np.zeros((SEQ_LEN, HAND_POINTS, 3), dtype=np.float32), False

    xp = np.array(present_idx, dtype=np.float32) / max(1, (n - 1))  # 0..1
    vals = np.array([frames[i][hand_key] for i in present_idx], dtype=np.float32)  # (m,21,3)
    grid = np.linspace(0.0, 1.0, SEQ_LEN)

    out = np.zeros((SEQ_LEN, HAND_POINTS, 3), dtype=np.float32)
    for j in range(HAND_POINTS):
        for c in range(3):
            out[:, j, c] = np.interp(grid, xp, vals[:, j, c])
    return out, True


def normalize_hand(pos, present):
    """Tịnh tiến theo cổ tay frame đầu, chia tỉ lệ theo cỡ tay. Giữ vai trò L/R
    (KHÔNG lật gương). Tay vắng giữ nguyên toàn số 0."""
    if not present:
        return pos
    pos = pos.copy()
    origin = pos[0, WRIST, :].copy()
    pos -= origin
    sizes = np.linalg.norm(pos[:, MIDDLE_MCP, :] - pos[:, WRIST, :], axis=-1)
    scale = np.median(sizes)
    if scale < 1e-6:
        scale = 1.0
    pos /= scale
    return pos


def sample_to_features(frames):
    """frames -> X_pos (SEQ_LEN, 128): [R63 | L63 | presR | presL]."""
    posR, pR = resample_hand(frames, "R")
    posL, pL = resample_hand(frames, "L")
    posR = normalize_hand(posR, pR)
    posL = normalize_hand(posL, pL)

    flatR = posR.reshape(SEQ_LEN, -1)  # (T,63)
    flatL = posL.reshape(SEQ_LEN, -1)
    pres = np.zeros((SEQ_LEN, 2), dtype=np.float32)
    pres[:, 0] = 1.0 if pR else 0.0
    pres[:, 1] = 1.0 if pL else 0.0
    return np.concatenate([flatR, flatL, pres], axis=-1)  # (T,128)


def load_samples():
    files = sorted(glob.glob(os.path.join(RAW_DIR, "*.json")))
    if not files:
        raise SystemExit(f"Không có JSON trong {RAW_DIR}. Hãy thu bằng #collect và chép vào đó.")

    X, y, groups = [], [], []
    skipped = 0
    per_label = {n: 0 for n in LABELS}

    for path in files:
        with open(path, encoding="utf-8") as f:
            payload = json.load(f)
        if payload.get("schema_version") != 2:
            print(f"⚠️  Bỏ qua {os.path.basename(path)} (schema != 2).")
            continue
        for s in payload.get("samples", []):
            label = s.get("primitive")
            frames = s.get("frames")
            if label not in LABEL_TO_IDX or not frames:
                skipped += 1
                continue
            feats = sample_to_features(frames)
            X.append(feats)
            y.append(LABEL_TO_IDX[label])
            groups.append(str(s.get("participant_id", "unknown")))
            per_label[label] += 1

    print(f"Đã nạp {len(X)} mẫu từ {len(files)} file (bỏ {skipped}).")
    for n in LABELS:
        print(f"  - {n}: {per_label[n]}")
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int64), np.array(groups)


def split_by_group(X, y, groups):
    n_groups = len(set(groups))
    if n_groups < 3:
        print(f"⚠️  Chỉ {n_groups} người — nên ≥3 để chia sạch. Tạm chia ngẫu nhiên.")
        idx = np.arange(len(X))
        np.random.default_rng(SEED).shuffle(idx)
        n_test = max(1, int(len(idx) * TEST_FRACTION))
        n_val = max(1, int(len(idx) * VAL_FRACTION))
        return idx[n_test + n_val:], idx[n_test:n_test + n_val], idx[:n_test]

    gss = GroupShuffleSplit(n_splits=1, test_size=TEST_FRACTION, random_state=SEED)
    trainval_idx, test_idx = next(gss.split(X, y, groups))
    val_ratio = VAL_FRACTION / (1.0 - TEST_FRACTION)
    gss2 = GroupShuffleSplit(n_splits=1, test_size=val_ratio, random_state=SEED)
    tr_rel, val_rel = next(gss2.split(X[trainval_idx], y[trainval_idx], groups[trainval_idx]))
    return trainval_idx[tr_rel], trainval_idx[val_rel], test_idx


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    X, y, groups = load_samples()
    if len(X) == 0:
        raise SystemExit("Không có mẫu hợp lệ.")
    train_idx, val_idx, test_idx = split_by_group(X, y, groups)

    print(f"\nChia: train={len(train_idx)} val={len(val_idx)} test={len(test_idx)}")
    print(f"Người train: {sorted(set(groups[train_idx]))}")
    print(f"Người test : {sorted(set(groups[test_idx]))}")

    meta = dict(
        schema_version=2, craft="lang_sinh",
        seq_len=SEQ_LEN, hand_dim=HAND_DIM, n_hands=2,
        pos_dim=2 * HAND_DIM, presence_dim=2, feature_dim=X.shape[-1],
        labels=LABELS,
    )
    for name, idx in [("train", train_idx), ("val", val_idx), ("test", test_idx)]:
        np.savez_compressed(os.path.join(OUT_DIR, f"{name}.npz"),
                            X=X[idx], y=y[idx], groups=groups[idx])
    with open(os.path.join(OUT_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Lưu {OUT_DIR}: train/val/test.npz + meta.json")
    print(f"   X vị trí: (T={SEQ_LEN}, F={X.shape[-1]}) — vận tốc thêm ở train.py")


if __name__ == "__main__":
    main()
