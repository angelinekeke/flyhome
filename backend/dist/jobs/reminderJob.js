"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startReminderJob = startReminderJob;
const node_cron_1 = __importDefault(require("node-cron"));
const db_1 = require("../config/db");
const websocket_1 = require("../websocket");
const axios_1 = __importDefault(require("axios"));
// 每5分钟检查一次，距出发3小时内发送爱心检查单
function startReminderJob() {
    node_cron_1.default.schedule('*/5 * * * *', async () => {
        try {
            const now = new Date();
            const threeHoursLater = new Date(now.getTime() + 3 * 60 * 60 * 1000);
            const result = await db_1.db.query(`SELECT t.*, u.partner_id
         FROM trips t
         JOIN users u ON t.user_id = u.id
         WHERE t.status = 'preparing'
           AND t.travel_date = CURRENT_DATE
           AND t.depart_time IS NOT NULL
           AND t.reminder_sent = FALSE
           AND (t.travel_date + t.depart_time)::timestamptz BETWEEN NOW() AND NOW() + INTERVAL '3 hours'`, []);
            for (const trip of result.rows) {
                const content = await buildChecklist(trip);
                // 写入提醒表
                await db_1.db.query(`INSERT INTO reminders (trip_id, created_by, content, type)
           VALUES ($1, $2, $3, 'auto')`, [trip.id, trip.user_id, content]);
                // 标记已发送
                await db_1.db.query('UPDATE trips SET reminder_sent = TRUE WHERE id = $1', [trip.id]);
                // 推送给兔兔本人
                (0, websocket_1.broadcastToPartner)(trip.user_id, {
                    type: 'reminder_trigger',
                    data: { trip_id: trip.id, content },
                });
            }
        }
        catch (err) {
            console.error('提醒任务执行失败:', err);
        }
    });
    console.log('智能提醒定时任务已启动');
}
async function buildChecklist(trip) {
    let weatherInfo = '';
    try {
        const cityMap = { WUH: '101200101', CTU: '101270101' };
        const locationId = cityMap[trip.to_city];
        if (locationId) {
            const res = await axios_1.default.get('https://devapi.qweather.com/v7/weather/now', {
                params: { location: locationId, key: process.env.WEATHER_API_KEY },
            });
            const now = res.data.now;
            weatherInfo = `目的地${trip.to_city}当前${now.temp}°C，${now.text}。`;
        }
    }
    catch { /* 天气获取失败不阻断提醒 */ }
    const transportHints = {
        flight: '✈ 记得提前2小时到机场，带好身份证！',
        train: '🚄 记得提前30分钟到站，带好身份证或取票！',
        car: '🚗 注意行车安全，系好安全带！',
    };
    return [
        `⏰ 出发提醒：${trip.depart_time} 出发`,
        weatherInfo,
        transportHints[trip.transport_type] || '',
        '📱 手机充电了吗？',
        '💊 常用药带了吗？',
        '🧳 行李检查了吗？',
        '❤ 卜卜在等你平安到达~',
    ].filter(Boolean).join('\n');
}
//# sourceMappingURL=reminderJob.js.map