const app = getApp()
const { loginAPI } = require('../../../utils/api.js')

Page({
  data: {
    userInfo: {},
    showNameModal: false,
    editName: ''
  },

  onLoad() {
    this.updateUserInfo()
  },

  onShow() {
    this.updateUserInfo()
  },

  updateUserInfo() {
    const userInfo = app.globalData.userInfo || {}
    this.setData({ userInfo })
  },

  onEditName() {
    this.setData({
      showNameModal: true,
      editName: this.data.userInfo.nickname || ''
    })
  },

  onNameInput(e) {
    this.setData({ editName: e.detail.value })
  },

  closeNameModal() {
    this.setData({ showNameModal: false })
  },

  stopPropagation() {},

  async saveName() {
    const name = this.data.editName.trim()
    if (!name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })
    try {
      await loginAPI.updateProfile({ nickname: name })
      const userInfo = { ...this.data.userInfo, nickname: name }
      app.setUserInfo(userInfo)
      this.updateUserInfo()
      this.closeNameModal()
      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('保存失败', err)
    }
  },

  onChooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        wx.showLoading({ title: '上传中...' })
        try {
          // 上传图片到云存储
          const cloudPath = `avatars/${Date.now()}_${Math.random().toString(36).substr(2)}.jpg`
          const uploadRes = await wx.cloud.uploadFile({
            cloudPath,
            filePath: tempFilePath
          })

          const fileID = uploadRes.fileID
          await loginAPI.updateProfile({ avatar: fileID })

          const userInfo = { ...this.data.userInfo, avatar: fileID }
          app.setUserInfo(userInfo)
          this.updateUserInfo()
          wx.hideLoading()
          wx.showToast({ title: '头像更新成功', icon: 'success' })
        } catch (err) {
          wx.hideLoading()
          console.error('上传失败', err)
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      }
    })
  },

  onAbout() {
    wx.showModal({
      title: '关于系统',
      content: '积分管理系统 v1.0.0\n\n一款基于微信小程序的积分管理系统，支持积分获取、兑换、评审等功能。',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          app.clearUserInfo()
          wx.reLaunch({
            url: '/pages/login/index'
          })
        }
      }
    })
  }
})