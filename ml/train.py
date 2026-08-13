"""
Huấn luyện model nhận diện cử chỉ làng nghề (dynamic gesture).

Đọc ml/data/processed/{train,val,test}.npz, augment tập train, train một
1D-CNN gọn nhẹ (hợp để chạy real-time trong trình duyệt), rồi đánh giá trên
tập test (chia theo người) bằng confusion matrix + báo cáo từng lớp.

Cách chạy:
    python ml/train.py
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

tf.random.set_seed(SEED)
np.random.seed(SEED)


# --------------------------------------------------------------------------- #
# Augmentation (chỉ áp cho tập train)
# --------------------------------------------------------------------------- #
def augment_batch(X, feature_dim, num_landmarks=21, use_velocity=True):
    """
    Làm phong phú dữ liệu để chống overfit. Thao tác trên toạ độ vị trí rồi
    tính lại vận tốc để hai kênh luôn nhất quán.
    X: (N, T, F)
    """
    N, T, F = X.shape
    pos_dim = num_landmarks * 3
    out = []
    rng = np.random.default_rng(SEED)

    for i in range(N):
        pos = X[i, :, :pos_dim].reshape(T, num_landmarks, 3).copy()

        # 1) Nhiễu Gauss nhỏ (jitter).
        pos += rng.normal(0, 0.01, pos.shape).astype(np.float32)

        # 2) Co giãn tỉ lệ ngẫu nhiên ±15%.
        pos *= rng.uniform(0.85, 1.15)

        # 3) Xoay nhẹ quanh trục z (mặt phẳng ảnh) ±15°.
        theta = rng.uniform(-np.pi / 12, np.pi / 12)
        c, s = np.cos(theta), np.sin(theta)
        x, y = pos[..., 0].copy(), pos[..., 1].copy()
        pos[..., 0] = c * x - s * y
        pos[..., 1] = s * x + c * y

        # 4) Dịch thời gian nhẹ (time-shift) bằng lăn vòng vài frame.
        shift = rng.integers(-2, 3)
        if shift != 0:
            pos = np.roll(pos, shift, axis=0)

        flat = pos.reshape(T, -1)
        if use_velocity:
            vel = np.zeros_like(flat)
            vel[1:] = flat[1:] - flat[:-1]
            feat = np.concatenate([flat, vel], axis=-1)
        else:
            feat = flat
        out.append(feat)

    return np.array(out, dtype=np.float32)


# --------------------------------------------------------------------------- #
# Model
# --------------------------------------------------------------------------- #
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
    m.compile(optimizer="adam",
              loss="sparse_categorical_crossentropy",
              metrics=["accuracy"])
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
    F = Xtr.shape[-1]
    print(f"train={Xtr.shape}  val={Xval.shape}  test={Xte.shape}  F={F}")

    # Augment train x2 (bản gốc + bản biến đổi).
    Xaug = augment_batch(Xtr, F, meta["num_landmarks"], meta["use_velocity"])
    Xtr_full = np.concatenate([Xtr, Xaug], axis=0)
    ytr_full = np.concatenate([ytr, ytr], axis=0)

    # Cân bằng lớp.
    classes = np.unique(ytr_full)
    weights = compute_class_weight("balanced", classes=classes, y=ytr_full)
    class_weight = {int(c): float(w) for c, w in zip(classes, weights)}

    model = build_model(T, F, len(labels))
    model.summary()

    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=12,
                                         restore_best_weights=True),
        tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5,
                                             patience=5, min_lr=1e-5),
    ]
    model.fit(Xtr_full, ytr_full, validation_data=(Xval, yval),
              epochs=EPOCHS, batch_size=BATCH, class_weight=class_weight,
              callbacks=callbacks, verbose=2)

    # Đánh giá trên test (theo người).
    print("\n===== ĐÁNH GIÁ TRÊN TẬP TEST (chia theo người) =====")
    proba = model.predict(Xte, verbose=0)
    ypred = proba.argmax(axis=1)
    print(classification_report(yte, ypred, target_names=labels, zero_division=0))
    print("Confusion matrix (hàng = thật, cột = dự đoán):")
    print(confusion_matrix(yte, ypred))

    os.makedirs(MODEL_DIR, exist_ok=True)
    keras_path = os.path.join(MODEL_DIR, "gesture_model.keras")
    model.save(keras_path)
    with open(os.path.join(MODEL_DIR, "labels.json"), "w", encoding="utf-8") as f:
        json.dump({"labels": labels, "seq_len": T, "feature_dim": int(F),
                   "use_velocity": meta["use_velocity"]}, f,
                  ensure_ascii=False, indent=2)
    print(f"\n✅ Đã lưu model: {keras_path}")
    print(f"   Nhãn + cấu hình: {os.path.join(MODEL_DIR, 'labels.json')}")
    print("   Bước tiếp: python ml/export.py để chuyển sang TensorFlow.js")


if __name__ == "__main__":
    main()
