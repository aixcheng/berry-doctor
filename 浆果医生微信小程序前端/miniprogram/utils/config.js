// 后端 API 地址 — 开发时修改此处的 ngrok 地址
const BASE_URL = 'https://pretext-pending-good.ngrok-free.dev';

// 请求超时时间（毫秒）
const TIMEOUT = 30000;

module.exports = {
  BASE_URL,
  TIMEOUT,
  PREDICT_URL: BASE_URL + '/predict',
  ASK_URL: BASE_URL + '/ask',
};
