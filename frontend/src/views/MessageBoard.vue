<template>
  <div class="message-board">
    <!-- 顶部行程选择 -->
    <div class="trip-selector card">
      <span class="selector-label">关联行程</span>
      <el-select
        v-model="selectedTripId"
        placeholder="选择行程（可选）"
        clearable
        size="small"
        style="width: 200px"
      >
        <el-option
          v-for="trip in allTrips"
          :key="trip.id"
          :label="`${trip.from_city}→${trip.to_city} ${trip.travel_date}`"
          :value="trip.id"
        />
      </el-select>
    </div>

    <!-- 消息列表 -->
    <div class="message-list" ref="messageListRef">
      <div v-if="messages.length === 0" class="empty-messages">
        <span class="empty-icon">💌</span>
        <p>快给对方发一句话吧~</p>
      </div>
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="bubble-row"
        :class="msg.sender_id === auth.user?.id ? 'me' : 'partner'"
      >
        <div class="bubble">
          <div class="bubble-content">{{ msg.content }}</div>
          <div class="bubble-time">{{ formatTime(msg.sent_at) }}</div>
        </div>
      </div>
    </div>

    <!-- 预设短语 -->
    <div class="preset-bar">
      <el-button
        v-for="p in presets"
        :key="p.key"
        size="small"
        round
        plain
        @click="sendPreset(p)"
      >{{ p.label }}</el-button>
    </div>

    <!-- 输入框 -->
    <div class="input-area">
      <el-input
        v-model="inputContent"
        placeholder="说点什么..."
        :maxlength="500"
        @keydown.enter.exact.prevent="send"
      />
      <el-button type="primary" :loading="sending" @click="send">发送</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/stores/auth';
import { useTripStore } from '@/stores/trip';
import api from '@/api';

interface Message {
  id: string;
  trip_id: string | null;
  sender_id: string;
  content: string;
  is_preset: boolean;
  preset_key: string | null;
  sent_at: string;
}

const auth = useAuthStore();
const tripStore = useTripStore();

const selectedTripId = ref<string | null>(null);
const messages = ref<Message[]>([]);
const inputContent = ref('');
const sending = ref(false);
const messageListRef = ref<HTMLElement | null>(null);

let ws: WebSocket | null = null;

const allTrips = computed(() => [...tripStore.myTrips, ...tripStore.partnerTrips]);

const presets = [
  { key: 'safe',    label: '一路平安 ✈' },
  { key: 'miss',    label: '想你啦 🐰' },
  { key: 'arrive',  label: '到了记得说' },
  { key: 'care',    label: '注意保暖' },
  { key: 'love',    label: '爱你哦 💕' },
  { key: 'wait',    label: '等你回家' },
];

onMounted(async () => {
  await tripStore.fetchTrips();
  if (allTrips.value.length) {
    selectedTripId.value = allTrips.value[0].id;
  }
  connectWs();
  if (selectedTripId.value) {
    await loadMessages();
  }
});

onUnmounted(() => {
  ws?.close();
});

watch(selectedTripId, async () => {
  messages.value = [];
  if (selectedTripId.value) {
    await loadMessages();
  }
});

function connectWs() {
  const token = auth.token;
  if (!token) return;

  const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${protocol}://${location.host}/ws/messages?token=${token}`);

  ws.onmessage = (e) => {
    try {
      const msg = JSON.parse(e.data);
      if (msg.type === 'new_message') {
        const data = msg.data as Message;
        if (!selectedTripId.value || data.trip_id === selectedTripId.value) {
          messages.value.push(data);
          scrollToBottom();
        }
      }
    } catch { /* ignore */ }
  };

  ws.onclose = () => {
    // 5秒后重连
    setTimeout(connectWs, 5000);
  };
}

async function loadMessages() {
  if (!selectedTripId.value) return;
  try {
    const res = await api.get(`/messages/trip/${selectedTripId.value}`);
    messages.value = res.data;
    await nextTick();
    scrollToBottom();
  } catch {
    ElMessage.error('加载留言失败');
  }
}

async function send() {
  const content = inputContent.value.trim();
  if (!content) return;

  sending.value = true;
  try {
    const tripId = selectedTripId.value || (allTrips.value[0]?.id ?? null);
    if (!tripId) {
      ElMessage.warning('请先选择一个关联行程');
      return;
    }
    const res = await api.post(`/messages/trip/${tripId}`, { content });
    messages.value.push(res.data);
    inputContent.value = '';
    await nextTick();
    scrollToBottom();
  } catch {
    // api 拦截器已有提示
  } finally {
    sending.value = false;
  }
}

async function sendPreset(preset: { key: string; label: string }) {
  const tripId = selectedTripId.value || (allTrips.value[0]?.id ?? null);
  if (!tripId) {
    ElMessage.warning('请先选择一个关联行程');
    return;
  }
  try {
    const res = await api.post(`/messages/trip/${tripId}`, {
      content: preset.label,
      is_preset: true,
      preset_key: preset.key,
    });
    messages.value.push(res.data);
    await nextTick();
    scrollToBottom();
  } catch { /* ignore */ }
}

function scrollToBottom() {
  if (messageListRef.value) {
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight;
  }
}

function formatTime(ts: string) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
</script>

<style scoped>
.message-board {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--color-bg);
}
.trip-selector {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 12px 16px 0;
  padding: 12px 16px;
}
.selector-label {
  font-size: 13px;
  color: var(--color-text-muted);
  white-space: nowrap;
}
.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.empty-messages {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--color-text-muted);
  padding: 60px 20px;
}
.empty-icon { font-size: 40px; margin-bottom: 12px; }
.bubble-row {
  display: flex;
}
.bubble-row.me { justify-content: flex-end; }
.bubble-row.partner { justify-content: flex-start; }
.bubble {
  max-width: 72%;
}
.bubble-content {
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 15px;
  line-height: 1.5;
  word-break: break-word;
}
.me .bubble-content {
  background: var(--color-primary);
  color: white;
  border-bottom-right-radius: 4px;
}
.partner .bubble-content {
  background: white;
  color: var(--color-text);
  border-bottom-left-radius: 4px;
  box-shadow: 0 1px 6px rgba(0,0,0,0.08);
}
.bubble-time {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 4px;
  text-align: right;
}
.partner .bubble-time { text-align: left; }
.preset-bar {
  display: flex;
  gap: 8px;
  padding: 8px 16px;
  overflow-x: auto;
  background: white;
  border-top: 1px solid var(--color-border);
}
.preset-bar::-webkit-scrollbar { display: none; }
.input-area {
  display: flex;
  gap: 8px;
  padding: 10px 16px;
  padding-bottom: calc(10px + env(safe-area-inset-bottom));
  background: white;
  border-top: 1px solid var(--color-border);
}
</style>
