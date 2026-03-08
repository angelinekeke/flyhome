<template>
  <div class="page-content">
    <div class="page-header">
      <h2 class="page-title">行程</h2>
      <el-button type="primary" round size="small" @click="router.push('/trips/new')">
        <el-icon><Plus /></el-icon> 新建
      </el-button>
    </div>

    <el-tabs v-model="activeTab" class="trip-tabs">
      <el-tab-pane label="我的行程" name="mine">
        <div v-if="tripStore.loading" class="loading-wrap">
          <el-skeleton :rows="3" animated />
        </div>
        <template v-else-if="tripStore.myTrips.length">
          <TripCard
            v-for="trip in tripStore.myTrips"
            :key="trip.id"
            :trip="trip"
            :editable="true"
            @delete="confirmDelete(trip.id)"
            @status-change="tripStore.updateStatus(trip.id, $event)"
          />
        </template>
        <div v-else class="empty-wrap card">
          <span class="empty-icon">✈</span>
          <p>还没有行程</p>
          <el-button type="primary" plain @click="router.push('/trips/new')">添加行程</el-button>
        </div>
      </el-tab-pane>

      <el-tab-pane :label="`${auth.partnerNickname}的行程`" name="partner">
        <template v-if="tripStore.partnerTrips.length">
          <TripCard
            v-for="trip in tripStore.partnerTrips"
            :key="trip.id"
            :trip="trip"
            :editable="false"
          />
        </template>
        <div v-else class="empty-wrap card">
          <span class="empty-icon">💕</span>
          <p>{{ auth.partnerNickname }}还没有行程</p>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessageBox, ElMessage } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';
import { useTripStore } from '@/stores/trip';
import TripCard from '@/components/TripCard.vue';

const router = useRouter();
const auth = useAuthStore();
const tripStore = useTripStore();
const activeTab = ref('mine');

onMounted(() => tripStore.fetchTrips());

async function confirmDelete(tripId: string) {
  try {
    await ElMessageBox.confirm('确认删除这条行程？', '删除行程', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await tripStore.deleteTrip(tripId);
    ElMessage.success('行程已删除');
  } catch {
    // 用户取消
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 0;
}
.page-title {
  margin: 0;
  font-size: 18px;
  color: var(--color-text);
}
.trip-tabs {
  padding: 0 16px;
}
.empty-wrap {
  text-align: center;
  padding: 48px 20px;
  margin-top: 12px;
}
.empty-icon { font-size: 40px; }
.empty-wrap p { color: var(--color-text-muted); margin: 12px 0 16px; }
.loading-wrap { padding: 16px 0; }
</style>
