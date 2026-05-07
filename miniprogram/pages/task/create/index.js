const app = getApp()
const { taskAPI, courseAPI } = require('../../../utils/api')
const { TASK_TYPES, TASK_TYPE_NAMES, REVIEW_MODES, REVIEW_MODE_NAMES } = require('../../../utils/constants')

Page({
  data: {
    taskId: '',
    isEdit: false,
    form: {
      title: '',
      type: '',
      courseId: '',
      chapterId: '',
      points: '',
      reviewMode: '',
      maxClaim: '',
      deadline: '',
      deadlineTime: '',
      publishDate: '',
      publishTime: '',
      description: ''
    },
    // 选项数据
    typeOptions: [
      { value: 'normal', name: '常规任务' },
      { value: 'timed', name: '限时任务' },
      { value: 'challenge', name: '挑战任务' }
    ],
    typeIndex: -1,
    reviewOptions: [
      { value: 'teacher', name: '教师评审' },
      { value: 'peer', name: '班级盲评' }
    ],
    reviewIndex: -1,
    courseList: [],
    courseIndex: -1,
    chapterList: [],
    chapterNames: [],
    chapterIndex: -1
  },

  onLoad(options) {
    this.loadCourses()
    if (options.id) {
      this.setData({ taskId: options.id, isEdit: true })
      this.loadTask(options.id)
    }
  },

  // 加载课程列表
  loadCourses() {
    courseAPI.getCourseList({}).then(list => {
      this.setData({ courseList: list || [] })
    }).catch(() => {})
  },

  // 加载课程章节（课程选择后调用）
  loadChapters(courseId) {
    courseAPI.getChapterTree(courseId).then(data => {
      const chapters = []
      const tree = data.chapters || []
      tree.forEach(ch => {
        chapters.push({ _id: ch._id, title: ch.title })
        if (ch.children) {
          ch.children.forEach(sec => {
            chapters.push({ _id: sec._id, title: ch.title + ' > ' + sec.title })
          })
        }
      })
      this.setData({
        chapterList: chapters,
        chapterNames: chapters.map(c => c.title),
        chapterIndex: -1,
        'form.chapterId': ''
      })
    }).catch(() => {})
  },

  // 加载任务详情（编辑模式）
  loadTask(taskId) {
    taskAPI.getTaskDetail(taskId).then(data => {
      const task = data.task
      this.setData({
        'form.title': task.title,
        'form.points': String(task.points || ''),
        'form.description': task.description || '',
        'form.maxClaim': task.maxClaim ? String(task.maxClaim) : '',
        'form.type': task.type,
        'form.reviewMode': task.reviewMode
      })
      // 设置类型选择
      const typeIndex = this.data.typeOptions.findIndex(t => t.value === task.type)
      if (typeIndex >= 0) this.setData({ typeIndex })
      // 设置评审模式
      const reviewIndex = this.data.reviewOptions.findIndex(r => r.value === task.reviewMode)
      if (reviewIndex >= 0) this.setData({ reviewIndex })
      // 设置课程
      if (task.courseId) {
        const courseIndex = this.data.courseList.findIndex(c => c._id === task.courseId)
        if (courseIndex >= 0) {
          this.setData({ courseIndex, 'form.courseId': task.courseId })
          this.loadChapters(task.courseId)
        }
      }
    })
  },

  // 通用输入
  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  // 类型选择
  onTypeChange(e) {
    const index = e.detail.value
    this.setData({
      typeIndex: index,
      'form.type': this.data.typeOptions[index].value
    })
  },

  // 课程选择
  onCourseChange(e) {
    const index = e.detail.value
    const course = this.data.courseList[index]
    this.setData({
      courseIndex: index,
      'form.courseId': course._id
    })
    this.loadChapters(course._id)
  },

  // 章节选择
  onChapterChange(e) {
    const index = e.detail.value
    this.setData({
      chapterIndex: index,
      'form.chapterId': this.data.chapterList[index]._id
    })
  },

  // 评审模式选择
  onReviewChange(e) {
    const index = e.detail.value
    this.setData({
      reviewIndex: index,
      'form.reviewMode': this.data.reviewOptions[index].value
    })
  },

  // 截止日期
  onDeadlineDateChange(e) {
    this.setData({ 'form.deadline': e.detail.value })
  },

  // 截止时间
  onDeadlineTimeChange(e) {
    this.setData({ 'form.deadlineTime': e.detail.value })
  },

  // 发布日期
  onPublishDateChange(e) {
    this.setData({ 'form.publishDate': e.detail.value })
  },

  // 发布时间
  onPublishTimeChange(e) {
    this.setData({ 'form.publishTime': e.detail.value })
  },

  // 提交
  onSubmit() {
    const { form } = this.data

    if (!form.title.trim()) {
      wx.showToast({ title: '请输入任务标题', icon: 'none' })
      return
    }
    if (!form.type) {
      wx.showToast({ title: '请选择任务类型', icon: 'none' })
      return
    }
    if (!form.points || Number(form.points) <= 0) {
      wx.showToast({ title: '请输入有效积分', icon: 'none' })
      return
    }
    if (!form.description.trim()) {
      wx.showToast({ title: '请输入任务描述', icon: 'none' })
      return
    }

    const params = {
      title: form.title.trim(),
      type: form.type,
      points: Number(form.points),
      description: form.description.trim()
    }

    if (form.courseId) params.courseId = form.courseId
    if (form.chapterId) params.chapterId = form.chapterId
    if (form.reviewMode) params.reviewMode = form.reviewMode
    if (form.type === 'challenge' && form.maxClaim) {
      params.maxClaim = Number(form.maxClaim)
    }
    if (form.type === 'timed' && form.deadline) {
      params.deadline = form.deadlineTime
        ? `${form.deadline} ${form.deadlineTime}:00`
        : `${form.deadline} 23:59:59`
    }
    if (form.publishDate) {
      params.publishAt = form.publishTime
        ? `${form.publishDate} ${form.publishTime}:00`
        : `${form.publishDate} 00:00:00`
    }

    const submit = this.data.isEdit
      ? taskAPI.updateTask(this.data.taskId, params)
      : taskAPI.createTask(params)

    submit.then(() => {
      wx.showToast({ title: '发布成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    })
  }
})
