const app = getApp()
const { taskAPI } = require('../../../utils/api')
const { TASK_TYPE_NAMES, TASK_STATUS_NAMES, REVIEW_MODE_NAMES, SUBMISSION_STATUS_NAMES } = require('../../../utils/constants')

Page({
  data: {
    taskId: '',
    task: {},
    submissions: [],
    isTeacher: false,
    submissionStatus: 'none' // none, claimed, submitted, reviewing, passed, rejected
  },

  onLoad(options) {
    const role = app.getCurrentRole()
    this.setData({
      taskId: options.id,
      isTeacher: role === 'teacher' || role === 'admin'
    })
  },

  onShow() {
    this.loadDetail()
  },

  // 加载任务详情
  loadDetail() {
    taskAPI.getTaskDetail(this.data.taskId).then(data => {
      const task = {
        ...data.task,
        typeText: TASK_TYPE_NAMES[data.task.type] || data.task.type,
        statusText: TASK_STATUS_NAMES[data.task.status] || data.task.status,
        reviewModeText: REVIEW_MODE_NAMES[data.task.reviewMode] || data.task.reviewMode,
        deadlineText: this.formatTime(data.task.deadline)
      }

      const submissions = (data.submissions || []).map(s => ({
        ...s,
        statusText: SUBMISSION_STATUS_NAMES[s.status] || s.status,
        claimTimeText: this.formatTime(s.claimTime || s.createdAt)
      }))

      this.setData({
        task,
        submissions,
        submissionStatus: data.mySubmission ? data.mySubmission.status : 'none'
      })
    })
  },

  // 领取任务
  claimTask() {
    wx.showModal({
      title: '确认领取',
      content: '确定要领取这个任务吗？',
      success: (res) => {
        if (res.confirm) {
          taskAPI.claimTask(this.data.taskId).then(() => {
            wx.showToast({ title: '领取成功', icon: 'success' })
            this.loadDetail()
          })
        }
      }
    })
  },

  // 跳转提交页
  goSubmit() {
    const submissionId = this.data.task.mySubmissionId || ''
    wx.navigateTo({
      url: `/pages/task/submit/index?taskId=${this.data.taskId}&submissionId=${submissionId}`
    })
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
  }
})
