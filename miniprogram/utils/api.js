/**
 * API 调用封装
 * 统一管理云函数调用，处理错误和加载状态
 */

const app = getApp()

/**
 * 调用云函数
 * @param {string} name 云函数名
 * @param {object} data 参数
 * @returns {Promise<any>}
 */
function callFunction(name, data = {}) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name,
      data,
      success: res => {
        if (res.result && res.result.code === 0) {
          resolve(res.result.data)
        } else {
          const errMsg = (res.result && res.result.message) || '请求失败'
          wx.showToast({ title: errMsg, icon: 'none' })
          reject(new Error(errMsg))
        }
      },
      fail: err => {
        console.error(`云函数 ${name} 调用失败:`, err)
        wx.showToast({ title: '网络错误', icon: 'none' })
        reject(err)
      }
    })
  })
}

// ========== 登录模块 ==========
const loginAPI = {
  // 微信登录
  login: () => callFunction('login', { action: 'login' }),
  // 更新用户资料
  updateProfile: (data) => callFunction('login', { action: 'updateProfile', ...data }),
}

// ========== 管理员模块 ==========
const adminAPI = {
  // 批量导入用户
  importUsers: (users) => callFunction('admin', { action: 'importUsers', users }),
  // 更新用户角色
  updateUserRole: (userId, role) => callFunction('admin', { action: 'updateUserRole', userId, role }),
  // 切换身份
  switchRole: (targetRole) => callFunction('admin', { action: 'switchRole', targetRole }),
  // 获取用户列表
  getUserList: (params = {}) => callFunction('admin', { action: 'getUserList', ...params }),
}

// ========== 课程模块 ==========
const courseAPI = {
  // 创建课程
  createCourse: (data) => callFunction('course', { action: 'createCourse', ...data }),
  // 更新课程
  updateCourse: (courseId, data) => callFunction('course', { action: 'updateCourse', courseId, ...data }),
  // 删除课程
  deleteCourse: (courseId) => callFunction('course', { action: 'deleteCourse', courseId }),
  // 获取课程列表
  getCourseList: (params = {}) => callFunction('course', { action: 'getCourseList', ...params }),
  // 创建章节
  createChapter: (data) => callFunction('course', { action: 'createChapter', ...data }),
  // 更新章节
  updateChapter: (chapterId, data) => callFunction('course', { action: 'updateChapter', chapterId, ...data }),
  // 删除章节
  deleteChapter: (chapterId) => callFunction('course', { action: 'deleteChapter', chapterId }),
  // 获取章节树
  getChapterTree: (courseId) => callFunction('course', { action: 'getChapterTree', courseId }),
  // 导入模板
  importTemplate: (courseId, templateId) => callFunction('course', { action: 'importTemplate', courseId, templateId }),
  // 获取模板列表
  getTemplates: () => callFunction('course', { action: 'getTemplates' }),
  // 保存为模板
  saveAsTemplate: (name, courseId) => callFunction('course', { action: 'saveAsTemplate', name, courseId }),
}

// ========== 任务模块 ==========
const taskAPI = {
  // 创建任务
  createTask: (data) => callFunction('task', { action: 'createTask', ...data }),
  // 更新任务
  updateTask: (taskId, data) => callFunction('task', { action: 'updateTask', taskId, ...data }),
  // 删除任务
  deleteTask: (taskId) => callFunction('task', { action: 'deleteTask', taskId }),
  // 获取任务列表
  getTaskList: (params = {}) => callFunction('task', { action: 'getTaskList', ...params }),
  // 获取任务详情
  getTaskDetail: (taskId) => callFunction('task', { action: 'getTaskDetail', taskId }),
  // 领取任务
  claimTask: (taskId) => callFunction('task', { action: 'claimTask', taskId }),
  // 提交任务
  submitTask: (submissionId, data) => callFunction('task', { action: 'submitTask', submissionId, ...data }),
}

// ========== 评审模块 ==========
const reviewAPI = {
  // 获取待评审列表
  getReviewList: (params = {}) => callFunction('review', { action: 'getReviewList', ...params }),
  // 获取评审详情
  getReviewDetail: (submissionId) => callFunction('review', { action: 'getReviewDetail', submissionId }),
  // 提交评审
  submitReview: (submissionId, data) => callFunction('review', { action: 'submitReview', submissionId, ...data }),
}

// ========== 积分模块 ==========
const pointsAPI = {
  // 查询积分余额
  getPointsBalance: () => callFunction('points', { action: 'getPointsBalance' }),
  // 查询积分流水
  getPointsRecords: (params = {}) => callFunction('points', { action: 'getPointsRecords', ...params }),
  // 积分排行榜
  getLeaderboard: (params = {}) => callFunction('points', { action: 'getLeaderboard', ...params }),
}

// ========== 商城模块 ==========
const shopAPI = {
  // 获取商品列表
  getProductList: (params = {}) => callFunction('shop', { action: 'getProductList', ...params }),
  // 创建商品
  createProduct: (data) => callFunction('shop', { action: 'createProduct', ...data }),
  // 更新商品
  updateProduct: (productId, data) => callFunction('shop', { action: 'updateProduct', productId, ...data }),
  // 删除商品
  deleteProduct: (productId) => callFunction('shop', { action: 'deleteProduct', productId }),
  // 兑换商品
  exchangeProduct: (productId) => callFunction('shop', { action: 'exchangeProduct', productId }),
  // 获取订单列表
  getOrderList: (params = {}) => callFunction('shop', { action: 'getOrderList', ...params }),
  // 使用订单（使用已兑换商品）
  useOrder: (orderId) => callFunction('shop', { action: 'useOrder', orderId }),
}

module.exports = {
  callFunction,
  loginAPI,
  adminAPI,
  courseAPI,
  taskAPI,
  reviewAPI,
  pointsAPI,
  shopAPI,
}
