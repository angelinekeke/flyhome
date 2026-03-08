<template>
  <div class="page-content">
    <div class="page-header">
      <el-button text @click="router.back()">
        <el-icon><ArrowLeft /></el-icon> 返回
      </el-button>
      <h2 class="page-title">{{ isEdit ? '编辑行程' : '新建行程' }}</h2>
      <div style="width: 60px"></div>
    </div>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      class="trip-form card"
    >
      <el-form-item label="出发城市" prop="from_city">
        <el-input v-model="form.from_city" placeholder="如：成都" maxlength="20" />
      </el-form-item>

      <el-form-item label="目的城市" prop="to_city">
        <el-input v-model="form.to_city" placeholder="如：武汉" maxlength="20" />
      </el-form-item>

      <el-form-item label="出行方式" prop="transport_type">
        <el-radio-group v-model="form.transport_type">
          <el-radio-button value="flight">✈ 飞机</el-radio-button>
          <el-radio-button value="train">🚄 高铁</el-radio-button>
          <el-radio-button value="car">🚗 自驾</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="出行日期" prop="travel_date">
        <el-date-picker
          v-model="form.travel_date"
          type="date"
          placeholder="选择日期"
          value-format="YYYY-MM-DD"
          style="width: 100%"
        />
      </el-form-item>

      <el-row :gutter="12">
        <el-col :span="12">
          <el-form-item label="出发时间">
            <el-time-picker
              v-model="form.depart_time"
              placeholder="出发"
              format="HH:mm"
              value-format="HH:mm"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="到达时间">
            <el-time-picker
              v-model="form.arrive_time"
              placeholder="到达"
              format="HH:mm"
              value-format="HH:mm"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item v-if="form.transport_type === 'flight'" label="航班号">
        <el-input v-model="form.flight_no" placeholder="如：MU8888" maxlength="10" />
      </el-form-item>

      <el-form-item label="备注">
        <el-input
          v-model="form.note"
          type="textarea"
          :rows="2"
          placeholder="行程备注（可选）"
          maxlength="200"
        />
      </el-form-item>
    </el-form>

    <!-- 提醒列表（仅查看已有行程时展示）-->
    <div v-if="isEdit" class="reminders-section card">
      <div class="section-header">
        <span>行程提醒</span>
        <el-button size="small" type="primary" plain @click="showReminderInput = !showReminderInput">
          + 添加提醒
        </el-button>
      </div>

      <div v-if="showReminderInput" class="reminder-input-row">
        <el-input
          v-model="newReminder"
          placeholder="提醒内容（如：记得带充电宝）"
          size="small"
          maxlength="100"
          style="flex: 1"
        />
        <el-button size="small" type="primary" @click="addReminder">添加</el-button>
      </div>

      <div v-if="reminders.length" class="reminder-list">
        <div v-for="r in reminders" :key="r.id" class="reminder-item">
          <el-icon size="14"><Bell /></el-icon>
          <span class="reminder-content">{{ r.content }}</span>
          <span class="reminder-meta">{{ r.creator_nickname }}</span>
        </div>
      </div>
      <p v-else class="reminder-empty">暂无提醒</p>
    </div>

    <div class="form-footer">
      <el-button type="primary" :loading="submitting" round @click="submit" style="width: 100%">
        {{ isEdit ? '保存修改' : '创建行程' }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Bell } from '@element-plus/icons-vue';
import type { FormInstance, FormRules } from 'element-plus';
import { useTripStore } from '@/stores/trip';
import api from '@/api';

interface Reminder {
  id: string;
  content: string;
  creator_nickname: string;
  created_at: string;
}

const router = useRouter();
const route = useRoute();
const tripStore = useTripStore();

const tripId = computed(() => route.params.id as string | undefined);
const isEdit = computed(() => !!tripId.value);

const formRef = ref<FormInstance>();
const submitting = ref(false);
const showReminderInput = ref(false);
const newReminder = ref('');
const reminders = ref<Reminder[]>([]);

const form = reactive({
  from_city: '',
  to_city: '',
  transport_type: 'flight' as 'flight' | 'train' | 'car',
  travel_date: '',
  depart_time: '',
  arrive_time: '',
  flight_no: '',
  note: '',
  status: 'preparing' as 'preparing' | 'on_way' | 'arrived',
});

const rules: FormRules = {
  from_city: [{ required: true, message: '请填写出发城市', trigger: 'blur' }],
  to_city:   [{ required: true, message: '请填写目的城市', trigger: 'blur' }],
  travel_date: [{ required: true, message: '请选择出行日期', trigger: 'change' }],
};

onMounted(async () => {
  if (isEdit.value && tripId.value) {
    // 从 store 中找已有行程数据填充
    await tripStore.fetchTrips();
    const existing = tripStore.myTrips.find((t) => t.id === tripId.value);
    if (existing) {
      Object.assign(form, {
        from_city:      existing.from_city,
        to_city:        existing.to_city,
        transport_type: existing.transport_type,
        travel_date:    existing.travel_date,
        depart_time:    existing.depart_time || '',
        arrive_time:    existing.arrive_time || '',
        flight_no:      existing.flight_no || '',
        note:           existing.note || '',
        status:         existing.status,
      });
    }
    // 加载提醒
    try {
      const res = await api.get(`/reminders/trip/${tripId.value}`);
      reminders.value = res.data;
    } catch { /* ignore */ }
  }
});

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitting.value = true;
  try {
    if (isEdit.value && tripId.value) {
      // 编辑：只更新状态（行程信息不允许修改已有行程）
      await tripStore.updateStatus(tripId.value, form.status);
      ElMessage.success('已保存');
    } else {
      await tripStore.createTrip({
        from_city:      form.from_city,
        to_city:        form.to_city,
        transport_type: form.transport_type,
        travel_date:    form.travel_date,
        depart_time:    form.depart_time || undefined,
        arrive_time:    form.arrive_time || undefined,
        flight_no:      form.flight_no || undefined,
        note:           form.note || undefined,
        status:         'preparing',
      });
      ElMessage.success('行程已创建');
    }
    router.push('/trips');
  } finally {
    submitting.value = false;
  }
}

async function addReminder() {
  const content = newReminder.value.trim();
  if (!content || !tripId.value) return;
  try {
    const res = await api.post(`/reminders/trip/${tripId.value}`, { content });
    reminders.value.unshift(res.data);
    newReminder.value = '';
    showReminderInput.value = false;
    ElMessage.success('提醒已添加');
  } catch { /* ignore */ }
}
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 8px 0;
}
.page-title {
  margin: 0;
  font-size: 17px;
}
.trip-form {
  margin: 12px 16px;
  padding: 20px;
}
.reminders-section {
  margin: 0 16px 12px;
  padding: 16px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 500;
}
.reminder-input-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.reminder-list { display: flex; flex-direction: column; gap: 8px; }
.reminder-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  padding: 8px 0;
  border-bottom: 1px solid var(--color-border);
}
.reminder-item:last-child { border-bottom: none; }
.reminder-content { flex: 1; color: var(--color-text); }
.reminder-meta { font-size: 11px; color: var(--color-text-muted); }
.reminder-empty { color: var(--color-text-muted); font-size: 13px; text-align: center; margin: 8px 0; }
.form-footer {
  padding: 8px 16px 16px;
}
</style>
