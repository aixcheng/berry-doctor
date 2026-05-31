from ultralytics import YOLO

# 加载预训练模型（你也可以改成 yolov8m.pt / yolov8s.pt）
model = YOLO("yolov8n.pt")

# 开始训练
model.train(
    data="grape_data.yaml",
    epochs=20,
    imgsz=640,
    batch=16,
    project="runs",
    name="grape_disease",
    workers=0  # 如果多线程出问题就设为0
)