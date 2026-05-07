// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 评审模块云函数
 * - 教师评审：一票通过/否决
 * - 班级盲评：多人评审 + 通过阈值
 * - 自动汇总评审结果并发放积分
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
      case 'getReviewList':
        return await getReviewList(currentUser, data)
      case 'getReviewDetail':
        return await getReviewDetail(data)
      case 'submitReview':
        return await submitReview(OPENID, currentUser, data)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('评审模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

/**
 * 获取待评审列表
 * 教师：查看自己发布任务的待评审提交
 * 学生（盲评）：查看分配给自己的待评审项
 */
async function getReviewList(currentUser, { taskId, status, page = 1, pageSize = 20 }) {
  const role = currentUser.currentRole || currentUser.role

  let query = {}

  if (role === 'teacher') {
    // 教师查看自己发布任务下的提交
    const myTasksRes = await db.collection('tasks')
      .where({ teacherId: currentUser.openid })
      .field({ _id: true })
      .get()
    const myTaskIds = myTasksRes.data.map(t => t._id)

    query.taskId = _.in(myTaskIds)

    if (status === 'pending') {
      query.status = 'submitted'
    } else if (status === 'reviewing') {
      query.status = 'reviewing'
    }
  } else if (role === 'student') {
    // 学生盲评：查看分配给自己的评审
    const assignedReviews = await db.collection('task_reviews')
      .where({
        reviewerId: currentUser._id,
        reviewerType: 'peer',
        result: '', // 未评审
      })
      .field({ submissionId: true })
      .get()

    const submissionIds = assignedReviews.data.map(r => r.submissionId)
    if (submissionIds.length === 0) {
      return { code: 0, data: { list: [], total: 0 } }
    }

    query._id = _.in(submissionIds)
  }

  const countRes = await db.collection('task_submissions').where(query).count()
  const listRes = await db.collection('task_submissions')
    .where(query)
    .orderBy('submitAt', 'asc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  // 补充任务标题信息
  const taskIds = [...new Set(listRes.data.map(s => s.taskId))]
  const tasksRes = await db.collection('tasks')
    .where({ _id: _.in(taskIds) })
    .field({ _id: true, title: true, type: true, points: true })
    .get()
  const taskMap = {}
  tasksRes.data.forEach(t => { taskMap[t._id] = t })

  const list = listRes.data.map(sub => ({
    ...sub,
    taskTitle: taskMap[sub.taskId]?.title || '',
    taskType: taskMap[sub.taskId]?.type || '',
    taskPoints: taskMap[sub.taskId]?.points || 0,
  }))

  return { code: 0, data: { list, total: countRes.total, page, pageSize } }
}

/**
 * 获取评审详情
 * 包含提交内容和已有评审结果
 */
async function getReviewDetail({ submissionId }) {
  const subRes = await db.collection('task_submissions').doc(submissionId).get()
  if (!subRes.data) return { code: -1, message: '提交记录不存在' }

  const submission = subRes.data

  // 获取任务信息
  const taskRes = await db.collection('tasks').doc(submission.taskId).get()
  const task = taskRes.data || {}

  // 获取已有评审
  const reviewsRes = await db.collection('task_reviews')
    .where({ submissionId })
    .get()

  // 获取学生信息（匿名模式下不返回姓名）
  const studentRes = await db.collection('users').doc(submission.studentId).get()
  const student = studentRes.data || {}

  return {
    code: 0,
    data: {
      submission,
      task,
      reviews: reviewsRes.data,
      studentName: task.reviewMode === 'teacher' ? (student.realName || '') : '匿名同学',
    },
  }
}

/**
 * 提交评审结果
 * 教师：一票通过/否决，直接决定
 * 学生盲评：多人评审，达到阈值后自动判定
 */
async function submitReview(openid, currentUser, { submissionId, result, score, comment }) {
  const subRes = await db.collection('task_submissions').doc(submissionId).get()
  if (!subRes.data) return { code: -1, message: '提交记录不存在' }

  const submission = subRes.data

  // 获取任务信息判断评审模式
  const taskRes = await db.collection('tasks').doc(submission.taskId).get()
  const task = taskRes.data
  if (!task) return { code: -1, message: '关联任务不存在' }

  const reviewMode = task.reviewMode || 'teacher'
  const now = new Date()

  // 创建评审记录
  const reviewData = {
    submissionId,
    taskId: submission.taskId,
    reviewerId: currentUser._id,
    reviewerType: reviewMode === 'teacher' ? 'teacher' : 'peer',
    result, // passed / rejected
    score: score || (result === 'passed' ? 100 : 0),
    comment: comment || '',
    isAnonymous: reviewMode === 'peer',
    extra: {},
    createdAt: now,
    updatedAt: now,
  }

  await db.collection('task_reviews').add({ data: reviewData })

  // 教师评审：直接决定结果
  if (reviewMode === 'teacher') {
    if (result === 'passed') {
      await awardPoints(submission, task)
    }

    await db.collection('task_submissions').doc(submissionId).update({
      data: {
        status: result === 'passed' ? 'passed' : 'rejected',
        reviewResult: result,
        reviewComment: comment || '',
        pointsAwarded: result === 'passed' ? task.points : 0,
        updatedAt: now,
      }
    })
  } else {
    // 盲评模式：检查是否达到阈值
    await checkPeerReviewCompletion(submissionId, submission.taskId, task)
  }

  return { code: 0, data: { success: true } }
}

/**
 * 检查盲评是否完成
 * 当所有分配的评审人都完成评审后，汇总结果
 */
async function checkPeerReviewCompletion(submissionId, taskId, task) {
  const reviewsRes = await db.collection('task_reviews')
    .where({ submissionId, reviewerType: 'peer' })
    .get()

  const reviews = reviewsRes.data
  const totalReviews = reviews.length

  // 获取任务的评审配置
  const config = task.reviewConfig || { peerReviewCount: 3, passThreshold: 0.6 }
  const expectedCount = config.peerReviewCount || 3

  // 还没全部评审完
  if (totalReviews < expectedCount) return

  // 全部完成，计算通过率
  const passCount = reviews.filter(r => r.result === 'passed').length
  const passRate = passCount / totalReviews
  const passed = passRate >= (config.passThreshold || 0.6)

  if (passed) {
    await awardPoints(
      await db.collection('task_submissions').doc(submissionId).get().then(r => r.data),
      task
    )
  }

  await db.collection('task_submissions').doc(submissionId).update({
    data: {
      status: passed ? 'passed' : 'rejected',
      reviewResult: passed ? 'passed' : 'rejected',
      reviewComment: `盲评结果：${passCount}/${totalReviews}通过`,
      pointsAwarded: passed ? task.points : 0,
      updatedAt: new Date(),
    }
  })
}

/**
 * 发放积分（事务操作确保原子性）
 */
async function awardPoints(submission, task) {
  const transaction = await db.startTransaction()

  try {
    // 增加用户积分
    await transaction.collection('users').doc(submission.studentId).update({
      data: { points: _.inc(task.points) }
    })

    // 记录积分流水
    await transaction.collection('points_records').add({
      data: {
        userId: submission.studentId,
        type: 'earn',
        amount: task.points,
        source: 'task',
        sourceId: task._id,
        description: `完成任务: ${task.title}`,
        balanceAfter: 0, // 会在查询后更新
        extra: {},
        createdAt: new Date(),
      }
    })

    await transaction.commit()
  } catch (err) {
    await transaction.rollback()
    console.error('积分发放失败:', err)
    throw new Error('积分发放失败')
  }
}
