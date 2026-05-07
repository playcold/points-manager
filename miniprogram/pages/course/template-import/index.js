const { courseAPI } = require('../../../utils/api')

Page({
  data: {
    courseId: '',
    templates: [],
    loading: false,
    jsonInput: ''
  },

  onLoad(options) {
    this.setData({ courseId: options.courseId })
    this.loadTemplates()
  },

  // 加载模板列表
  loadTemplates() {
    this.setData({ loading: true })
    courseAPI.getTemplates().then(list => {
      this.setData({ templates: list || [], loading: false })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  // 选择模板
  selectTemplate(e) {
    const templateId = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name
    const { courseId } = this.data

    wx.showModal({
      title: '确认导入',
      content: `确定要导入模板"${name}"吗？`,
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '导入中...' })
          courseAPI.importTemplate(courseId, templateId).then(() => {
            wx.hideLoading()
            wx.showToast({ title: '导入成功', icon: 'success' })
            setTimeout(() => wx.navigateBack(), 1500)
          }).catch(() => {
            wx.hideLoading()
          })
        }
      }
    })
  },

  // JSON 输入
  onJsonInput(e) {
    this.setData({ jsonInput: e.detail.value })
  },

  // 导入 JSON 结构
  importJson() {
    const { jsonInput } = this.data
    if (!jsonInput.trim()) {
      wx.showToast({ title: '请输入JSON结构', icon: 'none' })
      return
    }

    try {
      const data = JSON.parse(jsonInput)
      if (!Array.isArray(data)) {
        throw new Error('格式错误')
      }
      // 逐个创建章节
      this.createChaptersFromJson(data, '', 0)
    } catch (e) {
      wx.showToast({ title: 'JSON格式不正确', icon: 'none' })
    }
  },

  // 递归创建章节
  createChaptersFromJson(chapters, parentId, index) {
    if (index >= chapters.length) {
      wx.showToast({ title: '导入成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    const chapter = chapters[index]
    const params = {
      courseId: this.data.courseId,
      title: chapter.title,
      type: parentId ? 'section' : 'chapter'
    }
    if (parentId) {
      params.parentId = parentId
    }

    courseAPI.createChapter(params).then(created => {
      if (chapter.children && chapter.children.length > 0) {
        this.createChaptersFromJson(chapter.children, created._id, 0)
        // 创建子章节后继续下一个父章节
        const self = this
        const nextIndex = index + 1
        // 简化处理：子章节创建完后继续
        self.createChaptersFromJson(chapters, parentId, nextIndex)
      } else {
        this.createChaptersFromJson(chapters, parentId, index + 1)
      }
    })
  }
})
