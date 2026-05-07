// components/task-card/task-card.js
const { TASK_TYPE_NAMES, TASK_STATUS_NAMES } = require('../../utils/constants')
const { formatDate } = require('../../utils/format')

Component({
  properties: {
    title: { type: String, value: '' },
    description: { type: String, value: '' },
    type: { type: String, value: 'normal' },
    points: { type: Number, value: 0 },
    status: { type: String, value: '' },
    courseName: { type: String, value: '' },
    deadline: { type: String, value: '' },
    currentClaimants: { type: Number, value: 0 },
    maxClaimants: { type: Number, value: null },
    taskId: { type: String, value: '' },
  },

  observers: {
    'type': function(type) {
      this.setData({
        typeName: TASK_TYPE_NAMES[type] || type,
        typeClass: type === 'normal' ? 'normal' : (type === 'timed' ? 'timed' : 'challenge'),
      })
    },
    'status': function(status) {
      this.setData({
        statusName: TASK_STATUS_NAMES[status] || '',
      })
    },
    'deadline': function(deadline) {
      this.setData({
        deadlineText: deadline ? formatDate(deadline, 'MM-DD HH:mm') : '',
      })
    },
    'currentClaimants, maxClaimants': function(current, max) {
      this.setData({
        claimInfo: max ? `${current}/${max}人` : `${current}人领取`,
      })
    },
  },

  data: {
    typeName: '',
    typeClass: 'normal',
    statusName: '',
    deadlineText: '',
    claimInfo: '',
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { taskId: this.data.taskId })
    },
  },
})
