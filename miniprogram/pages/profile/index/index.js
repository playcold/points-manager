const app = getApp()
const { pointsAPI } = require('../../../utils/api.js')
const { formatPoints } = require('../../../utils/format.js')
const { ROLE_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    userInfo: {},
    roleText: '',
    pointsBalance: '0'
  },

  onLoad() {
    this.updateUserInfo()
  },

  onShow() {
    this.updateUserInfo()
    this.loadPointsBalance()
  },

  updateUserInfo() {
    const userInfo = app.globalData.userInfo || {}
    const role = app.getCurrentRole()
    this.setData({
      userInfo,
      roleText: ROLE_NAMES[role] || '未知角色'
    })
  },

  async loadPointsBalance() {
    try {
      const res = await pointsAPI.getPointsBalance()
      this.setData({
        pointsBalance: formatPoints(res.balance || 0)
      })
    } catch (err) {
      console.error('加载积分失败', err)
    }
  },

  goPoints() {
    wx.switchTab({
      url: '/pages/points/balance/index'
    })
  },

  goOrders() {
    wx.navigateTo({
      url: '/pages/shop/orders/index'
    })
  },

  goMyTasks() {
    wx.navigateTo({
      url: '/pages/task/list/index'
    })
  },

  goSettings() {
    wx.navigateTo({
      url: '/pages/profile/settings/index'
    })
  },

  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          app.clearUserInfo()
          wx.reLaunch({
            url: '/pages/login/index'
          })
        }
      }
    })
  }
})