// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 课程章节模块云函数
 * - 课程 CRUD
 * - 章节树形结构 CRUD（章+节）
 * - 模板导入/导出
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const OPENID = wxContext.OPENID
  const { action, ...data } = event

  // 获取当前用户信息（用于权限校验）
  const userRes = await db.collection('users').where({ openid: OPENID }).limit(1).get()
  const currentUser = userRes.data[0]
  if (!currentUser) {
    return { code: -1, message: '请先登录' }
  }

  try {
    switch (action) {
      case 'createCourse':
        return await createCourse(OPENID, data)
      case 'updateCourse':
        return await updateCourse(data, currentUser)
      case 'deleteCourse':
        return await deleteCourse(data, currentUser)
      case 'getCourseList':
        return await getCourseList(currentUser, data)
      case 'createChapter':
        return await createChapter(data, currentUser)
      case 'updateChapter':
        return await updateChapter(data, currentUser)
      case 'deleteChapter':
        return await deleteChapter(data, currentUser)
      case 'getChapterTree':
        return await getChapterTree(data)
      case 'importTemplate':
        return await importTemplate(data, currentUser)
      case 'getTemplates':
        return await getTemplates()
      case 'saveAsTemplate':
        return await saveAsTemplate(data, currentUser)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('课程模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

// ========== 课程 CRUD ==========

async function createCourse(openid, { name, code, classIds, description }) {
  const courseData = {
    name,
    code: code || '',
    teacherId: openid,
    classIds: classIds || [],
    description: description || '',
    coverUrl: '',
    status: 1,
    extra: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const res = await db.collection('courses').add({ data: courseData })
  return { code: 0, data: { courseId: res._id } }
}

async function updateCourse({ courseId, ...fields }, currentUser) {
  // 权限：只有创建者或管理员可以修改
  const courseRes = await db.collection('courses').doc(courseId).get()
  if (!courseRes.data) return { code: -1, message: '课程不存在' }

  const course = courseRes.data
  if (course.teacherId !== currentUser.openid && !['admin', currentUser.currentRole].includes('admin')) {
    return { code: -1, message: '无权修改此课程' }
  }

  fields.updatedAt = new Date()
  await db.collection('courses').doc(courseId).update({ data: fields })
  return { code: 0, data: { success: true } }
}

async function deleteCourse({ courseId }, currentUser) {
  const courseRes = await db.collection('courses').doc(courseId).get()
  if (!courseRes.data) return { code: -1, message: '课程不存在' }

  const course = courseRes.data
  if (course.teacherId !== currentUser.openid && currentUser.role !== 'admin') {
    return { code: -1, message: '无权删除此课程' }
  }

  // 软删除
  await db.collection('courses').doc(courseId).update({
    data: { status: 2, updatedAt: new Date() }
  })
  return { code: 0, data: { success: true } }
}

async function getCourseList(currentUser, { classId, page = 1, pageSize = 20 }) {
  let query = {}

  if (classId) {
    query.classIds = _.in([classId])
  }

  // 教师只能看到自己创建的课程，学生可以看到关联班级的课程
  const role = currentUser.currentRole || currentUser.role
  if (role === 'teacher') {
    query.teacherId = currentUser.openid
  } else if (role === 'student' && currentUser.classId) {
    // 学生看到自己班级有权限访问的课程
    query.classIds = _.in([currentUser.classId])
  }

  const countRes = await db.collection('courses').where(query).count()

  const listRes = await db.collection('courses')
    .where(query)
    .where({ status: 1 })
    .orderBy('updatedAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  return { code: 0, data: { list: listRes.data, total: countRes.total } }
}

// ========== 章节 CRUD ==========

async function createChapter({ courseId, parentId, level, name, sort }, currentUser) {
  const chapterData = {
    courseId,
    parentId: parentId || null,
    level: level || 1,
    name,
    sort: sort || 0,
    description: '',
    extra: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const res = await db.collection('chapters').add({ data: chapterData })
  return { code: 0, data: { chapterId: res._id } }
}

async function updateChapter({ chapterId, ...fields }, currentUser) {
  fields.updatedAt = new Date()
  await db.collection('chapters').doc(chapterId).update({ data: fields })
  return { code: 0, data: { success: true } }
}

async function deleteChapter({ chapterId }, currentUser) {
  // 删除该节点及所有子节点
  const childrenRes = await db.collection('chapters').where({
    parentId: chapterId
  }).count()

  if (childrenRes.total > 0) {
    // 先删子节点
    await db.collection('chapters').where({ parentId: chapterId }).remove()
  }

  await db.collection('chapters').doc(chapterId).remove()
  return { code: 0, data: { success: true } }
}

/**
 * 获取章节树形结构
 * @param {string} courseId 课程ID
 */
async function getChapterTree({ courseId }) {
  // 查询所有章节
  const chaptersRes = await db.collection('chapters')
    .where({ courseId })
    .orderBy('sort', 'asc')
    .orderBy('createdAt', 'asc')
    .get()

  const chapters = chaptersRes.data

  // 构建树形结构
  const tree = buildTree(chapters)
  return { code: 0, data: { tree, flat: chapters } }
}

function buildTree(flatList) {
  const map = {}
  const roots = []

  // 创建映射
  flatList.forEach(item => {
    map[item._id] = { ...item, children: [] }
  })

  // 构建父子关系
  flatList.forEach(item => {
    const node = map[item._id]
    if (item.parentId && map[item.parentId]) {
      map[item.parentId].children.push(node)
    } else {
      roots.push(node)
    }
  })

  return roots
}

// ========== 模板相关 ==========

async function importTemplate({ courseId, templateId, structure }, currentUser) {
  let templateStructure

  if (templateId) {
    // 从模板库导入
    const tplRes = await db.collection('course_templates').doc(templateId).get()
    if (!tplRes.data) return { code: -1, message: '模板不存在' }
    templateStructure = tplRes.data.structure
    // 更新模板使用次数
    await db.collection('course_templates').doc(templateId).update({
      data: { useCount: _.inc(1), updatedAt: new Date() }
    })
  } else if (structure && structure.length > 0) {
    // 直接传入结构
    templateStructure = structure
  } else {
    return { code: -1, message: '请提供模板ID或章节结构' }
  }

  // 批量创建章节
  for (let i = 0; i < templateStructure.length; i++) {
    const chapterItem = templateStructure[i]

    // 创建一级章节（章）
    const chapterRes = await db.collection('chapters').add({
      data: {
        courseId,
        parentId: '',
        level: 1,
        name: chapterItem.name,
        sort: i + 1,
        description: chapterItem.description || '',
        extra: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    })

    // 创建二级章节（节）
    if (chapterItem.children && chapterItem.children.length > 0) {
      for (let j = 0; j < chapterItem.children.length; j++) {
        const sectionItem = chapterItem.children[j]
        await db.collection('chapters').add({
          data: {
            courseId,
            parentId: chapterRes._id,
            level: 2,
            name: sectionItem.name,
            sort: j + 1,
            description: sectionItem.description || '',
            extra: {},
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        })
      }
    }
  }

  return { code: 0, data: { count: templateStructure.length } }
}

async function getTemplates() {
  // 公开模板 + 自己创建的模板
  const publicTpls = await db.collection('course_templates')
    .where({ isPublic: true })
    .orderBy('useCount', 'desc')
    .limit(20)
    .get()

  return { code: 0, data: { list: publicTpls.data } }
}

async function saveAsTemplate({ name, courseId, description }, currentUser) {
  // 获取当前课程的章节结构
  const chaptersRes = await db.collection('chapters')
    .where({ courseId })
    .orderBy('sort', 'asc')
    .get()

  const flat = chaptersRes.data
  const structure = buildFlatToStructure(flat)

  const tplData = {
    name: name || `课程模板_${new Date().toLocaleDateString()}`,
    description: description || '',
    structure,
    creatorId: currentUser.openid,
    isPublic: false,
    useCount: 0,
    extra: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const res = await db.collection('course_templates').add({ data: tplData })
  return { code: 0, data: { templateId: res._id } }
}

/** 将扁平列表转换为嵌套结构 */
function buildFlatToStructure(flatList) {
  const result = []
  flatList.forEach(item => {
    if (item.level === 1) {
      result.push({
        name: item.name,
        description: item.description,
        children: []
      })
    }
  })

  // 将子节点挂载到父节点
  flatList.forEach(item => {
    if (item.level === 2 && item.parentId) {
      const parent = result.find(p => p.id === item.parentId)
      if (parent) {
        parent.children.push({
          name: item.name,
          description: item.description,
        })
      }
    }
  })

  return result
}
