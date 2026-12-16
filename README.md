<div align="center">

# 预约通 — BookPass

**智能访客预约通行管理系统**
*Smart Visitor Appointment & Access Management System*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![PHP](https://img.shields.io/badge/PHP-%E2%89%A58.0-777bb4.svg)
![MySQL](https://img.shields.io/badge/MySQL-5.7%2B-4479a1.svg)

</div>

## 📖 简介

预约通（BookPass）是一套面向园区 / 企业 / 社区的智能访客预约通行管理系统，覆盖 **访客预约 → 审批 → 通行码发放 → 现场核销 → 车辆放行** 的完整业务闭环，并内置审批流引擎、区域通行预设与审计能力。

## ✨ 功能特性

- 🧾 **访客预约**：访客自助登记、预约单生成与状态流转
- ✅ **审批流**：可配置的多级审批流程（approval_flows），支持附件
- 🔑 **通行凭证**：访客通行码 / 员工通行管理
- 🚗 **车辆通行**：车辆登记、通行日志、放行单（vehicle_release_orders）
- 🗺️ **区域管理**：区域与区域通行预设（region presets）
- 🛡️ **权限体系**：角色 / 用户 / 组织架构、管理端与客户端双端鉴权
- 📷 **设备对接**：门禁设备（face / device）接口
- 🔍 **审计**：接口审计页面（`new/audit.html`）

## 🏗️ 目录结构

```
BookPass/
├── API/            # 后端 API（新版系统：审批流 / 车辆放行 / 区域预设等）
│   ├── func/       # 业务逻辑模块（client_* / approval / vehicle / pass ...）
│   ├── table/      # 数据表模型
│   ├── class/      # 通用类（Captcha / FileUpload / SqlFilter）
│   ├── data/       # SQL 建表脚本
│   ├── index.php   # 单入口（路由注册）
│   ├── config.php  # 配置（数据库 / 缓存 / 日志）
│   └── fatso.php   # 微型框架内核
├── Web/            # 后端管理控制台（React 19 + TS + Vite + shadcn/ui，pnpm）
├── WebH5/          # 访客端 H5（React 19 + TS + Vite + Tailwind v4 + shadcn/ui，pnpm）
├── docs/           # 项目文档
└── .github/        # CI 与 issue 模板
```

> 注：旧版系统（legacy）不包含在本仓库中。

### API 技术栈

- PHP 8（FrankenPHP / 常驻模式单入口框架 `fatso.php`）
- MySQL（默认库名 `bookpass`）
- 缓存：file（可选 redis）
- 无第三方依赖，直接部署即可运行

### 路由与鉴权约定

| 注册方式 | 说明 |
|---|---|
| `route($uri, $fn)` | 公开接口 |
| `admin_route($uri, $fn)` | 管理端接口（token 校验） |
| `client_route($uri, $fn)` | 客户端接口（用户校验） |

## 🚀 快速开始

### 环境要求

- PHP ≥ 8.0（FrankenPHP 常驻模式或 php-fpm + web 服务器均可）
- MySQL ≥ 5.7

### 部署步骤

```bash
# 1. 导入数据库（以新版为例）
mysql -uroot -p -e "CREATE DATABASE bookpass DEFAULT CHARSET utf8mb4"
mysql -uroot -p bookpass < API/data/bookpass.sql
mysql -uroot -p bookpass < API/data/*.sql   # 依次导入其余表结构

# 2. 配置数据库连接
# 编辑 API/config.php 中 $mysql['DB'] 段

# 3. 启动（FrankenPHP 示例）
frankenphp php-server -r API
```

> 目录 `cache/`、`logs/`、`upload/` 为运行时目录，需保证 PHP 进程有写权限。

## 🖥️ 管理控制台（Web）

新版管理后台独立于 `Web/` 目录，与 `API/` 解耦部署：

```bash
cd Web
pnpm install        # 安装依赖（需 pnpm ≥ 9）
pnpm dev            # 开发模式，API 请求经 vite proxy 转发
pnpm build          # 产出 dist/，可交由 Nginx / FrankenPHP 托管
```

## 📱 访客端 H5（WebH5）

访客端是基于 React + Vite 的纯 Web 应用，位于 `WebH5/`，自适应移动端与 PC；开发用 `bash scripts/dev.sh` 或 `scripts\dev.cmd`（日志保存在 `logs/`），生产用 `pnpm build` 输出静态文件，可部署到公众号 H5 或任意静态托管。
API 请求经 `/proxy` 转发到 PHP 后端，配置见 `WebH5/vite.config.ts`。

## 📚 文档

- [部署指南](docs/DEPLOY.md)
- [数据库说明](docs/DATABASE.md)
- [API 接口说明](docs/API.md)
- [贡献指南](CONTRIBUTING.md)
- [未尽事项](docs/TODO.md)
- [更新日志](CHANGELOG.md)

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源。
