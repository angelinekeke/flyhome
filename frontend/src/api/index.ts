import axios from 'axios';
import { ElMessage } from 'element-plus';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

// 请求拦截：自动附加 token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 响应拦截：统一错误提示
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.message || '网络信号不太好，稍后再试~';

    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
      return Promise.reject(err);
    }

    ElMessage.error(message);
    return Promise.reject(err);
  }
);

export default api;
