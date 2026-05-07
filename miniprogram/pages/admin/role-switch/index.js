// pages/admin/role-switch/index.js
const app = getApp()
const { adminAPI } = require('../../../utils/api')
const { ROLE_NAMES } = require('../../../utils/constants')
const { withAuth } = require('../../../utils/auth')

Page({
  data: {
    currentRole: '',
    currentRoleName: '',
    currentRoleIcon: '',
    currentRoleDesc: '',

    modalHidden: true,
    targetRole: '',
    targetRoleName: '',

    roleCards: [
      {
        value: 'admin',
        name: '管理员',
        icon: '👑',
        desc: '系统管理、用户管理、数据统计',
      },
      {
        value: 'teacher',
        name: '教师',
        icon: '👨‍🏫',
        desc: '发布任务、评审成果、管理课程',
      },
      {
        value: 'student',
        name: '学生',
        icon: '🎓',
        desc: '领取任务、提交成果、兑换商品',
      },
    ],
  },

  onLoad() {
    if (!withAuth()) return
    this.initCurrentRole()
  },

  onShow() {
    if (app.isLoggedIn()) {
      this.initCurrentRole()
    }
  },

  initCurrentRole() {
    const role = app.globalData.userInfo?.currentRole || app.globalData.userInfo?.role || 'admin'
    const roleMap = {
      admin: { name: '管理员', icon: '👑', desc: '系统管理、用户管理、数据统计' },
      teacher: { name: '教师', icon: '👨‍🏫', desc: '发布任务、评审成果、管理课程' },
      student: { name: '学生', icon: '🎓', desc: '领取任务、提交成果、兑换商品' },
    }
    const info = roleMap[role] || roleMap.admin

    this.setData({
      currentRole: role,
      currentRoleName: info.name,
      currentRoleIcon: info.icon,
      currentRoleDesc: info.desc,
    })
  },

  // 点击身份卡片
  onRoleCardTap(e) {
    const role = e.currentTarget.dataset.role
    if (role === this.data.currentRole) return

    const roleMap = {
      admin: '管理员',
      teacher: '教师',
      student: '学生',
    }

    this.setData({
      modalHidden: false,
      targetRole: role,
      targetRoleName: roleMap[role],
    })
  },

  // 弹窗确认
  onModalConfirm() {
    this.setData({ modalHidden: true })
    this.doSwitchRole(this.data.targetRole)
  },

  // 弹窗取消
  onModalCancel() {
    this.setData({ modalHidden: true })
  },

  async doSwitchRole(targetRole) {
    wx.showLoading({ title: '切换中...' })
    try {
      await adminAPI.switchRole(targetRole)

      // 更新本地用户信息
      const userInfo = app.globalData.userInfo
      if (userInfo) {
        userInfo.currentRole = targetRole
        app.globalData.userInfo = userInfo
        wx.setStorageSync('userInfo', userInfo)
      }

      wx.hideLoading()
      wx.showToast({ title: '身份切换成功', icon: 'success' })

      // 刷新当前页面数据
      this.initCurrentRole()
    } catch (e) {
      wx.hideLoading()
      console.error('身份切换失败:', e)
    }
  },
})
