const app = getApp()
const { shopAPI } = require('../../../utils/api.js')
const { PRODUCT_CATEGORIES, PRODUCT_CATEGORY_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    list: [],
    loading: false,
    showModal: false,
    isEdit: false,
    editId: '',
    categoryOptions: [
      { key: PRODUCT_CATEGORIES.CARD, name: '卡券' },
      { key: PRODUCT_CATEGORIES.BADGE, name: '徽章' },
      { key: PRODUCT_CATEGORIES.PRIVILEGE, name: '特权' },
      { key: PRODUCT_CATEGORIES.OTHER, name: '其他' }
    ],
    categoryIndex: 0,
    form: {
      name: '',
      category: PRODUCT_CATEGORIES.CARD,
      price: '',
      stock: '',
      description: '',
      effect: '',
      status: 'on'
    }
  },

  onLoad() {
    this.loadList()
  },

  onShow() {
    this.loadList()
  },

  async loadList() {
    this.setData({ loading: true })
    try {
      const res = await shopAPI.getProductList()
      const list = (res.list || []).map(item => ({
        ...item,
        categoryText: PRODUCT_CATEGORY_NAMES[item.category] || item.category
      }))
      this.setData({ list })
    } catch (err) {
      console.error('加载商品列表失败', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  showAddModal() {
    this.setData({
      showModal: true,
      isEdit: false,
      editId: '',
      categoryIndex: 0,
      form: {
        name: '',
        category: PRODUCT_CATEGORIES.CARD,
        price: '',
        stock: '',
        description: '',
        effect: '',
        status: 'on'
      }
    })
  },

  onEdit(e) {
    const item = e.currentTarget.dataset.item
    const categoryIndex = this.data.categoryOptions.findIndex(c => c.key === item.category)
    this.setData({
      showModal: true,
      isEdit: true,
      editId: item._id,
      categoryIndex: categoryIndex >= 0 ? categoryIndex : 0,
      form: {
        name: item.name,
        category: item.category,
        price: String(item.price),
        stock: String(item.stock),
        description: item.description || '',
        effect: item.effect || '',
        status: item.status || 'on'
      }
    })
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该商品吗？此操作不可恢复。',
      confirmColor: '#ff4d4f',
      success: async (res) => {
        if (res.confirm) {
          try {
            await shopAPI.deleteProduct(id)
            wx.showToast({ title: '删除成功', icon: 'success' })
            this.loadList()
          } catch (err) {
            console.error('删除失败', err)
          }
        }
      }
    })
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: e.detail.value
    })
  },

  onCategoryChange(e) {
    const index = e.detail.value
    this.setData({
      categoryIndex: index,
      'form.category': this.data.categoryOptions[index].key
    })
  },

  onStatusChange(e) {
    this.setData({
      'form.status': e.detail.value ? 'on' : 'off'
    })
  },

  closeModal() {
    this.setData({ showModal: false })
  },

  stopPropagation() {},

  async onSave() {
    const { form, isEdit, editId } = this.data
    if (!form.name.trim()) {
      wx.showToast({ title: '请输入商品名称', icon: 'none' })
      return
    }
    if (!form.price || Number(form.price) <= 0) {
      wx.showToast({ title: '请输入有效的价格', icon: 'none' })
      return
    }
    if (!form.stock || Number(form.stock) < 0) {
      wx.showToast({ title: '请输入有效的库存', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })
    try {
      const data = {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description.trim(),
        effect: form.effect.trim(),
        status: form.status
      }

      if (isEdit) {
        await shopAPI.updateProduct(editId, data)
      } else {
        await shopAPI.createProduct(data)
      }

      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })
      this.closeModal()
      this.loadList()
    } catch (err) {
      wx.hideLoading()
      console.error('保存失败', err)
    }
  }
})