const app = getApp()
const { taskAPI } = require('../../../utils/api')
const { TASK_TYPES, TASK_TYPE_NAMES, TASK_STATUS, TASK_STATUS_NAMES } = require('../../../utils/constants')

Page({
  data: {
    activeTab: 'all',
    list: [],
    page: 1,
    hasMore: true,
    loading: false,
    loadingMore: false,
    isTeacher: false
  },

  onLoad() {
    const role = app.getCurrentRole()
    this.setData({ isTeacher: role === 'teacher' || role === 'admin' })
  },

  onShow() {
    this.refresh()
  },

  onPullDownRefresh() {
    this.refresh().then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    this.loadMore()
  },

  // 切换 Tab
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return
    this.setData({ activeTab: tab })
    this.refresh()
  },

  // 刷新
  refresh() {
    this.setData({ page: 1, hasMore: true })
    return this.loadList()
  },

  // 加载列表
  loadList() {
    if (this.data.loading) return Promise.resolve()
    this.setData({ loading: true })

    const params = {
      page: this.data.page
    }
    if (this.data.activeTab !== 'all') {
      params.type = this.data.activeTab
    }

    return taskAPI.getTaskList(params).then(list => {
      const processedList = (list || []).map(item => ({
        ...item,
        typeText: TASK_TYPE_NAMES[item.type] || item.type,
        statusText: TASK_STATUS_NAMES[item.status] || item.status,
        deadlineText: this.formatTime(item.deadline)
      }))
      const newList = this.data.page === 1 ? processedList : this.data.list.concat(processedList)
      this.setData({
        list: newList,
        loading: false,
        loadingMore: false,
        hasMore: (list || []).length >= 20
      })
    }).catch(() => {
      this.setData({ loading: false, loadingMore: false })
    })
  },

  // 加载更多
  loadMore() {
    if (!this.data.hasMore || this.data.loadingMore) return
    this.setData({ page: this.data.page + 1, loadingMore: true })
    this.loadList()
  },

  // 格式化时间
  formatTime(timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const h = String(date.getHours()).padStart(2, '0')
    const min = String(date.getMinutes()).padStart(2, '0')
    return `${y}-${m}-${d} ${h}:${min}`
  },

  // 跳转详情
  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/task/detail/index?id=${id}` })
  },

  // 跳转创建
  goCreate() {
    wx.navigateTo({ url: '/pages/task/create/index' })
  }
})
