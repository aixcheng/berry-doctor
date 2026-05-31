import os

# 模型目录（相对于 yolo_train/ 根目录）
MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")

# 默认模型：葡萄病害
DEFAULT_MODEL = os.path.join(MODELS_DIR, "grape", "best.pt")

# DeepSeek API
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "your-api-key-here")
DEEPSEEK_BASE_URL = "https://api.deepseek.com"
DEEPSEEK_MODEL = "deepseek-chat"

# Flask
FLASK_HOST = os.getenv("FLASK_HOST", "0.0.0.0")
FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))
FLASK_DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"

# 上传文件
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")

# 病害中英文映射（葡萄病害）
DISEASE_NAME_MAP = {
    "Black_rot": "黑腐病",
    "Esca": "埃斯卡病（黑麻疹）",
    "Leaf_blight": "叶枯病",
    "Healthy": "健康",
}
