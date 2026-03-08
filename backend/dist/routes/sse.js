"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const websocket_1 = require("../websocket");
const router = (0, express_1.Router)();
// GET /api/sse/events  —— Server-Sent Events 推送端点
router.get('/events', (req, res) => {
    const token = req.query.token;
    if (!token) {
        return res.status(401).end();
    }
    let userId;
    try {
        const payload = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        userId = payload.id;
    }
    catch {
        return res.status(401).end();
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    // 注册 SSE 客户端
    if (!websocket_1.sseClients.has(userId)) {
        websocket_1.sseClients.set(userId, new Set());
    }
    websocket_1.sseClients.get(userId).add(res);
    // 发送初始心跳
    res.write('data: {"type":"connected"}\n\n');
    // 心跳保活（每30秒）
    const heartbeat = setInterval(() => {
        res.write(': heartbeat\n\n');
    }, 30000);
    req.on('close', () => {
        clearInterval(heartbeat);
        websocket_1.sseClients.get(userId)?.delete(res);
    });
});
exports.default = router;
//# sourceMappingURL=sse.js.map