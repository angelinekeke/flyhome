<template>
  <div class="bind-page">
    <div class="bind-card card">
      <div class="bind-header">
        <span class="logo">💕</span>
        <h1>绑定家人</h1>
        <p>输入对方的邀请码，建立专属连接</p>
      </div>

      <!-- 我的邀请码 -->
      <div class="my-code-section">
        <p class="section-label">我的邀请码（发给对方）</p>
        <div class="code-box" @click="copyCode">
          <span class="code-text">{{ auth.user?.bind_code }}</span>
          <el-icon><CopyDocument /></el-icon>
        </div>
      </div>

      <el-divider>或者</el-divider>

      <!-- 输入对方邀请码 -->
      <el-form @submit.prevent="handleBind">
        <el-input
          v-model="bindCode"
          placeholder="输入对方的邀请码"
          size="large"
          maxlength="8"
          style="text-transform: uppercase;"
        />
        <el-button type="primary" class="submit-btn" :loading="loading" @click="handleBind">
          绑定家人
        </el-button>
      </el-form>

      <div class="skip-link">
        <a @click="router.push('/')">暂时跳过，稍后绑定</a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { CopyDocument } from '@element-plus/icons-vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const auth = useAuthStore();
const bindCode = ref('');
const loading = ref(false);

function copyCode() {
  navigator.clipboard.writeText(auth.user?.bind_code || '');
  ElMessage.success('邀请码已复制');
}

async function handleBind() {
  if (!bindCode.value.trim()) {
    ElMessage.warning('请输入对方的邀请码');
    return;
  }
  loading.value = true;
  try {
    await auth.bind(bindCode.value.trim());
    ElMessage.success('绑定成功！你们现在连接在一起了 ❤');
    router.push('/');
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.bind-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #fff8f5 0%, #ffe4d6 100%);
  padding: 20px;
}
.bind-card { width: 100%; max-width: 380px; padding: 40px 32px; }
.bind-header { text-align: center; margin-bottom: 32px; }
.logo { font-size: 48px; }
.bind-header h1 { margin: 8px 0 4px; font-size: 22px; color: var(--color-primary-dark); }
.bind-header p  { margin: 0; font-size: 13px; color: var(--color-text-muted); }
.section-label { font-size: 13px; color: var(--color-text-muted); margin: 0 0 8px; }
.code-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--color-bg);
  border: 2px dashed var(--color-primary-light);
  border-radius: 12px;
  padding: 14px 20px;
  cursor: pointer;
  transition: border-color 0.2s;
}
.code-box:hover { border-color: var(--color-primary); }
.code-text { font-size: 24px; font-weight: bold; letter-spacing: 4px; color: var(--color-primary-dark); }
.submit-btn { width: 100%; margin-top: 12px; }
.skip-link { text-align: center; margin-top: 20px; }
.skip-link a { font-size: 13px; color: var(--color-text-muted); cursor: pointer; text-decoration: underline; }
</style>
