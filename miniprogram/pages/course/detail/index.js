const app = getApp()
const { courseAPI } = require('../../../utils/api')

Page({
  data: {
    courseId: '',
    course: {},
    chapters: [],
    isTeacher: false,
    loading: false,
    // 弹窗
    showModal: false,
    modalLevel: 'chapter',
    parentId: '',
    chapterTitle: ''
  },

  onLoad(options) {
    const role = app.getCurrentRole()
    this.setData({
      courseId: options.id,
      isTeacher: role === 'teacher' || role === 'admin'
    })
  },

  onShow() {
    this.loadCourseDetail()
  },

  // 加载课程详情和章节树
  loadCourseDetail() {
    this.setData({ loading: true })

    courseAPI.getChapterTree(this.data.courseId).then(data => {
      const chapters = (data.chapters || []).map(ch => ({
        ...ch,
        expanded: false
      }))
      this.setData({
        course: data.course || {},
        chapters: chapters,
        loading: false
      })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  // 展开/收起章节
  toggleExpand(e) {
    const index = e.currentTarget.dataset.index
    const key = `chapters[${index}].expanded`
    this.setData({ [key]: !this.data.chapters[index].expanded })
  },

  // 显示添加章节弹窗
  showAddChapter(e) {
    const level = e.currentTarget.dataset.level
    const parentId = e.currentTarget.dataset.parentId || ''
    this.setData({
      showModal: true,
      modalLevel: level,
      parentId: parentId,
      chapterTitle: ''
    })
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({ showModal: false, chapterTitle: '' })
  },

  // 输入标题
  onTitleInput(e) {
    this.setData({ chapterTitle: e.detail.value })
  },

  // 确认添加章节
  confirmAddChapter() {
    const { chapterTitle, modalLevel, parentId, courseId } = this.data
    if (!chapterTitle.trim()) {
      wx.showToast({ title: '请输入标题', icon: 'none' })
      return
    }

    const params = {
      courseId,
      title: chapterTitle.trim(),
      type: modalLevel === 'chapter' ? 'chapter' : 'section'
    }
    if (parentId) {
      params.parentId = parentId
    }

    courseAPI.createChapter(params).then(() => {
      wx.showToast({ title: '添加成功', icon: 'success' })
      this.hideModal()
      this.loadCourseDetail()
    })
  },

  // 删除章节
  deleteChapter(e) {
    const id = e.currentTarget.dataset.id
    const type = e.currentTarget.dataset.type
    const label = type === 'chapter' ? '章' : '节'

    wx.showModal({
      title: '确认删除',
      content: `确定要删除这个${label}吗？子${label}也会被删除。`,
      success: (res) => {
        if (res.confirm) {
          courseAPI.deleteChapter(id).then(() => {
            wx.showToast({ title: '删除成功', icon: 'success' })
            this.loadCourseDetail()
          })
        }
      }
    })
  },

  // 保存为模板
  saveAsTemplate() {
    wx.showModal({
      title: '保存为模板',
      content: '请输入模板名称',
      editable: true,
      placeholderText: '请输入模板名称',
      success: (res) => {
        if (res.confirm && res.content) {
          courseAPI.saveAsTemplate(res.content, this.data.courseId).then(() => {
            wx.showToast({ title: '保存成功', icon: 'success' })
          })
        }
      }
    })
  },

  // 跳转模板导入
  goTemplateImport() {
    wx.navigateTo({
      url: `/pages/course/template-import/index?courseId=${this.data.courseId}`
    })
  }
})
