"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const reminderSchema = zod_1.z.object({
    content: zod_1.z.string().min(1).max(200),
    remind_at: zod_1.z.string().optional(),
});
// GET /api/reminders/trip/:tripId
router.get('/trip/:tripId', async (req, res) => {
    const { tripId } = req.params;
    const userId = req.user.id;
    const partnerId = req.user.partner_id;
    try {
        // 校验行程归属（本人或伴侣的行程）
        const tripCheck = await db_1.db.query('SELECT id FROM trips WHERE id = $1 AND user_id = ANY($2)', [tripId, [userId, partnerId].filter(Boolean)]);
        if (tripCheck.rows.length === 0) {
            return res.status(404).json({ message: '行程不存在' });
        }
        const result = await db_1.db.query(`SELECT r.*, u.nickname as creator_nickname
       FROM reminders r
       JOIN users u ON r.created_by = u.id
       WHERE r.trip_id = $1
       ORDER BY r.created_at DESC`, [tripId]);
        return res.json(result.rows);
    }
    catch (err) {
        console.error('获取提醒失败:', err);
        return res.status(500).json({ message: '获取提醒失败' });
    }
});
// POST /api/reminders/trip/:tripId
router.post('/trip/:tripId', async (req, res) => {
    const { tripId } = req.params;
    const parsed = reminderSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: '提醒内容不能为空' });
    }
    try {
        const result = await db_1.db.query(`INSERT INTO reminders (trip_id, created_by, content, type, remind_at)
       VALUES ($1, $2, $3, 'manual', $4)
       RETURNING *`, [tripId, req.user.id, parsed.data.content, parsed.data.remind_at || null]);
        return res.status(201).json(result.rows[0]);
    }
    catch (err) {
        console.error('创建提醒失败:', err);
        return res.status(500).json({ message: '创建提醒失败' });
    }
});
// PATCH /api/reminders/:id/read
router.patch('/:id/read', async (req, res) => {
    try {
        await db_1.db.query('UPDATE reminders SET is_read = TRUE WHERE id = $1', [req.params.id]);
        return res.json({ success: true });
    }
    catch (err) {
        console.error('标记已读失败:', err);
        return res.status(500).json({ message: '操作失败' });
    }
});
exports.default = router;
//# sourceMappingURL=reminders.js.map