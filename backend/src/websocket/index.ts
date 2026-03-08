import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { redis } from '../config/db';

// userId → 该用户的所有 WebSocket 连接
const wsClients = new Map<string, Set<WebSocket>>();

// userId → 该用户的所有 SSE 响应对象
export const sseClients = new Map<string, Set<Response>>();

export function initWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: '/ws/messages' });

  wss.on('connection', (ws, req) => {
    // 从 URL 参数中取 token
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    if (!token) { ws.close(1008, '未授权'); return; }

    let userId: string;
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };
      userId = payload.id;
    } catch {
      ws.close(1008, '登录已过期'); return;
    }

    // 注册连接
    if (!wsClients.has(userId)) wsClients.set(userId, new Set());
    wsClients.get(userId)!.add(ws);

    ws.on('close', () => {
      wsClients.get(userId)?.delete(ws);
    });

    ws.on('error', (err) => {
      console.error(`WebSocket 错误 [${userId}]:`, err.message);
    });
  });

  // 订阅 Redis Pub/Sub，接收来自 API 的消息广播指令
  const subscriber = redis.duplicate();
  subscriber.subscribe('ws:broadcast', (err) => {
    if (err) console.error('Redis 订阅失败:', err);
  });

  subscriber.on('message', (_channel, message) => {
    try {
      const { targetUserId, payload } = JSON.parse(message);
      sendToUser(targetUserId, payload);
    } catch (e) {
      console.error('消息格式错误:', e);
    }
  });

  console.log('WebSocket 服务已启动');
}

// 向指定用户的所有 WS + SSE 连接发送消息
function sendToUser(userId: string, payload: unknown) {
  const data = JSON.stringify(payload);

  // WebSocket
  wsClients.get(userId)?.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  });

  // SSE
  sseClients.get(userId)?.forEach((res) => {
    res.write(`data: ${data}\n\n`);
  });
}

// 供各路由调用：广播消息给伴侣
export function broadcastToPartner(partnerId: string, payload: unknown) {
  // 优先直接推送（单实例），同时发布到 Redis（多实例兼容）
  sendToUser(partnerId, payload);
  redis.publish('ws:broadcast', JSON.stringify({ targetUserId: partnerId, payload }));
}
