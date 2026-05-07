const app = getApp()
const { courseAPI } = require('../../../utils/api')

Page({
  data: {
    list: [],
    keyword: '',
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

  // 刷新列表
  refresh() {
    this.setData({ page: 1, hasMore: true })
    return this.loadList()
  },

  // 加载列表
  loadList() {
    if (this.data.loading) return Promise.resolve()
    this.setData({ loading: true })

    const params = {
      page: this.data.page,
      keyword: this.data.keyword
    }

    return courseAPI.getCourseList(params).then(list => {
      const newList = this.data.page === 1 ? list : this.data.list.concat(list)
      this.setData({
        list: newList,
        loading: false,
        loadingMore: false,
        hasMore: list.length >= 20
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

  // 搜索输入
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  // 执行搜索
  onSearch() {
    this.refresh()
  },

  // 清除搜索
  clearSearch() {
    this.setData({ keyword: '' })
    this.refresh()
  },

  // 跳转详情
  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/course/detail/index?id=${id}` })
  },

  // 跳转创建
  goCreate() {
    wx.navigateTo({ url: '/pages/course/edit/index' })
  }
})
