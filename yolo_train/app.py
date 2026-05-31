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
    except Exception:
        return jsonify({"success": False, "error": "图像识别失败，请重试", "code": "PREDICT_ERROR"}), 500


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
    except Exception:
        return jsonify({"success": False, "error": "AI问诊服务暂不可用，请稍后重试", "code": "LLM_ERROR"}), 500


@app.route("/", methods=["GET"])
def health():
    return jsonify({"success": True, "service": "浆果医生 API", "version": "2.0"})


if __name__ == "__main__":
    app.run(host=FLASK_HOST, port=FLASK_PORT, debug=FLASK_DEBUG)
