"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const websocket_1 = require("../websocket");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const tripSchema = zod_1.z.object({
    transport_type: zod_1.z.enum(['flight', 'train', 'car']),
    flight_no: zod_1.z.string().max(20).optional(),
    from_city: zod_1.z.string().min(1).max(50),
    to_city: zod_1.z.string().min(1).max(50),
    travel_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    depart_time: zod_1.z.string().regex(/^\d{2}:\d{2}$/).optional(),
    arrive_time: zod_1.z.string().regex(/^\d{2}:\d{2}$/).optional(),
    note: zod_1.z.string().max(500).optional(),
});
// GET /api/trips  —— 返回本人和伴侣的行程
router.get('/', async (req, res) => {
    const userId = req.user.id;
    const partnerId = req.user.partner_id;
    try {
        const ids = [userId, ...(partnerId ? [partnerId] : [])];
        const result = await db_1.db.query(`SELECT t.*, u.nickname as owner_nickname, u.role as owner_role
       FROM trips t
       JOIN users u ON t.user_id = u.id
       WHERE t.user_id = ANY($1)
       ORDER BY t.travel_date DESC, t.depart_time DESC`, [ids]);
        const mine = result.rows.filter((r) => r.user_id === userId);
        const partner = result.rows.filter((r) => r.user_id === partnerId);
        return res.json({ mine, partner });
    }
    catch (err) {
        console.error('获取行程失败:', err);
        return res.status(500).json({ message: '获取行程失败' });
    }
});
// POST /api/trips  —— 创建行程
router.post('/', async (req, res) => {
    const parsed = tripSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: '行程信息填写有误，请检查后重试' });
    }
    const userId = req.user.id;
    const { transport_type, flight_no, from_city, to_city, travel_date, depart_time, arrive_time, note } = parsed.data;
    try {
        const result = await db_1.db.query(`INSERT INTO trips
         (user_id, transport_type, flight_no, from_city, to_city, travel_date, depart_time, arrive_time, note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`, [userId, transport_type, flight_no || null, from_city, to_city, travel_date, depart_time || null, arrive_time || null, note || null]);
        const trip = result.rows[0];
        // 通知伴侣
        if (req.user.partner_id) {
            (0, websocket_1.broadcastToPartner)(req.user.partner_id, {
                type: 'trip_created',
                data: trip,
            });
        }
        return res.status(201).json(trip);
    }
    catch (err) {
        console.error('创建行程失败:', err);
        return res.status(500).json({ message: '创建行程失败' });
    }
});
// PATCH /api/trips/:id/status  —— 切换状态
router.patch('/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['preparing', 'on_way', 'arrived'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: '无效的行程状态' });
    }
    try {
        const result = await db_1.db.query(`UPDATE trips SET status = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING *`, [status, id, req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: '行程不存在' });
        }
        const trip = result.rows[0];
        // 通知伴侣状态变更
        if (req.user.partner_id) {
            const statusMessages = {
                preparing: '兔兔准备出发啦！',
                on_way: '兔兔正在路上~',
                arrived: '兔兔已安全到达，放心啦 ❤',
            };
            (0, websocket_1.broadcastToPartner)(req.user.partner_id, {
                type: 'trip_status_changed',
                data: { trip, message: statusMessages[status] },
            });
        }
        return res.json(trip);
    }
    catch (err) {
        console.error('更新状态失败:', err);
        return res.status(500).json({ message: '更新状态失败' });
    }
});
// DELETE /api/trips/:id
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const result = await db_1.db.query('DELETE FROM trips WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: '行程不存在' });
        }
        return res.json({ success: true });
    }
    catch (err) {
        console.error('删除行程失败:', err);
        return res.status(500).json({ message: '删除行程失败' });
    }
});
exports.default = router;
//# sourceMappingURL=trips.js.map