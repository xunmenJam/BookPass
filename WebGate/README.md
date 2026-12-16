# 预约通 · 门岗核销端（WebGate）

基于 WebH5 同一套视觉体系（样式与 demo 页面直接复制自 `WebH5`）构建的纯 Web 门岗核销终端，替代旧版 `YLMobile` 的 uni-app / h5+app 方案。

## 运行

```bash
cd WebGate
pnpm install
pnpm dev      # http://127.0.0.1:5201，dev 代理 /proxy → http://127.0.0.39:80
pnpm build
pnpm lint
```

## 设备授权

核销端免账号登录，凭设备 SN 授权：

1. 首次打开登录页自动生成 SN，也可点击复制按钮复制。
2. 管理员在后台「设备管理」添加该 `device_sn` 后，点「重新验证授权」。
3. 授权成功后进入工作台（本地保存 `gate_device_sn` / `gate_device_config`）。

## 功能

- **工作台**：今日预约/待核验/待签离/超时统计（`/client/home_data`），待签到与待签离列表（`/api/employee_check_list`），可直接签到/签离。
- **核销**：调用摄像头扫描放行单二维码（html5-qrcode），或手动输入单号；`/api/qrcode_verify` 校验后弹窗核对，`/api/visitor_checkin`、`/api/visitor_checkout` 执行核销。
- **记录**：`/api/visitor_list` 按姓名/手机号与状态查询，可查看预约详情（含自定义字段）并补录核销。
- **设置**：设备信息（`/api/device_check`）、通行区域（`/system/areas`）、功能开关、清除设备授权。
- **Demo**：与 WebH5 完全一致的组件/配色展示页（`#/demo`）。

## 约定

- 所有请求走 `src/lib/http.ts` 的 `post()`，自动注入 SN；后端数字以字符串返回，状态判断用字符串比较。
- 视觉 token、圆角、焦点、图标、模态框规范与 WebH5 一致，规则见 `skills/ui-skills-local/`。
- 代码零注释；业务说明写本文档与 `docs/`。
