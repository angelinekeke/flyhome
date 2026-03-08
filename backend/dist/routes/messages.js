"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const websocket_1 = require("../websocket");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const messageSchema = zod_1.z.object({
    content: zod_1.z.string().min(1).max(500),
    is_preset: zod_1.z.boolean().default(false),
    preset_key: zod_1.z.string().optional(),
});
// GET /api/messages/trip/:tripId
router.get('/trip/:tripId', async (req, res) => {
    const { tripId } = req.params;
    try {
        const result = await db_1.db.query(`SELECT m.*, u.nickname as sender_nickname, u.role as sender_role
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.trip_id = $1
       ORDER BY m.sent_at ASC`, [tripId]);
        return res.json(result.rows);
    }
    catch (err) {
        console.error('获取留言失败:', err);
        return res.status(500).json({ message: '获取留言失败' });
    }
});
// POST /api/messages/trip/:tripId
router.post('/trip/:tripId', async (req, res) => {
    const { tripId } = req.params;
    const parsed = messageSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: '消息内容不能为空' });
    }
    try {
        const result = await db_1.db.query(`INSERT INTO messages (trip_id, sender_id, content, is_preset, preset_key)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`, [tripId, req.user.id, parsed.data.content, parsed.data.is_preset, parsed.data.preset_key || null]);
        const message = result.rows[0];
        // 实时推送给伴侣
        if (req.user.partner_id) {
            (0, websocket_1.broadcastToPartner)(req.user.partner_id, {
                type: 'new_message',
                data: { ...message, sender_nickname: '对方' },
            });
        }
        return res.status(201).json(message);
    }
    catch (err) {
        console.error('发送留言失败:', err);
        return res.status(500).json({ message: '发送留言失败' });
    }
});
exports.default = router;
//# sourceMappingURL=messages.js.map