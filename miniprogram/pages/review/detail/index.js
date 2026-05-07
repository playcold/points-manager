const app = getApp()
const { reviewAPI } = require('../../../utils/api.js')
const { SUBMISSION_STATUS_NAMES, REVIEW_MODE_NAMES } = require('../../../utils/constants.js')

Page({
  data: {
    submissionId: '',
    detail: {},
    isTeacher: false,
    score: 80,
    comment: '',
    loading: true
  },

  onLoad(options) {
    if (options.submissionId) {
      this.setData({ submissionId: options.submissionId })
      this.loadDetail()
    }
    const role = app.getCurrentRole()
    this.setData({ isTeacher: role === 'teacher' || role === 'admin' })
  },

  async loadDetail() {
    this.setData({ loading: true })
    try {
      const res = await reviewAPI.getReviewDetail(this.data.submissionId)
      const detail = {
        ...res,
        submitTime: this.formatTime(res.submitTime),
        statusText: SUBMISSION_STATUS_NAMES[res.status] || res.status
      }
      this.setData({ detail })
    } catch (err) {
      console.error('加载评审详情失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onScoreChange(e) {
    this.setData({ score: e.detail.value })
  },

  onCommentInput(e) {
    this.setData({ comment: e.detail.value })
  },

  async submitReview(action) {
    const { submissionId, score, comment, isTeacher } = this.data

    wx.showLoading({ title: '提交中...' })
    try {
      await reviewAPI.submitReview(submissionId, {
        action, // 'pass' or 'reject'
        score: isTeacher ? score : undefined,
        comment
      })
      wx.hideLoading()
      wx.showToast({ title: '评审提交成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (err) {
      wx.hideLoading()
      console.error('提交评审失败', err)
    }
  },

  onPass() {
    wx.showModal({
      title: '确认通过',
      content: '确认通过该提交吗？',
      confirmColor: '#1890ff',
      success: (res) => {
        if (res.confirm) {
          this.submitReview('pass')
        }
      }
    })
  },

  onReject() {
    wx.showModal({
      title: '确认驳回',
      content: '确认驳回该提交吗？',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          this.submitReview('reject')
        }
      }
    })
  },

  previewFile(e) {
    const { url, type } = e.currentTarget.dataset
    if (type === 'image') {
      wx.previewImage({ urls: [url] })
    } else {
      wx.showToast({ title: '暂不支持预览该文件类型', icon: 'none' })
    }
  },

  formatTime(time) {
    if (!time) return ''
    const date = new Date(time)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  }
})
