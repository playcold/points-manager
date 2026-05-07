const app = getApp()
const { shopAPI } = require('../../../utils/api.js')
const { ORDER_STATUSES, ORDER_STATUS_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    tabs: [
      { key: 'all', name: '全部' },
      { key: ORDER_STATUSES.PAID, name: '未使用' },
      { key: ORDER_STATUSES.USED, name: '已使用' },
      { key: ORDER_STATUSES.EXPIRED, name: '已过期' }
    ],
    activeTab: 'all',
    list: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 20
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    this.loadOrders()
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
    this.loadOrders()
  },

  async loadOrders() {
    if (this.data.loading || !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const res = await shopAPI.getOrderList({
        status: this.data.activeTab === 'all' ? undefined : this.data.activeTab,
        page: this.data.page,
        pageSize: this.data.pageSize
      })

      const list = (res.list || []).map(item => ({
        ...item,
        statusText: ORDER_STATUS_NAMES[item.status] || item.status,
        time: this.formatTime(item.createdAt)
      }))

      this.setData({
        list: this.data.page === 1 ? list : [...this.data.list, ...list],
        hasMore: list.length >= this.data.pageSize,
        page: this.data.page + 1
      })
    } catch (err) {
      console.error('加载订单失败', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  onUse(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '使用商品',
      content: '确认使用此商品吗？使用后将不可恢复。',
      confirmColor: '#1890ff',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '使用中...' })
          try {
            await shopAPI.useOrder(id)
            wx.hideLoading()
            wx.showToast({ title: '使用成功', icon: 'success' })
            this.setData({ list: [], page: 1, hasMore: true })
            this.loadOrders()
          } catch (err) {
            wx.hideLoading()
            console.error('使用失败', err)
          }
        }
      }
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
    this.loadOrders()
  }
})