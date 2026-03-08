"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// 注册校验
const registerSchema = zod_1.z.object({
    nickname: zod_1.z.string().min(1).max(50),
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    role: zod_1.z.enum(['husband', 'wife']),
});
// 登录校验
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
function signToken(user) {
    return jsonwebtoken_1.default.sign({ id: user.id, role: user.role, partner_id: user.partner_id }, process.env.JWT_SECRET, { expiresIn: '30d' });
}
// POST /api/auth/register
router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: '信息填写有误，请检查后重试' });
    }
    const { nickname, email, password, role } = parsed.data;
    try {
        const exists = await db_1.db.query('SELECT id FROM users WHERE email = $1', [email]);
        if (exists.rows.length > 0) {
            return res.status(409).json({ message: '这个邮箱已经注册过了' });
        }
        const password_hash = await bcryptjs_1.default.hash(password, 12);
        // 生成8位绑定邀请码
        const bind_code = Math.random().toString(36).substring(2, 10).toUpperCase();
        const result = await db_1.db.query(`INSERT INTO users (nickname, email, password_hash, role, bind_code)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nickname, email, role, bind_code`, [nickname, email, password_hash, role, bind_code]);
        const user = result.rows[0];
        const token = signToken({ id: user.id, role: user.role, partner_id: null });
        return res.status(201).json({
            token,
            user: { id: user.id, nickname: user.nickname, role: user.role, bind_code: user.bind_code },
        });
    }
    catch (err) {
        console.error('注册失败:', err);
        return res.status(500).json({ message: '注册失败，请稍后重试' });
    }
});
// POST /api/auth/login
router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: '邮箱或密码格式有误' });
    }
    const { email, password } = parsed.data;
    try {
        const result = await db_1.db.query(`SELECT id, nickname, email, role, password_hash, partner_id, bind_code
       FROM users WHERE email = $1`, [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ message: '邮箱或密码不正确' });
        }
        const user = result.rows[0];
        const valid = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!valid) {
            return res.status(401).json({ message: '邮箱或密码不正确' });
        }
        const token = signToken({ id: user.id, role: user.role, partner_id: user.partner_id });
        // 查询伴侣信息
        let partner = null;
        if (user.partner_id) {
            const partnerResult = await db_1.db.query('SELECT id, nickname, role FROM users WHERE id = $1', [user.partner_id]);
            partner = partnerResult.rows[0] || null;
        }
        return res.json({
            token,
            user: {
                id: user.id,
                nickname: user.nickname,
                role: user.role,
                bind_code: user.bind_code,
                partner,
            },
        });
    }
    catch (err) {
        console.error('登录失败:', err);
        return res.status(500).json({ message: '登录失败，请稍后重试' });
    }
});
// POST /api/auth/bind  —— 绑定家人
router.post('/bind', auth_1.authenticate, async (req, res) => {
    const { bind_code } = req.body;
    if (!bind_code) {
        return res.status(400).json({ message: '请输入邀请码' });
    }
    const currentUserId = req.user.id;
    try {
        // 查找邀请码对应的用户
        const partnerResult = await db_1.db.query('SELECT id, nickname, role, partner_id FROM users WHERE bind_code = $1', [bind_code.toUpperCase()]);
        if (partnerResult.rows.length === 0) {
            return res.status(404).json({ message: '邀请码不存在，请核对后重试' });
        }
        const partner = partnerResult.rows[0];
        if (partner.id === currentUserId) {
            return res.status(400).json({ message: '不能绑定自己哦' });
        }
        if (partner.partner_id) {
            return res.status(409).json({ message: '对方已经绑定了家人' });
        }
        // 双向绑定
        await db_1.db.query('UPDATE users SET partner_id = $1 WHERE id = $2', [partner.id, currentUserId]);
        await db_1.db.query('UPDATE users SET partner_id = $1 WHERE id = $2', [currentUserId, partner.id]);
        return res.json({
            success: true,
            partner: { id: partner.id, nickname: partner.nickname, role: partner.role },
        });
    }
    catch (err) {
        console.error('绑定失败:', err);
        return res.status(500).json({ message: '绑定失败，请稍后重试' });
    }
});
// GET /api/auth/me
router.get('/me', auth_1.authenticate, async (req, res) => {
    try {
        const result = await db_1.db.query(`SELECT u.id, u.nickname, u.email, u.role, u.bind_code, u.partner_id,
              p.id as partner_id, p.nickname as partner_nickname, p.role as partner_role
       FROM users u
       LEFT JOIN users p ON u.partner_id = p.id
       WHERE u.id = $1`, [req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: '用户不存在' });
        }
        const row = result.rows[0];
        return res.json({
            id: row.id,
            nickname: row.nickname,
            email: row.email,
            role: row.role,
            bind_code: row.bind_code,
            partner: row.partner_id
                ? { id: row.partner_id, nickname: row.partner_nickname, role: row.partner_role }
                : null,
        });
    }
    catch (err) {
        console.error('获取用户信息失败:', err);
        return res.status(500).json({ message: '获取信息失败' });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map