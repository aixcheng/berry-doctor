# 浆果医生 全栈打磨实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将浆果医生项目从"前端骨架+后端demo"打磨为前后端连通、模块清晰、可演示的全栈 AI 项目。

**Architecture:** Flask 后端拆分为 predict.py（YOLO推理）、ask.py（DeepSeek LLM问诊）、app.py（路由胶水）三个模块；小程序前端新增 utils/ 工具层（config/api/berryData），新增识别结果页，6个详情页改为数据驱动渲染。

**Tech Stack:** Python 3.10, Flask, YOLOv8 (ultralytics), DeepSeek API, 微信小程序原生框架, Docker

---

## Phase 1: 后端模块化

### Task 1: 创建 config.py

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\config.py`

- [ ] **Step 1: 创建配置文件**

```python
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
FLASK_DEBUG = os.getenv("FLASK_DEBUG", "true").lower() == "true"

# 上传文件
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")

# 病害中英文映射（葡萄病害）
DISEASE_NAME_MAP = {
    "Black_rot": "黑腐病",
    "Esca": "埃斯卡病（黑麻疹）",
    "Leaf_blight": "叶枯病",
    "Healthy": "健康",
}
```

- [ ] **Step 2: 校验** — 确认路径正常

Run: `python -c "from config import MODELS_DIR, DEFAULT_MODEL; print(MODELS_DIR); print(DEFAULT_MODEL)"`

---

### Task 2: 创建 predict.py（YOLO 推理模块）

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\predict.py`

- [ ] **Step 1: 创建推理模块**

```python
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
```

- [ ] **Step 2: 校验** — 验证导入和模块结构

Run: `python -c "from predict import predict, get_model; print('predict.py OK')"`

---

### Task 3: 创建 ask.py（LLM 问诊模块）

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\ask.py`

- [ ] **Step 1: 创建问诊模块**

```python
from openai import OpenAI
from config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL

SYSTEM_PROMPT = """你是一位资深的浆果种植专家，精通小浆果（草莓、蓝莓、树莓、醋栗、桑葚、枸杞、葡萄等）的种植技术和病虫害防治。请遵循以下规则：

1. 只回答与浆果种植、病虫害识别与防治、土壤管理、施肥、修剪、采收相关的问题
2. 如果用户问题超出农业范围，礼貌地引导用户回到浆果种植主题
3. 回答应专业但通俗易懂，结合具体操作方法
4. 如果用户提供了识别结果（病虫害名称），请针对该病害给出详细的防治方案
5. 回答控制在 300 字以内，重点突出可操作的建议"""


def ask(question, context=None):
    client = OpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    if context:
        messages.append({"role": "user", "content": f"[已识别信息] {context}\n\n{question}"})
    else:
        messages.append({"role": "user", "content": question})

    try:
        response = client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=messages,
            max_tokens=500,
            temperature=0.7,
        )
        answer = response.choices[0].message.content
        return {"answer": answer, "model": DEEPSEEK_MODEL}
    except Exception as e:
        raise RuntimeError(f"LLM API 调用失败: {str(e)}")
```

- [ ] **Step 2: 校验**

Run: `python -c "from ask import ask, SYSTEM_PROMPT; print('ask.py OK')"`

---

### Task 4: 重构 app.py（路由胶水 + CORS）

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\app.py` (完整重写)

- [ ] **Step 1: 重写 app.py**

```python
from flask import Flask, request, jsonify
from flask_cors import CORS
from predict import predict
from ask import ask
from config import FLASK_HOST, FLASK_PORT, FLASK_DEBUG

app = Flask(__name__)
CORS(app)


@app.route("/predict", methods=["POST"])
def handle_predict():
    if "file" not in request.files:
        return jsonify({"success": False, "error": "缺少图片文件", "code": "NO_FILE"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"success": False, "error": "未选择文件", "code": "NO_FILE"}), 400

    try:
        results = predict(file)
        return jsonify({"success": True, "results": results})
    except Exception as e:
        return jsonify({"success": False, "error": str(e), "code": "PREDICT_ERROR"}), 500


@app.route("/ask", methods=["POST"])
def handle_ask():
    data = request.get_json(silent=True)
    if not data or "question" not in data:
        return jsonify({"success": False, "error": "缺少问诊问题", "code": "NO_QUESTION"}), 400

    question = data["question"]
    context = data.get("context", None)

    try:
        result = ask(question, context)
        return jsonify({"success": True, **result})
    except Exception as e:
        return jsonify({"success": False, "error": str(e), "code": "LLM_ERROR"}), 500


@app.route("/", methods=["GET"])
def health():
    return jsonify({"success": True, "service": "浆果医生 API", "version": "2.0"})


if __name__ == "__main__":
    app.run(host=FLASK_HOST, port=FLASK_PORT, debug=FLASK_DEBUG)
```

- [ ] **Step 2: 校验** — 启动后端确认路由注册成功

Run: `python app.py`
Expected: Flask 启动监听 0.0.0.0:5000，访问 http://localhost:5000/ 返回健康检查 JSON

---

### Task 5: 创建 requirements.txt

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\requirements.txt`

- [ ] **Step 1: 写入依赖文件**

```
flask>=3.0
flask-cors>=4.0
ultralytics>=8.0
torch>=2.0
openai>=1.0
gunicorn>=22.0
pillow>=10.0
```

- [ ] **Step 2: 校验**

Run: `pip install -r requirements.txt --dry-run` (可选，跳过若环境无 pip)

---

### Task 6: 创建 Docker 部署文件

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\Dockerfile`
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\docker-compose.yml`
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\.env.example`
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\.dockerignore`

- [ ] **Step 1: 创建 Dockerfile**

```dockerfile
FROM python:3.10-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx libglib2.0-0 && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p uploads models

EXPOSE 5000

CMD ["gunicorn", "-w", "2", "-b", "0.0.0.0:5000", "app:app"]
```

- [ ] **Step 2: 创建 docker-compose.yml**

```yaml
version: "3.8"
services:
  berry-doctor:
    build: .
    ports:
      - "5000:5000"
    volumes:
      - ./models:/app/models
      - ./uploads:/app/uploads
    environment:
      - DEEPSEEK_API_KEY=${DEEPSEEK_API_KEY}
      - FLASK_DEBUG=false
    restart: unless-stopped
```

- [ ] **Step 3: 创建 .env.example**

```
DEEPSEEK_API_KEY=sk-your-key-here
```

- [ ] **Step 4: 创建 .dockerignore**

```
__pycache__
*.pyc
.idea
grape_disease
runs
*.pt
!models/
.git
.env
.venv
```

---

### Task 7: 复制模型到 models/ 目录

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\models\grape\` (目录)

- [ ] **Step 1: 复制已训练的模型权重**

Run:
```bash
mkdir -p "C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\models\grape"
cp "C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\runs\grape_disease\weights\best.pt" "C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\models\grape\best.pt"
```

- [ ] **Step 2: 验证模型文件存在**

Run: `ls -la "C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train\models\grape\best.pt"`

---

## Phase 2: 前端工具层

### Task 8: 创建 utils/config.js

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\utils\config.js`

- [ ] **Step 1: 创建配置文件**

```js
// 后端 API 地址 — 开发时修改此处的 ngrok 地址
const BASE_URL = 'https://your-ngrok-url.ngrok-free.app';

// 请求超时时间（毫秒）
const TIMEOUT = 30000;

module.exports = {
  BASE_URL,
  TIMEOUT,
  PREDICT_URL: BASE_URL + '/predict',
  ASK_URL: BASE_URL + '/ask',
};
```

---

### Task 9: 创建 utils/api.js

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\utils\api.js`

- [ ] **Step 1: 创建 API 封装模块**

```js
const { PREDICT_URL, ASK_URL, TIMEOUT } = require('./config');

/**
 * 上传图片进行病虫害识别
 * @param {string} filePath - 本地图片路径
 * @returns {Promise<{success: boolean, results: Array}>}
 */
function uploadImage(filePath) {
  return new Promise((resolve, reject) => {
    wx.showLoading({ title: '识别中...' });

    wx.uploadFile({
      url: PREDICT_URL,
      filePath: filePath,
      name: 'file',
      timeout: TIMEOUT,
      success(res) {
        wx.hideLoading();
        try {
          const data = JSON.parse(res.data);
          if (data.success) {
            resolve(data);
          } else {
            reject(new Error(data.error || '识别失败'));
          }
        } catch (e) {
          reject(new Error('解析响应失败'));
        }
      },
      fail(err) {
        wx.hideLoading();
        reject(new Error(err.errMsg || '网络请求失败'));
      }
    });
  });
}

/**
 * 提交文字问诊
 * @param {string} question - 用户问题
 * @param {string} [context] - 可选上下文（如识别结果）
 * @returns {Promise<{success: boolean, answer: string}>}
 */
function askQuestion(question, context) {
  return new Promise((resolve, reject) => {
    wx.showLoading({ title: '专家思考中...' });

    wx.request({
      url: ASK_URL,
      method: 'POST',
      header: { 'content-type': 'application/json' },
      data: { question, context },
      timeout: TIMEOUT,
      success(res) {
        wx.hideLoading();
        if (res.data && res.data.success) {
          resolve(res.data);
        } else {
          reject(new Error((res.data && res.data.error) || '问诊失败'));
        }
      },
      fail(err) {
        wx.hideLoading();
        reject(new Error(err.errMsg || '网络请求失败'));
      }
    });
  });
}

module.exports = {
  uploadImage,
  askQuestion,
};
```

---

### Task 10: 创建 utils/berryData.js

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\utils\berryData.js`

- [ ] **Step 1: 创建浆果数据文件**

```js
// 6种小浆果的结构化数据
// 新增浆果品类只需在此数组追加一条记录

const berryData = [
  {
    id: 'blueberry',
    name: '蓝莓',
    subtitle: '越橘 | 蓝浆果',
    description: '蓝莓是杜鹃花科越橘属多年生灌木浆果类植物的统称，学名通常指Vaccinium spp.。原产于北美，现世界各地广泛栽培，尤其在美国、加拿大、智利、中国、欧洲等地是重要的经济作物。中国主要在东北、山东、云南、贵州、四川等地有规模化种植。蓝莓果实呈蓝色或紫黑色，表面覆盖白色果粉，富含花青素、维生素和矿物质，具有抗氧化、保护视力等功效。',
    pests: [
      {
        name: '茎溃疡病',
        symptoms: '主要危害枝条，初期出现红褐色小斑点，后期扩展为梭形溃疡斑，导致枝条枯死。',
        treatment: '冬季修剪时清除病枝；萌芽前喷3-5波美度石硫合剂；生长期喷25%咪鲜胺乳油1500倍液；避免偏施氮肥。'
      },
      {
        name: '蚜虫',
        symptoms: '群集在嫩梢、花蕾处吸食汁液，导致叶片卷曲变形，传播病毒病。',
        treatment: '悬挂黄色粘虫板诱杀；保护瓢虫等天敌；喷施10%吡虫啉可湿性粉剂2000倍液；冬季喷5%柴油乳剂杀灭越冬卵。'
      },
      {
        name: '缺铁性黄化病',
        symptoms: '新叶叶脉间失绿黄化，严重时全叶变黄白色，仅叶脉保持绿色。',
        treatment: '改良土壤，增施有机肥；施用硫磺粉降低土壤pH值；叶面喷施0.2%硫酸亚铁+0.1%柠檬酸溶液；滴灌螯合铁肥。'
      }
    ]
  },
  {
    id: 'gooseberry',
    name: '醋栗',
    subtitle: '灯笼果 | 鹅莓',
    description: '醋栗（学名：Ribes spp.），是醋栗科多年生落叶灌木，原生于北半球温带地区，在我国主要分布于东北、华北、西北等地，尤以黑龙江、吉林、辽宁等地栽培集中。果实呈球形或椭圆形，直径1-2厘米，成熟时呈黄绿色或紫红色，表面光滑或有细绒毛，口感酸甜多汁，富含维生素C、花青素、有机酸等营养成分。',
    pests: [
      {
        name: '白粉病',
        symptoms: '主要危害叶片、新梢和果实。叶片受害初期出现褪绿小点，后扩大为白色粉斑，严重时白粉覆盖整个叶片，叶片卷曲枯萎。',
        treatment: '冬季清园，剪除病枝病叶；萌芽前喷3-5波美度石硫合剂；发病初期喷25%粉锈宁可湿性粉剂1500倍液；增施磷钾肥，增强树势。'
      },
      {
        name: '蚜虫',
        symptoms: '群集在嫩叶、嫩梢上吸食汁液，导致叶片卷曲变形，影响新梢生长。',
        treatment: '保护天敌如瓢虫、草蛉；悬挂黄色粘虫板诱杀；喷施10%吡虫啉可湿性粉剂2000倍液；早春喷5%柴油乳剂杀灭越冬卵。'
      }
    ]
  },
  {
    id: 'raspberry',
    name: '树莓',
    subtitle: '覆盆子 | 山莓',
    description: '树莓（学名：Rubus idaeus L.），是蔷薇科悬钩子属多年生落叶灌木。原产于欧洲和亚洲温带地区，我国南北各地均有野生分布和人工栽培。果实为聚合果，成熟时呈红色、黄色或黑色，柔软多汁，风味酸甜浓郁，富含维生素C、维生素E、鞣花酸等抗氧化物质。',
    pests: [
      {
        name: '灰霉病',
        symptoms: '主要危害花和果实，受害部位出现灰色霉层，导致花腐和果腐，严重影响产量。',
        treatment: '合理修剪保持通风透光；及时摘除病花病果；花期喷50%腐霉利可湿性粉剂1000倍液；采收前停止用药。'
      },
      {
        name: '根腐病',
        symptoms: '根系变褐腐烂，地上部叶片黄化萎蔫，严重时整株枯死。',
        treatment: '选择排水良好的地块种植；避免连作；发病初期用50%多菌灵500倍液灌根；增施生物菌肥。'
      }
    ]
  },
  {
    id: 'strawberry',
    name: '草莓',
    subtitle: '凤梨草莓 | 洋莓',
    description: '草莓（学名：Fragaria × ananassa Duch.），是蔷薇科草莓属多年生草本植物。原产于美洲，现广泛栽培于世界各地，我国是草莓种植和消费第一大国。草莓果实色泽鲜艳，柔软多汁，酸甜适口，富含维生素C、叶酸和花青素，是鲜食和加工兼备的重要浆果。',
    pests: [
      {
        name: '白粉病',
        symptoms: '叶片、叶柄、果实均可受害，病部表面覆白色粉状霉层，叶片向上卷曲呈汤匙状。',
        treatment: '选用抗病品种；合理密植保持通风；发病初期喷25%粉锈宁可湿性粉剂2000倍液；硫磺熏蒸预防。'
      },
      {
        name: '红蜘蛛',
        symptoms: '在叶片背面吸食汁液，叶片出现黄白色小斑点，严重时叶片枯焦脱落。',
        treatment: '保持田间湿度；释放捕食螨进行生物防治；喷施1.8%阿维菌素乳油3000倍液；冬季清除枯叶杂草减少越冬虫源。'
      },
      {
        name: '灰霉病',
        symptoms: '花器和果实受害最重，病部产生灰色霉层，导致烂果，湿度大时迅速蔓延。',
        treatment: '地膜覆盖降低湿度；及时摘除病果；花期喷50%啶酰菌胺水分散粒剂1000倍液；注意轮换用药。'
      }
    ]
  },
  {
    id: 'mulberry',
    name: '桑葚',
    subtitle: '桑果 | 桑枣',
    description: '桑葚（学名：Morus alba L.），是桑科桑属落叶乔木或灌木的果实。原产于中国，已有数千年栽培历史，我国各地广泛种植。桑葚为聚花果，长圆形，成熟时呈紫黑色或乳白色，味甜多汁，富含花青素、白藜芦醇、维生素和矿物质，兼具食用与药用价值。',
    pests: [
      {
        name: '桑白粉病',
        symptoms: '叶片背面出现白色粉状霉斑，后扩大连片，严重时叶片提早脱落。',
        treatment: '秋季清除落叶减少病源；合理修剪改善通风；发病初期喷25%三唑酮可湿性粉剂1500倍液。'
      },
      {
        name: '桑天牛',
        symptoms: '幼虫蛀入枝干木质部取食，导致枝条枯死折断，成虫咬食嫩枝皮层。',
        treatment: '人工捕杀成虫；用钢丝钩杀蛀道内幼虫；用80%敌敌畏乳油浸泡棉球堵塞虫孔；冬季涂白树干防产卵。'
      }
    ]
  },
  {
    id: 'wolfberry',
    name: '枸杞',
    subtitle: '枸杞子 | 红枸杞',
    description: '枸杞（学名：Lycium barbarum L.），是茄科枸杞属多年生落叶灌木。原产于中国西北地区，宁夏、青海、甘肃、新疆是主产区，其中宁夏枸杞最为著名。枸杞果实呈椭圆形，成熟时为鲜红色或橙红色，干制后为暗红色，富含枸杞多糖、甜菜碱和类胡萝卜素，是传统的药食同源品种。',
    pests: [
      {
        name: '炭疽病',
        symptoms: '果实受害后出现暗褐色近圆形病斑，后扩大凹陷，严重时果实变黑脱落。',
        treatment: '冬季清园剪除病果病枝；雨季注意排水；发病初期喷50%多菌灵可湿性粉剂800倍液；采收前15天停止用药。'
      },
      {
        name: '木虱',
        symptoms: '若虫群集嫩叶嫩梢吸食汁液，并分泌蜜露诱发煤污病，严重影响生长。',
        treatment: '冬季修剪清除越冬虫源；早春喷5波美度石硫合剂；若虫期喷10%吡虫啉可湿性粉剂2000倍液。'
      }
    ]
  }
];

module.exports = {
  berryData,
  getBerryById(id) {
    return berryData.find(b => b.id === id) || null;
  },
  getAllBerries() {
    return berryData;
  }
};
```

---

## Phase 3: 前端页面改造

### Task 11: 改造首页 — JS

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\index\index.js`

- [ ] **Step 1: 重写 index.js**

```js
const { uploadImage, askQuestion } = require('../../utils/api');

const FRUITS = [
  { id: 'gooseberry', name: '醋栗', icon: '/images/gooseberry.jpg' },
  { id: 'raspberry', name: '树莓', icon: '/images/raspberry.jpg' },
  { id: 'blueberry', name: '蓝莓', icon: '/images/blueberry.jpg' },
  { id: 'strawberry', name: '草莓', icon: '/images/strawberry.jpg' },
  { id: 'mulberry', name: '桑葚', icon: '/images/mulberry.jpg' },
  { id: 'wolfberry', name: '枸杞', icon: '/images/wolfberry.jpg' }
];

const FRUIT_MAP = {
  '醋栗': 'gooseberry', '树莓': 'raspberry', '蓝莓': 'blueberry',
  '草莓': 'strawberry', '桑葚': 'mulberry', '枸杞': 'wolfberry'
};

Page({
  data: {
    fruits: FRUITS,
    searchValue: '',
    imagePath: '',
    imageResult: null,
    questionText: '',
    answerText: '',
    history: []
  },

  onShow() {
    this.loadHistory();
  },

  // === 浆果网格导航 ===
  navigateToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/${id}/${id}` });
  },

  // === 搜索 ===
  onSearchInput(e) {
    this.setData({ searchValue: e.detail.value });
  },

  onSearchConfirm() {
    const value = this.data.searchValue;
    if (!value) return;
    const matchedKey = Object.keys(FRUIT_MAP).find(k => k.includes(value) || value.includes(k));
    if (matchedKey) {
      wx.navigateTo({ url: `/pages/${FRUIT_MAP[matchedKey]}/${FRUIT_MAP[matchedKey]}` });
    } else {
      wx.showToast({ title: '未找到相关浆果', icon: 'none' });
    }
  },

  // === 图片识别 ===
  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ imagePath: res.tempFilePaths[0], imageResult: null });
      }
    });
  },

  uploadImage() {
    if (!this.data.imagePath) return;

    uploadImage(this.data.imagePath)
      .then((data) => {
        this.setData({ imageResult: data.results });
        this.saveHistory(data.results);
        if (data.results && data.results.length > 0) {
          const encoded = encodeURIComponent(JSON.stringify({
            imagePath: this.data.imagePath,
            results: data.results
          }));
          wx.navigateTo({ url: `/pages/result/result?data=${encoded}` });
        }
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '识别失败', icon: 'none' });
      });
  },

  // === 文字问诊 ===
  inputQuestion(e) {
    this.setData({ questionText: e.detail.value });
  },

  submitQuestion() {
    const question = this.data.questionText;
    if (!question) {
      wx.showToast({ title: '请输入问题', icon: 'none' });
      return;
    }

    let context = null;
    if (this.data.imageResult && this.data.imageResult.length > 0) {
      context = '识别结果: ' + this.data.imageResult.map(r => r.name_cn).join('、');
    }

    askQuestion(question, context)
      .then((data) => {
        this.setData({ answerText: data.answer });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '问诊失败', icon: 'none' });
      });
  },

  // === 识别历史 ===
  saveHistory(results) {
    if (!results || results.length === 0) return;
    const history = wx.getStorageSync('berry_history') || [];
    const record = {
      id: Date.now().toString(),
      imagePath: this.data.imagePath,
      results: results,
      time: new Date().toLocaleString()
    };
    history.unshift(record);
    if (history.length > 5) history.pop();
    wx.setStorageSync('berry_history', history);
  },

  loadHistory() {
    const history = wx.getStorageSync('berry_history') || [];
    this.setData({ history });
  },

  openHistory(e) {
    const id = e.currentTarget.dataset.id;
    const history = this.data.history;
    const record = history.find(h => h.id === id);
    if (record) {
      const encoded = encodeURIComponent(JSON.stringify({
        imagePath: record.imagePath,
        results: record.results
      }));
      wx.navigateTo({ url: `/pages/result/result?data=${encoded}` });
    }
  },

  clearHistory() {
    wx.removeStorageSync('berry_history');
    this.setData({ history: [] });
  }
});
```

---

### Task 12: 改造首页 — WXML

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\index\index.wxml`

- [ ] **Step 1: 更新首页模板（新增识别历史区域）**

```xml
<view class="container">
  <!-- 搜索框 -->
  <view class="search-box">
    <input
      placeholder="搜索浆果名称"
      bindinput="onSearchInput"
      bindconfirm="onSearchConfirm"
    />
  </view>

  <!-- 图片识别区域 -->
  <view class="section">
    <text class="title">📷 图片识别</text>
    <button bindtap="chooseImage">选择图片</button>
    <image wx:if="{{imagePath}}" src="{{imagePath}}" mode="widthFix" class="preview" />
    <button wx:if="{{imagePath}}" bindtap="uploadImage">上传并识别</button>
  </view>

  <!-- 文字问诊区域 -->
  <view class="section">
    <text class="title">💬 AI 问诊</text>
    <input placeholder="请输入您的种植问题" bindinput="inputQuestion" value="{{questionText}}" />
    <button bindtap="submitQuestion">提交问诊</button>
    <view wx:if="{{answerText}}" class="answer-card">
      <text class="answer-text">{{answerText}}</text>
    </view>
  </view>

  <!-- 识别历史 -->
  <view wx:if="{{history.length > 0}}" class="section">
    <view class="history-header">
      <text class="title">🕐 识别历史</text>
      <text class="clear-btn" bindtap="clearHistory">清空</text>
    </view>
    <view class="history-list">
      <block wx:for="{{history}}" wx:key="id">
        <view class="history-item" bindtap="openHistory" data-id="{{item.id}}">
          <image src="{{item.imagePath}}" mode="aspectFill" class="history-thumb" />
          <view class="history-info">
            <text class="history-name">{{item.results[0].name_cn}}</text>
            <text class="history-time">{{item.time}}</text>
          </view>
        </view>
      </block>
    </view>
  </view>

  <!-- 浆果网格 -->
  <view class="title">常见小浆果</view>
  <view class="grid">
    <block wx:for="{{fruits}}" wx:key="id">
      <view class="grid-item" bindtap="navigateToDetail" data-id="{{item.id}}">
        <image src="{{item.icon}}" mode="aspectFit" class="grid-icon" />
        <text>{{item.name}}</text>
      </view>
    </block>
  </view>
</view>
```

---

### Task 13: 改造首页 — WXSS

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\index\index.wxss`

- [ ] **Step 1: 更新首页样式**

```css
.container {
  padding: 20rpx;
  background-color: #f8f9fa;
  min-height: 100vh;
  box-sizing: border-box;
}

.search-box {
  background: #fff;
  border-radius: 50rpx;
  padding: 20rpx 30rpx;
  margin: 20rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.1);
}

.search-box input {
  font-size: 28rpx;
}

.section {
  background: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin: 20rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.05);
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 20rpx;
  text-align: center;
  color: #333;
  display: block;
}

.preview {
  width: 100%;
  max-height: 400rpx;
  border-radius: 12rpx;
  margin-top: 20rpx;
}

button {
  background: #4CAF50;
  color: white;
  border-radius: 50rpx;
  margin-top: 15rpx;
  font-size: 28rpx;
}

.answer-card {
  margin-top: 20rpx;
  padding: 20rpx;
  background: #f0f9eb;
  border-radius: 12rpx;
  border-left: 6rpx solid #4CAF50;
}

.answer-text {
  font-size: 28rpx;
  line-height: 1.7;
  color: #333;
}

/* 识别历史 */
.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-header .title {
  margin-bottom: 0;
}

.clear-btn {
  font-size: 26rpx;
  color: #999;
}

.history-list {
  margin-top: 20rpx;
}

.history-item {
  display: flex;
  align-items: center;
  padding: 15rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.history-thumb {
  width: 80rpx;
  height: 80rpx;
  border-radius: 10rpx;
  margin-right: 20rpx;
}

.history-info {
  display: flex;
  flex-direction: column;
}

.history-name {
  font-size: 28rpx;
  color: #333;
  font-weight: bold;
}

.history-time {
  font-size: 24rpx;
  color: #999;
  margin-top: 5rpx;
}

/* 浆果网格 */
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 30rpx;
  padding: 0 20rpx 40rpx;
}

.grid-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20rpx;
  border-radius: 20rpx;
  background: #fff;
  box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.08);
}

.grid-icon {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  margin-bottom: 15rpx;
}

input {
  font-size: 28rpx;
  padding: 15rpx 20rpx;
  border: 1rpx solid #e8e8e8;
  border-radius: 12rpx;
  width: 100%;
  box-sizing: border-box;
}
```

---

### Task 14: 创建识别结果页 — result

**Files:**
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\result\result.js`
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\result\result.json`
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\result\result.wxml`
- Create: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\result\result.wxss`

- [ ] **Step 1: 创建 result.js**

```js
const { berryData } = require('../../utils/berryData');

Page({
  data: {
    imagePath: '',
    results: [],
    diseaseDetail: null
  },

  onLoad(options) {
    if (options.data) {
      const parsed = JSON.parse(decodeURIComponent(options.data));
      this.setData({
        imagePath: parsed.imagePath || '',
        results: parsed.results || []
      });
      this.matchDisease(parsed.results);
    }
  },

  matchDisease(results) {
    if (!results || results.length === 0) return;
    const topResult = results[0];
    // 在 berryData 中查找匹配的病害
    for (const berry of berryData) {
      for (const pest of berry.pests) {
        // 简单关键词匹配：病害中文名或类别名
        const cn = topResult.name_cn || '';
        const cls = topResult.class || '';
        if (pest.name.includes(cn) || cn.includes(pest.name) ||
            pest.name.includes(cls) || cls.includes(pest.name)) {
          this.setData({ diseaseDetail: pest });
          return;
        }
      }
    }
  },

  goAsk() {
    const topResult = this.data.results[0];
    const question = topResult
      ? `关于${topResult.name_cn}的防治方法`
      : '';
    wx.switchTab({ url: '/pages/index/index' });
    // 将问题通过全局事件通道传递
    const app = getApp();
    app.globalData = app.globalData || {};
    app.globalData.pendingQuestion = question;
  },

  goRetake() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
```

- [ ] **Step 2: 创建 result.json**

```json
{
  "usingComponents": {},
  "navigationBarTitleText": "识别结果"
}
```

- [ ] **Step 3: 创建 result.wxml**

```xml
<scroll-view scroll-y class="container">
  <!-- 上传的图片 -->
  <view wx:if="{{imagePath}}" class="image-section">
    <image src="{{imagePath}}" mode="widthFix" class="result-image" />
  </view>

  <!-- 识别结果列表 -->
  <view class="card">
    <text class="card-title">🔍 识别结果</text>
    <block wx:for="{{results}}" wx:key="class" wx:for-item="r">
      <view class="result-item">
        <text class="result-name">{{r.name_cn}}</text>
        <text class="result-conf">置信度：{{r.confidence * 100}}%</text>
        <view class="confidence-bar">
          <view class="confidence-fill" style="width: {{r.confidence * 100}}%;"></view>
        </view>
      </view>
    </block>
    <view wx:if="{{results.length === 0}}" class="empty">未能识别出病害，请重新拍摄</view>
  </view>

  <!-- 病害详情 -->
  <view wx:if="{{diseaseDetail}}" class="card">
    <text class="card-title">📋 {{diseaseDetail.name}}</text>
    <view class="detail-section">
      <text class="detail-label">症状</text>
      <text class="detail-text">{{diseaseDetail.symptoms}}</text>
    </view>
    <view class="detail-section">
      <text class="detail-label">防治方法</text>
      <text class="detail-text">{{diseaseDetail.treatment}}</text>
    </view>
  </view>

  <!-- 操作按钮 -->
  <view class="actions">
    <button class="btn-primary" bindtap="goAsk">💬 咨询此病害</button>
    <button class="btn-secondary" bindtap="goRetake">📷 重新识别</button>
  </view>
</scroll-view>
```

- [ ] **Step 4: 创建 result.wxss**

```css
.container {
  padding: 30rpx;
  background-color: #f8f9fa;
  min-height: 100vh;
  box-sizing: border-box;
}

.image-section {
  text-align: center;
  margin-bottom: 30rpx;
}

.result-image {
  width: 100%;
  max-height: 500rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
}

.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.05);
}

.card-title {
  font-size: 34rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 20rpx;
  border-left: 8rpx solid #4CAF50;
  padding-left: 20rpx;
}

.result-item {
  margin-bottom: 20rpx;
}

.result-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #e91e63;
  display: block;
}

.result-conf {
  font-size: 26rpx;
  color: #999;
  margin-top: 5rpx;
  display: block;
}

.confidence-bar {
  height: 8rpx;
  background: #eee;
  border-radius: 4rpx;
  margin-top: 10rpx;
  overflow: hidden;
}

.confidence-fill {
  height: 100%;
  background: #4CAF50;
  border-radius: 4rpx;
  transition: width 0.3s ease;
}

.detail-section {
  margin-top: 20rpx;
}

.detail-label {
  font-size: 28rpx;
  font-weight: bold;
  color: #555;
  display: block;
  margin-bottom: 10rpx;
}

.detail-text {
  font-size: 28rpx;
  line-height: 1.7;
  color: #666;
  display: block;
}

.empty {
  text-align: center;
  color: #999;
  font-size: 28rpx;
}

.actions {
  padding: 20rpx 0 60rpx;
}

.btn-primary {
  background: #4CAF50;
  color: white;
  border-radius: 50rpx;
  margin-bottom: 20rpx;
  font-size: 30rpx;
}

.btn-secondary {
  background: #fff;
  color: #4CAF50;
  border: 2rpx solid #4CAF50;
  border-radius: 50rpx;
  font-size: 30rpx;
}
```

---

### Task 15: 改造6个浆果详情页 — JS（数据驱动）

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\blueberry\blueberry.js`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\gooseberry\gooseberry.js`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\raspberry\raspberry.js`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\strawberry\strawberry.js`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\mulberry\mulberry.js`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\wolfberry\wolfberry.js`

- [ ] **Step 1: 统一模式 — 以 blueberry.js 为例（其余5个按相同模式替换）**

```js
// pages/blueberry/blueberry.js
const { getBerryById } = require('../../utils/berryData');

Page({
  data: {
    berry: null
  },

  onLoad() {
    const berry = getBerryById('blueberry');
    if (berry) {
      this.setData({ berry });
      wx.setNavigationBarTitle({ title: berry.name });
    }
  },

  goIdentify() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
```

**其余5个页面**：只需将 `'blueberry'` 替换为对应的 id：
- gooseberry.js: `getBerryById('gooseberry')`
- raspberry.js: `getBerryById('raspberry')`
- strawberry.js: `getBerryById('strawberry')`
- mulberry.js: `getBerryById('mulberry')`
- wolfberry.js: `getBerryById('wolfberry')`

---

### Task 16: 改造6个浆果详情页 — WXML（动态渲染）

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\blueberry\blueberry.wxml`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\gooseberry\gooseberry.wxml`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\raspberry\raspberry.wxml`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\strawberry\strawberry.wxml`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\mulberry\mulberry.wxml`
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\pages\wolfberry\wolfberry.wxml`

- [ ] **Step 1: 统一 WXML 模板 — 所有6个页面使用相同的动态模板**

```xml
<scroll-view scroll-y class="container">
  <view class="header">
    <text class="title">{{berry.name}}</text>
    <text class="subtitle">{{berry.subtitle}}</text>
  </view>

  <view class="content">
    <view class="section">
      <text class="section-title">详情</text>
      <text class="section-content">{{berry.description}}</text>
    </view>

    <view class="section">
      <text class="section-title">常见病虫害及防治方法</text>

      <block wx:for="{{berry.pests}}" wx:key="name" wx:for-item="pest" wx:for-index="idx">
        <view class="subsection">
          <text class="subsection-title">{{idx + 1}}. {{pest.name}}</text>
          <text class="subsection-content">症状：{{pest.symptoms}}\n\n防治方法：{{pest.treatment}}</text>
        </view>
      </block>
    </view>

    <button class="identify-btn" bindtap="goIdentify">📷 拍照识别病虫害</button>
  </view>
</scroll-view>
```

- [ ] **Step 2**: 6个页面的 WXSS 保持现有样式不变（它们共用 `blueberry.wxss` 中的样式，已经是通用的）

**注意**：由于6个页面的 WXSS 目前各自独立且内容相同，无需修改。现有的通用样式已经覆盖了 `container`, `header`, `title`, `subtitle`, `section`, `section-title`, `section-content`, `subsection`, `subsection-title`, `subsection-content` 等类名。

但在每个 WXSS 中需要追加拍照按钮的样式：

```css
.identify-btn {
  background: #4CAF50;
  color: white;
  border-radius: 50rpx;
  margin: 30rpx 0 60rpx;
  font-size: 30rpx;
}
```

---

## Phase 4: 集成 & 验证

### Task 17: 更新 app.json 注册 result 页面

**Files:**
- Modify: `C:\Users\xjc\Desktop\简历修改\浆果医生\浆果医生微信小程序前端\miniprogram\app.json`

- [ ] **Step 1: 在 pages 数组首位新增 result 页面路由**

将 `app.json` 的 `pages` 数组更新为：

```json
{
  "pages": [
    "pages/index/index",
    "pages/result/result",
    "pages/about/about",
    "pages/gooseberry/gooseberry",
    "pages/raspberry/raspberry",
    "pages/blueberry/blueberry",
    "pages/strawberry/strawberry",
    "pages/mulberry/mulberry",
    "pages/wolfberry/wolfberry"
  ],
  "window": {
    "navigationBarTitleText": "浆果医生",
    "navigationBarBackgroundColor": "#4CAF50",
    "navigationBarTextStyle": "white"
  },
  "tabBar": {
    "color": "#7A7E83",
    "selectedColor": "#4CAF50",
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "首页",
        "iconPath": "images/home.png",
        "selectedIconPath": "images/home-active.png"
      },
      {
        "pagePath": "pages/about/about",
        "text": "关于",
        "iconPath": "images/about.png",
        "selectedIconPath": "images/about-active.png"
      }
    ]
  }
}
```

---

### Task 18: 端到端验证

- [ ] **Step 1: 启动后端**

Run:
```bash
cd "C:\Users\xjc\Desktop\简历修改\浆果医生\yolo_train"
set DEEPSEEK_API_KEY=你的API密钥
python app.py
```
Expected: Flask 启动在 http://0.0.0.0:5000

- [ ] **Step 2: 验证 /predict 接口**

Run (另一个终端):
```bash
curl -X POST http://localhost:5000/predict -F "file=@uploads/b77198bf-5911-45bd-83c5-6160609bae68.jpg"
```
Expected: 返回 JSON，包含 `success: true` 和 `results` 数组

- [ ] **Step 3: 验证 /ask 接口**

Run:
```bash
curl -X POST http://localhost:5000/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"蓝莓叶子发黄怎么办？"}'
```
Expected: 返回 JSON，包含 `success: true` 和 `answer` 字段

- [ ] **Step 4: 启动 ngrok**

Run:
```bash
ngrok http 5000
```
拿到的 HTTPS 地址，更新 `utils/config.js` 中的 `BASE_URL`

- [ ] **Step 5: 小程序端测试**

在微信开发者工具中：
1. 打开项目，勾选"不校验合法域名"
2. 首页 → 选择图片 → 上传识别 → 确认跳转到结果页
3. 结果页 → 查看病害详情 → 点击"咨询此病害"
4. 首页 → 输入问诊问题 → 提交 → 确认返回 AI 回答
5. 首页 → 确认历史记录显示最近识别
6. 详情页 → 确认数据动态加载 → 点击"拍照识别"

- [ ] **Step 6: 提交代码**

```bash
cd "C:\Users\xjc\Desktop\简历修改\浆果医生"
git add -A
git commit -m "feat: 浆果医生全栈打磨 — 后端模块化、LLM问诊、识别结果页、数据驱动详情页"
```
