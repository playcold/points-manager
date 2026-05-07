const app = getApp()
const { pointsAPI } = require('../../../utils/api.js')
const { formatPoints } = require('../../../utils/format.js')

Page({
  data: {
    balance: '0',
    tabs: [
      { key: 'all', name: '全部' },
      { key: 'earn', name: '获得' },
      { key: 'spend', name: '消费' }
    ],
    activeTab: 'all',
    list: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 20
  },

  onLoad() {
    this.loadBalance()
    this.loadRecords()
  },

  onShow() {
    this.loadBalance()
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
    this.loadRecords()
  },

  async loadBalance() {
    try {
      const res = await pointsAPI.getPointsBalance()
      this.setData({
        balance: formatPoints(res.balance || 0)
      })
    } catch (err) {
      console.error('加载积分余额失败', err)
    }
  },

  async loadRecords() {
    if (this.data.loading || !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const res = await pointsAPI.getPointsRecords({
        type: this.data.activeTab === 'all' ? undefined : this.data.activeTab,
        page: this.data.page,
        pageSize: this.data.pageSize
      })

      const list = (res.list || []).map(item => ({
        ...item,
        time: this.formatTime(item.createdAt)
      }))

      this.setData({
        list: this.data.page === 1 ? list : [...this.data.list, ...list],
        hasMore: list.length >= this.data.pageSize,
        page: this.data.page + 1
      })
    } catch (err) {
      console.error('加载积分记录失败', err)
    } finally {
      this.setData({ loading: false })
    }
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
    this.loadRecords()
  }
})
