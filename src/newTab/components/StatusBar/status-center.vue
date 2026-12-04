<template>
	<div class="status-center">
		<ShotApp v-for="item in mergedList" :key="item.id" :app-item="item" />
	</div>
</template>
<script setup lang="ts">
import {
	useAppStore,
	useSystemStore,
	useInstallAppStore,
} from '@/newTab/store';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
const appStore = useAppStore();
const systemStore = useSystemStore();
const installAppStore = useInstallAppStore();
import ShotApp from './shotApp.vue';

const { appList } = storeToRefs(appStore);

/** 任务栏图标 = 已固定（未运行）的应用 + 已打开窗口 */
const mergedList = computed(() => {
	const running = new Set(appList.value.map(w => w.appName));
	const pinned = systemStore.pinnedApps
		.filter(name => !running.has(name))
		.map(name => {
			const app = installAppStore.appList.find(a => a.appName === name);
			return {
				id: 'pin:' + name,
				appName: name,
				logo: app?.logo || '',
				show: false,
				minimized: true,
			};
		});
	return [...pinned, ...appList.value];
});
</script>
<style scoped lang="less">
.status-center {
	height: 100%;
	display: flex;
	flex: 1;
}
</style>
