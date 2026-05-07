const app = getApp()
const { courseAPI } = require('../../../utils/api')

Page({
  data: {
    courseId: '',
    isEdit: false,
    form: {
      name: '',
      code: '',
      description: '',
      classId: ''
    },
    classList: [],
    classIndex: -1
  },

  onLoad(options) {
    if (options.id) {
      this.setData({
        courseId: options.id,
        isEdit: true
      })
      this.loadCourse(options.id)
    }
  },

  // 加载课程详情（编辑模式）
  loadCourse(courseId) {
    courseAPI.getCourseList({ courseId }).then(list => {
      if (list && list.length > 0) {
        const course = list[0]
        this.setData({
          'form.name': course.name,
          'form.code': course.code,
          'form.description': course.description || ''
        })
      }
    })
  },

  // 表单输入
  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  // 班级选择
  onClassChange(e) {
    const index = e.detail.value
    const classList = this.data.classList
    this.setData({
      classIndex: index,
      'form.classId': classList[index]._id
    })
  },

  // 提交
  onSubmit() {
    const { form, isEdit, courseId } = this.data

    if (!form.name.trim()) {
      wx.showToast({ title: '请输入课程名称', icon: 'none' })
      return
    }
    if (!form.code.trim()) {
      wx.showToast({ title: '请输入课程编码', icon: 'none' })
      return
    }

    if (isEdit) {
      courseAPI.updateCourse(courseId, form).then(() => {
        wx.showToast({ title: '修改成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      })
    } else {
      courseAPI.createCourse(form).then(() => {
        wx.showToast({ title: '创建成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      })
    }
  }
})
