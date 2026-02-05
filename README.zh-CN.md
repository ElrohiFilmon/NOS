# NOS - 超级笔记 📚🧠

**🌐 语言:** [English](README.md) | [አማርኛ](README.am-AM.md) | [日本語](README.ja-JP.md) | [中文](README.zh-CN.md) | [Русский](README.ru-RU.md)

> 一款将语音录音转换为智能学习材料的AI驱动学习助手

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-Fast-E36002)](https://hono.dev/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

## 📖 目录

- [概述](#-概述)
- [功能特性](#-功能特性)
- [架构设计](#-架构设计)
- [快速开始](#-快速开始)
- [API参考](#-api参考)
- [项目结构](#-项目结构)
- [数据库架构](#-数据库架构)
- [测试](#-测试)
- [DevOps与CI/CD](#-devops与cicd)
- [安全](#-安全)
- [部署](#-部署)
- [贡献](#-贡献)
- [许可证](#-许可证)

---

## 🌟 概述

**NOS（超级笔记）**是一款现代化学习应用程序，旨在帮助学生更有效地捕获、组织和学习学习材料。该应用程序利用：

- **语音转文字**：使用Web Speech API录制讲座或学习会话
- **AI驱动分析**：Google Gemini 3 Flash分析转录内容以识别关键概念
- **智能闪卡**：根据学习内容自动生成闪卡牌组
- **离线支持**：本地SQLite数据库（通过sql.js）确保数据始终可访问
- **边缘计算**：部署在Cloudflare Workers上实现全球低延迟性能

---

## ✨ 功能特性

### 🎙️ 实时录音
- 实时语音转文字转录
- 录音时的可视化波形显示
- 带时间戳的自动保存
- 支持连续录音会话

### 📝 智能笔记
- 创建和组织学习笔记
- 将笔记与转录链接
- 基于标签的组织（即将推出）
- Markdown支持（即将推出）

### 🃏 AI生成闪卡
- 从转录自动生成闪卡
- 间隔重复跟踪
- 信心评分（1-5级）
- 每个牌组的进度跟踪

### 📊 学习分析
- 跟踪学习会话
- 监控闪卡掌握程度
- 查看随时间推移的学习进度

### 🌙 现代化UI
- 深色/浅色主题切换
- 响应式设计（移动优先）
- 标签页导航
- 无障碍访问（ARIA兼容）

---

## 🏗️ 架构设计

```
┌─────────────────────────────────────────────────────────────────┐
│                        客户端（浏览器）                           │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │config.js│ │ api.js  │ │state.js │ │speech.js│ │storage.js│  │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┴───────────┴───────────┘         │
│                              ▼                                   │
│                    ┌─────────────────┐                           │
│                    │   sql.js (WASM) │ ◄── 离线存储               │
│                    └─────────────────┘                           │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ HTTPS API调用
┌─────────────────────────────────────────────────────────────────┐
│                   Cloudflare Workers (边缘)                      │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      Hono 框架                               ││
│  │  ┌───────────┐  ┌────────────────┐  ┌───────────────────┐   ││
│  │  │ routes/   │  │   services/    │  │    中间件          │   ││
│  │  │  api.ts   │  │  database.ts   │  │  CORS, 安全       │   ││
│  │  │           │  │  gemini.ts     │  │                   │   ││
│  │  └─────┬─────┘  └───────┬────────┘  └───────────────────┘   ││
│  │        └────────────────┴────────────────────┐               ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              Cloudflare D1 (边缘SQLite)                      ││
│  │  ┌────────────┐ ┌────────┐ ┌────────────────┐ ┌──────────┐  ││
│  │  │transcription│ │ note  │ │ flashcard_deck │ │ flashcard│  ││
│  │  └────────────┘ └────────┘ └────────────────┘ └──────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ API调用
┌─────────────────────────────────────────────────────────────────┐
│                    Google Gemini 3 Flash                         │
│                   (AI分析和闪卡生成)                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 快速开始

### 先决条件

- [Node.js](https://nodejs.org/)（v18或更高版本）
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)（Cloudflare Workers）
- [Google AI API密钥](https://ai.google.dev/)（用于Gemini）

### 安装

1. **克隆仓库**
   ```bash
   git clone https://github.com/ElrohiFilmon/NOS.git
   cd NOS
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **配置环境变量**
   
   在项目根目录创建`.dev.vars`文件：
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **设置数据库**
   ```bash
   # 创建D1数据库
   npx wrangler d1 create nos-db
   
   # 应用迁移
   npx wrangler d1 migrations apply nos-db --local
   ```

5. **启动开发服务器**
   ```bash
   npm run dev
   ```

6. **在浏览器中打开**
   ```
   http://localhost:8787
   ```

### 构建命令

| 命令 | 描述 |
|---------|-------------|
| `npm run dev` | 启动本地开发服务器 |
| `npm run deploy` | 部署到Cloudflare Workers |
| `npm run db:generate` | 生成数据库迁移 |
| `npm run db:migrate` | 本地应用迁移 |
| `npm run db:studio` | 打开Drizzle Studio |
| `npm run test` | 运行Playwright测试 |
| `npm run test:ui` | 使用UI运行测试 |

---

## 📡 API参考

### 基础URL
- **开发环境**: `http://localhost:8787/api`
- **生产环境**: `https://your-worker.workers.dev/api`

### 端点

#### 健康检查
```http
GET /api/health
```
返回服务器健康状态。

**响应:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

#### 获取设备配置文件
```http
GET /api/me
X-Device-ID: <device-uuid>
```
返回用户的学习统计和配置文件。

**响应:**
```json
{
  "deviceId": "uuid-string",
  "stats": {
    "totalTranscriptions": 15,
    "totalNotes": 8,
    "totalFlashcardDecks": 5,
    "totalFlashcards": 120,
    "masteredFlashcards": 45
  }
}
```

---

#### 转录

**列出转录**
```http
GET /api/transcriptions
X-Device-ID: <device-uuid>
```

**创建转录**
```http
POST /api/transcriptions
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "物理讲座3",
  "content": "今天我们讨论了牛顿运动定律..."
}
```

**更新转录**
```http
PUT /api/transcriptions/:id
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "更新的标题",
  "content": "更新的内容..."
}
```

**删除转录**
```http
DELETE /api/transcriptions/:id
X-Device-ID: <device-uuid>
```

---

#### AI分析

**分析转录**
```http
POST /api/analyze
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "transcriptionId": 1
}
```

**响应:**
```json
{
  "deck": {
    "id": 5,
    "title": "物理讲座3 - 学习卡片",
    "description": "自动生成的闪卡"
  },
  "flashcards": [
    {
      "id": 1,
      "question": "什么是牛顿第一定律？",
      "answer": "静止的物体保持静止...",
      "confidence": 3
    }
  ],
  "analysis": {
    "mainTopics": ["牛顿定律", "经典力学"],
    "keyConcepts": ["力", "质量", "加速度"],
    "difficulty": "intermediate"
  }
}
```

---

## 📁 项目结构

```
NOS/
├── src/                          # 后端源代码
│   ├── index.ts                  # 主应用程序入口点
│   ├── types/
│   │   └── index.ts              # TypeScript类型定义
│   ├── db/
│   │   └── schema.ts             # Drizzle ORM数据库架构
│   ├── services/
│   │   ├── database.ts           # 优化的数据库查询
│   │   └── gemini.ts             # AI分析服务
│   └── routes/
│       └── api.ts                # API路由处理程序
│
├── public/                       # 前端静态文件
│   ├── index.html                # 主HTML文件
│   ├── js/
│   │   ├── config.js             # 配置和常量
│   │   ├── api.js                # API服务层
│   │   ├── state.js              # 应用程序状态管理
│   │   ├── utils.js              # DOM实用程序和助手
│   │   ├── speech.js             # 语音识别服务
│   │   └── storage.js            # 离线SQLite存储
│   └── styles/
│       ├── input.css             # Tailwind CSS输入
│       └── output.css            # 编译后的CSS
│
├── migrations/                   # 数据库迁移
├── tests/                        # 测试套件
│   ├── e2e/                      # 端到端测试
│   └── chaos/                    # 混沌工程测试
│
├── drizzle.config.ts             # Drizzle ORM配置
├── playwright.config.ts          # Playwright测试配置
├── tailwind.config.js            # Tailwind CSS配置
├── tsconfig.json                 # TypeScript配置
├── wrangler.toml                 # Cloudflare Workers配置
└── package.json                  # 依赖项和脚本
```

---

## 🗄️ 数据库架构

### 表

| 表 | 描述 |
|-------|-------------|
| `transcription` | 带deviceId索引的语音录音 |
| `note` | 带deviceId索引的学习笔记 |
| `flashcard_deck` | 带deviceId索引的卡片集合 |
| `flashcard` | 带deckId索引的单个卡片 |

### 数据库索引

| 表 | 索引名称 | 列 | 目的 |
|-------|-----------|---------|---------|
| transcription | `transcription_device_id_idx` | deviceId | 快速设备查找 |
| transcription | `transcription_device_created_idx` | deviceId, createdAt | 排序的设备查询 |
| note | `note_device_id_idx` | deviceId | 快速设备查找 |
| flashcard_deck | `flashcard_deck_device_id_idx` | deviceId | 快速设备查找 |
| flashcard | `flashcard_deck_id_idx` | deckId | 按牌组查找卡片 |

---

## 🧪 测试

### 测试套件

#### E2E测试
覆盖用户工作流的UI端到端测试：
- 标签页之间的导航
- 录音界面
- 笔记创建和编辑
- 闪卡牌组管理
- 主题切换

#### 混沌测试
弹性和压力测试：
- 网络故障恢复
- 高并发负载
- 输入模糊测试（XSS、SQL注入）
- 数据库一致性

#### 基础设施测试
环境和依赖验证：
- TailwindCSS安装和编译
- 数据库连接和迁移
- Gemini API配置
- 必需依赖检查

### 运行测试

```bash
# 运行所有测试
npm run test

# 使用UI运行测试
npm run test:ui

# 运行特定测试文件
npx playwright test tests/e2e/app.spec.ts

# 运行基础设施测试
npx playwright test tests/infrastructure/

# 仅运行混沌测试
npx playwright test tests/chaos/
```

---

## 🔧 DevOps与CI/CD

### GitHub Actions工作流

项目包含遵循DevOps最佳实践的综合CI/CD管道。

#### 主CI/CD管道
```yaml
# 在推送到main/develop和Pull Request时触发
任务：
  - lint        # TypeScript类型检查，TailwindCSS构建
  - security    # npm audit，Gitleaks，Semgrep SAST
  - test        # Playwright E2E和基础设施测试
  - build       # 构建验证
  - deploy-staging    # 部署到预发环境（develop分支）
  - deploy-production # 部署到生产环境（main分支）
```

### 本地开发脚本

```bash
# 新开发者一键设置
./scripts/setup.sh

# 部署前验证环境
./scripts/pre-deploy.sh
```

### 环境配置

| 环境 | 分支 | URL |
|------|------|-----|
| 开发 | local | `http://localhost:8787` |
| 预发 | `develop` | `https://nos-staging.workers.dev` |
| 生产 | `main` | `https://nos.workers.dev` |

---

## 🔒 安全

### 安全检查套件

带有whiptail界面的交互式安全审计工具。

#### 运行安全检查
```bash
# 交互模式（使用whiptail菜单）
./scripts/security-check.sh

# CLI模式（非交互式，用于CI/CD）
./scripts/security-check.sh --cli
```

#### 执行的安全检查

| 检查 | 描述 | 严重性 |
|------|------|--------|
| 硬编码密钥 | 扫描API密钥、密码、令牌 | 严重 |
| 环境文件 | 验证.env文件已被gitignore | 高 |
| 依赖项 | npm audit检查漏洞 | 高 |
| CORS配置 | 检查过于宽松的CORS | 中 |
| 输入验证 | SQL注入、eval()使用 | 高 |
| 错误处理 | 堆栈跟踪暴露 | 中 |
| HTTPS强制 | 检测非HTTPS URL | 中 |
| 安全头 | X-Content-Type-Options等 | 中 |
| 速率限制 | DoS保护检查 | 中 |
| 日志实践 | 日志中的敏感数据 | 高 |

### 漏洞报告

发现安全问题？请发送邮件至security@example.com，而不是创建公开issue。

---

## 🚢 部署

### Cloudflare Workers部署

1. **登录Cloudflare**
   ```bash
   npx wrangler login
   ```

2. **创建D1数据库（生产环境）**
   ```bash
   npx wrangler d1 create nos-db
   ```

3. **设置密钥**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

4. **部署**
   ```bash
   npm run deploy
   ```

5. **应用迁移（生产环境）**
   ```bash
   npx wrangler d1 migrations apply nos-db --remote
   ```

---

## 🤝 贡献

1. Fork仓库
2. 创建功能分支（`git checkout -b feature/amazing-feature`）
3. 提交更改（`git commit -m 'Add amazing feature'`）
4. 推送到分支（`git push origin feature/amazing-feature`）
5. 打开Pull Request

### 代码风格

- 启用TypeScript严格模式
- 使用ESLint + Prettier格式化
- 公共API使用JSDoc注释
- 有意义的提交消息

---

## 📄 许可证

本项目采用MIT许可证 - 详情请参阅[LICENSE](LICENSE)文件。

---

## 🌐 翻译

- [English](README.md)
- [አማርኛ (Amharic)](README.am-AM.md)
- [日本語 (Japanese)](README.ja-JP.md)
- [Русский (Russian)](README.ru-RU.md)

---

<div align="center">
  <p>为世界各地的学生用❤️构建</p>
  <p>
    <a href="https://github.com/ElrohiFilmon/NOS/issues">报告Bug</a>
    ·
    <a href="https://github.com/ElrohiFilmon/NOS/issues">请求功能</a>
  </p>
</div>
