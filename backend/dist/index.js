"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const websocket_1 = require("./websocket");
const flightMonitor_1 = require("./jobs/flightMonitor");
const reminderJob_1 = require("./jobs/reminderJob");
const PORT = process.env.PORT || 3000;
const server = http_1.default.createServer(app_1.default);
(0, websocket_1.initWebSocket)(server);
server.listen(PORT, () => {
    console.log(`🐰 兔兔行程助手后端服务已启动，端口: ${PORT}`);
    (0, flightMonitor_1.startFlightMonitor)();
    (0, reminderJob_1.startReminderJob)();
});
server.on('error', (err) => {
    console.error('服务器启动失败:', err);
    process.exit(1);
});
process.on('SIGTERM', () => {
    server.close(() => {
        console.log('服务已安全关闭');
        process.exit(0);
    });
});
//# sourceMappingURL=index.js.map