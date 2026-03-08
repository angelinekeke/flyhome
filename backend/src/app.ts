import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth';
import tripRoutes from './routes/trips';
import weatherRoutes from './routes/weather';
import monitorRoutes from './routes/monitor';
import reminderRoutes from './routes/reminders';
import messageRoutes from './routes/messages';
import sseRoutes from './routes/sse';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// 安全头
app.use(helmet());

// CORS
app.use(cors({
  origin: true,
  credentials: true,
}));

// Body 解析
app.use(express.json());

// 认证接口限流（15分钟内最多20次）
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: '请求太频繁了，稍等一下再试~' },
});

// 路由注册
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/monitor', monitorRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/sse', sseRoutes);

// 健康检查
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: '兔兔行程助手' });
});

// 全局错误处理（必须放最后）
app.use(errorHandler);

export default app;
