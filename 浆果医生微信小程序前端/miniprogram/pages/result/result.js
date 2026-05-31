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
    for (const berry of berryData) {
      for (const pest of berry.pests) {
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
      ? '关于' + topResult.name_cn + '的防治方法'
      : '';
    const app = getApp();
    app.globalData = app.globalData || {};
    app.globalData.pendingQuestion = question;
    wx.switchTab({ url: '/pages/index/index' });
  },

  goRetake() {
    const app = getApp();
    app.globalData = app.globalData || {};
    app.globalData.pendingCamera = true;
    wx.switchTab({ url: '/pages/index/index' });
  }
});
