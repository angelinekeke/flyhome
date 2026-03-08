<template>
  <div class="auth-page">
    <div class="auth-card card">
      <div class="auth-header">
        <span class="logo">🐰</span>
        <h1>兔兔行程助手</h1>
        <p>兔卜之家专用</p>
      </div>

      <el-form :model="form" :rules="rules" ref="formRef" size="large" @submit.prevent="handleLogin">
        <el-form-item prop="email">
          <el-input v-model="form.email" placeholder="邮箱" :prefix-icon="Message" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="密码"
            :prefix-icon="Lock" show-password @keyup.enter="handleLogin" />
        </el-form-item>
        <el-button type="primary" class="submit-btn" :loading="loading" @click="handleLogin">
          登录
        </el-button>
      </el-form>

      <div class="auth-footer">
        还没有账号？<router-link to="/register">立即注册</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { Message, Lock } from '@element-plus/icons-vue';
import type { FormInstance } from 'element-plus';
import { useAuthStore } from '@/stores/auth';
import { useSse } from '@/composables/useSse';

const router = useRouter();
const auth = useAuthStore();
const { connect } = useSse();
const formRef = ref<FormInstance>();
const loading = ref(false);

const form = reactive({ email: '', password: '' });

const rules = {
  email:    [{ required: true, type: 'email' as const, message: '请输入正确的邮箱', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少6位', trigger: 'blur' }],
};

async function handleLogin() {
  if (!await formRef.value?.validate().catch(() => false)) return;
  loading.value = true;
  try {
    await auth.login(form.email, form.password);
    connect();
    router.push(auth.isBound ? '/' : '/bind');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #fff8f5 0%, #ffe4d6 100%);
  padding: 20px;
}
.auth-card {
  width: 100%;
  max-width: 380px;
  padding: 40px 32px;
}
.auth-header {
  text-align: center;
  margin-bottom: 32px;
}
.logo { font-size: 48px; }
.auth-header h1 {
  margin: 8px 0 4px;
  font-size: 22px;
  color: var(--color-primary-dark);
}
.auth-header p {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-muted);
}
.submit-btn { width: 100%; margin-top: 8px; }
.auth-footer {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
  color: var(--color-text-muted);
}
.auth-footer a { color: var(--color-primary); text-decoration: none; }
</style>
