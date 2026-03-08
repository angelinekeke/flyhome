<template>
  <div class="page-content">
    <div class="page-header">
      <h2 class="page-title">机票监控</h2>
      <el-button size="small" plain round @click="settingsVisible = true">
        <el-icon><Setting /></el-icon> 设置
      </el-button>
    </div>

    <!-- 路线切换 -->
    <div class="route-switch card">
      <el-button
        :type="currentRoute === 'CTU-WUH' ? 'primary' : 'default'"
        round size="small"
        @click="switchRoute('CTU-WUH')"
      >成都 → 武汉</el-button>
      <el-icon class="switch-icon"><Sort /></el-icon>
      <el-button
        :type="currentRoute === 'WUH-CTU' ? 'primary' : 'default'"
        round size="small"
        @click="switchRoute('WUH-CTU')"
      >武汉 → 成都</el-button>
    </div>

    <!-- 阈值提示 -->
    <div class="threshold-tip" v-if="priceData">
      <el-icon><Bell /></el-icon>
      低价预警：¥{{ priceData.threshold }} 以下
      <span class="update-time" v-if="lastUpdated">· 更新于 {{ lastUpdated }}</span>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="loading-wrap">
      <el-skeleton :rows="5" animated />
    </div>

    <!-- 无数据 -->
    <div v-else-if="!priceData || priceData.prices.length === 0" class="empty-wrap card">
      <span class="empty-icon">🔍</span>
      <p>暂无价格数据，系统将每30分钟自动更新</p>
    </div>

    <!-- 日历矩阵 -->
    <template v-else>
      <div class="calendar-grid card">
        <div
          v-for="item in priceData.prices"
          :key="item.date"
          class="calendar-cell"
          :class="getCellClass(item)"
          @click="showDetail(item)"
        >
          <div class="cell-date">{{ formatDay(item.date) }}</div>
          <div class="cell-price">¥{{ item.lowest_price }}</div>
          <div class="cell-dot" v-if="item.is_low_price"></div>
        </div>
      </div>

      <!-- 图例 -->
      <div class="legend">
        <span class="legend-item low"><span class="dot"></span>低价</span>
        <span class="legend-item normal"><span class="dot"></span>普通</span>
        <span class="legend-item high"><span class="dot"></span>较贵</span>
      </div>
    </template>

    <!-- 价格详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      :title="`${selectedItem?.date} 最低价`"
      width="88%"
      :show-close="true"
      align-center
    >
      <template v-if="selectedItem">
        <div class="detail-price">¥{{ selectedItem.lowest_price }}</div>
        <div class="detail-row" v-if="selectedItem.airline">
          <span class="detail-label">航司</span>
          <span>{{ selectedItem.airline }}</span>
        </div>
        <div class="detail-row" v-if="selectedItem.flight_no">
          <span class="detail-label">航班号</span>
          <span>{{ selectedItem.flight_no }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">价格类型</span>
          <el-tag :type="selectedItem.is_low_price ? 'success' : 'warning'" size="small">
            {{ selectedItem.is_low_price ? '低价！' : '普通' }}
          </el-tag>
        </div>
      </template>
      <template #footer>
        <el-button
          v-if="selectedItem?.booking_url"
          type="primary"
          round
          @click="openBooking"
          style="width: 100%"
        >
          去购票 →
        </el-button>
        <el-button v-else type="primary" plain round @click="detailVisible = false" style="width: 100%">
          关闭
        </el-button>
      </template>
    </el-dialog>

    <!-- 监控设置弹窗 -->
    <el-dialog v-model="settingsVisible" title="监控设置" width="88%" align-center>
      <el-form label-position="top">
        <el-form-item label="低价预警阈值（元）">
          <el-input-number
            v-model="settingsForm.price_threshold"
            :min="100"
            :max="3000"
            :step="50"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="监控开关">
          <el-switch v-model="settingsForm.is_active" active-text="开启" inactive-text="关闭" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="settingsVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingSettings" @click="saveSettings">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { Setting, Bell, Sort } from '@element-plus/icons-vue';
import api from '@/api';

interface PriceItem {
  date: string;
  lowest_price: number;
  airline: string;
  flight_no: string;
  booking_url: string;
  is_low_price: boolean;
  fetched_at: string;
}

interface PriceData {
  route: string;
  threshold: number;
  prices: PriceItem[];
  updated_at: string | null;
}

const currentRoute = ref('CTU-WUH');
const loading = ref(false);
const priceData = ref<PriceData | null>(null);

const detailVisible = ref(false);
const selectedItem = ref<PriceItem | null>(null);

const settingsVisible = ref(false);
const savingSettings = ref(false);
const settingsForm = reactive({ price_threshold: 500, is_active: true });

const lastUpdated = computed(() => {
  if (!priceData.value?.updated_at) return null;
  const diff = Math.floor((Date.now() - new Date(priceData.value.updated_at).getTime()) / 60000);
  if (diff < 1) return '刚刚';
  if (diff < 60) return `${diff} 分钟前`;
  return `${Math.floor(diff / 60)} 小时前`;
});

onMounted(async () => {
  await loadSettings();
  await loadPrices();
});

async function loadSettings() {
  try {
    const res = await api.get('/monitor/settings');
    settingsForm.price_threshold = res.data.price_threshold;
    settingsForm.is_active = res.data.is_active;
  } catch { /* ignore */ }
}

async function loadPrices() {
  loading.value = true;
  try {
    const res = await api.get(`/monitor/prices?route=${currentRoute.value}`);
    priceData.value = res.data;
  } catch {
    priceData.value = null;
  } finally {
    loading.value = false;
  }
}

async function switchRoute(route: string) {
  if (currentRoute.value === route) return;
  currentRoute.value = route;
  await loadPrices();
}

async function saveSettings() {
  savingSettings.value = true;
  try {
    await api.put('/monitor/settings', {
      from_city: currentRoute.value.split('-')[0],
      to_city:   currentRoute.value.split('-')[1],
      price_threshold: settingsForm.price_threshold,
      is_active: settingsForm.is_active,
    });
    ElMessage.success('设置已保存');
    settingsVisible.value = false;
    await loadPrices();
  } finally {
    savingSettings.value = false;
  }
}

function showDetail(item: PriceItem) {
  selectedItem.value = item;
  detailVisible.value = true;
}

function openBooking() {
  if (selectedItem.value?.booking_url) {
    window.open(selectedItem.value.booking_url, '_blank');
  }
}

function formatDay(dateStr: string) {
  const d = new Date(dateStr);
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${d.getMonth() + 1}/${d.getDate()}\n周${weekdays[d.getDay()]}`;
}

function getCellClass(item: PriceItem) {
  if (!priceData.value) return '';
  const prices = priceData.value.prices.map((p) => p.lowest_price);
  const max = Math.max(...prices);
  const min = Math.min(...prices);
  const mid = (max + min) / 2;

  if (item.is_low_price) return 'cell-low';
  if (item.lowest_price > mid) return 'cell-high';
  return 'cell-normal';
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 0;
}
.page-title { margin: 0; font-size: 18px; }
.route-switch {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 12px 16px 0;
  padding: 12px;
}
.switch-icon { color: var(--color-text-muted); }
.threshold-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-muted);
  padding: 8px 20px;
}
.update-time { margin-left: 4px; }
.loading-wrap { padding: 16px; }
.empty-wrap {
  text-align: center;
  padding: 48px 20px;
  margin: 12px 16px;
}
.empty-icon { font-size: 36px; }
.empty-wrap p { color: var(--color-text-muted); margin-top: 12px; }

/* 日历矩阵 */
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin: 0 16px;
  padding: 16px;
}
.calendar-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 4px;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.12s;
  position: relative;
  border: 1.5px solid transparent;
}
.calendar-cell:active { transform: scale(0.94); }
.cell-date {
  font-size: 11px;
  color: var(--color-text-muted);
  white-space: pre-line;
  text-align: center;
  line-height: 1.4;
  margin-bottom: 4px;
}
.cell-price {
  font-size: 13px;
  font-weight: 600;
}
.cell-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-success);
  margin-top: 3px;
}

.cell-low {
  background: #f0faf0;
  border-color: var(--color-success);
}
.cell-low .cell-price { color: var(--color-success); }

.cell-normal {
  background: #fff8f5;
  border-color: var(--color-border);
}
.cell-normal .cell-price { color: var(--color-text); }

.cell-high {
  background: #fff5f0;
  border-color: #ffcbb0;
}
.cell-high .cell-price { color: var(--color-warning); }

/* 图例 */
.legend {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 12px 16px 4px;
  font-size: 12px;
  color: var(--color-text-muted);
}
.legend-item { display: flex; align-items: center; gap: 5px; }
.legend-item .dot {
  width: 8px; height: 8px; border-radius: 50%;
}
.legend-item.low .dot { background: var(--color-success); }
.legend-item.normal .dot { background: var(--color-primary-light); }
.legend-item.high .dot { background: var(--color-warning); }

/* 详情弹窗 */
.detail-price {
  font-size: 40px;
  font-weight: bold;
  color: var(--color-primary);
  text-align: center;
  margin-bottom: 20px;
}
.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
  font-size: 14px;
}
.detail-row:last-child { border-bottom: none; }
.detail-label { color: var(--color-text-muted); }
</style>
