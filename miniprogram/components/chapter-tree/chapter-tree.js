// components/chapter-tree/chapter-tree.js
Component({
  properties: {
    tree: { type: Array, value: [] },
    editable: { type: Boolean, value: false },
  },

  data: {
    expandedIds: {},
  },

  methods: {
    toggleExpand(e) {
      const id = e.currentTarget.dataset.id
      const expandedIds = { ...this.data.expandedIds }
      expandedIds[id] = !expandedIds[id]

      // 更新 tree 中的 _expanded 状态
      const tree = this.data.tree.map(node => ({
        ...node,
        _expanded: expandedIds[node._id] || false,
      }))

      this.setData({ expandedIds, tree })
    },

    onEdit(e) {
      const item = e.currentTarget.dataset.item
      this.triggerEvent('edit', { item })
    },

    onDelete(e) {
      const id = e.currentTarget.dataset.id
      wx.showModal({
        title: '确认删除',
        content: '删除后将同时删除所有子节点，确定？',
        success: (res) => {
          if (res.confirm) {
            this.triggerEvent('delete', { id })
          }
        },
      })
    },
  },
})
