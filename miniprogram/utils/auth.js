/**
 * 权限校验工具
 * 统一处理登录状态检查和角色权限验证
 */

const app = getApp()

/**
 * 需要登录才能访问的页面，调用此方法
 * @param {object} pageInstance 页面实例
 * @returns {boolean} 是否已登录
 */
function requireAuth(pageInstance) {
  if (!app.isLoggedIn()) {
    wx.showModal({
      title: '提示',
      content: '请先登录',
      confirmText: '去登录',
      success: res => {
        if (res.confirm) {
          wx.navigateTo({ url: '/pages/login/index' })
        }
      }
    })
    return false
  }
  return true
}

/**
 * 检查是否为管理员
 */
function checkAdmin() {
  if (!app.isAdmin()) {
    wx.showToast({ title: '需要管理员权限', icon: 'none' })
    return false
  }
  return true
}

/**
 * 检查是否为教师
 */
function checkTeacher() {
  if (!app.isTeacher() && !app.isAdmin()) {
    wx.showToast({ title: '需要教师权限', icon: 'none' })
    return false
  }
  return true
}

/**
 * 检查是否为学生
 */
function checkStudent() {
  if (!app.isStudent() && !app.isAdmin()) {
    wx.showToast({ title: '学生功能', icon: 'none' })
    return false
  }
  return true
}

/**
 * 页面加载时自动校验登录（用于页面 onLoad）
 * @param {object} options 页面参数
 */
function withAuth(options = {}) {
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  if (currentPage && !requireAuth(currentPage)) {
    // 未登录则不执行后续逻辑
    return false
  }
  return true
}

module.exports = {
  requireAuth,
  checkAdmin,
  checkTeacher,
  checkStudent,
  withAuth,
}
