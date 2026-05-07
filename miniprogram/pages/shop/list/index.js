const app = getApp()
const { shopAPI } = require('../../../utils/api.js')
const { PRODUCT_CATEGORIES, PRODUCT_CATEGORY_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    tabs: [
      { key: 'all', name: '全部' },
      { key: PRODUCT_CATEGORIES.CARD, name: '卡券' },
      { key: PRODUCT_CATEGORIES.BADGE, name: '徽章' },
      { key: PRODUCT_CATEGORIES.PRIVILEGE, name: '特权' },
      { key: PRODUCT_CATEGORIES.OTHER, name: '其他' }
    ],
    activeTab: 'all',
    list: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 20,
    showModal: false,
    selectedProduct: null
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
      const res = await shopAPI.getProductList({
        category: this.data.activeTab === 'all' ? undefined : this.data.activeTab,
        page: this.data.page,
        pageSize: this.data.pageSize
      })

      const list = (res.list || []).map(item => ({
        ...item,
        categoryText: PRODUCT_CATEGORY_NAMES[item.category] || item.category
      }))

      this.setData({
        list: this.data.page === 1 ? list : [...this.data.list, ...list],
        hasMore: list.length >= this.data.pageSize,
        page: this.data.page + 1
      })
    } catch (err) {
      console.error('加载商品列表失败', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/shop/detail/index?productId=${id}`
    })
  },

  onExchange(e) {
    const { id, name, price } = e.currentTarget.dataset
    this.setData({
      showModal: true,
      selectedProduct: { _id: id, name, price }
    })
  },

  closeModal() {
    this.setData({
      showModal: false,
      selectedProduct: null
    })
  },

  stopPropagation() {},

  async confirmExchange() {
    const { selectedProduct } = this.data
    if (!selectedProduct) return

    wx.showLoading({ title: '兑换中...' })
    try {
      await shopAPI.exchangeProduct(selectedProduct._id)
      wx.hideLoading()
      wx.showToast({ title: '兑换成功', icon: 'success' })
      this.closeModal()
      this.setData({ list: [], page: 1, hasMore: true })
      this.loadList()
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '兑换失败', icon: 'none' })
    }
  },

  onReachBottom() {
    this.loadList()
  }
})