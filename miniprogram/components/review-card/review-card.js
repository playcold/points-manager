// components/review-card/review-card.js
const { formatDate } = require('../../utils/format')

Component({
  properties: {
    reviewerName: { type: String, value: '' },
    result: { type: String, value: '' },
    score: { type: Number, value: null },
    comment: { type: String, value: '' },
    time: { type: String, value: '' },
  },

  data: {
    resultText: '',
    timeText: '',
  },

  observers: {
    'result': function(result) {
      const map = { passed: '✅ 通过', rejected: '❌ 未通过' }
      this.setData({ resultText: map[result] || '' })
    },
    'time': function(time) {
      this.setData({ timeText: formatDate(time, 'MM-DD HH:mm') })
    },
  },
})
