#!/bin/bash
# ============================================================
# 兔兔飞行助手 - 服务器部署脚本
# 在服务器上执行：bash /var/www/flyhome/deploy.sh
# ============================================================

set -e  # 遇到错误立即退出

REMOTE_DIR="/var/www/flyhome"
APP_NAME="flyhome-backend"

echo "===== 兔兔飞行助手 服务器部署开始 ====="

# ----------------------------------------------------------
# 1. 安装后端依赖
# ----------------------------------------------------------
echo ""
echo "[1/5] 安装后端依赖..."
cd $REMOTE_DIR/backend
npm install --production
echo "依赖安装完成"

# ----------------------------------------------------------
# 2. 初始化数据库
# ----------------------------------------------------------
echo ""
echo "[2/5] 初始化数据库表结构..."
# 读取 .env 中的 DATABASE_URL
if [ -f "$REMOTE_DIR/backend/.env" ]; then
  export $(grep -v '^#' $REMOTE_DIR/backend/.env | xargs)
fi

# 执行 SQL 迁移（幂等，重复执行安全）
psql "$DATABASE_URL" -f "$REMOTE_DIR/backend/db/migrations/001_init.sql"
echo "数据库初始化完成"

# ----------------------------------------------------------
# 3. 配置 Nginx
# ----------------------------------------------------------
echo ""
echo "[3/5] 配置 Nginx..."

cat > /etc/nginx/conf.d/flyhome.conf << 'EOF'
server {
    listen 80;
    server_name 1.12.68.164;

    # 前端静态文件
    root /var/www/flyhome/frontend/dist;
    index index.html;

    # 前端路由（Vue Router history 模式）
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api/ {
        proxy_pass         http://127.0.0.1:7777;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_read_timeout 30s;
    }

    # WebSocket 代理
    location /ws {
        proxy_pass         http://127.0.0.1:7777;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade    $http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host       $host;
        proxy_read_timeout 3600s;
    }
}
EOF

nginx -t && systemctl reload nginx
echo "Nginx 配置完成"

# ----------------------------------------------------------
# 4. 启动/重启后端服务（PM2）
# ----------------------------------------------------------
echo ""
echo "[4/5] 启动后端服务..."
cd $REMOTE_DIR/backend

# 如果已经在运行则重启，否则启动
if pm2 list | grep -q "$APP_NAME"; then
  pm2 restart $APP_NAME
else
  pm2 start dist/index.js \
    --name "$APP_NAME" \
    --env production \
    --max-memory-restart 300M
fi

# 设置 PM2 开机自启
pm2 save
pm2 startup systemd -u root --hp /root 2>/dev/null || true

echo "后端服务已启动"

# ----------------------------------------------------------
# 5. 验证部署
# ----------------------------------------------------------
echo ""
echo "[5/5] 验证部署..."
sleep 2

# 检查后端是否响应
if curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:7777/api/health | grep -q "200"; then
  echo "✓ 后端 API 正常"
else
  echo "⚠ 后端 API 暂未响应（可能还在启动中，请稍后检查）"
fi

# 检查前端文件
if [ -f "$REMOTE_DIR/frontend/dist/index.html" ]; then
  echo "✓ 前端静态文件已就位"
else
  echo "✗ 前端文件缺失，请检查上传是否完整"
fi

echo ""
echo "===== 部署完成 ====="
echo ""
echo "访问地址：http://1.12.68.164"
echo ""
echo "常用运维命令："
echo "  pm2 logs flyhome-backend     # 查看后端日志"
echo "  pm2 status                   # 查看进程状态"
echo "  nginx -t && nginx -s reload  # 重载 Nginx 配置"
