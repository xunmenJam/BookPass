# 预约通管理后台 · BookPass Admin

预约通（BookPass）新版后端管理控制台，基于 **React 19 + TypeScript + Vite + Tailwind CSS (shadcn/ui)** 构建。

## 快速开始

```bash
# 安装依赖
pnpm install

# 本地开发（HMR）
pnpm dev

# 类型检查 + 生产构建
pnpm build

# 本地预览构建产物
pnpm preview

# 代码检查
pnpm lint
```

## 目录说明

```
Web/
├── src/
│   ├── components/   # 通用组件（含 shadcn/ui）
│   ├── pages/        # 页面
│   ├── App.tsx       # 应用入口 / 路由
│   └── main.tsx
├── public/           # 静态资源
├── vite.config.ts    # Vite 配置（含 API 代理）
└── index.html
```

## 与后端 API 对接

开发模式下通过 `vite.config.ts` 中的 `server.proxy` 将请求代理到本地 PHP API（见 `../API`）。
部署时可将 `pnpm build` 产物（`dist/`）交由 Nginx / FrankenPHP 托管。
