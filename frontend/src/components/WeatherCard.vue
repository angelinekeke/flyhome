<template>
  <div class="weather-card card" v-loading="loading">
    <div class="card-title">两地天气</div>
    <div class="weather-grid" v-if="weather">
      <div class="city-weather" v-for="(data, city) in weather" :key="city">
        <!-- 城市名 + 天气状况 -->
        <div class="city-header">
          <span class="city-name">{{ data.city }}</span>
          <span class="condition">{{ data.condition }}</span>
        </div>

        <!-- 当前温度 -->
        <div class="temp-row">
          <span class="temp">{{ data.temp }}°</span>
          <span class="temp-range" v-if="data.daily?.[0]">
            {{ data.daily[0].high }}° / {{ data.daily[0].low }}°
          </span>
        </div>

        <!-- 穿衣建议 -->
        <div class="advice">{{ data.advice }}</div>

        <!-- 3天预报 -->
        <div class="forecast" v-if="data.daily?.length">
          <div class="forecast-row" v-for="(day, i) in data.daily" :key="i">
            <span class="forecast-day">{{ i === 0 ? '今天' : i === 1 ? '明天' : '后天' }}</span>
            <span class="forecast-cond">{{ day.condition }}</span>
            <span class="forecast-temp">
              <span class="high">{{ day.high }}°</span>
              <span class="sep">/</span>
              <span class="low">{{ day.low }}°</span>
            </span>
          </div>
        </div>
      </div>
    </div>
    <div v-if="weather" class="updated-at">更新于 {{ updatedAgo }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import api from '@/api';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

interface DailyForecast {
  date: string;
  week: string;
  condition: string;
  high: number;
  low: number;
  wind: string;
}

interface CityWeather {
  city: string;
  temp: number;
  feels_like: number;
  condition: string;
  icon: string;
  humidity: number;
  wind: string;
  advice: string;
  daily: DailyForecast[];
  updated_at: string;
}

const weather = ref<Record<string, CityWeather> | null>(null);
const loading = ref(false);
const fetchedAt = ref<string | null>(null);

const updatedAgo = computed(() =>
  fetchedAt.value ? dayjs(fetchedAt.value).fromNow() : ''
);

onMounted(async () => {
  loading.value = true;
  try {
    const res = await api.get('/weather?cities=WUH,CTU');
    weather.value = res.data;
    fetchedAt.value = Object.values(res.data as Record<string, CityWeather>)[0]?.updated_at || null;
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.weather-card {
  margin: 12px 16px;
  min-height: 80px;
}
.card-title {
  font-size: 13px;
  color: var(--color-text-muted);
  margin-bottom: 12px;
}
.weather-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.city-weather {
  background: var(--color-bg);
  border-radius: 12px;
  padding: 12px;
}
.city-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.city-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}
.condition {
  font-size: 12px;
  color: var(--color-text-muted);
}
.temp-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
}
.temp {
  font-size: 30px;
  font-weight: bold;
  color: var(--color-primary-dark);
  line-height: 1;
}
.temp-range {
  font-size: 13px;
  color: var(--color-text-muted);
}
.advice {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-bottom: 10px;
  line-height: 1.4;
}
.forecast {
  border-top: 1px solid var(--color-border, #f0e8e0);
  padding-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.forecast-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
}
.forecast-day {
  color: var(--color-text-muted);
  width: 28px;
}
.forecast-cond {
  flex: 1;
  color: var(--color-text);
  text-align: center;
}
.forecast-temp {
  display: flex;
  gap: 3px;
  align-items: center;
}
.high {
  color: var(--color-primary-dark);
  font-weight: 500;
}
.sep {
  color: var(--color-text-muted);
}
.low {
  color: var(--color-text-muted);
}
.updated-at {
  font-size: 11px;
  color: var(--color-text-muted);
  text-align: right;
  margin-top: 8px;
}
</style>
