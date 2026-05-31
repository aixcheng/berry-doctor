import os
import uuid
from ultralytics import YOLO
from config import DEFAULT_MODEL, UPLOAD_FOLDER, DISEASE_NAME_MAP

_model = None


def get_model(model_path=None):
    """懒加载模型，避免 Flask debug 模式重复加载"""
    global _model
    path = model_path or DEFAULT_MODEL
    if _model is None:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        _model = YOLO(path)
    return _model


def save_upload(file_storage):
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    filename = str(uuid.uuid4()) + ".jpg"
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file_storage.save(file_path)
    return file_path


def predict(file_storage):
    file_path = save_upload(file_storage)
    model = get_model()
    results = model.predict(file_path)

    names = model.names
    boxes = results[0].boxes

    if boxes is None or len(boxes) == 0:
        return []

    classes = boxes.cls.tolist()
    confidences = boxes.conf.tolist()

    output = []
    for cls, conf in zip(classes, confidences):
        class_name = names[int(cls)]
        output.append({
            "class": class_name,
            "name_cn": DISEASE_NAME_MAP.get(class_name, class_name),
            "confidence": round(conf, 3),
        })

    return output
