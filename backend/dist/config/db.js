"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = exports.db = void 0;
const pg_1 = require("pg");
const ioredis_1 = __importDefault(require("ioredis"));
// PostgreSQL 连接池
exports.db = new pg_1.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
exports.db.on('error', (err) => {
    console.error('PostgreSQL 连接异常:', err);
});
// Redis 客户端
exports.redis = new ioredis_1.default(process.env.REDIS_URL || 'redis://localhost:6379', {
    retryStrategy: (times) => Math.min(times * 100, 3000),
    maxRetriesPerRequest: 3,
});
exports.redis.on('error', (err) => {
    console.error('Redis 连接异常:', err);
});
exports.redis.on('connect', () => {
    console.log('Redis 连接成功');
});
//# sourceMappingURL=db.js.map