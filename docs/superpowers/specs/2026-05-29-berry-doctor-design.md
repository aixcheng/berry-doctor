# 浆果医生 - 全栈 AI 项目设计方案

**日期**: 2026-05-29
**类型**: 前后端对接优化 & 全栈打磨
**目标**: 将项目打造为简历上经得起深挖的全栈 AI 项目

---

## 一、整体架构

```
小程序前端 (WeChat Mini Program)  ←→  HTTPS/ngrok  →→  Flask 后端 (yolo_train/)
                                                          ├── app.py      路由 & CORS
                                                          ├── predict.py  YOLO 推理
                                                          ├── ask.py      LLM 问诊
                                                          ├── config.py   配置管理
                                                          └── models/     多模型目录

前端 utils/:
  config.js      - API 地址集中管理
  api.js         - wx.request / uploadFile 封装
  berryData.js   - 浆果 & 病虫害结构化数据
```

## 二、后端设计

### 2.1 模块化拆分

- `app.py`: Flask 入口，注册路由、CORS、统一错误处理
- `config.py`: 集中管理所有配置项（模型路径、API Key、端口等）
- `predict.py`: YOLO 模型加载 → 预处理 → 推理 → 结果格式化；支持多模型目录
- `ask.py`: 构建 System Prompt（浆果种植专家）→ 调 DeepSeek API → 解析回复
- `requirements.txt`: ultralytics, torch(cpu), flask, flask-cors, openai, gunicorn
- `Dockerfile` + `docker-compose.yml`: 一键部署
- `.env.example`: 敏感信息模板（API Key 不进镜像）

### 2.2 接口契约

**POST /predict** (multipart/form-data, field: file)
```
Response 200: { "success": true, "results": [{ "class", "name_cn", "confidence" }] }
Response 4xx: { "success": false, "error": "...", "code": "NO_FILE" }
```

**POST /ask** (application/json, body: { question, context? })
```
Response 200: { "success": true, "answer": "...", "model": "deepseek-chat" }
Response 5xx: { "success": false, "error": "...", "code": "LLM_ERROR" }
```

### 2.3 LLM 选型

- 主选 DeepSeek API（最新版模型），中文能力强，已有 token 额度
- 接口兼容 OpenAI SDK 格式，方便未来替换
- System Prompt: 浆果种植专家角色，限定农业问诊领域

## 三、前端设计

### 3.1 文件结构

```
miniprogram/
├── utils/
│   ├── config.js         # BASE_URL 集中管理
│   ├── api.js            # uploadImage(), askQuestion() 封装
│   └── berryData.js      # 6种浆果 + 病虫害结构化数据
├── pages/
│   ├── index/            # 首页（拍照识别、问诊、浆果网格、识别历史）
│   ├── result/           # ✨新增：识别结果详情（病害名、置信度、防治方案）
│   ├── about/            # 关于（不动）
│   └── */                # 6个详情页（数据驱动渲染 + 拍照识别入口）
└── components/
```

### 3.2 核心链路

**图片识别**: 拍照 → POST /predict → navigateTo result页 → 展示图片+病害+防治方案 → "问此病害"跳回问诊

**文字问诊**: 输入问题 → POST /ask（可带识别上下文）→ 渲染回答

**识别历史**: wx.setStorageSync 存最近5条，首页展示列表，点击可回看历史结果

### 3.3 详情页改造

- JS 从 berryData.js 加载数据 setData，WXML 用 wx:for 动态渲染
- 每页新增"拍照识别"按钮，跳转首页并触发识别
- 新增浆果品类只需在 berryData.js 加数据记录

## 四、部署方案

- 开发阶段: Docker Compose 本地启动 → ngrok 暴露 HTTPS → 微信开发者工具调试
- 小程序开发模式勾选"不校验合法域名"，开发阶段无需备案
- 生产就绪: 改 nginx 反代 + 域名 + SSL，docker-compose 上云

## 五、不做

- 不加登录/用户体系（当前场景不需要，面试口述预留扩展点即可）
- 不加状态管理库（数据量小，Page data + Storage 足够）
- 不在详情页横向堆数量（纵向深度比横向数量有说服力）
