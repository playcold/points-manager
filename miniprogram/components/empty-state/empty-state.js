// components/empty-state/empty-state.js
Component({
  properties: {
    text: { type: String, value: '暂无数据' },
    icon: { type: String, value: '' },
    emoji: { type: String, value: '' },
    hint: { type: String, value: '' },
    actionText: { type: String, value: '' },
  },

  methods: {
    onAction() {
      this.triggerEvent('action')
    },
  },
})
