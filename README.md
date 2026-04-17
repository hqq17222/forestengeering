# ForestEngeering

北京林业大学《森林工程专论》课程交互教学网站（本仓库为可运行的本机预览版本）。

## 项目简介

本项目面向林业工程研究生，目标是建设一个“课程内容 + 互动学习 + 权限管理”的教学平台，支持：

- 课程内容发布与浏览（文本/Markdown）
- 分角色登录与权限控制（管理员/辅导员/注册用户/游客）
- 课程留言互动
- 课程编辑页 Markdown 工具栏
- 上传并导入已有 `.md` 文件进行编辑

当前版本定位为 **教学原型与本机联调版**，后续可继续扩展 3D 场景实训模块。

---

## 技术栈

### Frontend
- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS

目录：`frontend/`

### Backend
- FastAPI
- SQLite（本机开发数据库）

目录：`backend/`

---

## 权限模型（RBAC）

- `admin`：可编辑课程内容、可留言
- `instructor`：可编辑课程内容、可留言
- `member`：可浏览、可留言
- `guest`：仅浏览

后端接口会做最终权限校验（前端仅做交互层提示/禁用）。

---

## 主要功能（当前已实现）

1. 登录 / 注册 / 会话状态
2. 课程内容浏览页
3. 课程留言
4. 课程内容编辑页（Dashboard）
   - Markdown 格式化工具栏：加粗、斜体、标题、列表、引用、代码、链接
   - 导入本地 `.md` 文件并填充正文
   - 标题为空时可从 Markdown 一级标题自动提取

---

## API 概览（FastAPI）

- `GET /health`：健康检查
- `POST /auth/register`：注册（默认 `member`）
- `POST /auth/login`：登录
- `GET /auth/me`：当前用户
- `GET /content`：获取公开内容
- `POST /content`：创建内容（仅 `admin/instructor`）
- `GET /comments?content_item_id=...`：读取留言
- `POST /comments`：创建留言（`member` 及以上）

> 内容创建接口契约：`{ module_key, title, body_text }`

---

## 本机运行

### 1) 启动后端

```bash
cd /Users/mac/forestengeering/backend
python3 -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2) 启动前端

```bash
cd /Users/mac/forestengeering/frontend
npm install
npm run dev
```

### 3) 访问地址

- 前端：`http://localhost:3000`
- 后端健康检查：`http://127.0.0.1:8000/health`

---

## 测试账号（种子数据）

- `admin@local / admin123`
- `instructor@local / instructor123`
- `member@local / member123`

---

## 仓库结构（关键部分）

```text
forestengeering/
├─ backend/
│  ├─ app/main.py
│  └─ requirements.txt
├─ frontend/
│  ├─ src/app/
│  │  ├─ page.tsx
│  │  ├─ login/page.tsx
│  │  ├─ register/page.tsx
│  │  ├─ modules/page.tsx
│  │  └─ dashboard/page.tsx
│  └─ src/lib/
│     ├─ api.ts
│     └─ auth.ts
└─ frontend_backup/
   └─ index.html.bak
```

---

## 常见问题

### Q1: 浏览器能打开 GitHub，但 `git push` 失败（443 超时）
终端和浏览器可能使用不同网络出口。建议：
- 使用 SSH 远程：`git@github.com:hqq17222/forestengeering.git`
- 或配置终端代理后再推送

### Q2: `http://localhost:3000` 访问不到
通常是前端/后端进程未启动或被占用：
- 重新启动前后端服务
- 检查端口占用：`lsof -nP -iTCP:3000 -sTCP:LISTEN`

---

## 下一步建议

1. 将 backend 从单文件拆分为分层结构（routers/services/models）
2. 数据库切换至 PostgreSQL + Alembic 迁移
3. 增加内容管理后台（审核/版本/分类）
4. 扩展课程模块富文本与资源管理（图片/链接卡片）
5. 开发 3D 互动实训场景（人工林计测/天然林作业/道路选线）
