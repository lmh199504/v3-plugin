<script setup lang="ts" name="status-bar">
import { storeToRefs } from 'pinia';
import { useSystemStore } from '@/newTab/store';
import StatusLeft from '@/newTab/components/StatusBar/status-left.vue';
import { CSSProperties, ComputedRef, computed } from 'vue';
import StatusCenter from './status-center.vue';
import StatusRight from './status-right.vue';
import ToastToast from './ToastToast.vue';
import { useAppStore, useInstallAppStore } from '@/newTab/store';
import { reactive, onMounted, onBeforeUnmount } from 'vue';

const appStore = useAppStore();
const installAppStore = useInstallAppStore();
const barMenu = reactive({ visible: false, x: 0 });
const onBarContextMenu = (e: MouseEvent) => {
	e.preventDefault();
	barMenu.visible = true;
	barMenu.x = e.clientX;
};
const showDesktop = () => {
	appStore.appList.forEach((w: { id: string }) => appStore.minimizeApp(w.id));
	barMenu.visible = false;
};
const menuTaskManager = () => {
	barMenu.visible = false;
	const tm = installAppStore.appList.find(a => a.appName === '任务管理器');
	if (tm) {
		appStore.openApp({
			appName: tm.appName,
			url: tm.url,
			logo: tm.logo,
			component: tm.component,
		});
	}
};
const menuShowDesktop = () => {
	barMenu.visible = false;
	showDesktop();
};
const closeBarMenu = () => {
	barMenu.visible = false;
};
onMounted(() => document.addEventListener('click', closeBarMenu));
onBeforeUnmount(() => document.removeEventListener('click', closeBarMenu));

const store = useSystemStore();

const { statusBarHeight } = storeToRefs(store);

const style: ComputedRef<CSSProperties> = computed(() => {
	return {
		height: statusBarHeight.value + 'px',
	};
});
</script>
<template>
	<div
		class="status-bar"
		:style="style"
		@contextmenu.prevent="onBarContextMenu"
	>
		<StatusLeft />
		<StatusCenter />
		<StatusRight />
		<div
			class="show-desktop-edge"
			:title="$t('显示桌面')"
			@click="showDesktop"
		></div>
		<div
			v-if="barMenu.visible"
			class="bar-menu"
			:style="{ left: barMenu.x + 'px', bottom: '40px' }"
			@click.stop
		>
			<div class="bar-menu-item" @click="menuTaskManager">
				{{ $t('任务管理器') }}
			</div>
			<div class="bar-menu-item" @click="menuShowDesktop">
				{{ $t('显示桌面') }}
			</div>
		</div>
		<ToastToast />
	</div>
</template>
<style scoped lang="less">
.status-bar {
	.show-desktop-edge {
		width: 6px;
		height: 100%;
		border-left: 1px solid rgba(255, 255, 255, 0.25);
		cursor: pointer;
		&:hover {
			background: rgba(255, 255, 255, 0.2);
		}
	}
	.bar-menu {
		position: fixed;
		z-index: 1200;
		min-width: 150px;
		padding: 4px 0;
		background: #2b2b2b;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 6px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
		.bar-menu-item {
			padding: 8px 16px;
			font-size: 13px;
			color: #e8e8e8;
			cursor: pointer;
			white-space: nowrap;
			&:hover {
				background: rgba(255, 255, 255, 0.12);
			}
		}
	}
	width: 100%;
	background: #20343f;
	display: flex;
	position: relative;
	z-index: 10;
}
</style>
