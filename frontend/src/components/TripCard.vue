<template>
  <div class="trip-card card">
    <div class="card-header">
      <div class="trip-summary">
        <span class="city">{{ trip.from_city }}</span>
        <span class="arrow">→</span>
        <span class="city">{{ trip.to_city }}</span>
      </div>
      <el-tag :type="statusTagType(trip.status)" round size="small">
        {{ statusText(trip.status) }}
      </el-tag>
    </div>

    <div class="trip-meta">
      <el-icon size="13"><Calendar /></el-icon> {{ trip.travel_date }}
      <template v-if="trip.depart_time"> · {{ trip.depart_time }}</template>
      <template v-if="trip.flight_no"> · {{ trip.flight_no }}</template>
      <el-tag type="info" size="small" style="margin-left: 6px">
        {{ transportLabel(trip.transport_type) }}
      </el-tag>
    </div>

    <div class="trip-note" v-if="trip.note">{{ trip.note }}</div>

    <!-- 状态切换按钮（仅自己的行程） -->
    <div class="status-actions" v-if="editable">
      <el-button
        v-for="s in statusOptions"
        :key="s.value"
        :type="trip.status === s.value ? 'primary' : 'default'"
        size="small"
        round
        @click="$emit('status-change', s.value)"
      >{{ s.label }}</el-button>

      <el-button
        size="small"
        plain
        round
        @click="$router.push(`/trips/${trip.id}/edit`)"
      >
        <el-icon><Edit /></el-icon>
      </el-button>

      <el-button
        size="small"
        type="danger"
        plain
        round
        @click="$emit('delete')"
      >
        <el-icon><Delete /></el-icon>
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Calendar, Edit, Delete } from '@element-plus/icons-vue';

interface Trip {
  id: string;
  user_id: string;
  transport_type: 'flight' | 'train' | 'car';
  flight_no?: string;
  from_city: string;
  to_city: string;
  travel_date: string;
  depart_time?: string;
  arrive_time?: string;
  status: 'preparing' | 'on_way' | 'arrived';
  note?: string;
}

defineProps<{
  trip: Trip;
  editable: boolean;
}>();

defineEmits<{
  delete: [];
  'status-change': [status: 'preparing' | 'on_way' | 'arrived'];
}>();

const statusOptions = [
  { value: 'preparing', label: '准备出发' },
  { value: 'on_way',    label: '行程中' },
  { value: 'arrived',   label: '已到达' },
] as const;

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

function transportLabel(t: string) {
  const map: Record<string, string> = { flight: '✈ 飞机', train: '🚄 高铁', car: '🚗 自驾' };
  return map[t] || t;
}
</script>

<style scoped>
.trip-card {
  margin: 10px 0;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.trip-summary { display: flex; align-items: center; gap: 10px; }
.city { font-size: 20px; font-weight: bold; color: var(--color-text); }
.arrow { font-size: 16px; color: var(--color-primary); }
.trip-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--color-text-muted);
  margin-bottom: 6px;
}
.trip-note {
  font-size: 13px;
  color: var(--color-text-muted);
  margin-bottom: 10px;
  padding: 6px 10px;
  background: var(--color-bg);
  border-radius: 8px;
}
.status-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
</style>
