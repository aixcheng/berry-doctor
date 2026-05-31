# 浆果医生 — Claude 协作指南

## 项目结构

```
浆果医生/
├── yolo_train/                     # Flask 后端
│   ├── app.py                      # 路由注册 + CORS
│   ├── config.py                   # 全局配置（模型路径/API Key/端口）
│   ├── predict.py                  # YOLOv8 推理模块
│   ├── ask.py                      # DeepSeek LLM 问诊模块
│   ├── requirements.txt
│   ├── Dockerfile / docker-compose.yml
│   └── models/grape/best.pt        # 已训练权重（葡萄病害4分类）
├── 浆果医生微信小程序前端/          # 微信小程序
│   └── miniprogram/
│       ├── app.wxss                # 全局设计系统（CSS变量/按钮/卡片/动画）
│       ├── utils/
│       │   ├── config.js           # API 地址（BASE_URL）
│       │   ├── api.js              # wx.request / uploadFile 封装
│       │   └── berryData.js        # 6种浆果结构化数据
│       └── pages/
│           ├── index/              # 首页：识别+问诊+历史+网格
│           ├── result/             # 识别结果详情页
│           ├── about/              # 关于
│           └── <berry>/            # 6个浆果详情页（数据驱动）
└── docs/superpowers/specs/         # 设计文档（如已过期以代码为准）
```

## 核心规则

### 前端

- **所有 API 调用必须通过 `utils/api.js`**，不直接调 `wx.request`/`wx.uploadFile`
- **API 地址只在 `utils/config.js` 里改**，不改 api.js
- **详情页 JS 不要硬编码数据**，从 `utils/berryData.js` 的 `getBerryById(id)` 取
- **6个详情页 WXML 完全相同**，改一处要同步改另外5个
- **跨页面传意图用 `app.globalData`**（如 `pendingCamera`、`pendingQuestion`）
- WXSS 使用 CSS 变量（定义在 app.wxss），不用硬编码颜色
- 小程序内所有图片在 `/images/` 目录下，不引用外部 URL

### 后端

- **app.py 只做路由胶水**，业务逻辑分别在 predict.py / ask.py
- **配置只在 config.py 里改**，敏感信息用环境变量
- DeepSeek API Key 从环境变量 `DEEPSEEK_API_KEY` 读取
- YOLO 模型放 `models/` 目录，路径在 config.py 的 `DEFAULT_MODEL`
- `/predict` 返回统一 JSON：`{ success, results: [{ class, name_cn, confidence }] }`
- `/ask` 返回统一 JSON：`{ success, answer, model }`

## 设计系统

| Token | Value | 用途 |
|-------|-------|------|
| `--green-deep` | #2D5A27 | 导航栏/渐变深色 |
| `--green-leaf` | #4A8C3F | 主色调/边框 |
| `--gold` | #D4953A | 强调色/accent |
| `--cream` | #FBF7F0 | 页面背景 |
| `--earth` | #3C3024 | 主文字色 |
| `--earth-light` | #8B7355 | 副文字色 |
| `--shadow-sm/md/lg` | 3级阴影 | 卡片分层 |

## 开发启动

```bash
# 后端
cd yolo_train
pip install -r requirements.txt
python app.py  # → :5000

# ngrok 隧道
ngrok http 5000  # 拿到地址后更新前端 config.js

# 前端：微信开发者工具打开 浆果医生微信小程序前端/miniprogram/
# "详情 → 本地设置" 勾选"不校验合法域名"
```

## 接口验证

```bash
curl http://localhost:5000/
curl -X POST http://localhost:5000/ask -H "Content-Type: application/json" -d "{\"question\":\"蓝莓叶子发黄怎么办？\"}"
curl -X POST http://localhost:5000/predict -F "file=@uploads/test.jpg"
```

## 文件规范

- WXSS 文件首行为 `/* === 浆果医生 · <页面名> === */`
- JS 的 Page data 里用 `null` 表示未加载，空数组/空字符串表示已加载但为空
- 后端 Python 文件名用 `lower_snake_case`，函数名同理
- 不在代码里写注释解释 WHAT，只看不懂 WHY 时才加一行
