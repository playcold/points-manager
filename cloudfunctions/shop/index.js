// 云开发初始化
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

/**
 * 商城模块云函数
 * - 商品 CRUD
 * - 积分兑换（事务：扣积分+创建订单）
 * - 订单管理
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
      case 'getProductList':
        return await getProductList(data)
      case 'createProduct':
        return await createProduct(currentUser, data)
      case 'updateProduct':
        return await updateProduct(currentUser, data)
      case 'deleteProduct':
        return await deleteProduct(currentUser, data)
      case 'exchangeProduct':
        return await exchangeProduct(OPENID, currentUser, data)
      case 'getOrderList':
        return await getOrderList(currentUser, data)
      case 'useOrder':
        return await useOrder(currentUser, data)
      default:
        return { code: -1, message: '未知操作' }
    }
  } catch (err) {
    console.error('商城模块错误:', err)
    return { code: -1, message: err.message || '服务器错误' }
  }
}

// ========== 商品 CRUD ==========

async function getProductList({ category, page = 1, pageSize = 20 }) {
  let query = { status: 1 }
  if (category) query.category = category

  const countRes = await db.collection('products').where(query).count()
  const listRes = await db.collection('products')
    .where(query)
    .orderBy('sortOrder', 'asc')
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  return { code: 0, data: { list: listRes.data, total: countRes.total, page, pageSize } }
}

async function createProduct(currentUser, productData) {
  const role = currentUser.currentRole || currentUser.role
  if (!['admin', 'teacher'].includes(role)) {
    return { code: -1, message: '需要教师或管理员权限' }
  }

  const data = {
    name: productData.name || '',
    description: productData.description || '',
    category: productData.category || 'card',
    price: productData.price || 0,
    icon: productData.icon || '',
    stock: productData.stock !== undefined ? productData.stock : -1,
    soldCount: 0,
    effectConfig: productData.effectConfig || {},
    status: 1,
    sortOrder: productData.sortOrder || 0,
    extra: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const res = await db.collection('products').add({ data })
  return { code: 0, data: { productId: res._id } }
}

async function updateProduct(currentUser, { productId, ...fields }) {
  const role = currentUser.currentRole || currentUser.role
  if (!['admin', 'teacher'].includes(role)) {
    return { code: -1, message: '无权操作' }
  }

  fields.updatedAt = new Date()
  await db.collection('products').doc(productId).update({ data: fields })
  return { code: 0, data: { success: true } }
}

async function deleteProduct(currentUser, { productId }) {
  const role = currentUser.currentRole || currentUser.role
  if (!['admin', 'teacher'].includes(role)) {
    return { code: -1, message: '无权操作' }
  }

  // 软删除
  await db.collection('products').doc(productId).update({
    data: { status: 0, updatedAt: new Date() }
  })
  return { code: 0, data: { success: true } }
}

// ========== 兑换 ==========

/**
 * 兑换商品（事务操作）
 * 1. 检查积分是否足够
 * 2. 检查库存
 * 3. 扣减积分 + 创建订单（事务）
 */
async function exchangeProduct(openid, currentUser, { productId }) {
  // 获取商品信息
  const productRes = await db.collection('products').doc(productId).get()
  if (!productRes.data) return { code: -1, message: '商品不存在' }

  const product = productRes.data
  if (product.status !== 1) return { code: -1, message: '商品已下架' }

  // 检查库存
  if (product.stock !== -1 && product.stock <= 0) {
    return { code: -1, message: '库存不足' }
  }

  // 检查积分
  if ((currentUser.points || 0) < product.price) {
    return { code: -1, message: '积分不足' }
  }

  const transaction = await db.startTransaction()

  try {
    // 1. 扣减用户积分
    await transaction.collection('users').doc(currentUser._id).update({
      data: { points: _.inc(-product.price) }
    })

    // 2. 记录积分流水
    await transaction.collection('points_records').add({
      data: {
        userId: currentUser._id,
        type: 'spend',
        amount: product.price,
        source: 'shop',
        sourceId: productId,
        description: `兑换商品: ${product.name}`,
        balanceAfter: (currentUser.points || 0) - product.price,
        extra: {},
        createdAt: new Date(),
      }
    })

    // 3. 更新商品库存和销量
    if (product.stock !== -1) {
      await transaction.collection('products').doc(productId).update({
        data: {
          stock: _.inc(-1),
          soldCount: _.inc(1),
        }
      })
    } else {
      await transaction.collection('products').doc(productId).update({
        data: { soldCount: _.inc(1) }
      })
    }

    // 4. 创建订单
    const orderData = {
      userId: currentUser._id,
      productId,
      pointsCost: product.price,
      status: 'paid',
      usedAt: null,
      expireAt: product.effectConfig.validDays
        ? new Date(Date.now() + product.effectConfig.validDays * 86400000)
        : null,
      extra: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const orderRes = await transaction.collection('orders').add({ data: orderData })

    await transaction.commit()

    return {
      code: 0,
      data: {
        orderId: orderRes._id,
        pointsCost: product.price,
        remainingPoints: (currentUser.points || 0) - product.price,
      },
    }
  } catch (err) {
    await transaction.rollback()
    console.error('兑换失败:', err)
    return { code: -1, message: '兑换失败，请重试' }
  }
}

// ========== 订单 ==========

async function getOrderList(currentUser, { status, page = 1, pageSize = 20 }) {
  let query = { userId: currentUser._id }
  if (status) query.status = status

  const countRes = await db.collection('orders').where(query).count()
  const listRes = await db.collection('orders')
    .where(query)
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  // 补充商品信息
  const productIds = [...new Set(listRes.data.map(o => o.productId))]
  const productsRes = await db.collection('products')
    .where({ _id: _.in(productIds) })
    .field({ _id: true, name: true, icon: true, category: true })
    .get()
  const productMap = {}
  productsRes.data.forEach(p => { productMap[p._id] = p })

  const list = listRes.data.map(order => ({
    ...order,
    productName: productMap[order.productId]?.name || '',
    productIcon: productMap[order.productId]?.icon || '',
    productCategory: productMap[order.productId]?.category || '',
  }))

  return { code: 0, data: { list, total: countRes.total, page, pageSize } }
}

async function useOrder(currentUser, { orderId }) {
  const orderRes = await db.collection('orders').doc(orderId).get()
  if (!orderRes.data) return { code: -1, message: '订单不存在' }

  const order = orderRes.data
  if (order.userId !== currentUser._id) {
    return { code: -1, message: '无权操作' }
  }
  if (order.status !== 'paid') {
    return { code: -1, message: '订单状态异常' }
  }

  await db.collection('orders').doc(orderId).update({
    data: { status: 'used', usedAt: new Date(), updatedAt: new Date() }
  })

  return { code: 0, data: { success: true } }
}
