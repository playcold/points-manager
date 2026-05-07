/**
 * 常量定义
 * 集中管理系统中所有常量，便于维护和扩展
 */

// 用户角色
const ROLES = {
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student'
}

// 角色中文名称
const ROLE_NAMES = {
  admin: '管理员',
  teacher: '教师',
  student: '学生'
}

// 任务类型
const TASK_TYPES = {
  NORMAL: 'normal',       // 常规任务
  TIMED: 'timed',         // 限时任务
  CHALLENGE: 'challenge'  // 挑战任务
}

// 任务类型中文名称
const TASK_TYPE_NAMES = {
  normal: '常规任务',
  timed: '限时任务',
  challenge: '挑战任务'
}

// 任务状态
const TASK_STATUS = {
  DRAFT: 'draft',         // 草稿
  PUBLISHED: 'published', // 已发布
  CLOSED: 'closed',       // 已关闭
  ARCHIVED: 'archived'    // 已归档
}

// 任务状态中文名
const TASK_STATUS_NAMES = {
  draft: '草稿',
  published: '已发布',
  closed: '已关闭',
  archived: '已归档'
}

// 提交状态
const SUBMISSION_STATUS = {
  CLAIMED: 'claimed',     // 已领取
  SUBMITTED: 'submitted', // 已提交
  REVIEWING: 'reviewing', // 评审中
  PASSED: 'passed',       // 已通过
  REJECTED: 'rejected'    // 已驳回
}

// 提交状态中文名
const SUBMISSION_STATUS_NAMES = {
  claimed: '已领取',
  submitted: '已提交',
  reviewing: '评审中',
  passed: '已通过',
  rejected: '已驳回'
}

// 评审模式
const REVIEW_MODES = {
  TEACHER: 'teacher',     // 教师评审
  PEER: 'peer'            // 班级盲评
}

// 评审模式中文名
const REVIEW_MODE_NAMES = {
  teacher: '教师评审',
  peer: '班级盲评'
}

// 商品分类
const PRODUCT_CATEGORIES = {
  CARD: 'card',           // 卡券类
  BADGE: 'badge',         // 徽章类
  PRIVILEGE: 'privilege', // 特权类
  OTHER: 'other'          // 其他
}

// 商品分类中文名
const PRODUCT_CATEGORY_NAMES = {
  card: '卡券',
  badge: '徽章',
  privilege: '特权',
  other: '其他'
}

// 订单状态
const ORDER_STATUSES = {
  PAID: 'paid',           // 已支付（已兑换）
  USED: 'used',           // 已使用
  EXPIRED: 'expired'      // 已过期
}

// 订单状态中文名
const ORDER_STATUS_NAMES = {
  paid: '已兑换',
  used: '已使用',
  expired: '已过期'
}

// 每页数据量
const PAGE_SIZE = 20

module.exports = {
  ROLES,
  ROLE_NAMES,
  TASK_TYPES,
  TASK_TYPE_NAMES,
  TASK_STATUS,
  TASK_STATUS_NAMES,
  SUBMISSION_STATUS,
  SUBMISSION_STATUS_NAMES,
  REVIEW_MODES,
  REVIEW_MODE_NAMES,
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_NAMES,
  ORDER_STATUSES,
  ORDER_STATUS_NAMES,
  PAGE_SIZE
}
