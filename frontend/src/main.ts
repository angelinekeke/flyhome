import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import * as ElIcons from '@element-plus/icons-vue';
import App from './App.vue';
import router from './router';
import './styles/theme.css';

const app = createApp(App);

// 注册所有 Element Plus 图标
Object.entries(ElIcons).forEach(([name, component]) => {
  app.component(name, component);
});

app.use(createPinia());
app.use(router);
app.use(ElementPlus);

app.mount('#app');
