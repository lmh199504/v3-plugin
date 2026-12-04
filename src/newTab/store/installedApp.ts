import type { INSTALL_APP_DATA } from '@/newTab/model/installedApp';
import { defineStore } from 'pinia';
import { defineAsyncComponent } from 'vue';

/**
 * 生成一个简单的彩色应用图标（SVG data URI），避免新增图片资源
 */
const appIcon = (color: string, label: string) => {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${color}"/>
  <text x="50%" y="54%" fill="#ffffff" font-size="30" font-family="Segoe UI, sans-serif" text-anchor="middle" dominant-baseline="middle">${label}</text>
</svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/**
 * 垃圾箱图标（SVG data URI）：灰色圆角底 + 白色垃圾箱线稿（盖、提手、桶身、条纹）
 */
const recycleBinIcon = () => {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#5c6370"/>
  <g stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M26 15 h12"/>
    <line x1="17" y1="21" x2="47" y2="21"/>
    <path d="M21 21 l2.6 27 h16.8 l2.6 -27"/>
    <line x1="27" y1="28" x2="27.9" y2="41"/>
    <line x1="32" y1="28" x2="32" y2="41"/>
    <line x1="37" y1="28" x2="36.1" y2="41"/>
  </g>
</svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const useInstallAppStore = defineStore('installedApp', {
	state: (): INSTALL_APP_DATA => ({
		appList: [
			{
				appName: '最右',
				logo: new URL('@/assets/images/zuiyou.jpg', import.meta.url).href,
				url: 'https://izuiyou.com/',
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '中集',
				logo: new URL('@/assets/images/中集.png', import.meta.url).href,
				url: 'https://cds.cimcwetrans.com/',
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '小红书',
				logo: new URL('@/assets/images/xiaohongshu.jpg', import.meta.url).href,
				url: 'https://www.xiaohongshu.com/explore',
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '淘宝',
				logo: new URL('@/assets/images/taobao.jpg', import.meta.url).href,
				url: 'https://www.taobao.com/',
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '设置',
				logo: new URL('@/assets/images/设置.png', import.meta.url).href,
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Setting/index.vue')
				),
				showInDesktop: false,
				onlyOne: true,
			},
			{
				appName: '文件资源管理器',
				logo: appIcon('#e0a800', '①'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Explorer/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '计算器',
				logo: appIcon('#0078d7', '≡'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Calculator/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '记事本',
				logo: appIcon('#1e88e5', '文'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Notepad/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '任务管理器',
				logo: appIcon('#d83b01', '≡'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/TaskManager/index.vue')
				),
				showInDesktop: false,
				onlyOne: true,
			},
			{
				appName: 'Edge',
				logo: appIcon('#0f6c3f', 'e'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/EdgeShell/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '照片',
				logo: appIcon('#6d4dff', '图'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Photos/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '邮件',
				logo: appIcon('#0078d7', '✉'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Mail/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '时钟',
				logo: appIcon('#1464a5', '时'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/ClockApp/index.vue')
				),
				showInDesktop: false,
				onlyOne: false,
			},
			{
				appName: '天气',
				logo: appIcon('#3a9bd5', '气'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Weather/index.vue')
				),
				showInDesktop: false,
				onlyOne: false,
			},
			{
				appName: '2048',
				logo: appIcon('#f57c00', '2'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Game/index.vue')
				),
				showInDesktop: false,
				onlyOne: false,
			},
			{
				appName: '画图',
				logo: appIcon('#2aa7e0', '画'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Paint/index.vue')
				),
				showInDesktop: true,
				onlyOne: false,
			},
			{
				appName: '回收站',
				logo: recycleBinIcon(),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/RecycleBin/index.vue')
				),
				showInDesktop: true,
				onlyOne: true,
			},
			{
				appName: '音乐',
				logo: appIcon('#c239b3', '♪'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/MusicPlayer/index.vue')
				),
				showInDesktop: true,
				onlyOne: true,
			},
			{
				appName: 'Windows 安全中心',
				logo: appIcon('#2eaa57', '盾'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/SecurityCenter/index.vue')
				),
				showInDesktop: true,
				onlyOne: true,
			},
			{
				appName: '命令提示符',
				logo: appIcon('#111111', '>_'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Console/index.vue')
				),
				showInDesktop: false,
				onlyOne: true,
			},
			{
				appName: '新闻',
				logo: appIcon('#d83b01', '闻'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/News/index.vue')
				),
				showInDesktop: true,
				onlyOne: true,
			},
			{
				appName: '商店',
				logo: appIcon('#0078d7', '商'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Store/index.vue')
				),
				showInDesktop: true,
				onlyOne: true,
			},
			{
				appName: '获取帮助',
				logo: appIcon('#5c9be6', '？'),
				url: '',
				component: defineAsyncComponent(
					() => import('@/newTab/components/Apps/Help/index.vue')
				),
				showInDesktop: false,
				onlyOne: true,
			},
		],
	}),
});
