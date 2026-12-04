<template>
	<Teleport to="body">
		<transition name="fade">
			<div v-if="visible" class="alttab" :style="{ zIndex: 99990 }">
				<div
					class="alt-row"
					v-for="item in apps"
					:key="item.id"
					@click="switchTo(item.id)"
				>
					<img :src="item.logo || ''" alt="" class="alt-logo" />
				</div>
			</div>
		</transition>
	</Teleport>
</template>

<script setup lang="ts">
import { useAppStore, useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';

const appStore = useAppStore();
const systemStore = useSystemStore();
const { showAltTab: visible } = storeToRefs(systemStore);
const { appList: apps } = storeToRefs(appStore);

const switchTo = (id: string) => {
	appStore.restoreFromMinimized(id);
	appStore.updateAppData(id, { index: systemStore.zIndex + 1 });
	systemStore.zIndex = systemStore.zIndex + 1;
	systemStore.hideKey('showAltTab');
};
</script>

<style scoped lang="less">
.alttab {
	position: fixed;
	inset: 0;
	background: rgba(0, 0, 0, 0.35);
	backdrop-filter: blur(2px);
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 16px;
	.alt-row {
		img.alt-logo {
			width: 72px;
			height: 72px;
			border-radius: 12px;
			cursor: pointer;
			box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
			transition: transform 0.15s;
			&:hover {
				transform: scale(1.15);
			}
		}
	}
}
.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.18s ease;
}
.fade-enter-from,
.fade-leave-to {
	opacity: 0;
}
</style>
