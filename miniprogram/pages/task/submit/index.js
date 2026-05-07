const { taskAPI } = require('../../../utils/api')

Page({
  data: {
    taskId: '',
    submissionId: '',
    task: {},
    content: '',
    files: [],
    uploading: false,
    uploadProgress: 0
  },

  onLoad(options) {
    this.setData({
      taskId: options.taskId,
      submissionId: options.submissionId || ''
    })
    if (options.taskId) {
      taskAPI.getTaskDetail(options.taskId).then(data => {
        this.setData({ task: data.task || {} })
      })
    }
  },

  // 内容输入
  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },

  // 选择图片
  chooseImage() {
    wx.chooseImage({
      count: 9,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newFiles = res.tempFilePaths.map(path => ({
          tempFilePath: path,
          type: 'image',
          name: path.split('/').pop()
        }))
        this.setData({
          files: this.data.files.concat(newFiles)
        })
      }
    })
  },

  // 选择文件
  chooseFile() {
    wx.chooseMessageFile({
      count: 5,
      type: 'file',
      success: (res) => {
        const newFiles = res.tempFiles.map(f => ({
          tempFilePath: f.path,
          type: 'file',
          name: f.name,
          size: f.size
        }))
        this.setData({
          files: this.data.files.concat(newFiles)
        })
      }
    })
  },

  // 移除文件
  removeFile(e) {
    const index = e.currentTarget.dataset.index
    const files = this.data.files
    files.splice(index, 1)
    this.setData({ files })
  },

  // 上传文件到云存储
  uploadFile(filePath) {
    return new Promise((resolve, reject) => {
      const cloudPath = `submissions/${Date.now()}_${Math.random().toString(36).substr(2, 8)}_${filePath.split('/').pop()}`
      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: res => resolve(res.fileID),
        fail: reject
      })
    })
  },

  // 提交
  async onSubmit() {
    const { content, files, taskId, submissionId } = this.data

    if (!content.trim() && files.length === 0) {
      wx.showToast({ title: '请填写内容或上传附件', icon: 'none' })
      return
    }

    this.setData({ uploading: true })

    try {
      // 上传所有附件
      const fileIDs = []
      for (let i = 0; i < files.length; i++) {
        const fileID = await this.uploadFile(files[i].tempFilePath)
        fileIDs.push(fileID)
        this.setData({ uploadProgress: Math.round((i + 1) / files.length * 100) })
      }

      // 提交任务
      const params = {
        content: content.trim(),
        attachments: fileIDs
      }

      if (submissionId) {
        await taskAPI.submitTask(submissionId, params)
      } else {
        await taskAPI.submitTask(taskId, params)
      }

      this.setData({ uploading: false })
      wx.showToast({ title: '提交成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (err) {
      this.setData({ uploading: false })
      console.error('提交失败:', err)
    }
  }
})
