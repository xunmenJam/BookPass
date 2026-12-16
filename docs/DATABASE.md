# 数据库说明

数据库名：`bookpass`（建库：`CREATE DATABASE bookpass DEFAULT CHARSET utf8mb4`）

建表脚本位于 `API/data/`：

| 脚本 | 说明 |
|---|---|
| `_data_pool.sql` | 数据字典 / 初始化数据 |
| `api_auth.sql` | 接口鉴权 token 表 |
| `approval_flows.sql` | 审批流定义 |
| `approval_flows_view.sql` | 审批流视图 |
| `attachments.sql` | 附件 |
| `employees.sql` | 员工 |
| `events.sql` | 事件 |
| `bookpass.sql` | 主库结构（管理员/用户/组织/设备/车辆/访客等核心表） |
| `roles.sql` | 角色 |
| `system_submit.sql` | 系统提交记录 |
| `user_profiles.sql` | 用户扩展资料 |
| `vehicle_access_logs.sql` | 车辆通行日志 |
| `vehicle_release_orders.sql` | 车辆放行单 |
| `visitor_records_vehicles.sql` | 访客车辆 |
| `visitor_region_presets.sql` | 区域通行预设 |
| `visitor_users.sql` | 访客用户 |
| `server.sql` | 服务器配置 |

> 表结构详情请查看对应 SQL 文件；表模型见 `API/table/`。
