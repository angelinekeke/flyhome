import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login',    name: 'Login',    component: () => import('@/views/Login.vue'),   meta: { guest: true } },
    { path: '/register', name: 'Register', component: () => import('@/views/Register.vue'), meta: { guest: true } },
    { path: '/bind',     name: 'Bind',     component: () => import('@/views/Bind.vue'),    meta: { auth: true } },
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { auth: true },
      children: [
        { path: '',         name: 'Home',          component: () => import('@/views/Home.vue') },
        { path: 'trips',    name: 'TripList',      component: () => import('@/views/TripList.vue') },
        { path: 'trips/new',name: 'TripForm',      component: () => import('@/views/TripForm.vue') },
        { path: 'trips/:id/edit', name: 'TripEdit', component: () => import('@/views/TripForm.vue') },
        { path: 'monitor',  name: 'FlightMonitor', component: () => import('@/views/FlightMonitor.vue') },
        { path: 'messages', name: 'MessageBoard',  component: () => import('@/views/MessageBoard.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

// 路由守卫
router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.auth && !auth.token) return '/login';
  if (to.meta.guest && auth.token) return '/';
});

export default router;
