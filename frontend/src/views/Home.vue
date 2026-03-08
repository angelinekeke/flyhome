<template>
  <div class="page-content">
    <!-- 顶部欢迎 -->
    <div class="welcome-bar">
      <span>你好，{{ auth.user?.nickname }} 🐰</span>
      <span class="partner-badge" v-if="auth.isBound">
        已连接 {{ auth.partnerNickname }} 💕
      </span>
    </div>

    <!-- 伴侣行程状态卡（卜卜视角 / 兔兔视角） -->
    <div class="card status-card" v-if="latestTrip">
      <div class="status-header">
        <span class="status-label">{{ tripStore.partnerTrips.length ? auth.partnerNickname + '的行程' : '我的最新行程' }}</span>
        <el-tag :type="statusTagType(latestTrip.status)" round>{{ statusText(latestTrip.status) }}</el-tag>
      </div>
      <div class="trip-summary">
        <span class="city">{{ latestTrip.from_city }}</span>
        <span class="arrow">→</span>
        <span class="city">{{ latestTrip.to_city }}</span>
      </div>
      <div class="trip-meta">
        {{ latestTrip.travel_date }}
        <template v-if="latestTrip.depart_time">
          出发 {{ latestTrip.depart_time }}
        </template>
        <template v-if="latestTrip.flight_no">
          · {{ latestTrip.flight_no }}
        </template>
      </div>

      <!-- 自己行程的状态切换按钮 -->
      <div class="status-actions" v-if="isMyTrip(latestTrip)">
        <el-button
          v-for="s in statusOptions"
          :key="s.value"
          :type="latestTrip.status === s.value ? 'primary' : 'default'"
          size="small"
          round
          @click="changeStatus(latestTrip.id, s.value)"
        >
          {{ s.label }}
        </el-button>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="card empty-card" v-else>
      <span class="empty-icon">✈</span>
      <p>还没有行程，计划一次出发吧~</p>
      <el-button type="primary" plain @click="router.push('/trips/new')">添加行程</el-button>
    </div>

    <!-- 天气双城卡片 -->
    <WeatherCard />

    <!-- 快捷入口 -->
    <div class="quick-actions">
      <div class="action-item card" @click="router.push('/trips/new')">
        <el-icon size="28"><Promotion /></el-icon>
        <span>添加行程</span>
      </div>
      <div class="action-item card" @click="router.push('/monitor')">
        <el-icon size="28"><Tickets /></el-icon>
        <span>机票监控</span>
      </div>
      <div class="action-item card" @click="router.push('/messages')">
        <el-icon size="28"><ChatDotRound /></el-icon>
        <span>留言板</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Promotion, Tickets, ChatDotRound } from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';
import { useTripStore } from '@/stores/trip';
import WeatherCard from '@/components/WeatherCard.vue';

const router = useRouter();
const auth = useAuthStore();
const tripStore = useTripStore();

onMounted(() => tripStore.fetchTrips());

const latestTrip = computed(() =>
  tripStore.latestPartnerTrip() ||
  tripStore.myTrips[0] ||
  null
);

const statusOptions = [
  { value: 'preparing', label: '准备出发' },
  { value: 'on_way',    label: '行程中' },
  { value: 'arrived',   label: '已到达' },
] as const;

function isMyTrip(trip: { user_id: string }) {
  return trip.user_id === auth.user?.id;
}

function statusText(s: string) {
  const map: Record<string, string> = {
    preparing: '准备出发',
    on_way: '行程中 🚀',
    arrived: '已到达 ✓',
  };
  return map[s] || s;
}

function statusTagType(s: string): 'warning' | 'primary' | 'success' {
  const map: Record<string, 'warning' | 'primary' | 'success'> = {
    preparing: 'warning',
    on_way: 'primary',
    arrived: 'success',
  };
  return map[s] || 'primary';
}

async function changeStatus(tripId: string, status: 'preparing' | 'on_way' | 'arrived') {
  await tripStore.updateStatus(tripId, status);
}
</script>

<style scoped>
.welcome-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 8px;
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text);
}
.partner-badge {
  font-size: 12px;
  background: var(--color-primary-light);
  color: white;
  padding: 3px 10px;
  border-radius: 20px;
}
.status-card, .empty-card {
  margin: 8px 16px;
}
.status-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.status-label { font-size: 13px; color: var(--color-text-muted); }
.trip-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}
.city { font-size: 24px; font-weight: bold; color: var(--color-text); }
.arrow { font-size: 20px; color: var(--color-primary); }
.trip-meta { font-size: 13px; color: var(--color-text-muted); margin-bottom: 12px; }
.status-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.empty-card { text-align: center; padding: 40px 20px; }
.empty-icon { font-size: 40px; }
.empty-card p { color: var(--color-text-muted); margin: 12px 0 16px; }
.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 12px 16px;
}
.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px 12px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text);
  transition: transform 0.15s;
}
.action-item:active { transform: scale(0.96); }
.action-item .el-icon { color: var(--color-primary); }
</style>
