"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sseClients = void 0;
exports.initWebSocket = initWebSocket;
exports.broadcastToPartner = broadcastToPartner;
const ws_1 = require("ws");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../config/db");
// userId → 该用户的所有 WebSocket 连接
const wsClients = new Map();
// userId → 该用户的所有 SSE 响应对象
exports.sseClients = new Map();
function initWebSocket(server) {
    const wss = new ws_1.WebSocketServer({ server, path: '/ws/messages' });
    wss.on('connection', (ws, req) => {
        // 从 URL 参数中取 token
        const url = new URL(req.url, `http://${req.headers.host}`);
        const token = url.searchParams.get('token');
        if (!token) {
            ws.close(1008, '未授权');
            return;
        }
        let userId;
        try {
            const payload = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            userId = payload.id;
        }
        catch {
            ws.close(1008, '登录已过期');
            return;
        }
        // 注册连接
        if (!wsClients.has(userId))
            wsClients.set(userId, new Set());
        wsClients.get(userId).add(ws);
        ws.on('close', () => {
            wsClients.get(userId)?.delete(ws);
        });
        ws.on('error', (err) => {
            console.error(`WebSocket 错误 [${userId}]:`, err.message);
        });
    });
    // 订阅 Redis Pub/Sub，接收来自 API 的消息广播指令
    const subscriber = db_1.redis.duplicate();
    subscriber.subscribe('ws:broadcast', (err) => {
        if (err)
            console.error('Redis 订阅失败:', err);
    });
    subscriber.on('message', (_channel, message) => {
        try {
            const { targetUserId, payload } = JSON.parse(message);
            sendToUser(targetUserId, payload);
        }
        catch (e) {
            console.error('消息格式错误:', e);
        }
    });
    console.log('WebSocket 服务已启动');
}
// 向指定用户的所有 WS + SSE 连接发送消息
function sendToUser(userId, payload) {
    const data = JSON.stringify(payload);
    // WebSocket
    wsClients.get(userId)?.forEach((ws) => {
        if (ws.readyState === ws_1.WebSocket.OPEN) {
            ws.send(data);
        }
    });
    // SSE
    exports.sseClients.get(userId)?.forEach((res) => {
        res.write(`data: ${data}\n\n`);
    });
}
// 供各路由调用：广播消息给伴侣
function broadcastToPartner(partnerId, payload) {
    // 优先直接推送（单实例），同时发布到 Redis（多实例兼容）
    sendToUser(partnerId, payload);
    db_1.redis.publish('ws:broadcast', JSON.stringify({ targetUserId: partnerId, payload }));
}
//# sourceMappingURL=index.js.map