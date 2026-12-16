# 未尽事项（TODO）

> 本文档记录项目开源 / 上线前仍需处理的事项。完成一项请打勾并注明完成日期。

## 🔐 安全与配置（高优先级）

- [x] **配置文件脱敏**（2026-12-16）：真实 `config.php` 已从仓库移除并加入 `.gitignore`，新增 `API/config.example.php` 占位符示例；本地真实 `config.php` 保留供运行。
  - [x] 改造为 `config.example.php` 示例配置，真实 `config.php` 加入 `.gitignore`
  - [x] 历史敏感提交已通过 orphan 重建历史彻底清除（Gitee 仓库仅 1 个干净提交）
  - [ ] ⚠️ **轮换数据库密码**：历史密码曾入库，公开前应更换数据库密码（本地仍为测试口令）
  - [x] 示例配置 `$DEBUG = false`、`Allow_Origin` 改为占位域名
- [x] 检查代码中是否残留内网 IP、真实手机号、测试账号等敏感数据（2026-12-16）：两个全库备份 SQL 已清空全部 INSERT 数据，仅保留表结构。

## 📚 文档

- [ ] 访客端 H5 构建与移动端真机回归测试（uni-app x / HBuilderX）

- [ ] `docs/API.md` 目前为路由自动提取清单，需补充各接口的**请求/响应参数说明**
- [ ] 补充默认管理员账号的初始化说明（或提供安装/初始化脚本）
- [ ] 补充英文版 README（README.en.md）

## 🧪 质量保障

- [ ] 后端接入自动化测试（目前 CI 仅做 `php -l` 语法检查）
- [ ] 引入 PHP 编码规范工具（如 PHP-CS-Fixer / PHPStan）
- [ ] Web 端补充组件测试与 E2E 测试
- [ ] 构建产物 chunk > 500kB，考虑路由级代码分割（动态 `import()`）

## 🚀 发布

- [ ] 创建 GitHub 远程仓库并推送（需本地代理 `http://127.0.0.1:7890`）
- [ ] 配置仓库 Description / Topics（如 `visitor-management`、`access-control`、`php`、`react`）
- [ ] 发布 v1.0.0 Release 与标签
- [ ] 决定旧版（legacy）系统是否归档到独立仓库或分支

## ⚙️ 功能补全

- [x] **控制台首页统计（/#/main）**：8 张统计卡（访客总数/今日预约/待进入/待离开/总员工数/待审核预约/超时未进/超时未出）+ 访客签到/签离快捷卡；接口 `/admin/dashboard_stats`（口径同旧版 client_dashboard_stats）。物品派发等未迁移功能未实现。✅ 真实浏览器验证通过（2026-12-08）
- [x] **系统设置页（/#/main/settings）**：基础设置（企业名称/LOGO/H5背景图/资源域名/上传方式/证件类型/来访事由开关）+ 核验设置（扫码/身份证/人脸开关 + 核验方式 any/all）+ 社区链接；接口 `/admin/system_config_get|save`（白名单键）+ `/admin/upload_image`（存 upload/temp/）。✅ 验证通过：保存后 _config 实时更新
- [x] **事件中心菜单**：侧边栏新增「事件」主分类；事件列表（events 表直读 + mode/direction/submit 筛选 + 详情弹窗含 _data/_reply）；投递设置（event_push 表 CRUD：投递URL + 事件类型多选 + 启用开关）。✅ 验证通过：增删改全链路实测
- [x] **API 密钥管理（/#/main/api-keys）**：api_auth 表 CRUD（名称/32位hex密钥一键生成/绑定设备SN/IP白名单/有效期/状态）；接口 `/admin/api_list|add|edit|del`。✅ 验证通过
- [x] **侧边栏「关于」弹窗**：版本号/构建时间（vite define 注入）/PHP/MySQL 版本/服务器时间；接口 `/admin/sys_info`。✅ 验证通过
- [x] **侧边栏「社区」弹窗**：国内/国外开源地址 + 官方社群；链接存 _config（community_gitee/github/official），系统设置页可编辑。✅ 验证通过：config 修改实时生效
- [ ] **事件派发链路（消费者侧）**：生产者已就绪（events 表 1523 条，submit=1 待投递 965 条），投递配置 CRUD 已完成；**外部投递服务仍待实现**（用户明确：不在 PHP 中实现）：
  - [ ] 明确投递协议：目标服务、协议格式（HTTP 轮询 / 长连接）
  - [ ] 消费者：拉取 submit=1 且命中 event_push 配置的事件 → POST push_url → 回复写 _reply，submit 流转 2=已投递 / 3=投递失败
  - [ ] 兜底：定时回收失败事件，完成 4=已回收 → 5=归档
  - 状态机：0=不投递 → 1=等待投递 → 2=已投递 / 3=投递失败 → 4=已回收 → 5=归档结束
  - 实现备注：API 层 `API/func/_console.php`（提交 97464ff），前端 `Web/src/pages/{dashboard-home,settings,event-list,event-push,api-keys}.tsx` + `components/about-dialogs.tsx`（提交 e73ae7a）；event_push 表已建
