// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 登录云函数
 * 统一处理登录、用户信息更新等操作
 *
 * @param {string} action - 操作类型
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const OPENID = wxContext.OPENID
  const { action, ...data } = event

  try {
    switch (action) {
      case 'login':
        return await handleLogin(OPENID)
      case 'updateProfile':
        return await updateProfile(OPENID, data)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('登录模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

/**
 * 处理微信登录
 * - 首次登录自动创建用户记录
 * - 返回用户信息和当前角色
 */
async function handleLogin(openid) {
  // 查询是否已有用户
  let userRes = await db.collection('users').where({ openid }).limit(1).get()

  if (userRes.data.length === 0) {
    // 首次登录，创建默认学生账号
    const newUser = {
      openid,
      realName: '',
      studentId: '',
      avatarUrl: '',
      role: 'student',           // 默认角色：学生
      originalRole: 'student',   // 原始身份
      currentRole: 'student',    // 当前生效身份
      classId: '',
      points: 0,
      status: 1,
      phone: '',
      extra: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await db.collection('users').add({ data: newUser })
    userRes = { data: [newUser] }
  } else {
    // 更新最后活跃时间（可选）
    await db.collection('users').where({ openid }).update({
      data: { updatedAt: new Date() }
    })
  }

  const user = userRes.data[0]

  return {
    code: 0,
    data: {
      userId: user._id,
      openid: user.openid,
      realName: user.realName || '未设置姓名',
      studentId: user.studentId,
      avatarUrl: user.avatarUrl,
      role: user.role,
      currentRole: user.currentRole || user.role,
      originalRole: user.originalRole,
      classId: user.classId,
      points: user.points,
    },
  }
}

/**
 * 更新用户资料
 */
async function updateProfile(openid, data) {
  const updateData = {}
  if (data.realName !== undefined) updateData.realName = data.realName
  if (data.studentId !== undefined) updateData.studentId = data.studentId
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl
  if (data.phone !== undefined) updateData.phone = data.phone

  updateData.updatedAt = new Date()

  await db.collection('users').where({ openid }).update({
    data: updateData
  })

  // 返回更新后的用户信息
  const userRes = await db.collection('users').where({ openid }).limit(1).get()

  return {
    code: 0,
    data: userRes.data[0],
  }
}
