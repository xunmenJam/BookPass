# 贡献指南

感谢关注预约通（BookPass）！

## 提交流程

1. Fork 仓库并创建特性分支：`git checkout -b feat/your-feature`
2. 提交前请确保：
   - 后端：`php -l` 通过（PHP ≥ 8.0）
   - 前端：`pnpm build` 与 `pnpm lint` 通过
3. 提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)：
   `feat:` 新功能 / `fix:` 修复 / `docs:` 文档 / `refactor:` 重构 / `chore:` 杂项

## 代码规范

- 后端：单入口路由注册（`route / admin_route / client_route`），业务放 `API/func/`
- 前端：组件放 `Web/src/components/`，页面放 `Web/src/pages/`
- 不要提交 `cache/`、`logs/`、`upload/`、`node_modules/`、`dist/` 内容

## Issue

提交 Bug 请附：复现步骤、期望结果、实际结果、环境信息（PHP / MySQL / 浏览器）。
