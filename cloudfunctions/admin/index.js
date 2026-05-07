// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 管理员云函数
 * - 批量导入用户
 * - 设置/修改用户角色
 * - 管理员切换身份（功能测试用）
 * - 用户列表查询
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const OPENID = wxContext.OPENID
  const { action, ...data } = event

  // 权限校验：管理员操作需要 admin 角色
  if (['importUsers', 'updateUserRole', 'switchRole', 'getUserList'].includes(action)) {
    const userRes = await db.collection('users').where({ openid: OPENID }).limit(1).get()
    const currentUser = userRes.data[0]
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.currentRole !== 'admin')) {
      return { code: -1, message: '需要管理员权限' }
    }
    data._currentUser = currentUser
  }

  try {
    switch (action) {
      case 'importUsers':
        return await importUsers(data)
      case 'updateUserRole':
        return await updateUserRole(data)
      case 'switchRole':
        return await switchRole(OPENID, data)
      case 'getUserList':
        return await getUserList(data)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('管理员模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

/**
 * 批量导入用户
 * @param {Array} users - 用户数组 [{realName, studentId, role, classId}]
 * @returns {{ successCount, failCount, errors }}
 */
async function importUsers({ users }) {
  let successCount = 0
  let failCount = 0
  const errors = []

  for (let i = 0; i < users.length; i++) {
    const u = users[i]
    try {
      // 检查学号是否已存在
      const existRes = await db.collection('users').where({
        studentId: u.studentId,
        studentId: _.neq('')
      }).count()

      if (existRes.total > 0) {
        errors.push({ index: i, reason: `学号 ${u.studentId} 已存在` })
        failCount++
        continue
      }

      await db.collection('users').add({
        data: {
          openid: '',                    // 待绑定微信
          realName: u.realName,
          studentId: u.studentId,
          avatarUrl: '',
          role: u.role || 'student',
          originalRole: u.role || 'student',
          currentRole: u.role || 'student',
          classId: u.classId || '',
          points: 0,
          status: 1,
          phone: '',
          extra: {},
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      })
      successCount++
    } catch (err) {
      errors.push({ index: i, reason: err.message })
      failCount++
    }
  }

  return {
    code: 0,
    data: { successCount, failCount, errors },
  }
}

/**
 * 更新用户角色
 * @param {string} userId 用户ID
 * @param {string} role 新角色
 */
async function updateUserRole({ userId, role }) {
  const validRoles = ['admin', 'teacher', 'student']
  if (!validRoles.includes(role)) {
    return { code: -1, message: '无效的角色类型' }
  }

  const updateData = {
    role,
    originalRole: role,
    updatedAt: new Date(),
  }

  // 如果当前生效身份不是管理员切换的，则重置当前身份
  const userRes = await db.collection('users').doc(userId).get()
  const user = userRes.data
  if (user.currentRole !== role && !user._isSwitchedRole) {
    updateData.currentRole = role
  }

  await db.collection('users').doc(userId).update({ data: updateData })

  return { code: 0, data: { success: true } }
}

/**
 * 管理员切换当前身份（用于功能测试）
 * @param {string} targetRole 目标角色
 */
async function switchRole(openid, { targetRole }) {
  const validRoles = ['admin', 'teacher', 'student']
  if (!validRoles.includes(targetRole)) {
    return { code: -1, message: '无效的角色类型' }
  }

  await db.collection('users').where({ openid }).update({
    data: {
      currentRole: targetRole,
      _isSwitchedRole: true,
      updatedAt: new Date(),
    }
  })

  // 返回更新后的信息
  const userRes = await db.collection('users').where({ openid }).limit(1).get()
  const user = userRes.data[0]

  return {
    code: 0,
    data: {
      success: true,
      currentRole: user.currentRole,
      roleName: getRoleName(user.currentRole),
    },
  }
}

/**
 * 获取用户列表（分页）
 * @param {string} role 按角色筛选
 * @param {string} classId 按班级筛选
 * @param {string} keyword 关键词搜索（姓名/学号）
 * @param {number} page 页码
 * @param {number} pageSize 每页数量
 */
async function getUserList({ role, classId, keyword, page = 1, pageSize = 20 }) {
  const query = {}
  const conditions = []

  if (role) conditions.push({ role })
  if (classId) conditions.push({ classId })

  if (keyword) {
    conditions.push(_.or([
      { realName: db.RegExp({ regexp: keyword, options: 'i' }) },
      { studentId: db.RegExp({ regexp: keyword, options: 'i' }) },
    ]))
  }

  if (conditions.length > 0) {
    query.where = _.and(conditions)
  }

  const countRes = await db.collection('users').where(query.where || {}).count()

  const listRes = await db.collection('users')
    .where(query.where || {})
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .field({
      openid: false,
    })
    .get()

  return {
    code: 0,
    data: {
      list: listRes.data,
      total: countRes.total,
      page,
      pageSize,
      totalPages: Math.ceil(countRes.total / pageSize),
    },
  }
}

function getRoleName(role) {
  const names = { admin: '管理员', teacher: '教师', student: '学生' }
  return names[role] || '未知'
}
