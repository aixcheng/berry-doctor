# 浆果医生 — 小浆果病虫害多模态识别微信小程序

基于 YOLOv8n 的葡萄病害图像识别 + DeepSeek AI 种植专家问诊的微信小程序。

## 技术栈

- **视觉识别**: YOLOv8n (Ultralytics)，4 分类（黑腐病/埃斯卡病/叶枯病/健康），置信度 99.8%
- **后端**: Python Flask + gunicorn + Docker
- **大模型**: DeepSeek API，农业领域 System Prompt 限定回答范围
- **前端**: 微信小程序原生（WXML/WXSS/JS），数据驱动架构
- **部署**: Docker + docker-compose + ngrok 内网穿透

## 项目结构

```
├── yolo_train/          # YOLOv8n 训练脚本与数据集
├── miniprogram/         # 微信小程序前端
└── flask_server/        # Flask API 后端（YOLO推理 + DeepSeek集成）
```

## 核心功能

1. 拍照上传 → YOLOv8n 实时识别病害
2. 识别结果 → 病害详情与防治建议
3. AI 种植专家 → DeepSeek 多轮对话问诊
4. 6 种浆果病害知识库，数据驱动动态渲染

## 作者

肖杰成 (aixcheng) — 负责模型训练与全栈开发
