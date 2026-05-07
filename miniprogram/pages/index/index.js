// pages/index/index.js
const app = getApp()
const { loginAPI, adminAPI, taskAPI, reviewAPI } = require('../../utils/api')
const { TASK_TYPE_NAMES, SUBMISSION_STATUS_NAMES } = require('../../utils/constants')
const { withAuth } = require('../../utils/auth')

Page({
  data: {
    isLoggedIn: false,
    userInfo: null,
    currentRole: null,
    isAdmin: false,
    isTeacher: false,
    isStudent: false,
    roleName: '',
    currentRoleClass: '',

    // 管理员数据
    stats: { totalUsers: 0, totalTasks: 0, totalCourses: 0, totalOrders: 0 },

    // 教师数据
    recentTasks: [],
    pendingReviewCount: 0,

    // 学生数据
    availableTasks: [],
    myTasks: [],

    _loading: true,
  },

  onLoad() {
    this.checkAndLoad()
  },

  onShow() {
    // 每次显示页面时刷新（可能身份切换后）
    if (app.isLoggedIn()) {
      this.refreshData()
    }
  },

  async checkAndLoad() {
    if (!withAuth()) return

    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo')
    if (userInfo) {
      this.setData({
        isLoggedIn: true,
        userInfo: userInfo,
        currentRole: userInfo.currentRole || userInfo.role,
        isAdmin: (userInfo.currentRole || userInfo.role) === 'admin',
        isTeacher: (userInfo.currentRole || userInfo.role) === 'teacher',
        isStudent: (userInfo.currentRole || userInfo.role) === 'student',
        roleName: this.getRoleName(userInfo.currentRole || userInfo.role),
        currentRoleClass: userInfo.currentRole || userInfo.role,
        _loading: false,
      })
      await this.refreshData()
    }
  },

  getRoleName(role) {
    const names = { admin: '管理员', teacher: '教师', student: '学生' }
    return names[role] || '未知'
  },

  async refreshData() {
    const role = this.data.currentRole

    try {
      // 根据角色加载数据
      if (role === 'admin') {
        await Promise.all([this.loadStats(), this.loadAvailableTasks()])
      } else if (role === 'teacher') {
        await Promise.all([this.loadRecentTasks(), this.loadPendingReviewCount()])
      } else if (role === 'student') {
        await Promise.all([this.loadAvailableTasks(), this.loadMyTasks()])
      }
    } catch (err) {
      console.error('刷新数据失败:', err)
    }
  },

  // ========== 登录 ==========
  handleLogin() {
    wx.showLoading({ title: '登录中...' })
    wx.login({
      success: async (res) => {
        try {
          const result = await loginAPI.login()
          if (result) {
            app.setUserInfo(result)
            this.setData({
              isLoggedIn: true,
              userInfo: result,
              currentRole: result.currentRole || result.role,
              isAdmin: result.currentRole === 'admin',
              isTeacher: result.currentRole === 'teacher',
              isStudent: result.currentRole === 'student',
              roleName: this.getRoleName(result.currentRole),
              currentRoleClass: result.currentRole,
              _loading: false,
            })
          }
          await this.refreshData()
        } catch (e) {
          console.error(e)
        }
        wx.hideLoading()
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '登录失败', icon: 'none' })
      },
    })
  },

  // ========== 管理员：加载统计 ==========
  async loadStats() {
    try {
      // 并行查询各集合数量
      const [usersRes, tasksRes, coursesRes, ordersRes] = await Promise.all([
        wx.cloud.database().collection('users').count(),
        wx.cloud.database().collection('tasks').count(),
        wx.cloud.database().collection('courses').count(),
        wx.cloud.database().collection('orders').count(),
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

  // ========== 教师：最近任务 ==========
  async loadRecentTasks() {
    try {
      const res = await taskAPI.getTaskList({ status: 'published', pageSize: 5 })
      if (res && res.list) {
        this.setData({
          recentTasks: res.list.map(t => ({
            ...t,
            typeName: TASK_TYPE_NAMES[t.type] || t.type,
            claimCount: t.currentClaimants || 0,
            maxClaimants: t.maxClaimants || '∞',
          })),
        })
      }
    } catch (e) {
      console.error('加载任务失败:', e)
    }
  },

  // ========== 教师：待评审数 ==========
  async loadPendingReviewCount() {
    try {
      const res = await reviewAPI.getReviewList({ status: 'pending', pageSize: 1 })
      this.setData({ pendingReviewCount: res ? res.total : 0 })
    } catch (e) {
      console.error('加载评审数失败:', e)
    }
  },

  // ========== 学生：可用任务 ==========
  async loadAvailableTasks() {
    try {
      const res = await taskAPI.getTaskList({ status: 'published', pageSize: 10 })

      if (res && res.list) {
        const list = res.list.map(t => ({
          ...t,
          typeName: TASK_TYPE_NAMES[t.type] || t.type,
          _claimed: false,
        }))

        // 检查已领取的任务
        if (list.length > 0 && app.globalData.userInfo?._id) {
          const userId = app.globalData.userInfo._id
          const taskIds = list.map(t => t._id)

          const claimedRes = await wx.cloud.database()
            .collection('task_submissions')
            .where({
              taskId: _.wx.command.in(taskIds),
              studentId: userId,
            })
            .get()

          const claimedTaskIds = claimedRes.data.map(s => s.taskId)

          list.forEach(task => {
            if (claimedTaskIds.includes(task._id)) {
              task._claimed = true
            }
          })
        }

        this.setData({ availableTasks: list })
      }
    } catch (e) {
      console.error('加载可用任务失败:', e)
    }
  },

  // ========== 学生：我的任务 ==========
  async loadMyTasks() {
    try {
      const userId = app.globalData.userInfo?._id
      if (!userId) return

      const db = wx.cloud.database()
      const _ = db.command

      const subRes = await db.collection('task_submissions')
        .where({ studentId: userId })
        .orderBy('claimAt', 'desc')
        .limit(10)
        .get()

      if (subRes.data.length > 0) {
        // 获取关联任务标题
        const taskIds = [...new Set(subRes.data.map(s => s.taskId))]
        const taskRes = await db.collection('tasks')
          .where({ _id: _.in(taskIds) })
          .field({ _id: true, title: true })
          .get()

        const taskMap = {}
        taskRes.data.forEach(t => { taskMap[t._id] = t.title })

        const statusTexts = {
          claimed: '请尽快完成并提交材料',
          submitted: '已提交，等待评审中...',
          reviewing: '正在被评审中',
          passed: '恭喜！任务已完成 ✨',
          rejected: '很遗憾，未被通过',
        }

        this.setData({
          myTasks: subRes.data.map(sub => ({
            ...sub,
            taskTitle: taskMap[sub.taskId] || '未知任务',
            statusName: SUBMISSION_STATUS_NAMES[sub.status] || sub.status,
            statusText: statusTexts[sub.status] || '',
          })),
        })
      }
    } catch (e) {
      console.error('加载我的任务失败:', e)
    }
  },

  // ========== 学生：领取任务 ==========
  async claimTaskHandler(e) {
    const taskId = e.currentTarget.dataset.id
    if (!taskId) return

    wx.showModal({
      title: '确认领取',
      content: '领取后将开始计时，确认要领取此任务吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '领取中...' })
            await taskAPI.claimTask(taskId)
            wx.hideLoading()
            wx.showToast({ title: '领取成功！', icon: 'success' })

            // 刷新列表
            await this.refreshData()
          } catch (e) {
            wx.hideLoading()
          }
        }
      },
    })
  },

  // ========== 导航跳转方法 ==========
  goPointsDetail() {
    wx.switchTab({ url: '/pages/points/balance/index' })
  },

  goRoleSwitch() {
    wx.navigateTo({ url: '/pages/admin/role-switch/index' })
  },

  goUserManage() {
    wx.navigateTo({ url: '/pages/admin/user-manage/index' })
  },

  goUserImport() {
    wx.navigateTo({ url: '/pages/admin/user-import/index' })
  },

  goShopManage() {
    wx.navigateTo({ url: '/pages/shop/manage/index' })
  },

  goLeaderboard() {
    wx.navigateTo({ url: '/pages/points/leaderboard/index' })
  },

  goTaskCreate() {
    wx.navigateTo({ url: '/pages/task/create/index' })
  },

  goCourseEdit() {
    wx.switchTab({ url: '/pages/course/list/index' })
  },

  goReviewList() {
    wx.navigateTo({ url: '/pages/review/list/index' })
  },

  goTaskDetail(e) {
    const id = e.currentTarget.dataset.id
    if (id) wx.navigateTo({ url: `/pages/task/detail/index?id=${id}` })
  },

  goTaskSubmit(e) {
    const submission = e.currentTarget.dataset.submission
    if (submission && submission.status !== 'passed') {
      wx.navigateTo({ url: `/pages/task/submit/index?id=${submission._id}` })
    }
  },

  onShareAppMessage() {
    return {
      title: '积分管理系统 - 完成任务赚积分',
      path: '/pages/index/index',
    }
  },
})

// 需要在页面内引入 command
const _ = wx.cloud ? {} : {}
