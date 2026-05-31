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

    const app = getApp();
    if (app.globalData) {
      // 从结果页/详情页带回的待处理操作
      if (app.globalData.pendingQuestion) {
        this.setData({ questionText: app.globalData.pendingQuestion });
        delete app.globalData.pendingQuestion;
      }
      if (app.globalData.pendingCamera) {
        delete app.globalData.pendingCamera;
        setTimeout(() => this.chooseImage(), 300);
      }
    }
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
