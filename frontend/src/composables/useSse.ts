import { ref } from 'vue';
import { ElNotification } from 'element-plus';
import { useAuthStore } from '@/stores/auth';
import { useTripStore } from '@/stores/trip';

let eventSource: EventSource | null = null;

export function useSse() {
  const connected = ref(false);

  function connect() {
    const auth = useAuthStore();
    if (!auth.token || eventSource) return;

    eventSource = new EventSource(`/api/sse/events?token=${auth.token}`);

    eventSource.onopen = () => { connected.value = true; };

    eventSource.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        handleMessage(msg);
      } catch { /* ignore */ }
    };

    eventSource.onerror = () => {
      connected.value = false;
      eventSource?.close();
      eventSource = null;
      // 5秒后自动重连
      setTimeout(connect, 5000);
    };
  }

  function disconnect() {
    eventSource?.close();
    eventSource = null;
    connected.value = false;
  }

  return { connected, connect, disconnect };
}

function handleMessage(msg: { type: string; data: Record<string, unknown> }) {
  const tripStore = useTripStore();

  switch (msg.type) {
    case 'trip_status_changed':
      tripStore.updateTripStatus(msg.data.trip as { id: string; status: string });
      ElNotification({
        title: '行程更新',
        message: msg.data.message as string,
        type: 'success',
        duration: 5000,
      });
      break;

    case 'trip_created':
      tripStore.fetchTrips();
      ElNotification({ title: '新行程', message: '对方添加了一条新行程', type: 'info' });
      break;

    case 'low_price_alert':
      ElNotification({
        title: '特价机票提醒 ✈',
        message: msg.data.message as string,
        type: 'warning',
        duration: 10000,
      });
      break;

    case 'reminder_trigger':
      ElNotification({
        title: '出发提醒 ❤',
        message: (msg.data.content as string).split('\n')[0],
        type: 'info',
        duration: 8000,
      });
      break;
  }
}
