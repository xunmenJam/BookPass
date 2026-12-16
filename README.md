<div align="center">

# 预约通 — BookPass

**智能访客预约通行管理系统**
*Smart Visitor Appointment & Access Management System*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![PHP](https://img.shields.io/badge/PHP-%E2%89%A58.0-777bb4.svg)
![MySQL](https://img.shields.io/badge/MySQL-5.7%2B-4479a1.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![Vite](https://img.shields.io/badge/Vite-8-646cff.svg)

</div>

## 📖 简介

预约通（BookPass）是一套面向园区 / 企业 / 社区的**智能访客预约通行管理系统**，覆盖从「访客自助预约 → 多级审批 → 通行码发放 → 现场核销 → 通行记录」的完整业务闭环，并内置审批流引擎、区域通行预设、车辆放行、事件推送与审计能力。

系统由 **1 个 PHP 后端 + 3 个前端应用**组成，三个前端共享同一套视觉规范，各自独立运行与部署：

| 端 | 目录 | 面向对象 | 说明 |
|---|---|---|---|
| 后端 API | `API/` | — | PHP 8 单入口 API，承载全部业务逻辑与数据 |
| 管理控制台 | `Web/` | 管理员 / 员工 | 审批、人员、通行、设备、系统等后台管理 |
| 访客端 H5 | `WebH5/` | 访客 | 纯 Web 自助预约、审批查询、通行码、个人中心 |
| 门岗核销端 | `WebGate/` | 门岗 / 安保 | 纯 Web 核销终端，凭设备 SN 授权，扫码 / 人脸 / 身份证核验 |

> 早期基于 uni-app x（UVue + UTS）的移动端 `WebMobile` 已删除，由纯 Web 的 `WebH5` 与 `WebGate` 替代；源码备份不在本仓库中。

## ✨ 功能特性

### 访客端（WebH5）

- 🧾 **访客预约**：选择来访区域 → 动态表单登记 → 填写被访人 / 随行人员 / 车辆 → 提交预约
- ✅ **审批查询**：我的审批列表（分页）、审批详情，实时查看审批状态
- 🎫 **通行码**：我的通行凭证列表，二维码通行码展示（含有效期与状态）
- 👤 **个人中心**：登录态管理、个人资料编辑、退出登录；未登录自动跳转登录页
- 🔐 **多种登录**：账号密码、短信验证码（60 秒倒计时）、微信 OpenID、环境探测
- 📱 **响应式**：自适应移动端与 PC，统一的视觉 token、暗色模式与无障碍支持

### 管理控制台（Web）

- 🏠 **工作台**：数据总览与统计
- 👥 **人事管理**：人员信息、组织架构、三方数据同步
- 📋 **通行审批**：审批单管理、审批记录、访客信息、来访区域、可视化审批流程配置
- 🎫 **通行记录**：人员放行单、车辆放行单、人员通行记录、车辆通行记录
- 🔔 **事件管理**：事件列表、事件投递设置
- ⚙️ **系统管理**：系统设置（企业信息 / 核验方式 / 重复进出策略等）、设备管理（含按设备配置核验开关）、管理员管理、API 密钥、系统日志

### 门岗核销端（WebGate）

- 🔑 **设备授权**：免账号登录，凭设备 SN 授权（管理后台登记 SN 后生效）
- 🏠 **工作台**：今日预约 / 待核验 / 待签离 / 超时统计，待签到与待签离列表，可直接核销
- 📷 **身份核验**（受设备功能开关控制）：
  - **扫码核验**：摄像头扫描放行单二维码，或手动输入单号
  - **人脸核验**：摄像头采集人脸影像后绑定放行单核验
  - **身份证核验**：摄像头拍摄 / 上传 / 手动录入身份证信息后绑定放行单核验
- 📜 **通行记录**：按姓名 / 手机号 / 状态查询，查看预约详情与自定义字段，支持补录核销
- ⚙️ **设置**：只读展示设备信息与通行区域、功能开关（**核验端不可修改**，由后台设备配置下发）、清除设备授权
- 🎨 **Demo**：与 WebH5 完全一致的组件 / 配色展示页

### 后端能力（API）

- 🧩 **审批流引擎**：可配置多级审批流程（`approval_flows`）、审批日志、抄送设置、流程测试
- 🚗 **车辆通行**：车辆放行单、通行日志、放行单查询与状态切换
- 🗺️ **区域管理**：来访区域与区域通行预设
- 🛡️ **权限体系**：角色 / 管理员 / 组织架构，管理端与客户端双端 token 鉴权
- 📎 **附件与验证码**：附件上传管理、图形验证码
- 🔍 **审计**：接口审计（`open/audit_view`、`open/audit_do`）、系统日志、访问日志
- 🔄 **重复进出策略**：可配置是否允许预约时段内重复进出，联动核销与放行单状态

## 🏗️ 目录结构

```
BookPass/
├── API/                  # 后端 API（PHP 8 单入口）
│   ├── func/             # 业务逻辑模块（admin / approval / vehicle / pass / client_* / verify ...）
│   ├── table/            # 数据表模型与配置
│   ├── class/            # 通用类（Captcha / FileUpload / SqlFilter 等）
│   ├── data/             # SQL 建表脚本（仅结构，无业务数据）
│   ├── route/            # 路由辅助
│   ├── index.php         # 单入口（加载 / 路由 / 错误处理 / 响应）
│   ├── fatso.php         # 微型框架内核
│   ├── config.example.php# 配置示例（脱敏，复制为 config.php 使用）
│   ├── cache/ logs/ upload/  # 运行时目录（不入库）
│   └── captcha.ttf       # 验证码字体
├── Web/                  # 管理控制台（React 19 + TS + Vite + shadcn/ui）
├── WebH5/                # 访客端 H5（React 19 + TS + Vite + Tailwind v4 + shadcn/ui）
├── WebGate/              # 门岗核销端（React 19 + TS + Vite + Tailwind v4 + shadcn/ui）
├── docs/                 # 项目文档（DEPLOY / API / DATABASE / TODO）
├── skills/ui-skills-local/# 本地 UI 视觉规范（唯一来源）
├── .github/workflows/ci.yml  # CI：PHP 语法检查 + Web / WebGate lint & build
├── README.md / CHANGELOG.md / LICENSE
```

### 技术栈

| 层 | 技术 |
|---|---|
| 后端 | PHP 8（FrankenPHP 常驻模式 / php-fpm）、MySQL（默认库 `bookpass`）、file / redis 缓存，无第三方框架依赖 |
| 前端 | React 19 + TypeScript + Vite + Tailwind v4 + shadcn/ui（radix-nova 风格） |
| 包管理 | pnpm ≥ 9 |
| CI | GitHub Actions：PHP `php -l` 全量语法检查 + Web / WebGate `pnpm lint` & `build` |

### 路由与鉴权约定

| 注册方式 | 说明 |
|---|---|
| `route($uri, $fn)` | 公开接口 |
| `admin_route($uri, $fn)` | 管理端接口（管理员 token 校验） |
| `client_route($uri, $fn)` | 客户端接口（访客 token 校验） |

> 完整接口清单见 [`docs/API.md`](docs/API.md)（由路由注册代码自动提取）。

## 🚀 快速开始

### 环境要求

- PHP ≥ 8.0（推荐 FrankenPHP 常驻模式；php-fpm + Nginx 亦可）
- MySQL ≥ 5.7（utf8mb4）
- Node.js ≥ 20 + pnpm ≥ 9（构建前端时需要）

### 1. 导入数据库

```bash
mysql -uroot -p -e "CREATE DATABASE bookpass DEFAULT CHARSET utf8mb4"
# 依次导入全部表结构（bookpass.sql 亦在其中，勿重复导入）
for f in API/data/*.sql; do mysql -uroot -p bookpass < "$f"; done
```

> `API/data/` 下的 SQL **仅含表结构**（开源前已清空全部业务测试数据），初始化数据需自行录入。
> 表结构说明见 [`docs/DATABASE.md`](docs/DATABASE.md)。

### 2. 配置后端

```bash
cd API
cp config.example.php config.php
# 编辑 config.php：
#   $mysql['DB']    数据库连接信息（host / port / user / pass / name）
#   $cache_type     file 或 redis
#   Allow_Origin    跨域白名单（单值；建议三端与 API 同域部署，或按需调整）
#   DEVICE_SN       设备 SN 常量
#   $DEBUG          生产环境务必设为 false
```

> `config.php` 含敏感信息，已加入 `.gitignore`，不会入库；请基于 `config.example.php` 在本地填写真实值。
> 运行时目录 `cache/`、`logs/`、`upload/` 需保证 PHP 进程有写权限。

### 3. 启动后端

```bash
# FrankenPHP 示例
frankenphp php-server -r API

# 或 php-fpm + Nginx：root 指向 API/，所有请求回退到 index.php
```

详细部署（含 Nginx 配置示例）见 [`docs/DEPLOY.md`](docs/DEPLOY.md)。

### 4. 启动前端

三个前端均为纯静态应用，开发模式下通过 Vite 代理把 `/proxy` 请求转发到 PHP 后端：

```bash
# 管理控制台（默认 http://127.0.0.1:5199）
cd Web && pnpm install && pnpm dev

# 访客端 H5（默认 http://127.0.0.1:5200）
cd WebH5 && pnpm install && pnpm dev

# 门岗核销端（默认 http://127.0.0.1:5201）
cd WebGate && pnpm install && pnpm dev
```

生产构建：

```bash
cd Web && pnpm build     # 产物 Web/dist/
cd WebH5 && pnpm build   # 产物 WebH5/dist/
cd WebGate && pnpm build # 产物 WebGate/dist/
```

> 生产环境需将各端 `vite.config.ts` 中 `/proxy` 的目标改为实际 API 地址，或由 Nginx 做同域转发。

## 🔗 端到端业务流程

```
访客在 WebH5 自助预约
        ↓
管理端 Web 审批（可配置多级流程）
        ↓
审批通过 → 生成通行码 / 放行单
        ↓
门岗 WebGate 现场核销（扫码 / 人脸 / 身份证）
        ↓
写入通行记录（进场 / 离场），可按策略限制重复进出
```

访客、管理员、门岗三个角色分别使用 `WebH5`、`Web`、`WebGate`，共享同一个 `API` 后端与数据库。

## 📚 文档

- [部署指南](docs/DEPLOY.md)
- [API 接口说明](docs/API.md)
- [数据库说明](docs/DATABASE.md)
- [未尽事项](docs/TODO.md)
- [更新日志](CHANGELOG.md)
- 视觉规范：`skills/ui-skills-local/SKILL.md`（WebH5 / WebGate 视觉唯一来源）

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源。
