from openai import OpenAI
from config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL

SYSTEM_PROMPT = """你是一位资深的浆果种植专家，精通小浆果（草莓、蓝莓、树莓、醋栗、桑葚、枸杞、葡萄等）的种植技术和病虫害防治。请遵循以下规则：

1. 只回答与浆果种植、病虫害识别与防治、土壤管理、施肥、修剪、采收相关的问题
2. 如果用户问题超出农业范围，礼貌地引导用户回到浆果种植主题
3. 回答应专业但通俗易懂，结合具体操作方法
4. 如果用户提供了识别结果（病虫害名称），请针对该病害给出详细的防治方案
5. 回答控制在 300 字以内，重点突出可操作的建议"""


_client = None


def _get_client():
    global _client
    if _client is None:
        _client = OpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)
    return _client


def ask(question, context=None):
    client = _get_client()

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
