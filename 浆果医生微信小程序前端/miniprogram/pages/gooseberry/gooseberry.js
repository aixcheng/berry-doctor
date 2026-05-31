const { getBerryById } = require('../../utils/berryData');

Page({
  data: {
    berry: null
  },

  onLoad() {
    const berry = getBerryById('gooseberry');
    if (berry) {
      this.setData({ berry });
      wx.setNavigationBarTitle({ title: berry.name });
    }
  },

  goIdentify() {
    const app = getApp();
    app.globalData = app.globalData || {};
    app.globalData.pendingCamera = true;
    wx.switchTab({ url: '/pages/index/index' });
  }
});
