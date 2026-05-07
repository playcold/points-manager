// pages/login/index.js
const app = getApp()
const { loginAPI } = require('../../utils/api')

Page({
  data: {
    realName: '',
    studentId: '',
    loading: false,
  },

  onNameInput(e) { this.setData({ realName: e.detail.value }); },
  onIdInput(e) { this.setData({ studentId: e.detail.value }); },

  async handleLogin() {
    if (!this.data.realName.trim()) return wx.showToast({ title: '请输入姓名', icon: 'none' })
    this.setData({ loading: true })

    try {
      // 微信登录获取 code
      const loginRes = await new Promise((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject,
        })
      })

      // 调用云函数
      const result = await loginAPI.login()

      if (result) {
        // 更新用户资料（姓名、学号）
        try {
          await loginAPI.updateProfile({
            realName: this.data.realName,
            studentId: this.data.studentId,
          })
        } catch (e) { console.error('更新资料失败', e); }

        // 刷新用户信息
        const updatedResult = await loginAPI.login()
        app.setUserInfo(updatedResult)

        wx.showToast({ title: '登录成功', icon: 'success' })

        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' })
        }, 800)
      }
    } catch (e) {
      console.error('登录失败:', e)
      wx.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },
})
