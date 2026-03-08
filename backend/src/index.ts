import 'dotenv/config';
import http from 'http';
import app from './app';
import { initWebSocket } from './websocket';
import { startFlightMonitor } from './jobs/flightMonitor';
import { startReminderJob } from './jobs/reminderJob';

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);

initWebSocket(server);

server.listen(PORT, () => {
  console.log(`🐰 兔兔行程助手后端服务已启动，端口: ${PORT}`);
  startFlightMonitor();
  startReminderJob();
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
