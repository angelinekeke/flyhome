import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { broadcastToPartner } from '../websocket';

const router = Router();
router.use(authenticate);

const messageSchema = z.object({
  content: z.string().min(1).max(500),
  is_preset: z.boolean().default(false),
  preset_key: z.string().optional(),
});

// GET /api/messages/trip/:tripId
router.get('/trip/:tripId', async (req: AuthRequest, res: Response) => {
  const { tripId } = req.params;

  try {
    const result = await db.query(
      `SELECT m.*, u.nickname as sender_nickname, u.role as sender_role
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.trip_id = $1
       ORDER BY m.sent_at ASC`,
      [tripId]
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('获取留言失败:', err);
    return res.status(500).json({ message: '获取留言失败' });
  }
});

// POST /api/messages/trip/:tripId
router.post('/trip/:tripId', async (req: AuthRequest, res: Response) => {
  const { tripId } = req.params;
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: '消息内容不能为空' });
  }

  try {
    const result = await db.query(
      `INSERT INTO messages (trip_id, sender_id, content, is_preset, preset_key)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [tripId, req.user!.id, parsed.data.content, parsed.data.is_preset, parsed.data.preset_key || null]
    );

    const message = result.rows[0];

    // 实时推送给伴侣
    if (req.user!.partner_id) {
      broadcastToPartner(req.user!.partner_id, {
        type: 'new_message',
        data: { ...message, sender_nickname: '对方' },
      });
    }

    return res.status(201).json(message);
  } catch (err) {
    console.error('发送留言失败:', err);
    return res.status(500).json({ message: '发送留言失败' });
  }
});

export default router;
