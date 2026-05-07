// components/upload-area/upload-area.js
Component({
  properties: {
    files: { type: Array, value: [] },
    maxCount: { type: Number, value: 9 },
    placeholder: { type: String, value: '点击上传' },
    type: { type: String, value: 'image' }, // image / all
  },

  methods: {
    isImage(url) {
      return /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(url || '')
    },

    getFileName(url) {
      if (!url) return ''
      const parts = url.split('/')
      return parts[parts.length - 1].substring(0, 10)
    },

    chooseFiles() {
      if (this.data.type === 'image') {
        this.chooseImages()
      } else {
        wx.showActionSheet({
          itemList: ['选择图片', '选择文件'],
          success: (res) => {
            if (res.tapIndex === 0) {
              this.chooseImages()
            } else {
              this.chooseMessageFile()
            }
          }
        })
      }
    },

    chooseImages() {
      const remaining = this.data.maxCount - this.data.files.length
      wx.chooseMedia({
        count: remaining,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        success: async (res) => {
          wx.showLoading({ title: '上传中...' })
          const newFiles = []
          for (const file of res.tempFiles) {
            try {
              const uploadRes = await this.uploadFile(file.tempFilePath)
              newFiles.push(uploadRes)
            } catch (e) {
              console.error('上传失败:', e)
            }
          }
          wx.hideLoading()
          const allFiles = [...this.data.files, ...newFiles]
          this.triggerEvent('change', { files: allFiles })
        }
      })
    },

    chooseMessageFile() {
      wx.chooseMessageFile({
        count: this.data.maxCount - this.data.files.length,
        success: async (res) => {
          wx.showLoading({ title: '上传中...' })
          const newFiles = []
          for (const file of res.tempFiles) {
            try {
              const uploadRes = await this.uploadFile(file.path)
              newFiles.push(uploadRes)
            } catch (e) {
              console.error('上传失败:', e)
            }
          }
          wx.hideLoading()
          const allFiles = [...this.data.files, ...newFiles]
          this.triggerEvent('change', { files: allFiles })
        }
      })
    },

    uploadFile(filePath) {
      return new Promise((resolve, reject) => {
        const cloudPath = `uploads/${Date.now()}_${Math.random().toString(36).substr(2, 8)}`
        wx.cloud.uploadFile({
          cloudPath,
          filePath,
          success: res => resolve(res.fileID),
          fail: err => reject(err),
        })
      })
    },

    removeFile(e) {
      const index = e.currentTarget.dataset.index
      const files = [...this.data.files]
      files.splice(index, 1)
      this.triggerEvent('change', { files })
    },

    previewImage(e) {
      const url = e.currentTarget.dataset.url
      wx.previewImage({
        current: url,
        urls: this.data.files.filter(f => this.isImage(f)),
      })
    },
  },
})
