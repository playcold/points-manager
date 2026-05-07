const app = getApp()
const { pointsAPI } = require('../../../utils/api.js')
const { formatPoints } = require('../../../utils/format.js')

Page({
  data: {
    list: [],
    loading: true
  },

  onLoad() {
    this.loadLeaderboard()
  },

  onShow() {
    this.loadLeaderboard()
  },

  async loadLeaderboard() {
    this.setData({ loading: true })
    try {
      const res = await pointsAPI.getLeaderboard()
      const currentUserId = app.globalData.userInfo?._id || app.globalData.userInfo?.openid

      const list = (res || []).map((item, index) => ({
        ...item,
        points: formatPoints(item.points),
        isCurrentUser: item._id === currentUserId || item.openid === currentUserId
      }))

      this.setData({ list })
    } catch (err) {
      console.error('加载排行榜失败', err)
    } finally {
      this.setData({ loading: false })
    }
  }
})