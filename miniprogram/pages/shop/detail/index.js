const app = getApp()
const { shopAPI } = require('../../../utils/api.js')
const { PRODUCT_CATEGORY_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    productId: '',
    product: {},
    loading: true
  },

  onLoad(options) {
    if (options.productId) {
      this.setData({ productId: options.productId })
      this.loadProduct()
    }
  },

  async loadProduct() {
    this.setData({ loading: true })
    try {
      const res = await shopAPI.getProductList({ productId: this.data.productId })
      if (res.list && res.list.length > 0) {
        const product = {
          ...res.list[0],
          categoryText: PRODUCT_CATEGORY_NAMES[res.list[0].category] || res.list[0].category
        }
        this.setData({ product })
      }
    } catch (err) {
      console.error('加载商品详情失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onExchange() {
    const { product } = this.data
    if (product.stock === 0) return

    wx.showModal({
      title: '确认兑换',
      content: `确定用 ${product.price} 积分兑换 "${product.name}" 吗？`,
      confirmColor: '#1890ff',
      success: async (res) => {
        if (res.confirm) {
          await this.doExchange()
        }
      }
    })
  },

  async doExchange() {
    wx.showLoading({ title: '兑换中...' })
    try {
      await shopAPI.exchangeProduct(this.data.productId)
      wx.hideLoading()
      wx.showToast({ title: '兑换成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: err.message || '兑换失败', icon: 'none' })
    }
  }
})