"""
Xuất model đã train sang TensorFlow.js để nhúng vào game (chạy trong trình duyệt).

Tạo ra thư mục ml/models/tfjs/ gồm model.json + các file .bin. Copy thư mục này
(hoặc nội dung) vào public/ của app rồi load bằng @tensorflow/tfjs:
    const model = await tf.loadLayersModel('/tfjs/model.json');

Cách chạy:
    python ml/export.py
"""

import os
import subprocess
import sys

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
KERAS_PATH = os.path.join(MODEL_DIR, "gesture_model.keras")
TFJS_DIR = os.path.join(MODEL_DIR, "tfjs")


def main():
    if not os.path.exists(KERAS_PATH):
        raise SystemExit(f"Chưa thấy {KERAS_PATH}. Hãy chạy python ml/train.py trước.")

    os.makedirs(TFJS_DIR, exist_ok=True)

    # Ưu tiên dùng API Python của tensorflowjs (ổn định nhất cho .keras).
    try:
        import tensorflow as tf
        import tensorflowjs as tfjs
        model = tf.keras.models.load_model(KERAS_PATH)
        tfjs.converters.save_keras_model(model, TFJS_DIR)
    except Exception as e:  # fallback: CLI converter
        print(f"API Python lỗi ({e}); thử converter CLI...")
        subprocess.check_call([
            sys.executable, "-m", "tensorflowjs.converters.converter",
            "--input_format", "keras",
            KERAS_PATH, TFJS_DIR,
        ])

    print(f"\n✅ Đã xuất TensorFlow.js vào: {TFJS_DIR}")
    print("   Copy thư mục này vào public/tfjs/ của app, rồi load:")
    print("     const model = await tf.loadLayersModel('/tfjs/model.json');")
    print("   Nhớ đọc kèm ml/models/labels.json để map chỉ số lớp -> tên thao tác,")
    print("   và LẶP LẠI y hệt bước chuẩn hoá trong preprocess.py khi suy luận.")


if __name__ == "__main__":
    main()
