// components/role-switcher/role-switcher.js
const { adminAPI } = require('../../utils/api')
const app = getApp()

Component({
  properties: {
    visible: { type: Boolean, value: false },
    currentRole: { type: String, value: 'student' },
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    async onSelect(e) {
      const targetRole = e.currentTarget.dataset.role
      if (targetRole === this.data.currentRole) {
        this.onClose()
        return
      }

      wx.showLoading({ title: '切换中...' })
      try {
        const res = await adminAPI.switchRole(targetRole)
        if (res) {
          // 更新本地状态
          app.globalData.userInfo.currentRole = res.currentRole
          wx.setStorageSync('userInfo', app.globalData.userInfo)

          this.setData({ currentRole: res.currentRole })
          this.triggerEvent('switch', { role: res.currentRole })

          wx.showToast({ title: `已切换为${res.roleName}`, icon: 'success' })

          setTimeout(() => {
            this.onClose()
            // 刷新页面
            const pages = getCurrentPages()
            if (pages.length > 0) {
              pages[pages.length - 1].onShow && pages[pages.length - 1].onShow()
            }
          }, 800)
        }
      } catch (e) {
        // error handled in api.js
      }
      wx.hideLoading()
    },
  },
})
