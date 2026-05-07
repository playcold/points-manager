// app.js
App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        traceUser: true
      })
    }

    this.globalData = {
      userInfo: null,
      currentRole: null
    }

    // 检查登录状态
    this.checkLogin()
  },

  // 检查登录状态
  checkLogin() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.globalData.userInfo = userInfo
      this.globalData.currentRole = userInfo.currentRole || userInfo.role
    }
  },

  // 判断是否已登录
  isLoggedIn() {
    return !!this.globalData.userInfo
  },

  // 获取当前角色
  getCurrentRole() {
    return this.globalData.currentRole
  },

  // 判断是否为管理员
  isAdmin() {
    return this.globalData.currentRole === 'admin'
  },

  // 判断是否为教师
  isTeacher() {
    return this.globalData.currentRole === 'teacher'
  },

  // 判断是否为学生
  isStudent() {
    return this.globalData.currentRole === 'student'
  },

  // 更新用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo
    this.globalData.currentRole = userInfo.currentRole || userInfo.role
    wx.setStorageSync('userInfo', userInfo)
  },

  // 清除用户信息
  clearUserInfo() {
    this.globalData.userInfo = null
    this.globalData.currentRole = null
    wx.removeStorageSync('userInfo')
  }
})
