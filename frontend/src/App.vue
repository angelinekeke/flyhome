<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useSse } from '@/composables/useSse';

const auth = useAuthStore();
const { connect } = useSse();

onMounted(async () => {
  if (auth.token) {
    await auth.fetchMe();
    connect();
  }
});
</script>
