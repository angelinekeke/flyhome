<template>
  <div class="auth-page">
    <div class="auth-card card">
      <div class="auth-header">
        <span class="logo">🐰</span>
        <h1>创建账号</h1>
        <p>加入兔兔行程助手</p>
      </div>

      <el-form :model="form" :rules="rules" ref="formRef" size="large">
        <el-form-item prop="nickname">
          <el-input v-model="form.nickname" placeholder="昵称（如：兔兔 / 卜卜）" :prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="email">
          <el-input v-model="form.email" placeholder="邮箱" :prefix-icon="Message" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="密码（至少6位）"
            :prefix-icon="Lock" show-password />
        </el-form-item>
        <el-form-item prop="role" label="我的角色">
          <el-radio-group v-model="form.role" class="role-group">
            <el-radio-button value="husband">🐰 兔兔（出行方）</el-radio-button>
            <el-radio-button value="wife">💕 卜卜（守候方）</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-button type="primary" class="submit-btn" :loading="loading" @click="handleRegister">
          注册
        </el-button>
      </el-form>

      <div class="auth-footer">
        已有账号？<router-link to="/login">直接登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { User, Message, Lock } from '@element-plus/icons-vue';
import type { FormInstance } from 'element-plus';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const auth = useAuthStore();
const formRef = ref<FormInstance>();
const loading = ref(false);

const form = reactive({
  nickname: '',
  email: '',
  password: '',
  role: 'husband' as 'husband' | 'wife',
});

const rules = {
  nickname: [{ required: true, min: 1, max: 20, message: '昵称不能为空', trigger: 'blur' }],
  email:    [{ required: true, type: 'email' as const, message: '请输入正确的邮箱', trigger: 'blur' }],
  password: [{ required: true, min: 6, message: '密码至少6位', trigger: 'blur' }],
  role:     [{ required: true, message: '请选择角色', trigger: 'change' }],
};

async function handleRegister() {
  if (!await formRef.value?.validate().catch(() => false)) return;
  loading.value = true;
  try {
    await auth.register(form);
    router.push('/bind');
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
.auth-card { width: 100%; max-width: 380px; padding: 40px 32px; }
.auth-header { text-align: center; margin-bottom: 32px; }
.logo { font-size: 48px; }
.auth-header h1 { margin: 8px 0 4px; font-size: 22px; color: var(--color-primary-dark); }
.auth-header p  { margin: 0; font-size: 13px; color: var(--color-text-muted); }
.role-group { width: 100%; display: flex; }
.role-group :deep(.el-radio-button) { flex: 1; }
.role-group :deep(.el-radio-button__inner) { width: 100%; }
.submit-btn { width: 100%; margin-top: 8px; }
.auth-footer { text-align: center; margin-top: 20px; font-size: 14px; color: var(--color-text-muted); }
.auth-footer a { color: var(--color-primary); text-decoration: none; }
</style>
