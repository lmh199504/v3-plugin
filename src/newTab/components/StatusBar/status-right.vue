<template>
	<div class="status-right" @dragover.prevent @drop.prevent="onDropToBar">
		<div
			class="icon tray-icon"
			:class="{ 'drag-over': trayHover }"
			:title="$t('显示隐藏的图标')"
			@click.stop="toggleTray"
			@dragover.prevent="trayHover = true"
			@dragleave="trayHover = false"
			@drop.stop.prevent="onDropToTray"
		>
			<SvgIcon name="arrow-up" />
		</div>
		<div
			v-for="name in systemStore.trayPinned"
			:key="name"
			class="icon"
			:class="{ dimmed: isDimmed(name), 'drag-over': hoverName === name }"
			:title="trayTitle(name)"
			draggable="true"
			@dragstart="onDragStart($event, name)"
			@dragend="onDragEnd"
			@dragover.prevent="hoverName = name"
			@dragleave="hoverName === name && (hoverName = '')"
			@drop.stop.prevent="onDropOnIcon(name)"
			@click.stop="onTrayIconClick(name)"
		>
			<!-- 运行中的应用：显示应用 logo -->
			<img
				v-if="isWinTrayItem(name)"
				class="tray-app-logo"
				:src="winTrayLogo(name)"
				alt=""
			/>
			<!-- 输入法指示器：Win10 原生即显示「中/英」状态文字 -->
			<span v-else-if="name === '输入法'" class="ime-text">
				{{ systemStore.inputMethod }}
			</span>
			<SvgIcon v-else :name="trayIconName(name)" />
		</div>
		<div class="time" :title="$t('日历')" @click.stop="toggleCalendar">
			<div>{{ time['h:m'] }}</div>
			<div>{{ time['y-m-d'] }}</div>
		</div>
		<div
			class="icon notif-center"
			:title="$t('通知中心')"
			@click.stop="toggleNotifCenter"
		>
			<SvgIcon name="bell" />
		</div>
		<CalendarPanel v-if="systemStore.showCalendar" />
		<NotificationPanel v-if="systemStore.showNotifCenter" />
	</div>
</template>
<script setup lang="ts">
import { reactive, ref, onUnmounted } from 'vue';
import SvgIcon from '@/newTab/components/SvgIcon.vue';
import { useAppStore, useSystemStore } from '@/newTab/store';
import { trayIconName, isWinTrayItem, winTrayId } from '@/newTab/utils/tray';
import { useI18n } from 'vue-i18n';
import CalendarPanel from './CalendarPanel.vue';
import NotificationPanel from './NotificationPanel.vue';

const systemStore = useSystemStore();
const appStore = useAppStore();
const { t } = useI18n();

const time = reactive({
	'h:m': '00:00',
	'y-m-d': '00/00/00',
});

const timer = setInterval(() => {
	const date = new Date();
	const m = addZero(date.getMinutes());
	const h = addZero(date.getHours());
	const day = addZero(date.getDate());
	const mm = addZero(date.getMonth() + 1);
	const year = addZero(date.getFullYear());
	time['h:m'] = h + ':' + m;
	time['y-m-d'] = year + '/' + mm + '/' + day;
}, 1000);

function addZero(num: number) {
	return num > 9 ? num + '' : '0' + num;
}

onUnmounted(() => {
	clearInterval(timer);
});

const toggleTray = () => {
	// 记录「更多(^)」按钮右边缘位置：托盘弹窗右缘贴按钮对齐（Win10 行为）
	const el = document.querySelector('.status-right .tray-icon');
	if (el) {
		const rect = el.getBoundingClientRect();
		systemStore.trayAnchorRight = Math.max(0, window.innerWidth - rect.right);
	}
	systemStore.toggleKey('showTrayMenu');
	systemStore.hideKey('showVolume');
	systemStore.hideKey('showNetwork');
};
/* ---------- 托盘图标拖拽：任务栏 ↔ 溢出弹窗 ---------- */
const isDimmed = (name: string) =>
	(name === '网络' && !systemStore.wifiOn) ||
	(name === '音量' && systemStore.muted) ||
	(name === '蓝牙' && !systemStore.bluetoothOn);

/** 托盘项标题：运行中应用取应用名，系统图标走 i18n */
const trayTitle = (name: string) => {
	if (isWinTrayItem(name)) {
		const win = appStore.appList.find(w => w.id === winTrayId(name));
		return win?.appName || '';
	}
	return name === 'OneDrive' ? name : t(name);
};

/** 运行中应用托盘项的 logo（找不到则空，模板回退） */
const winTrayLogo = (name: string) =>
	appStore.appList.find(w => w.id === winTrayId(name))?.logo || '';

/** 点击功能统一走 store 分发（面板开关/蓝牙/输入法/OneDrive/安全中心/运行中应用） */
const onTrayIconClick = (name: string) => {
	systemStore.toggleTrayIcon(name);
};

const onDragStart = (e: DragEvent, name: string) => {
	systemStore.dragTrayIcon = name;
	e.dataTransfer?.setData('text/plain', name);
};
const onDragEnd = () => {
	systemStore.dragTrayIcon = null;
	hoverName.value = '';
	trayHover.value = false;
};
/** 拖到「更多(^)」按钮上：图标移入溢出弹窗（unpin） */
const trayHover = ref(false);
const onDropToTray = () => {
	const drag = systemStore.dragTrayIcon;
	if (drag && systemStore.trayPinned.includes(drag)) {
		systemStore.unpinTrayIcon(drag);
	}
	systemStore.dragTrayIcon = null;
	trayHover.value = false;
};
/** 任务栏内拖拽排序：常驻图标拖到另一图标上换位；运行中应用拖入则固定 */
const hoverName = ref('');
const onDropOnIcon = (targetName: string) => {
	const drag = systemStore.dragTrayIcon;
	if (drag && drag !== targetName) {
		if (systemStore.trayPinned.includes(drag)) {
			systemStore.moveTrayPinned(drag, targetName);
		} else if (systemStore.trayHidden.includes(drag)) {
			systemStore.pinTrayIcon(drag);
		} else if (isWinTrayItem(drag)) {
			// 运行中应用从任务栏拖到此处：加入常驻托盘
			systemStore.addWinToTray(winTrayId(drag));
		}
	}
	systemStore.dragTrayIcon = null;
	hoverName.value = '';
};
/** 弹窗图标拖到任务栏 → 固定显示（pin）；运行中应用拖入 → 加入托盘 */
const onDropToBar = () => {
	const name = systemStore.dragTrayIcon;
	if (!name) return;
	if (systemStore.trayHidden.includes(name)) {
		systemStore.pinTrayIcon(name);
	} else if (isWinTrayItem(name)) {
		systemStore.addWinToTray(winTrayId(name));
	}
	systemStore.dragTrayIcon = null;
};

const toggleCalendar = () => {
	systemStore.toggleKey('showCalendar');
};
const toggleNotifCenter = () => {
	systemStore.toggleKey('showNotifCenter');
};
</script>
<style scoped lang="less">
.status-right {
	display: flex;
	.time {
		display: flex;
		flex-direction: column;
		align-items: center;
		user-select: none;
		color: var(--white);
		font-size: 12px;
		justify-content: center;
		padding: 0 10px;
		cursor: pointer;
		&:hover {
			background-color: rgba(57, 77, 85, 1);
		}
	}
	.icon {
		color: var(--white);
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 0 7px;
		font-size: 16px;
		cursor: pointer;
		&:hover {
			background-color: rgba(57, 77, 85, 1);
		}
		&.dimmed {
			opacity: 0.5;
		}
		/* 拖拽排序悬停高亮（与托盘弹窗一致） */
		&.drag-over {
			background-color: rgba(0, 120, 215, 0.55);
		}
	}
	.tray-icon {
		font-size: 13px;
	}
	/* 输入法指示器：显示「中/英」状态文字 */
	.ime-text {
		font-size: 12px;
		color: var(--white);
		line-height: 1;
	}
	/* 运行中应用托盘项：应用 logo */
	.tray-app-logo {
		width: 16px;
		height: 16px;
		border-radius: 3px;
		object-fit: contain;
	}
	.notif-center {
		font-size: 15px;
	}
}
</style>
