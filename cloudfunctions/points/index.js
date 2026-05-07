// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 积分模块云函数
 * - 查询积分余额
 * - 查询积分流水
 * - 积分排行榜
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const OPENID = wxContext.OPENID
  const { action, ...data } = event

  const userRes = await db.collection('users').where({ openid: OPENID }).limit(1).get()
  const currentUser = userRes.data[0]
  if (!currentUser) return { code: -1, message: '请先登录' }

  try {
    switch (action) {
      case 'getPointsBalance':
        return await getPointsBalance(currentUser)
      case 'getPointsRecords':
        return await getPointsRecords(currentUser, data)
      case 'getLeaderboard':
        return await getLeaderboard(data)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('积分模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

async function getPointsBalance(currentUser) {
  return {
    code: 0,
    data: {
      balance: currentUser.points || 0,
      userId: currentUser._id,
      realName: currentUser.realName,
    },
  }
}

async function getPointsRecords(currentUser, { type, page = 1, pageSize = 20 }) {
  let query = { userId: currentUser._id }
  if (type) query.type = type

  const countRes = await db.collection('points_records').where(query).count()
  const listRes = await db.collection('points_records')
    .where(query)
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  return {
    code: 0,
    data: { list: listRes.data, total: countRes.total, page, pageSize },
  }
}

async function getLeaderboard({ classId, limit = 50 }) {
  let query = { status: 1 }
  if (classId) query.classId = classId

  const listRes = await db.collection('users')
    .where(query)
    .orderBy('points', 'desc')
    .limit(limit)
    .field({
      openid: false,
      extra: false,
    })
    .get()

  // 添加排名
  const list = listRes.data.map((user, index) => ({
    rank: index + 1,
    userId: user._id,
    realName: user.realName,
    avatarUrl: user.avatarUrl,
    points: user.points || 0,
    classId: user.classId,
  }))

  return { code: 0, data: { list } }
}
