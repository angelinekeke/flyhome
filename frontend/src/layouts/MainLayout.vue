<template>
  <div class="layout">
    <div class="main-content">
      <router-view />
    </div>
    <nav class="bottom-nav">
      <router-link
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        active-class="active"
        :exact="item.to === '/'"
      >
        <el-icon size="22"><component :is="item.icon" /></el-icon>
        <span>{{ item.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { House, Promotion, Tickets, ChatDotRound } from '@element-plus/icons-vue';

const navItems = [
  { to: '/',         icon: House,         label: '首页' },
  { to: '/trips',    icon: Promotion,     label: '行程' },
  { to: '/monitor',  icon: Tickets,       label: '机票' },
  { to: '/messages', icon: ChatDotRound,  label: '留言' },
];
</script>

<style scoped>
.layout { display: flex; flex-direction: column; min-height: 100vh; }
.main-content { flex: 1; overflow-y: auto; }
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: white;
  border-top: 1px solid var(--color-border);
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 100;
}
.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 0 6px;
  text-decoration: none;
  color: var(--color-text-muted);
  font-size: 11px;
  gap: 3px;
  transition: color 0.15s;
}
.nav-item.active {
  color: var(--color-primary);
}
</style>
