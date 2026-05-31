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
      header: { 'ngrok-skip-browser-warning': '1' },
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
      header: { 'content-type': 'application/json', 'ngrok-skip-browser-warning': '1' },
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
