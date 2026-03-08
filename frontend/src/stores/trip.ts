import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/api';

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
  owner_nickname: string;
  owner_role: string;
  created_at: string;
}

export const useTripStore = defineStore('trip', () => {
  const myTrips = ref<Trip[]>([]);
  const partnerTrips = ref<Trip[]>([]);
  const loading = ref(false);

  async function fetchTrips() {
    loading.value = true;
    try {
      const res = await api.get('/trips');
      myTrips.value = res.data.mine;
      partnerTrips.value = res.data.partner;
    } finally {
      loading.value = false;
    }
  }

  async function createTrip(data: Omit<Trip, 'id' | 'user_id' | 'owner_nickname' | 'owner_role' | 'created_at'>) {
    const res = await api.post('/trips', data);
    myTrips.value.unshift(res.data);
    return res.data;
  }

  async function updateStatus(tripId: string, status: Trip['status']) {
    const res = await api.patch(`/trips/${tripId}/status`, { status });
    const idx = myTrips.value.findIndex((t) => t.id === tripId);
    if (idx !== -1) myTrips.value[idx] = res.data;
    return res.data;
  }

  async function deleteTrip(tripId: string) {
    await api.delete(`/trips/${tripId}`);
    myTrips.value = myTrips.value.filter((t) => t.id !== tripId);
  }

  // 供 SSE 调用的本地更新
  function updateTripStatus(update: { id: string; status: string }) {
    const trip = [...myTrips.value, ...partnerTrips.value].find((t) => t.id === update.id);
    if (trip) trip.status = update.status as Trip['status'];
  }

  // 最新一条伴侣行程（首页展示）
  const latestPartnerTrip = () =>
    partnerTrips.value.find(
      (t) => t.status !== 'arrived' || t.travel_date >= new Date().toISOString().split('T')[0]
    ) || partnerTrips.value[0] || null;

  return { myTrips, partnerTrips, loading, fetchTrips, createTrip, updateStatus, deleteTrip, updateTripStatus, latestPartnerTrip };
});
