# WebH5 · 预约通访客端（纯 Web）

Vite + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui，面向移动端与 PC 自适应，可部署为公众号 H5。

## 启动

```bash
pnpm install
bash scripts/dev.sh      # macOS / Git Bash，日志写入 logs/dev-YYYYMMDD.log
scripts\dev.cmd          # Windows CMD，日志写入 logs/dev-YYYYMMDD.log
```

默认端口 5200，`/proxy` 代理到 PHP API `http://127.0.0.39:80`。

## 目录

- `src/pages/demo.tsx`：组件与配色演示页
- `src/components/ui/`：shadcn/ui 基础组件（零注释）
- `src/index.css`：Tailwind v4 主题 token（OKLCH），明暗两套
- `scripts/`：带本地日志的开发启动脚本

## 说明

所有设计决策与配色对比度记录在项目根目录 `.mia.md`。
