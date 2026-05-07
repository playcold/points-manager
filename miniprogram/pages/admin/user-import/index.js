// pages/admin/user-import/index.js
const app = getApp()
const { adminAPI } = require('../../../utils/api')
const { ROLE_NAMES, ROLES } = require('../../../utils/constants')
const { withAuth } = require('../../../utils/auth')

Page({
  data: {
    // 手动添加表单
    form: {
      name: '',
      studentId: '',
      roleIndex: -1,
      classId: '',
    },

    // 批量输入
    batchText: '',

    // 预览列表
    previewList: [],

    // 导入状态
    importing: false,

    roleOptions: [
      { label: '管理员', value: 'admin' },
      { label: '教师', value: 'teacher' },
      { label: '学生', value: 'student' },
    ],
  },

  onLoad() {
    if (!withAuth()) return
  },

  // 表单输入
  onFormInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: e.detail.value,
    })
  },

  // 角色 picker
  onRolePickerChange(e) {
    this.setData({
      'form.roleIndex': Number(e.detail.value),
    })
  },

  // 加入预览
  onAddToPreview() {
    const { name, studentId, roleIndex, classId } = this.data.form
    if (!name.trim()) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }
    if (!studentId.trim()) {
      wx.showToast({ title: '请输入学号', icon: 'none' })
      return
    }

    const roleValue = roleIndex >= 0 ? this.data.roleOptions[roleIndex].value : 'student'
    const roleLabel = roleIndex >= 0 ? this.data.roleOptions[roleIndex].label : '学生'

    const item = {
      name: name.trim(),
      studentId: studentId.trim(),
      role: roleValue,
      roleName: roleLabel,
      classId: classId.trim(),
    }

    this.setData({
      previewList: [...this.data.previewList, item],
      form: { name: '', studentId: '', roleIndex: -1, classId: '' },
    })

    wx.showToast({ title: '已加入预览', icon: 'success' })
  },

  // 批量解析
  onParseBatch() {
    const text = this.data.batchText.trim()
    if (!text) {
      wx.showToast({ title: '请输入批量数据', icon: 'none' })
      return
    }

    const lines = text.split('\n').filter(l => l.trim())
    const newItems = []
    const errors = []

    lines.forEach((line, idx) => {
      const parts = line.split(',').map(p => p.trim())
      if (parts.length < 2) {
        errors.push(`第${idx + 1}行格式错误`)
        return
      }
      const name = parts[0]
      const studentId = parts[1]
      let role = 'student'
      let roleName = '学生'

      if (parts[2]) {
        role = parts[2]
        roleName = ROLE_NAMES[role] || '学生'
        if (!['admin', 'teacher', 'student'].includes(role)) {
          errors.push(`第${idx + 1}行角色"${role}"无效`)
          role = 'student'
          roleName = '学生'
        }
      }

      newItems.push({ name, studentId, role, roleName })
    })

    if (errors.length > 0) {
      wx.showToast({ title: errors[0], icon: 'none' })
    }

    if (newItems.length > 0) {
      this.setData({
        previewList: [...this.data.previewList, ...newItems],
        batchText: '',
      })
      wx.showToast({ title: `解析成功，${newItems.length}条`, icon: 'success' })
    }
  },

  // 移除预览项
  onRemovePreview(e) {
    const index = e.currentTarget.dataset.index
    const list = [...this.data.previewList]
    list.splice(index, 1)
    this.setData({ previewList: list })
  },

  // 清空预览
  onClearPreview() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空预览列表吗？',
      success: res => {
        if (res.confirm) {
          this.setData({ previewList: [] })
        }
      },
    })
  },

  // 确认导入
  async onConfirmImport() {
    const { previewList } = this.data
    if (previewList.length === 0) {
      wx.showToast({ title: '没有可导入的用户', icon: 'none' })
      return
    }

    wx.showModal({
      title: '确认导入',
      content: `确定要导入 ${previewList.length} 位用户吗？`,
      success: async res => {
        if (!res.confirm) return

        this.setData({ importing: true })
        try {
          const users = previewList.map(u => ({
            realName: u.name,
            studentId: u.studentId,
            role: u.role,
            classId: u.classId || '',
          }))

          await adminAPI.importUsers(users)
          this.setData({ importing: false, previewList: [] })
          wx.showToast({ title: '导入成功', icon: 'success' })
        } catch (e) {
          this.setData({ importing: false })
          console.error('导入用户失败:', e)
        }
      },
    })
  },
})
