"""
Huấn luyện — PILOT LÀNG SÌNH (2 tay, primitive).

Đọc ml/data/processed/*.npz (chỉ chứa VỊ TRÍ), thêm VẬN TỐC, augment tập train,
train 1D-CNN, đánh giá trên test (chia theo người).

Layout X vị trí mỗi frame: [ R63 | L63 | presR | presL ] (128).
Sau khi thêm vận tốc:       [ pos126 | vel126 | pres2 ] (254) → input model.

Chạy:  python ml/train.py
"""

import json
import os

import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.utils.class_weight import compute_class_weight
from tensorflow.keras import layers, models

PROC_DIR = os.path.join(os.path.dirname(__file__), "data", "processed")
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
EPOCHS = 80
BATCH = 32
SEED = 42
POS_DIM = 126          # 2 tay * 21 * 3
PRESENCE_DIM = 2

tf.random.set_seed(SEED)
np.random.seed(SEED)


def add_velocity(Xpos):
    """(N,T,128) vị trí -> (N,T,254) gồm vị trí + vận tốc + cờ hiện diện."""
    pos = Xpos[..., :POS_DIM]
    pres = Xpos[..., POS_DIM:]
    vel = np.zeros_like(pos)
    vel[:, 1:, :] = pos[:, 1:, :] - pos[:, :-1, :]
    return np.concatenate([pos, vel, pres], axis=-1)


def augment_positions(Xpos, seed=SEED):
    """Augment TRÊN VỊ TRÍ (để vận tốc tính lại vẫn nhất quán). Giữ nguyên cờ."""
    N, T, _ = Xpos.shape
    rng = np.random.default_rng(seed)
    out = Xpos.copy()
    pos = out[..., :POS_DIM].reshape(N, T, 2, 21, 3)  # (N,T,hand,pt,xyz)

    for i in range(N):
        p = pos[i]
        p += rng.normal(0, 0.01, p.shape).astype(np.float32)   # jitter
        p *= rng.uniform(0.85, 1.15)                           # scale
        theta = rng.uniform(-np.pi / 12, np.pi / 12)           # xoay quanh z ±15°
        c, s = np.cos(theta), np.sin(theta)
        x, y = p[..., 0].copy(), p[..., 1].copy()
        p[..., 0] = c * x - s * y
        p[..., 1] = s * x + c * y
        shift = int(rng.integers(-2, 3))                       # dịch thời gian
        if shift != 0:
            p[:] = np.roll(p, shift, axis=0)
        pos[i] = p

    out[..., :POS_DIM] = pos.reshape(N, T, POS_DIM)
    return out


def build_model(T, F, n_classes):
    m = models.Sequential([
        layers.Input(shape=(T, F)),
        layers.Conv1D(64, 3, padding="same", activation="relu"),
        layers.BatchNormalization(),
        layers.Conv1D(64, 3, padding="same", activation="relu"),
        layers.MaxPooling1D(2),
        layers.Conv1D(128, 3, padding="same", activation="relu"),
        layers.BatchNormalization(),
        layers.GlobalAveragePooling1D(),
        layers.Dropout(0.4),
        layers.Dense(64, activation="relu"),
        layers.Dropout(0.3),
        layers.Dense(n_classes, activation="softmax"),
    ])
    m.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    return m


def load(split):
    d = np.load(os.path.join(PROC_DIR, f"{split}.npz"), allow_pickle=True)
    return d["X"], d["y"]


def main():
    with open(os.path.join(PROC_DIR, "meta.json"), encoding="utf-8") as f:
        meta = json.load(f)
    labels = meta["labels"]
    T = meta["seq_len"]

    Xtr, ytr = load("train")
    Xval, yval = load("val")
    Xte, yte = load("test")

    # Augment train (x2) TRÊN VỊ TRÍ, rồi mới thêm vận tốc cho tất cả.
    Xtr_aug = augment_positions(Xtr)
    Xtr_pos = np.concatenate([Xtr, Xtr_aug], axis=0)
    ytr_full = np.concatenate([ytr, ytr], axis=0)

    Xtr_f = add_velocity(Xtr_pos)
    Xval_f = add_velocity(Xval)
    Xte_f = add_velocity(Xte)
    F = Xtr_f.shape[-1]
    print(f"train={Xtr_f.shape} val={Xval_f.shape} test={Xte_f.shape} F={F}")

    classes = np.unique(ytr_full)
    weights = compute_class_weight("balanced", classes=classes, y=ytr_full)
    class_weight = {int(c): float(w) for c, w in zip(classes, weights)}

    model = build_model(T, F, len(labels))
    model.summary()

    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=12, restore_best_weights=True),
        tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=5, min_lr=1e-5),
    ]
    model.fit(Xtr_f, ytr_full, validation_data=(Xval_f, yval),
              epochs=EPOCHS, batch_size=BATCH, class_weight=class_weight,
              callbacks=callbacks, verbose=2)

    print("\n===== ĐÁNH GIÁ TRÊN TEST (chia theo người) =====")
    ypred = model.predict(Xte_f, verbose=0).argmax(axis=1)
    print(classification_report(yte, ypred, target_names=labels, zero_division=0))
    print("Confusion matrix (hàng=thật, cột=đoán):")
    print(confusion_matrix(yte, ypred))

    os.makedirs(MODEL_DIR, exist_ok=True)
    model.save(os.path.join(MODEL_DIR, "gesture_model.keras"))
    with open(os.path.join(MODEL_DIR, "labels.json"), "w", encoding="utf-8") as f:
        json.dump({"labels": labels, "seq_len": T, "feature_dim": int(F),
                   "pos_dim": POS_DIM, "presence_dim": PRESENCE_DIM, "n_hands": 2},
                  f, ensure_ascii=False, indent=2)
    print(f"\n✅ Lưu model: {os.path.join(MODEL_DIR, 'gesture_model.keras')}")
    print("   Tiếp: python ml/export.py")


if __name__ == "__main__":
    main()
