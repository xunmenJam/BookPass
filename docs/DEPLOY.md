# 部署指南

## 1. 环境要求

| 组件 | 版本 |
|---|---|
| PHP | ≥ 8.0（推荐 FrankenPHP 常驻模式） |
| MySQL | ≥ 5.7（utf8mb4） |
| Node.js + pnpm | ≥ 20 / ≥ 9（仅构建 Web 控制台时需要） |

## 2. 数据库

```bash
mysql -uroot -p -e "CREATE DATABASE bookpass DEFAULT CHARSET utf8mb4"
mysql -uroot -p bookpass < API/data/bookpass.sql
mysql -uroot -p bookpass < API/data/*.sql
```

> 建表脚本：`API/data/`，主表结构见 `bookpass.sql`，其余为各业务表
> （审批流、车辆通行日志、放行单、访客用户/车辆、区域预设等）。

## 3. 后端 API

```bash
# 编辑 API/config.php：
#   $mysql['DB']  连接信息
#   $cache        file / redis
#   $Allow_Origin 跨域白名单
#   $DEBUG        生产环境建议关闭

# FrankenPHP 启动
frankenphp php-server -r API
# 或 php-fpm + Nginx（root 指向 API/，所有请求回退到 index.php）
```

运行时目录 `cache/`、`logs/`、`upload/` 需 PHP 写权限。

## 4. 管理控制台（Web）

```bash
cd Web
pnpm install
pnpm build          # 产物在 Web/dist/
```

托管示例（Nginx）：

```nginx
server {
    listen 80;
    root /var/www/BookPass/Web/dist;
    location / { try_files $uri /index.html; }
    location /proxy/ {
        rewrite ^/proxy(/.*)$ $1 break;
        proxy_pass http://127.0.0.1:8000;   # API 地址
    }
}
```

## 5. 访客端 H5（WebH5）

`pnpm install && pnpm build` 构建 `WebH5/dist/`，产物为纯静态文件，可部署到任意静态托管服务并作为公众号 H5 使用；
生产环境需把 `WebH5/vite.config.ts` 的 `/proxy` 目标改为实际 API 地址（或由 Nginx 做同域转发）。开发时执行 `bash scripts/dev.sh`（日志写入 `logs/`）。

## 6. 常见问题

- **验证码字体缺失**：确认 `API/captcha.ttf` 随代码部署。
- **上传目录 403**：检查 `upload/` 权限与 Nginx `client_max_body_size`。
