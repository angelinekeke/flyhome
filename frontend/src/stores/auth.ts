import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/api';

interface User {
  id: string;
  nickname: string;
  role: 'husband' | 'wife';
  bind_code: string;
  partner: { id: string; nickname: string; role: string } | null;
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'));
  const user = ref<User | null>(null);

  const isLoggedIn = computed(() => !!token.value);
  const isBound = computed(() => !!user.value?.partner);
  const partnerNickname = computed(() => user.value?.partner?.nickname || '对方');

  function setToken(t: string) {
    token.value = t;
    localStorage.setItem('token', t);
  }

  function setUser(u: User) {
    user.value = u;
  }

  async function login(email: string, password: string) {
    const res = await api.post('/auth/login', { email, password });
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }

  async function register(data: {
    nickname: string;
    email: string;
    password: string;
    role: 'husband' | 'wife';
  }) {
    const res = await api.post('/auth/register', data);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  }

  async function fetchMe() {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
    } catch {
      logout();
    }
  }

  async function bind(bindCode: string) {
    const res = await api.post('/auth/bind', { bind_code: bindCode });
    if (user.value) {
      user.value.partner = res.data.partner;
    }
    return res.data;
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('token');
  }

  return { token, user, isLoggedIn, isBound, partnerNickname, login, register, fetchMe, bind, logout };
});
