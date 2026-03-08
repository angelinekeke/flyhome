"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startFlightMonitor = startFlightMonitor;
const node_cron_1 = __importDefault(require("node-cron"));
const axios_1 = __importDefault(require("axios"));
const db_1 = require("../config/db");
const websocket_1 = require("../websocket");
const ROUTES = [
    { from: 'CTU', to: 'WUH' },
    { from: 'WUH', to: 'CTU' },
];
// 常见航司中文名映射
const AIRLINE_CN = {
    'CA': '中国国际航空', 'MU': '中国东方航空', 'CZ': '中国南方航空',
    'HU': '海南航空', '3U': '四川航空', 'ZH': '深圳航空',
    'GS': '天津航空', 'EU': '成都航空', 'G5': '中国西部航空',
    'KN': '中国联合航空', 'PN': '西部航空', 'TV': '天航',
    'FM': '上海航空', 'MF': '厦门航空', 'SC': '山东航空',
    'OQ': '中原龙浩航空', 'NS': '北部湾航空', 'BK': '奥凯航空',
};
let amadeusToken = '';
let tokenExpiresAt = 0;
async function getAmadeusToken() {
    if (amadeusToken && Date.now() < tokenExpiresAt - 60000) {
        return amadeusToken;
    }
    const res = await axios_1.default.post('https://test.api.amadeus.com/v1/security/oauth2/token', new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: process.env.AMADEUS_CLIENT_ID,
        client_secret: process.env.AMADEUS_CLIENT_SECRET,
    }), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000 });
    amadeusToken = res.data.access_token;
    tokenExpiresAt = Date.now() + res.data.expires_in * 1000;
    console.log('[Amadeus] access_token 已刷新');
    return amadeusToken;
}
// 每天3次（早8点、中午12点、晚8点），每次查未来15天
// 月调用量：2路线 × 15天 × 3次 × 30天 = 2700次，在3000免费额度内
function startFlightMonitor() {
    // 启动时立即执行一次
    setTimeout(async () => {
        for (const route of ROUTES) {
            await fetchAndSavePrices(route.from, route.to);
        }
    }, 2000);
    // 每天早8点、中午12点、晚8点各执行一次
    node_cron_1.default.schedule('0 8,12,20 * * *', async () => {
        for (const route of ROUTES) {
            await fetchAndSavePrices(route.from, route.to);
        }
    });
    console.log('机票价格监控任务已启动（每天3次，Amadeus API）');
}
async function fetchAndSavePrices(fromCity, toCity) {
    try {
        const token = await getAmadeusToken();
        const today = new Date();
        const prices = [];
        // 拉取未来15天，每天查一次最低价（批量串行，避免限流）
        for (let i = 0; i < 15; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            try {
                const res = await axios_1.default.get('https://test.api.amadeus.com/v2/shopping/flight-offers', {
                    params: {
                        originLocationCode: fromCity,
                        destinationLocationCode: toCity,
                        departureDate: dateStr,
                        adults: 1,
                        max: 1,
                        currencyCode: 'CNY',
                    },
                    headers: { Authorization: `Bearer ${token}` },
                    timeout: 10000,
                });
                const offer = res.data?.data?.[0];
                if (!offer)
                    continue;
                const priceNum = Math.round(parseFloat(offer.price.total));
                if (!priceNum || isNaN(priceNum))
                    continue;
                const segment = offer.itineraries?.[0]?.segments?.[0];
                const carrierCode = segment?.carrierCode || '';
                const flightNo = carrierCode + (segment?.number || '');
                const airlineName = AIRLINE_CN[carrierCode] || carrierCode;
                prices.push({
                    date: dateStr,
                    price: priceNum,
                    airline: airlineName,
                    flight_no: flightNo,
                    booking_url: `https://www.trip.com/flights/${fromCity.toLowerCase()}-to-${toCity.toLowerCase()}/?flighttype=ow&dcity=${fromCity}&acity=${toCity}&ddate=${dateStr}&adult=1`,
                });
            }
            catch {
                // 单日失败不影响其他日期
            }
            // 每次请求间隔400ms，避免触发 Amadeus 限流（测试账号 1 req/s）
            await new Promise((r) => setTimeout(r, 400));
        }
        // 批量写入数据库（upsert）
        for (const p of prices) {
            await db_1.db.query(`INSERT INTO flight_prices (from_city, to_city, flight_date, lowest_price, airline, flight_no, booking_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (from_city, to_city, flight_date)
         DO UPDATE SET lowest_price=$4, airline=$5, flight_no=$6, booking_url=$7, fetched_at=NOW()`, [fromCity, toCity, p.date, p.price, p.airline, p.flight_no, p.booking_url]);
        }
        // 清除 Redis 缓存，让下次请求拿到最新数据
        await db_1.redis.del(`flight_prices:${fromCity}:${toCity}`);
        // 检测低价并推送 SSE 通知给所有活跃用户
        await notifyLowPrices(fromCity, toCity, prices);
        console.log(`[机票监控] ${fromCity}→${toCity} 价格更新完成，共 ${prices.length} 天`);
    }
    catch (err) {
        const detail = err?.response?.data
            ? JSON.stringify(err.response.data)
            : err?.message;
        console.error(`[机票监控] ${fromCity}→${toCity} 更新失败: ${detail}`);
    }
}
async function notifyLowPrices(fromCity, toCity, prices) {
    const settings = await db_1.db.query('SELECT user_id, price_threshold FROM monitor_settings WHERE is_active = TRUE');
    for (const setting of settings.rows) {
        const lowPrices = prices.filter((p) => p.price <= setting.price_threshold);
        if (lowPrices.length === 0)
            continue;
        const cheapest = lowPrices.reduce((min, cur) => (cur.price < min.price ? cur : min));
        const payload = JSON.stringify({
            type: 'low_price_alert',
            data: {
                route: `${fromCity}→${toCity}`,
                price: cheapest.price,
                date: cheapest.date,
                airline: cheapest.airline,
                booking_url: cheapest.booking_url,
                message: `好消息！${fromCity}→${toCity} 找到特价票 ¥${cheapest.price}，快去看看~`,
            },
        });
        websocket_1.sseClients.get(setting.user_id)?.forEach((res) => {
            res.write(`data: ${payload}\n\n`);
        });
    }
}
//# sourceMappingURL=flightMonitor.js.map