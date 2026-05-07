// pages/admin/dashboard/index.js
const app = getApp()
const { adminAPI, reviewAPI } = require('../../../utils/api')
const { withAuth } = require('../../../utils/auth')

Page({
  data: {
    stats: { totalUsers: 0, totalTasks: 0, totalCourses: 0, totalOrders: 0 },
    pendingReviewCount: 0,
    currentDate: '',
    weekday: '',
  },

  onLoad() {
    if (!withAuth()) return
    this.initDate()
    this.loadData()
  },

  onShow() {
    if (app.isLoggedIn()) {
      this.loadData()
    }
  },

  initDate() {
    const now = new Date()
    const month = now.getMonth() + 1
    const day = now.getDate()
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const weekday = weekdays[now.getDay()]
    this.setData({
      currentDate: `${month}月${day}日`,
      weekday: weekday,
    })
  },

  async loadData() {
    try {
      const [statsRes, reviewRes] = await Promise.all([
        this.loadStats(),
        this.loadPendingReviewCount(),
      ])
    } catch (e) {
      console.error('加载仪表盘数据失败:', e)
    }
  },

  async loadStats() {
    try {
      const db = wx.cloud.database()
      const [usersRes, tasksRes, coursesRes, ordersRes] = await Promise.all([
        db.collection('users').count(),
        db.collection('tasks').count(),
        db.collection('courses').count(),
        db.collection('orders').count(),
      ])
      this.setData({
        stats: {
          totalUsers: usersRes.total,
          totalTasks: tasksRes.total,
          totalCourses: coursesRes.total,
          totalOrders: ordersRes.total,
        },
      })
    } catch (e) {
      console.error('加载统计数据失败:', e)
    }
  },

  async loadPendingReviewCount() {
    try {
      const res = await reviewAPI.getReviewList({ status: 'pending', pageSize: 1 })
      this.setData({ pendingReviewCount: res ? res.total : 0 })
    } catch (e) {
      console.error('加载待评审数失败:', e)
    }
  },

  goUserManage() {
    wx.navigateTo({ url: '/pages/admin/user-manage/index' })
  },

  goUserImport() {
    wx.navigateTo({ url: '/pages/admin/user-import/index' })
  },

  goRoleSwitch() {
    wx.navigateTo({ url: '/pages/admin/role-switch/index' })
  },

  goShopManage() {
    wx.navigateTo({ url: '/pages/shop/manage/index' })
  },

  goLeaderboard() {
    wx.navigateTo({ url: '/pages/points/leaderboard/index' })
  },

  goReviewList() {
    wx.navigateTo({ url: '/pages/review/list/index' })
  },
})
