<script setup lang="ts">
import StatusBar from '@/newTab/components/StatusBar/index.vue';
import StartMenu from '@/newTab/components/StartMenu/index.vue';
import SearchMenu from '@/newTab/components/SearchMenu/index.vue';
import ActionCenter from '@/newTab/components/ActionCenter/index.vue';
import TaskView from '@/newTab/components/TaskView/index.vue';
import TrayMenu from '@/newTab/components/TrayMenu/index.vue';
import LockScreen from '@/newTab/components/LockScreen/index.vue';
import AltTab from '@/newTab/components/AltTab/index.vue';
import RunDialog from '@/newTab/components/RunDialog/index.vue';
import ClipboardHistory from '@/newTab/components/ClipboardHistory/index.vue';
import PowerOverlay from '@/newTab/components/PowerOverlay/index.vue';
import VolumePanel from '@/newTab/components/SystemPanels/VolumePanel.vue';
import NetworkPanel from '@/newTab/components/SystemPanels/NetworkPanel.vue';
import { onMounted, onUnmounted } from 'vue';
import gsap from 'gsap';
import Desktop from '@/newTab/components/Desktop/index.vue';
import {
	useSystemStore,
	useAppStore,
	useInstallAppStore,
} from '@/newTab/store';
import { storeToRefs } from 'pinia';

const systemStore = useSystemStore();
const appStore = useAppStore();
const installAppStore = useInstallAppStore();
const { showStart, showSearch, showTrayMenu } = storeToRefs(systemStore);

const onKeydown = (e: KeyboardEvent) => {
	// 页面内可捕获的快捷键（系统级组合如 Alt+Tab 会被浏览器接管，故用 Ctrl 组合代替）
	if (e.key === 'Escape') {
		systemStore.closeAllPanels();
		return;
	}
	if (e.ctrlKey && e.shiftKey) {
		if (e.key.toLowerCase() === 'a') {
			e.preventDefault();
			systemStore.toggleKey('showRunDialog');
		} else if (e.key.toLowerCase() === 'v') {
			e.preventDefault();
			systemStore.toggleKey('showClipboard');
		} else if (e.key.toLowerCase() === 'q') {
			e.preventDefault();
			systemStore.toggleKey('showAltTab');
		}
	}
	if (e.altKey && e.key === '`') {
		e.preventDefault();
		systemStore.toggleKey('showAltTab');
	}
	// Win10 语义全局键（metaKey = Win 键，浏览器内可捕获）
	if (e.metaKey && !e.ctrlKey && !e.shiftKey) {
		const k = e.key.toLowerCase();
		const launch = (appName: string) => {
			const app = installAppStore.appList.find(a => a.appName === appName);
			if (app) {
				appStore.openApp({
					appName: app.appName,
					url: app.url,
					logo: app.logo,
					component: app.component,
				});
			}
		};
		if (k === 'd') {
			e.preventDefault();
			// 显示桌面：全部最小化
			appStore.appList.forEach((w: { id: string }) =>
				appStore.minimizeApp(w.id)
			);
		} else if (k === 'e') {
			e.preventDefault();
			launch('文件资源管理器');
		} else if (k === 'i') {
			e.preventDefault();
			launch('设置');
		} else if (k === 'l') {
			e.preventDefault();
			systemStore.locked = true;
		}
	}
};

onMounted(() => {
	// 应用持久化主题
	const theme = localStorage.getItem('theme') as 'light' | 'dark' | null;
	if (theme) systemStore.setTheme(theme);
	else systemStore.setTheme('light');

	// 应用持久化音量
	const vol = parseFloat(localStorage.getItem('volume') || '');
	if (!isNaN(vol)) systemStore.setVolume(vol);

	// 去除开机动画
	setTimeout(() => {
		gsap.to('#power-on', {
			opacity: 0,
			duration: 1,
			onComplete: () => {
				document.querySelector('#power-on')?.remove();
			},
		});
	}, 2000);

	window.addEventListener('keydown', onKeydown);
});
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
	<div class="content">
		<Desktop />
		<!-- 状态栏 -->
		<status-bar />
		<!-- 开始菜单 -->
		<start-menu v-if="showStart" />
		<!-- 搜索弹窗 -->
		<search-menu v-if="showSearch" />
		<!-- 操作中心 -->
		<ActionCenter />
		<!-- 托盘溢出菜单 -->
		<TrayMenu v-if="showTrayMenu" />
		<!-- 任务视图 -->
		<TaskView />
		<!-- 锁屏 -->
		<LockScreen />
		<!-- 窗口切换（Alt+Tab 近似） -->
		<AltTab />
		<!-- 运行对话框（近似 Win+R） -->
		<RunDialog />
		<!-- 剪贴板历史（近似 Win+V） -->
		<ClipboardHistory />
		<!-- 电源过渡动画 -->
		<PowerOverlay />
		<!-- 音量弹窗 -->
		<VolumePanel />
		<!-- 网络 / WLAN 面板 -->
		<NetworkPanel />
	</div>
</template>

<style scoped lang="less">
.content {
	height: 100vh;
	display: flex;
	flex-direction: column;
	overflow: hidden;
	width: 100vw;

	.desktop {
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}
}
</style>
