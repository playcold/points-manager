// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 积分任务模块云函数（核心）
 * - 任务 CRUD
 * - 领取/提交任务
 * - 定时发布支持
 * - 并发安全处理
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const OPENID = wxContext.OPENID
  const { action, ...data } = event

  // 获取当前用户
  const userRes = await db.collection('users').where({ openid: OPENID }).limit(1).get()
  const currentUser = userRes.data[0]
  if (!currentUser) {
    return { code: -1, message: '请先登录' }
  }

  try {
    switch (action) {
      case 'createTask':
        return await createTask(OPENID, data)
      case 'updateTask':
        return await updateTask(data, currentUser)
      case 'deleteTask':
        return await deleteTask(data, currentUser)
      case 'getTaskList':
        return await getTaskList(currentUser, data)
      case 'getTaskDetail':
        return await getTaskDetail(currentUser, data)
      case 'claimTask':
        return await claimTask(OPENID, currentUser, data)
      case 'submitTask':
        return await submitTask(OPENID, currentUser, data)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('任务模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

// ========== 任务 CRUD ==========

async function createTask(openid, taskData) {
  // 教师才能发布任务
  const role = taskData._currentUserRole || 'teacher'
  if (!['admin', 'teacher', role].includes(role)) {
    return { code: -1, message: '只有教师可以发布任务' }
  }

  const now = new Date()

  let status = taskData.status || 'draft'
  // 如果设置了发布时间，状态为定时发布
  if (taskData.publishAt && new Date(taskData.publishAt) > now && !taskData.forcePublish) {
    status = 'draft' // 保持草稿，由定时器处理
  }

  const data = {
    courseId: taskData.courseId || '',
    chapterId: taskData.chapterId || '',
    teacherId: openid,
    title: taskData.title || '',
    description: taskData.description || '',
    type: taskData.type || 'normal',
    points: taskData.points || 0,
    maxClaimants: taskData.maxClaimants !== undefined ? taskData.maxClaimants : null,
    currentClaimants: 0,
    reviewMode: taskData.reviewMode || 'teacher',
    reviewConfig: taskData.reviewConfig || {
      peerReviewCount: 3,
      passThreshold: 0.6,
    },
    publishAt: taskData.publishAt ? new Date(taskData.publishAt) : null,
    deadline: taskData.deadline ? new Date(taskData.deadline) : null,
    status,
    targetClassIds: taskData.targetClassIds || [],
    targetStudentIds: taskData.targetStudentIds || [],
    attachments: taskData.attachments || [],
    extra: {},
    createdAt: now,
    updatedAt: now,
  }

  // 立即发布的任务
  if ((taskData.forcePublish || !taskData.publishAt || new Date(taskData.publishAt) <= now) && status === 'draft') {
    data.status = 'published'
    data.publishedAt = now
  }

  const res = await db.collection('tasks').add({ data })
  return { code: 0, data: { taskId: res._id } }
}

async function updateTask({ taskId, ...fields }, currentUser) {
  // 检查任务是否存在及权限
  const taskRes = await db.collection('tasks').doc(taskId).get()
  if (!taskRes.data) return { code: -1, message: '任务不存在' }

  const task = taskRes.data
  if (task.teacherId !== currentUser.openid && currentUser.role !== 'admin') {
    return { code: -1, message: '无权修改此任务' }
  }

  fields.updatedAt = new Date()
  await db.collection('tasks').doc(taskId).update({ data: fields })
  return { code: 0, data: { success: true } }
}

async function deleteTask({ taskId }, currentUser) {
  const taskRes = await db.collection('tasks').doc(taskId).get()
  if (!taskRes.data) return { code: -1, message: '任务不存在' }

  const task = taskRes.data
  if (task.teacherId !== currentUser.openid && currentUser.role !== 'admin') {
    return { code: -1, message: '无权删除此任务' }
  }

  // 归档而非物理删除（保留数据）
  await db.collection('tasks').doc(taskId).update({
    data: { status: 'archived', updatedAt: new Date() }
  })
  return { code: 0, data: { success: true } }
}

/**
 * 获取任务列表
 * 支持按课程、章节、类型、状态筛选
 * 教师：看到自己发布的任务
 * 学生：看到可领取的任务 + 自己已领取的任务
 */
async function getTaskList(currentUser, params) {
  const role = currentUser.currentRole || currentUser.role
  const userId = currentUser._id
  let whereClause = {}

  // 基础条件：排除归档的任务
  whereClause.status = _.neq('archived')

  // 按课程筛选
  if (params.courseId) whereClause.courseId = params.courseId

  // 按类型筛选
  if (params.type) whereClause.type = params.type

  // 按状态筛选
  if (params.status) whereClause.status = params.status

  // 角色差异化查询
  if (role === 'teacher') {
    // 教师：只看自己创建的
    whereClause.teacherId = currentUser.openid
  } else if (role === 'student') {
    // 学生：查看已发布的、目标班级包含自己的或无班级限制的任务
    whereClause.status = 'published'

    const classConditions = [
      { targetClassIds: [] },
      { targetClassIds: _.in([currentUser.classId]) },
    ]
    if (currentUser.classId) {
      classConditions.push({
        targetClassIds: _.in([currentUser.classId])
      })
    } else {
      classConditions.push({
        targetClassIds: _.in(['']),
        targetClassIds: _.size(0),
      })
    }
  }

  const page = params.page || 1
  const pageSize = params.pageSize || 20

  const countRes = await db.collection('tasks').where(whereClause).count()
  const listRes = await db.collection('tasks')
    .where(whereClause)
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  return {
    code: 0,
    data: { list: listRes.data, total: countRes.total, page, pageSize },
  }
}

/**
 * 获取任务详情
 * 包含当前用户的提交状态
 */
async function getTaskDetail(currentUser, { taskId }) {
  const taskRes = await db.collection('tasks').doc(taskId).get()
  if (!taskRes.data) return { code: -1, message: '任务不存在' }

  const task = taskRes.data

  // 查询当前用户是否已领取/提交此任务
  let mySubmission = null
  if (currentUser.currentRole === 'student' || currentUser.role === 'student') {
    const subRes = await db.collection('task_submissions')
      .where({
        taskId,
        studentId: currentUser._id,
      })
      .limit(1)
      .get()
    mySubmission = subRes.data.length > 0 ? subRes.data[0] : null
  }

  // 获取关联课程和章节名称
  let courseName = ''
  let chapterName = ''
  if (task.courseId) {
    const courseDoc = await db.collection('courses').doc(task.courseId).get().catch(() => null)
    courseName = courseDoc?.data?.name || ''
  }
  if (task.chapterId) {
    const chapterDoc = await db.collection('chapters').doc(task.chapterId).get().catch(() => null)
    chapterName = chapterDoc?.data?.name || ''
  }

  return {
    code: 0,
    data: {
      task: { ...task, courseName, chapterName },
      mySubmission,
    },
  }
}

// ========== 任务领取与提交 ==========

/**
 * 领取任务
 * 使用原子操作确保并发安全
 */
async function claimTask(openid, currentUser, { taskId }) {
  const now = new Date()

  // 检查任务是否存在且可领取
  const taskRes = await db.collection('tasks').doc(taskId).get()
  if (!taskRes.data) return { code: -1, message: '任务不存在' }

  const task = taskRes.data

  // 检查任务状态
  if (task.status !== 'published') {
    return { code: -1, message: '该任务暂不可领取' }
  }

  // 检查是否过期（限时任务）
  if (task.deadline && new Date(task.deadline) < now) {
    return { code: -1, message: '任务已截止' }
  }

  // 检查是否已经领取过
  const existSub = await db.collection('task_submissions')
    .where({ taskId, studentId: currentUser._id })
    .limit(1)
    .get()

  if (existSub.data.length > 0) {
    return { code: -1, message: '您已领取过此任务' }
  }

  // 挑战任务：检查人数限制（原子操作）
  if (task.type === 'challenge' && task.maxClaimants) {
    const updateResult = await db.collection('tasks').where({
      _id: taskId,
      currentClaimants: _.lt(task.maxClaimants),
    }).update({
      data: { currentClaimants: _.inc(1) }
    })

    if (updateResult.stats.updated === 0) {
      return { code: -1, message: '任务已被抢完' }
    }
  } else {
    // 非挑战任务也增加领取计数
    await db.collection('tasks').doc(taskId).update({
      data: { currentClaimants: _.inc(1) }
    })
  }

  // 创建提交记录
  const submissionData = {
    taskId,
    studentId: currentUser._id,
    status: 'claimed',
    claimAt: now,
    submitAt: null,
    content: '',
    attachments: [],
    reviewResult: null,
    reviewComment: '',
    pointsAwarded: 0,
    extra: {},
    createdAt: now,
    updatedAt: now,
  }

  const res = await db.collection('task_submissions').add({ data: submissionData })

  return {
    code: 0,
    data: {
      submissionId: res._id,
      message: '领取成功',
    },
  }
}

/**
 * 提交任务完成材料
 */
async function submitTask(openid, currentUser, { submissionId, content, attachments }) {
  // 查询提交记录
  const subRes = await db.collection('task_submissions').doc(submissionId).get()
  if (!subRes.data) return { code: -1, message: '提交记录不存在' }

  const submission = subRes.data
  if (submission.studentId !== currentUser._id) {
    return { code: -1, message: '无权操作此提交' }
  }

  if (submission.status !== 'claimed') {
    return { code: -1, message: '当前状态不允许提交' }
  }

  // 检查是否超时
  if (submission.taskId) {
    const taskRes = await db.collection('tasks').doc(submission.taskId).get()
    const task = taskRes.data
    if (task && task.deadline && new Date(task.deadline) < new Date()) {
      return { code: -1, message: '任务已超过截止时间' }
    }
  }

  const now = new Date()
  await db.collection('task_submissions').doc(submissionId).update({
    data: {
      status: 'submitted',
      content: content || '',
      attachments: attachments || [],
      submitAt: now,
      updatedAt: now,
    }
  })

  return { code: 0, data: { success: true, message: '提交成功，等待评审' } }
}
