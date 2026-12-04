<template>
	<div class="tray-menu" ref="dialogRef" :style="menuStyle">
		<div class="tray-grid" @dragover.prevent @drop.prevent="onDropToGrid">
			<div
				v-for="item in items"
				:key="item.name"
				class="tray-item"
				:class="{
					'drag-over': hoverName === item.name,
					dimmed: isDimmed(item.name),
				}"
				:title="trayTitle(item.name)"
				draggable="true"
				@dragstart="onDragStart($event, item.name)"
				@dragend="onDragEnd"
				@dragover.prevent="hoverName = item.name"
				@dragleave="hoverName === item.name && (hoverName = '')"
				@drop.stop.prevent="onDrop(item.name)"
				@click="systemStore.toggleTrayIcon(item.name)"
			>
				<!-- 运行中的应用：显示应用 logo -->
				<img v-if="item.winId" class="tray-app-logo" :src="item.logo" alt="" />
				<!-- 输入法指示器：显示「中/英」状态文字 -->
				<span v-else-if="item.name === '输入法'" class="ime-text">
					{{ systemStore.inputMethod }}
				</span>
				<SvgIcon v-else :name="item.icon" />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SvgIcon from '@/newTab/components/SvgIcon.vue';
import useStatusMenuVisible from '@/newTab/hooks/useStatusMenuVisible';
import { useAppStore, useSystemStore } from '@/newTab/store';
import { trayIconName, isWinTrayItem, winTrayId } from '@/newTab/utils/tray';
import { storeToRefs } from 'pinia';

const systemStore = useSystemStore();
const appStore = useAppStore();
const { t } = useI18n();
const { style, dialogRef } = useStatusMenuVisible('showTrayMenu');
const { trayAnchorRight, trayHidden } = storeToRefs(systemStore);

/** 弹窗样式：底部/层级来自通用 hook，right 对齐「更多(^)」按钮右边缘 */
const menuStyle = computed(() => ({
	...style.value,
	right: (trayAnchorRight.value || 0) + 'px',
}));

/** 溢出弹窗中的图标（store 有序列表，支持拖拽重排与进出） */
const items = computed(() =>
	trayHidden.value.map(name => {
		const winId = isWinTrayItem(name) ? winTrayId(name) : '';
		const win = winId ? appStore.appList.find(w => w.id === winId) : undefined;
		return {
			name,
			icon: trayIconName(name),
			winId,
			logo: win?.logo || '',
		};
	})
);

/** 托盘项标题：运行中应用取应用名，系统图标走 i18n */
const trayTitle = (name: string) => {
	if (isWinTrayItem(name)) {
		const win = appStore.appList.find(w => w.id === winTrayId(name));
		return win?.appName || '';
	}
	return t(name);
};

/* ---------- 拖拽：弹窗内重排 / 任务栏 ↔ 弹窗互拖 ---------- */
const hoverName = ref('');

const onDragStart = (e: DragEvent, name: string) => {
	systemStore.dragTrayIcon = name;
	e.dataTransfer?.setData('text/plain', name);
};

const onDragEnd = () => {
	systemStore.dragTrayIcon = null;
	hoverName.value = '';
};

/** 拖到弹窗内某图标上：弹窗内重排；任务栏图标拖入 → 插到该位置 */
const onDrop = (targetName: string) => {
	const drag = systemStore.dragTrayIcon;
	if (!drag || drag === targetName) {
		systemStore.dragTrayIcon = null;
		hoverName.value = '';
		return;
	}
	if (trayHidden.value.includes(drag)) {
		systemStore.moveTrayHidden(drag, targetName);
	} else if (systemStore.trayPinned.includes(drag)) {
		systemStore.unpinTrayIcon(drag, targetName);
	} else if (isWinTrayItem(drag)) {
		// 运行中应用拖入弹窗：移入溢出收纳
		systemStore.addWinToTray(winTrayId(drag));
		systemStore.unpinTrayIcon(drag);
	}
	systemStore.dragTrayIcon = null;
	hoverName.value = '';
};

/** 拖到弹窗空白处：任务栏图标 / 运行中应用拖入 → 追加到弹窗末尾 */
const onDropToGrid = () => {
	const drag = systemStore.dragTrayIcon;
	if (drag) {
		if (systemStore.trayPinned.includes(drag)) {
			systemStore.unpinTrayIcon(drag);
		} else if (isWinTrayItem(drag)) {
			systemStore.addWinToTray(winTrayId(drag));
			systemStore.unpinTrayIcon(drag);
		}
	}
	systemStore.dragTrayIcon = null;
	hoverName.value = '';
};

/** 开关状态置灰（与任务栏常驻图标一致） */
const isDimmed = (name: string) =>
	(name === '网络' && !systemStore.wifiOn) ||
	(name === '音量' && systemStore.muted) ||
	(name === '蓝牙' && !systemStore.bluetoothOn);
</script>

<style scoped lang="less">
.tray-menu {
	position: fixed;
	/* right 由内联样式动态对齐「更多(^)」按钮；未记录坐标时兜底贴右缘 */
	right: 0;
	background-color: var(--start-menu-bg);
	width: 160px;
	padding: 10px;
	border-radius: 6px;
	box-sizing: border-box;
	.tray-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		.tray-item {
			display: flex;
			align-items: center;
			justify-content: center;
			height: 36px;
			font-size: 18px;
			color: #fff;
			border-radius: 4px;
			cursor: pointer;
			&:hover {
				background: rgba(255, 255, 255, 0.12);
			}
			&.drag-over {
				background: rgba(0, 120, 215, 0.55);
			}
			&.dimmed {
				opacity: 0.45;
			}
			/* 输入法指示器：显示「中/英」状态文字 */
			.ime-text {
				font-size: 14px;
				color: #fff;
				line-height: 1;
			}
			/* 运行中应用托盘项：应用 logo */
			.tray-app-logo {
				width: 20px;
				height: 20px;
				border-radius: 4px;
				object-fit: contain;
			}
		}
	}
}
</style>
