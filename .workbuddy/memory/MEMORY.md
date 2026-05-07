# MEMORY.md - 项目长期记忆

## 项目: 微信小程序积分管理系统 (points-manager)
- 路径: D:\Clawspace\miniprogram
- 技术栈: 微信云开发 + WeUI + 原生框架
- 架构: 7个云函数模块 / 24个页面 / 8个公共组件 / 11个数据库集合

## 核心设计
- 三角色系统: admin(管理员) / teacher(教师) / student(学生)
- 首页根据 currentRole 自动分流展示不同内容
- 管理员可自由切换身份(currentRole字段)进行功能测试
- 任务类型: normal(常规) / timed(限时) / challenge(挑战)
- 评审模式: teacher(教师一票) / peer(班级盲评+通过阈值)

## 关键文件路径
- 云函数入口: cloudfunctions/{login,admin,course,task,review,points,shop}/index.js
- API封装: miniprogram/utils/api.js
- 常量定义: miniprogram/utils/constants.js
- 全局配置: miniprogram/app.json (含24个页面路由+5个TabBar)
