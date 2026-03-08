"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const auth_1 = __importDefault(require("./routes/auth"));
const trips_1 = __importDefault(require("./routes/trips"));
const weather_1 = __importDefault(require("./routes/weather"));
const monitor_1 = __importDefault(require("./routes/monitor"));
const reminders_1 = __importDefault(require("./routes/reminders"));
const messages_1 = __importDefault(require("./routes/messages"));
const sse_1 = __importDefault(require("./routes/sse"));
const errorHandler_1 = require("./middleware/errorHandler");
const app = (0, express_1.default)();
// 安全头
app.use((0, helmet_1.default)());
// CORS
app.use((0, cors_1.default)({
    origin: true,
    credentials: true,
}));
// Body 解析
app.use(express_1.default.json());
// 认证接口限流（15分钟内最多20次）
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { message: '请求太频繁了，稍等一下再试~' },
});
// 路由注册
app.use('/api/auth', auth_1.default);
app.use('/api/trips', trips_1.default);
app.use('/api/weather', weather_1.default);
app.use('/api/monitor', monitor_1.default);
app.use('/api/reminders', reminders_1.default);
app.use('/api/messages', messages_1.default);
app.use('/api/sse', sse_1.default);
// 健康检查
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: '兔兔行程助手' });
});
// 全局错误处理（必须放最后）
app.use(errorHandler_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map