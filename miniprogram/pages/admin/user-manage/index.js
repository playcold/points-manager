// pages/admin/user-manage/index.js
const app = getApp()
const { adminAPI } = require('../../../utils/api')
const { ROLE_NAMES, PAGE_SIZE } = require('../../../utils/constants')
const { withAuth } = require('../../../utils/auth')

Page({
  data: {
    keyword: '',
    activeRole: 'all',
    userList: [],
    page: 1,
    pageSize: PAGE_SIZE,
    hasMore: false,
    loading: true,
    loadingMore: false,

    // action sheet
    actionSheetHidden: true,
    selectedUser: null,
    selectedRole: '',

    roleTabs: [
      { label: '全部', value: 'all' },
      { label: '管理员', value: 'admin' },
      { label: '教师', value: 'teacher' },
      { label: '学生', value: 'student' },
    ],

    roleOptions: [
      { label: '管理员', value: 'admin' },
      { label: '教师', value: 'teacher' },
      { label: '学生', value: 'student' },
    ],
  },

  onLoad() {
    if (!withAuth()) return
    this.loadUserList()
  },

  onShow() {
    if (app.isLoggedIn()) {
      this.setData({ page: 1, userList: [] })
      this.loadUserList()
    }
  },

  async loadUserList() {
    const { keyword, activeRole, page, pageSize } = this.data
    this.setData({ loading: page === 1 })

    try {
      const params = { page, pageSize }
      if (keyword) params.keyword = keyword
      if (activeRole !== 'all') params.role = activeRole

      const res = await adminAPI.getUserList(params)

      const list = (res && res.list) ? res.list.map(u => ({
        ...u,
        roleName: ROLE_NAMES[u.role] || u.role,
      })) : []

      this.setData({
        userList: page === 1 ? list : [...this.data.userList, ...list],
        hasMore: list.length >= pageSize,
        loading: false,
        loadingMore: false,
      })
    } catch (e) {
      this.setData({ loading: false, loadingMore: false })
      console.error('加载用户列表失败:', e)
    }
  },

  // 搜索
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearchConfirm() {
    this.setData({ page: 1, userList: [] })
    this.loadUserList()
  },

  // 标签切换
  onTabChange(e) {
    const role = e.currentTarget.dataset.role
    if (role === this.data.activeRole) return
    this.setData({ activeRole: role, page: 1, userList: [] })
    this.loadUserList()
  },

  // 加载更多
  loadMore() {
    if (this.data.loadingMore || !this.data.hasMore) return
    this.setData({ loadingMore: true, page: this.data.page + 1 })
    this.loadUserList()
  },

  // 点击用户
  onUserTap(e) {
    const user = e.currentTarget.dataset.user
    this.setData({
      actionSheetHidden: false,
      selectedUser: user,
      selectedRole: user.role,
    })
  },

  // action sheet
  onActionSheetChange() {
    this.setData({ actionSheetHidden: true })
  },

  onActionSheetCancel() {
    this.setData({ actionSheetHidden: true })
  },

  // 选择角色
  onRoleSelect(e) {
    const newRole = e.currentTarget.dataset.role
    const user = this.data.selectedUser
    if (!user || newRole === user.role) {
      this.setData({ actionSheetHidden: true })
      return
    }

    wx.showModal({
      title: '确认修改角色',
      content: `确定要将 ${user.realName || '该用户'} 的角色修改为 ${ROLE_NAMES[newRole]} 吗？`,
      success: async (res) => {
        if (res.confirm) {
          await this.doUpdateRole(user._id, newRole)
        }
        this.setData({ actionSheetHidden: true })
      },
    })
  },

  async doUpdateRole(userId, role) {
    wx.showLoading({ title: '修改中...' })
    try {
      await adminAPI.updateUserRole(userId, role)
      wx.hideLoading()
      wx.showToast({ title: '修改成功', icon: 'success' })

      // 刷新列表
      this.setData({ page: 1, userList: [] })
      await this.loadUserList()
    } catch (e) {
      wx.hideLoading()
    }
  },
})
