import { createApp } from 'vue';
import 'virtual:svg-icons-register';
import '@/newTab/styles/theme.less';
import '@/newTab/styles/style.less';
import { createPinia } from 'pinia';
import i18n from './i18n';

// PPTist 全局样式与指令（编辑器组件嵌入窗口用）
import 'prosemirror-view/style/prosemirror.css';
import 'animate.css';
import '@pptist/assets/styles/prosemirror.scss';
import '@/newTab/styles/pptist-scope.scss';
import '@pptist/assets/styles/font.scss';
import PPTistDirective from '@pptist/directive';

import App from './App.vue';

// 恢复持久化的深色/浅色主题
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'light' || savedTheme === 'dark') {
	document.documentElement.setAttribute('theme', savedTheme);
}

const app = createApp(App);
app.use(i18n);
app.use(createPinia());
app.use(PPTistDirective);

app.mount('#app');
