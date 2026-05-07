/**
 * 格式化工具函数
 */

/**
 * 格式化日期
 * @param {string|Date} date 日期
 * @param {string} format 格式模板
 * @returns {string}
 */
function formatDate(date, format = 'YYYY-MM-DD HH:mm') {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  const second = String(d.getSeconds()).padStart(2, '0')

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second)
}

/**
 * 相对时间（如 "3分钟前"）
 * @param {string|Date} date
 * @returns {string}
 */
function relativeTime(date) {
  if (!date) return ''
  const now = Date.now()
  const d = new Date(date).getTime()
  const diff = now - d

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  if (diff < 2592000000) return Math.floor(diff / 86400000) + '天前'
  return formatDate(date)
}

/**
 * 格式化积分数字
 * @param {number} num
 * @returns {string}
 */
function formatPoints(num) {
  if (num === null || num === undefined) return '0'
  return Number(num).toLocaleString()
}

/**
 * 截取文本
 * @param {string} text 文本
 * @param {number} maxLength 最大长度
 * @returns {string}
 */
function truncate(text, maxLength = 20) {
  if (!text) return ''
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

module.exports = {
  formatDate,
  relativeTime,
  formatPoints,
  truncate,
}
