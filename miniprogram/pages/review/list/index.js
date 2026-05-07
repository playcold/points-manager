const app = getApp()
const { reviewAPI } = require('../../../utils/api.js')
const { SUBMISSION_STATUS, SUBMISSION_STATUS_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    tabs: [
      { key: 'reviewing', name: '待评审' },
      { key: 'submitted', name: '评审中' },
      { key: 'completed', name: '已完成' }
    ],
    activeTab: 'reviewing',
    list: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 20
  },

  onLoad() {
    this.loadList()
  },

  onShow() {
    this.loadList()
  },

  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    if (key === this.data.activeTab) return
    this.setData({
      activeTab: key,
      list: [],
      page: 1,
      hasMore: true
    })
    this.loadList()
  },

  async loadList() {
    if (this.data.loading || !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const statusMap = {
        reviewing: SUBMISSION_STATUS.SUBMITTED,
        submitted: SUBMISSION_STATUS.REVIEWING,
        completed: SUBMISSION_STATUS.PASSED
      }

      const res = await reviewAPI.getReviewList({
        status: statusMap[this.data.activeTab],
        page: this.data.page,
        pageSize: this.data.pageSize
      })

      const list = (res.list || []).map(item => ({
        ...item,
        statusText: SUBMISSION_STATUS_NAMES[item.status] || item.status,
        submitter: item.isAnonymous ? '匿名提交' : (item.submitterName || '匿名'),
        submitTime: this.formatTime(item.submitTime)
      }))

      this.setData({
        list: this.data.page === 1 ? list : [...this.data.list, ...list],
        hasMore: list.length >= this.data.pageSize,
        page: this.data.page + 1
      })
    } catch (err) {
      console.error('加载评审列表失败', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/review/detail/index?submissionId=${id}`
    })
  },

  formatTime(time) {
    if (!time) return ''
    const date = new Date(time)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${month}-${day} ${hour}:${minute}`
  },

  onReachBottom() {
    this.loadList()
  }
})
