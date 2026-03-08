-- 兔兔行程助手 数据库初始化脚本
-- 版本: v1.0  时间: 2026-03-07

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================
-- 用户表
-- =====================
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname     VARCHAR(50)  NOT NULL,
  email        VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role         VARCHAR(10)  NOT NULL CHECK (role IN ('husband', 'wife')),
  partner_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  bind_code    VARCHAR(8)   UNIQUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================
-- 行程表
-- =====================
CREATE TABLE IF NOT EXISTS trips (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transport_type VARCHAR(10) NOT NULL CHECK (transport_type IN ('flight', 'train', 'car')),
  flight_no      VARCHAR(20),
  from_city      VARCHAR(50) NOT NULL,
  to_city        VARCHAR(50) NOT NULL,
  travel_date    DATE        NOT NULL,
  depart_time    TIME,
  arrive_time    TIME,
  status         VARCHAR(20) NOT NULL DEFAULT 'preparing'
                 CHECK (status IN ('preparing', 'on_way', 'arrived')),
  note           TEXT,
  reminder_sent  BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- 提醒表
-- =====================
CREATE TABLE IF NOT EXISTS reminders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id      UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  created_by   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content      TEXT NOT NULL,
  type         VARCHAR(10) NOT NULL CHECK (type IN ('auto', 'manual')),
  is_read      BOOLEAN     NOT NULL DEFAULT FALSE,
  remind_at    TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- 留言表
-- =====================
CREATE TABLE IF NOT EXISTS messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id     UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  sender_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  is_preset   BOOLEAN     NOT NULL DEFAULT FALSE,
  preset_key  VARCHAR(50),
  sent_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================
-- 机票监控配置表
-- =====================
CREATE TABLE IF NOT EXISTS monitor_settings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_city       VARCHAR(10) NOT NULL DEFAULT 'CTU',
  to_city         VARCHAR(10) NOT NULL DEFAULT 'WUH',
  price_threshold INTEGER     NOT NULL DEFAULT 500,
  is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- =====================
-- 机票价格缓存表
-- =====================
CREATE TABLE IF NOT EXISTS flight_prices (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_city    VARCHAR(10)  NOT NULL,
  to_city      VARCHAR(10)  NOT NULL,
  flight_date  DATE         NOT NULL,
  lowest_price INTEGER      NOT NULL,
  airline      VARCHAR(50),
  flight_no    VARCHAR(20),
  booking_url  TEXT,
  fetched_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE(from_city, to_city, flight_date)
);

-- =====================
-- 索引
-- =====================
CREATE INDEX IF NOT EXISTS idx_trips_user_id      ON trips(user_id);
CREATE INDEX IF NOT EXISTS idx_trips_travel_date   ON trips(travel_date);
CREATE INDEX IF NOT EXISTS idx_trips_status        ON trips(status);
CREATE INDEX IF NOT EXISTS idx_reminders_trip_id   ON reminders(trip_id);
CREATE INDEX IF NOT EXISTS idx_messages_trip_id    ON messages(trip_id);
CREATE INDEX IF NOT EXISTS idx_flight_prices_route ON flight_prices(from_city, to_city, flight_date);

-- =====================
-- updated_at 自动更新触发器
-- =====================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_trips_updated_at
  BEFORE UPDATE ON trips
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
