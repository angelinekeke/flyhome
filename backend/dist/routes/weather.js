"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const axios_1 = __importDefault(require("axios"));
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const CITY_MAP = {
    WUH: '101200101', // 武汉
    CTU: '101270101', // 成都
};
const CITY_NAMES = {
    WUH: '武汉',
    CTU: '成都',
};
function getClothingAdvice(temp) {
    if (temp >= 28)
        return '天气热，穿短袖就好，记得防晒~';
    if (temp >= 22)
        return '温度舒适，薄长袖或短袖都行';
    if (temp >= 16)
        return '有点凉，建议带件外套';
    if (temp >= 10)
        return '偏凉，穿个夹克或薄毛衣吧';
    if (temp >= 4)
        return '挺冷的，穿厚外套，注意保暖';
    return '非常冷！羽绒服必备，做好保暖措施';
}
function getAirQuality(pm25) {
    if (pm25 <= 35)
        return '优';
    if (pm25 <= 75)
        return '良';
    if (pm25 <= 115)
        return '轻度污染';
    if (pm25 <= 150)
        return '中度污染';
    return '重度污染';
}
// GET /api/weather?cities=WUH,CTU
router.get('/', async (req, res) => {
    const cities = (req.query.cities || 'WUH,CTU').split(',');
    const cacheKey = `weather:${cities.sort().join(',')}`;
    const cached = await db_1.redis.get(cacheKey);
    if (cached) {
        return res.json(JSON.parse(cached));
    }
    try {
        const results = {};
        await Promise.all(cities.map(async (city) => {
            const locationId = CITY_MAP[city.toUpperCase()];
            if (!locationId)
                return;
            const response = await axios_1.default.get(`http://t.weather.sojson.com/api/weather/city/${locationId}`, { timeout: 8000 });
            const d = response.data;
            if (d.status !== 200)
                return;
            const temp = parseFloat(d.data.wendu);
            const forecastList = d.data.forecast || [];
            const today = forecastList[0];
            // 最近3天预报
            const daily = forecastList.slice(0, 3).map((f, i) => ({
                date: f.ymd || '',
                week: f.week || '',
                condition: f.type || '未知',
                high: parseInt(f.high?.replace(/[^\d-]/g, '') || '0'),
                low: parseInt(f.low?.replace(/[^\d-]/g, '') || '0'),
                wind: f.fx ? `${f.fx}${f.fl}` : '未知',
            }));
            results[city.toUpperCase()] = {
                city: CITY_NAMES[city.toUpperCase()] || city,
                temp,
                feels_like: temp,
                condition: today?.type || '未知',
                humidity: parseInt(d.data.shidu) || 0,
                wind: today?.fx ? `${today.fx}${today.fl}` : '未知',
                advice: getClothingAdvice(temp),
                air_quality: getAirQuality(d.data.pm25 || 0),
                pm25: d.data.pm25,
                daily,
                updated_at: new Date().toISOString(),
            };
        }));
        await db_1.redis.setex(cacheKey, 600, JSON.stringify(results));
        return res.json(results);
    }
    catch (err) {
        console.error('获取天气失败:', err);
        return res.status(502).json({ message: '天气数据获取失败，稍后再试~' });
    }
});
exports.default = router;
//# sourceMappingURL=weather.js.map