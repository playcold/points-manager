// components/points-badge/points-badge.js
Component({
  properties: {
    value: { type: Number, value: 0 },
  },
  methods: {
    onTap() {
      this.triggerEvent('tap')
    },
  },
})
