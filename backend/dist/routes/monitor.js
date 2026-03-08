"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const AIRLINE_CN = {
    'CA': '中国国际航空', 'MU': '中国东方航空', 'CZ': '中国南方航空',
    'HU': '海南航空', '3U': '四川航空', 'ZH': '深圳航空',
    'GS': '天津航空', 'EU': '成都航空', 'G5': '中国西部航空',
    'KN': '中国联合航空', 'PN': '西部航空', 'FM': '上海航空',
    'MF': '厦门航空', 'SC': '山东航空',
};
// GET /api/monitor/settings
router.get('/settings', async (req, res) => {
    try {
        const result = await db_1.db.query('SELECT * FROM monitor_settings WHERE user_id = $1', [req.user.id]);
        if (result.rows.length === 0) {
            // 返回默认配置
            return res.json({
                from_city: 'CTU', to_city: 'WUH',
                price_threshold: 500, is_active: true,
            });
        }
        return res.json(result.rows[0]);
    }
    catch (err) {
        console.error('获取监控配置失败:', err);
        return res.status(500).json({ message: '获取配置失败' });
    }
});
// PUT /api/monitor/settings
router.put('/settings', async (req, res) => {
    const { from_city, to_city, price_threshold, is_active } = req.body;
    try {
        const result = await db_1.db.query(`INSERT INTO monitor_settings (user_id, from_city, to_city, price_threshold, is_active)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id)
       DO UPDATE SET from_city=$2, to_city=$3, price_threshold=$4, is_active=$5, updated_at=NOW()
       RETURNING *`, [req.user.id, from_city || 'CTU', to_city || 'WUH', price_threshold || 500, is_active ?? true]);
        return res.json(result.rows[0]);
    }
    catch (err) {
        console.error('更新监控配置失败:', err);
        return res.status(500).json({ message: '更新配置失败' });
    }
});
// GET /api/monitor/prices?route=CTU-WUH
router.get('/prices', async (req, res) => {
    const route = req.query.route || 'CTU-WUH';
    const [from_city, to_city] = route.split('-');
    const cacheKey = `flight_prices:${from_city}:${to_city}`;
    const cached = await db_1.redis.get(cacheKey);
    if (cached) {
        return res.json(JSON.parse(cached));
    }
    try {
        // 查询数据库中缓存的价格
        const result = await db_1.db.query(`SELECT flight_date, lowest_price, airline, flight_no, booking_url, fetched_at
       FROM flight_prices
       WHERE from_city = $1 AND to_city = $2
         AND flight_date >= CURRENT_DATE
         AND flight_date <= CURRENT_DATE + INTERVAL '30 days'
       ORDER BY flight_date ASC`, [from_city, to_city]);
        // 获取用户阈值
        const settingRes = await db_1.db.query('SELECT price_threshold FROM monitor_settings WHERE user_id = $1', [req.user.id]);
        const threshold = settingRes.rows[0]?.price_threshold || 500;
        const prices = result.rows.map((row) => ({
            date: row.flight_date,
            lowest_price: row.lowest_price,
            airline: AIRLINE_CN[row.airline] || row.airline,
            flight_no: row.flight_no,
            booking_url: row.booking_url,
            is_low_price: row.lowest_price <= threshold,
            fetched_at: row.fetched_at,
        }));
        const payload = {
            route: `${from_city}→${to_city}`,
            threshold,
            prices,
            updated_at: prices[0]?.fetched_at || null,
        };
        // 缓存35分钟
        await db_1.redis.setex(cacheKey, 2100, JSON.stringify(payload));
        return res.json(payload);
    }
    catch (err) {
        console.error('获取机票价格失败:', err);
        return res.status(500).json({ message: '获取价格数据失败，稍后再试~' });
    }
});
exports.default = router;
//# sourceMappingURL=monitor.js.map