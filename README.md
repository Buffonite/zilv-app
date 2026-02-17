# 🔥 自律！（Discipline Tracker）

> 自律！是一个帮助你养成习惯的每日签到应用。记录你的每一天，像收集卡牌一样收集你的自律徽章，见证自律的力量。

## ✨ 功能特色

- 📅 **每日签到** - 一键打卡，记录你的坚持
- 🏆 **成就徽章** - 解锁专属成就，激励前行
- 📊 **数据统计** - 可视化你的自律之路
- 🎨 **卡牌风格** - 体育卡包风格的精美界面
- 🌙 **暗黑模式** - 默认深色主题，保护眼睛

## 🛠 技术栈

- **前端框架：** Next.js 16 (App Router)
- **语言：** TypeScript (strict mode)
- **样式：** Tailwind CSS 4
- **数据库：** PostgreSQL + Prisma ORM
- **认证：** NextAuth.js
- **字体：** Noto Sans SC（中文）

## 🚀 快速开始

### 前置要求

- Node.js 18+
- PostgreSQL 数据库
- npm 或 yarn

### 安装步骤

```bash
# 1. 克隆项目
cd projects/zilv-app

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的数据库连接信息

# 4. 初始化数据库（需要 PostgreSQL 运行中）
npx prisma migrate dev --name init

# 5. 生成 Prisma 客户端
npx prisma generate

# 6. 启动开发服务器
npm run dev
```

### 访问应用

打开浏览器访问 [http://localhost:3000](http://localhost:3000)

## 📁 项目结构

```
zilv-app/
├── prisma/
│   └── schema.prisma          # 数据库模型定义
├── public/                    # 静态资源
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── health/
│   │   │       └── route.ts   # 健康检查 API
│   │   ├── globals.css        # 全局样式（渐变、动画）
│   │   ├── layout.tsx         # 根布局（中文 metadata）
│   │   └── page.tsx           # 欢迎页
│   ├── components/            # 可复用组件
│   ├── lib/
│   │   ├── auth.ts            # NextAuth 配置
│   │   └── prisma.ts          # Prisma 客户端
│   └── types/
│       ├── index.ts           # 全局类型定义
│       └── next-auth.d.ts     # NextAuth 类型扩展
├── .env.example               # 环境变量模板
├── package.json
├── tailwind.config.ts         # Tailwind 配置
├── tsconfig.json
└── README.md
```

## 📋 开发计划

- [x] **Phase 1** - 项目初始化、骨架搭建
- [ ] **Phase 2** - 用户认证（Google OAuth + 邮箱登录）
- [ ] **Phase 3** - 签到核心功能
- [ ] **Phase 4** - 成就系统 & 数据统计
- [ ] **Phase 5** - 社交功能 & 排行榜

## 🔧 常用命令

```bash
# 开发
npm run dev          # 启动开发服务器
npm run build        # 构建生产版本
npm run start        # 启动生产服务器
npm run lint         # 代码检查

# 数据库
npx prisma studio    # 打开 Prisma 数据库管理界面
npx prisma migrate dev  # 运行数据库迁移
npx prisma generate  # 重新生成 Prisma 客户端
```

## 📄 许可证

MIT

---

**用自律点亮每一天 ✨**
