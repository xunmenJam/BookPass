# API 接口清单

> 自动提取自路由注册代码（`route / admin_route / client_route`）。

## 公开接口

| 方法约定 | 路由 | 处理函数 | 位置 |
|---|---|---|---|
| 公开 | `/admin_login` | `admin_login` | `func\_admin.php:3` |
| 公开 | `/admin/auto_login` | `admin_auto_login` | `func\_admin.php:4` |
| 公开 | `/client/env_check` | `client_env_check` | `func\_client_auth.php:20` |
| 公开 | `/client/sms_send` | `client_sms_send` | `func\_client_auth.php:21` |
| 公开 | `/client/register` | `client_register` | `func\_client_auth.php:22` |
| 公开 | `/client/login` | `client_login` | `func\_client_auth.php:23` |
| 公开 | `/client/openid_login` | `client_openid_login` | `func\_client_auth.php:24` |
| 公开 | `/client/logout` | `client_logout` | `func\_client_auth.php:25` |
| 公开 | `/client/test` | `client_test` | `func\_client_home.php:7` |
| 公开 | `/client/dashboard_stats` | `client_dashboard_stats` | `func\_client_home.php:8` |
| 公开 | `/client/home_data` | `client_home_data` | `func\_client_home.php:9` |
| 公开 | `/client/region_list` | `client_region_list` | `func\_client_region.php:7` |
| 公开 | `/client/region_detail` | `client_region_detail` | `func\_client_region.php:8` |
| 公开 | `/system/config` | `device_system_config` | `func\_device.php:17` |
| 公开 | `/open/audit_view` | `open_audit_view` | `func\_open_audit.php:22` |
| 公开 | `/open/audit_do` | `open_audit_do` | `func\_open_audit.php:23` |
| 公开 | `/api/device_check` | `verify_device_check` | `func\_verify.php:17` |
| 公开 | `/api/qrcode_verify` | `verify_qrcode` | `func\_verify.php:18` |
| 公开 | `/api/visitor_checkin` | `verify_checkin` | `func\_verify.php:19` |
| 公开 | `/api/visitor_checkout` | `verify_checkout` | `func\_verify.php:20` |
| 公开 | `/api/employee_check_list` | `verify_check_list` | `func\_verify.php:21` |
| 公开 | `/api/visitor_list` | `verify_visitor_list` | `func\_verify.php:22` |
| 公开 | `/system/areas` | `verify_areas` | `func\_verify.php:23` |
| 公开 | `/api/employee_search` | `verify_employee_search` | `func\_verify.php:24` |
| 公开 | `/api/visitor_register` | `verify_register` | `func\_verify.php:25` |
| 公开 | `/captcha` | `new_captcha` | `func\captcha.php:3` |

## 管理端接口

| 方法约定 | 路由 | 处理函数 | 位置 |
|---|---|---|---|
| 管理端 | `/admin/change_password` | `admin_change_password` | `func\_admin.php:5` |
| 管理端 | `/admin_logout` | `admin_logout` | `func\_admin.php:6` |
| 管理端 | `/admin_detail` | `admin_detail` | `func\_admin.php:7` |
| 管理端 | `/admin/manage_list` | `manage_list` | `func\_admin.php:8` |
| 管理端 | `/admin/manage_add` | `manage_add` | `func\_admin.php:9` |
| 管理端 | `/admin/manage_edit` | `manage_edit` | `func\_admin.php:10` |
| 管理端 | `/admin/manage_del` | `manage_del` | `func\_admin.php:11` |
| 管理端 | `/admin/approval_list` | `approval_list` | `func\_approval.php:9` |
| 管理端 | `/admin/approval_add` | `approval_add` | `func\_approval.php:10` |
| 管理端 | `/admin/approval_audit` | `approval_audit` | `func\_approval.php:11` |
| 管理端 | `/admin/approval_detail` | `approval_detail` | `func\_approval.php:12` |
| 管理端 | `/admin/approval_log_list` | `approval_log_list` | `func\_approval.php:13` |
| 管理端 | `/admin/approval_cc_set` | `approval_cc_set` | `func\_approval.php:14` |
| 管理端 | `/admin/visitor_record_list` | `approval_list` | `func\_approval.php:15` |
| 管理端 | `/admin/device_list` | `device_list` | `func\_device.php:7` |
| 管理端 | `/admin/device_add` | `device_add` | `func\_device.php:8` |
| 管理端 | `/admin/device_edit` | `device_edit` | `func\_device.php:9` |
| 管理端 | `/admin/device_del` | `device_del` | `func\_device.php:10` |
| 管理端 | `/admin/device_config_get` | `device_config_get` | `func\_device.php:11` |
| 管理端 | `/admin/device_config_save` | `device_config_save` | `func\_device.php:12` |
| 管理端 | `/admin/employee_list` | `employee_list` | `func\_employee.php:7` |
| 管理端 | `/admin/employee_add` | `employee_add` | `func\_employee.php:8` |
| 管理端 | `/admin/employee_edit` | `employee_edit` | `func\_employee.php:9` |
| 管理端 | `/admin/employee_del` | `employee_del` | `func\_employee.php:10` |
| 管理端 | `/admin/employee_detail` | `employee_detail` | `func\_employee.php:11` |
| 管理端 | `/admin/event_list` | `event_list` | `func\_events.php:123` |
| 管理端 | `/admin/event_detail` | `event_detail` | `func\_events.php:124` |
| 管理端 | `/admin/flow_detail` | `flow_detail` | `func\_flow.php:13` |
| 管理端 | `/admin/flow_save` | `flow_save` | `func\_flow.php:14` |
| 管理端 | `/admin/flow_test` | `flow_test` | `func\_flow.php:15` |
| 管理端 | `/admin/audit_link` | `audit_link_gen` | `func\_open_audit.php:24` |
| 管理端 | `/admin/org_list` | `org_list` | `func\_org.php:6` |
| 管理端 | `/admin/org_add` | `org_add` | `func\_org.php:7` |
| 管理端 | `/admin/org_edit` | `org_edit` | `func\_org.php:8` |
| 管理端 | `/admin/org_del` | `org_del` | `func\_org.php:9` |
| 管理端 | `/admin/org_detail` | `org_detail` | `func\_org.php:10` |
| 管理端 | `/admin/pass_list` | `pass_list` | `func\_pass.php:11` |
| 管理端 | `/admin/pass_add` | `pass_add` | `func\_pass.php:12` |
| 管理端 | `/admin/pass_edit` | `pass_edit` | `func\_pass.php:13` |
| 管理端 | `/admin/pass_toggle` | `pass_toggle` | `func\_pass.php:14` |
| 管理端 | `/admin/pass_del` | `pass_del` | `func\_pass.php:15` |
| 管理端 | `/admin/pass_detail` | `pass_detail` | `func\_pass.php:16` |
| 管理端 | `/admin/pass_query` | `pass_query` | `func\_pass.php:17` |
| 管理端 | `/admin/access_log_list` | `access_log_list` | `func\_pass.php:18` |
| 管理端 | `/admin/access_log_add` | `access_log_add` | `func\_pass.php:19` |
| 管理端 | `/admin/region_list` | `region_list` | `func\_region.php:8` |
| 管理端 | `/admin/region_add` | `region_add` | `func\_region.php:9` |
| 管理端 | `/admin/region_edit` | `region_edit` | `func\_region.php:10` |
| 管理端 | `/admin/region_del` | `region_del` | `func\_region.php:11` |
| 管理端 | `/admin/region_detail` | `region_detail` | `func\_region.php:12` |
| 管理端 | `/admin/vehicle_pass_list` | `vehicle_pass_list` | `func\_vehicle.php:10` |
| 管理端 | `/admin/vehicle_pass_add` | `vehicle_pass_add` | `func\_vehicle.php:11` |
| 管理端 | `/admin/vehicle_pass_edit` | `vehicle_pass_edit` | `func\_vehicle.php:12` |
| 管理端 | `/admin/vehicle_pass_toggle` | `vehicle_pass_toggle` | `func\_vehicle.php:13` |
| 管理端 | `/admin/vehicle_pass_del` | `vehicle_pass_del` | `func\_vehicle.php:14` |
| 管理端 | `/admin/vehicle_pass_detail` | `vehicle_pass_detail` | `func\_vehicle.php:15` |
| 管理端 | `/admin/vehicle_pass_query` | `vehicle_pass_query` | `func\_vehicle.php:16` |
| 管理端 | `/admin/vehicle_access_log_list` | `vehicle_access_log_list` | `func\_vehicle.php:17` |
| 管理端 | `/admin/vehicle_access_log_add` | `vehicle_access_log_add` | `func\_vehicle.php:18` |
| 管理端 | `/admin/visitor_companions` | `visitor_companions` | `func\_visit.php:9` |

## 客户端接口

| 方法约定 | 路由 | 处理函数 | 位置 |
|---|---|---|---|
| 客户端 | `/client/user_info` | `client_user_info` | `func\_client_auth.php:26` |
| 客户端 | `/client/reserve_submit` | `client_reserve_submit` | `func\_client_reserve.php:11` |
| 客户端 | `/client/host_options` | `client_host_options` | `func\_client_reserve.php:12` |
| 客户端 | `/client/visitor_record_detail` | `client_visitor_record_detail` | `func\_client_visit.php:7` |
| 客户端 | `/client/visitor_list` | `client_visitor_list` | `func\_client_visit.php:8` |
| 客户端 | `/client/my_approvals` | `client_my_approvals` | `func\_client_visit.php:9` |
| 客户端 | `/client/my_approval_detail` | `client_my_approval_detail` | `func\_client_visit.php:10` |
| 客户端 | `/client/my_passes` | `client_my_passes` | `func\_client_visit.php:11` |

## 通用约定

- 统一 JSON 返回（`_son`）：`{code, msg, data}`
- 管理端接口需请求头携带管理员 token；客户端接口携带用户 token
- 文件上传走 `_attachment` / `FileUpload` 类；图形验证码 `/captcha`
