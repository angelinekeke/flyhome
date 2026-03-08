import { Pool } from 'pg';
import Redis from 'ioredis';

// PostgreSQL 连接池
export const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

db.on('error', (err) => {
  console.error('PostgreSQL 连接异常:', err);
});

// Redis 客户端
export const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  retryStrategy: (times) => Math.min(times * 100, 3000),
  maxRetriesPerRequest: 3,
});

redis.on('error', (err) => {
  console.error('Redis 连接异常:', err);
});

redis.on('connect', () => {
  console.log('Redis 连接成功');
});
