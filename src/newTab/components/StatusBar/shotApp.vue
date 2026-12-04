<template>
	<div
		class="shot-app"
		:class="{
			active: appItem.show,
			minimized: !appItem.show,
			'pinned-only': isPinnedOnly,
		}"
		:title="appItem.appName"
		:data-app-id="appItem.id"
		:draggable="!isPinnedOnly"
		@dragstart="onDragStart"
		@dragend="onDragEnd"
		@click="handleClick"
		@contextmenu.prevent="openJump"
	>
		<div class="logo">
			<img v-if="appItem.logo" :src="appItem.logo" alt="" />
			<span v-else class="logo-fallback">{{ fallbackIco }}</span>
		</div>
		<div class="preview">
			<div class="pv-title">{{ appItem.appName }}</div>
			<div class="pv-state">
				{{ appItem.show ? $t('正在运行') : $t('已最小化') }}
			</div>
		</div>
		<!-- 跳转列表（Jump List）：出现在对应图标正上方，靠屏幕边缘自动换向 -->
		<div
			v-if="jumpOpen"
			class="jump-list"
			:class="jump.align === 'right' ? 'align-right' : 'align-left'"
			@click.stop
		>
			<div class="jl-title">{{ appItem.appName }}</div>
			<template v-if="isPinnedOnly">
				<div class="jl-item" @click="launchPinned">{{ $t('打开') }}</div>
			</template>
			<template v-else>
				<div class="jl-item" @click="restore">{{ $t('打开窗口') }}</div>
				<div class="jl-item" @click="closeWindow">{{ $t('关闭窗口') }}</div>
			</template>
			<div class="jl-sep"></div>
			<div class="jl-item jl-last" @click="togglePin">
				{{
					isPinnedOnly || appPinned
						? $t('从任务栏取消固定')
						: $t('固定到任务栏')
				}}
			</div>
		</div>
		<div class="indicator" v-if="!isPinnedOnly" />
	</div>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive } from 'vue';
import {
	useAppStore,
	useSystemStore,
	useFsStore,
	useInstallAppStore,
} from '@/newTab/store';
import { winTrayName } from '@/newTab/utils/tray';

const systemStore = useSystemStore();
const appStore = useAppStore();
const fs = useFsStore();
const installAppStore = useInstallAppStore();
const props = defineProps({
	appItem: {
		type: Object,
		required: true,
	},
});

const jump = reactive({ align: 'left' as 'left' | 'right' });
const appItemId = computed(() =>
	String((props.appItem as { id?: string }).id || '')
);
/** Jump List 由 store 统一管理：同时只展开一个 */
const jumpOpen = computed(() => systemStore.openJumpAppId === appItemId.value);

// 点击任务栏外其他区域收起 Jump List（菜单内部已 stop 阻止冒泡）
const onDocClick = (e: Event) => {
	const me = e as MouseEvent;
	if (me.button !== undefined && me.button !== 0) return;
	if (systemStore.openJumpAppId) systemStore.openJumpAppId = null;
};
onMounted(() => document.addEventListener('click', onDocClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocClick));

/** 仅固定（未运行）的任务栏条目：id 形如 pin:应用名 */
const isPinnedOnly = computed(() =>
	String((props.appItem as { id?: string }).id || '').startsWith('pin:')
);

/** 无 logo 时的兜底图标：按窗口内容类型推断（文件窗口按扩展名，其余用窗口图标） */
const fallbackIco = computed(() => {
	const item = props.appItem as { appName?: string; fsFileId?: string };
	if (item.fsFileId) {
		const node = fs.nodes[item.fsFileId];
		const ext = node?.name.includes('.')
			? node.name.split('.').pop()!.toLowerCase()
			: '';
		const map: Record<string, string> = {
			txt: '📝',
			md: '📝',
			png: '🖼️',
			jpg: '🖼️',
			jpeg: '🖼️',
			gif: '🖼️',
			pptx: '📙',
			ppt: '📙',
			docx: '📘',
			doc: '📘',
			pdf: '📕',
			xlsx: '📗',
			xls: '📗',
			csv: '📗',
			exe: '⚙️',
			zip: '🗜️',
			gz: '🗜️',
		};
		if (map[ext]) return map[ext];
	}
	return '🪟';
});

const handleClick = () => {
	systemStore.openJumpAppId = null;
	if (isPinnedOnly.value) {
		launchPinned();
		return;
	}
	appStore.toggleShow(props.appItem.id);
	systemStore.closeAllPanels();
};

/* ---------- 运行中应用拖拽进托盘 ---------- */
const onDragStart = (e: DragEvent) => {
	if (isPinnedOnly.value) return;
	const name = winTrayName(appItemId.value);
	systemStore.dragTrayIcon = name;
	e.dataTransfer?.setData('text/plain', name);
	if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
};

const onDragEnd = () => {
	systemStore.dragTrayIcon = null;
};

/** 固定条目点击：真实启动对应应用 */
const launchPinned = () => {
	systemStore.openJumpAppId = null;
	const app = installAppStore.appList.find(
		a => a.appName === (props.appItem as { appName: string }).appName
	);
	if (app) {
		appStore.openApp({
			appName: app.appName,
			url: app.url,
			logo: app.logo,
			component: app.component,
		});
	}
	systemStore.closeAllPanels();
};

/** 该应用是否已固定到任务栏 */
const appPinned = computed(() =>
	systemStore.pinnedApps.includes(
		(props.appItem as { appName: string }).appName
	)
);

/** Jump List 固定项：已固定 → 取消固定；未固定（含仅运行的窗口）→ 固定到任务栏 */
const togglePin = () => {
	systemStore.openJumpAppId = null;
	systemStore.togglePinApp((props.appItem as { appName: string }).appName);
};

const openJump = (e?: MouseEvent) => {
	if (!jumpOpen.value && e) {
		// 防溢出：图标贴近屏幕右缘时菜单改为右对齐展开
		const el = e.currentTarget as HTMLElement | null;
		if (el) {
			const r = el.getBoundingClientRect();
			jump.align = r.left + 240 > window.innerWidth ? 'right' : 'left';
		}
	}
	// 右键同一图标切换开合；右键其他图标则切换目标（旧的自动收起）
	systemStore.openJumpAppId = jumpOpen.value ? null : appItemId.value;
};

const restore = () => {
	systemStore.openJumpAppId = null;
	appStore.restoreFromMinimized(props.appItem.id);
	appStore.updateAppData(props.appItem.id, { index: systemStore.zIndex + 1 });
	systemStore.zIndex = systemStore.zIndex + 1;
};

const closeWindow = () => {
	systemStore.openJumpAppId = null;
	appStore.closeApp(props.appItem.id);
};
</script>
<style scoped lang="less">
.shot-app {
	position: relative;
	width: 48px;
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
	height: 100%;
	cursor: pointer;
	box-sizing: border-box;
	margin-right: 2px;
	&:hover {
		background: rgba(57, 77, 85, 1);
	}
	.logo {
		width: 100%;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		img {
			width: 26px;
			height: 26px;
			border-radius: 4px;
			filter: brightness(1);
		}
		.logo-fallback {
			width: 26px;
			height: 26px;
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 20px;
			line-height: 1;
		}
	}
	.indicator {
		position: absolute;
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
		height: 2px;
		width: 18px;
		border-radius: 2px;
		background: transparent;
		transition: width 0.15s;
	}
	.preview {
		position: absolute;
		bottom: calc(100% + 8px);
		left: 50%;
		transform: translateX(-50%) translateY(6px);
		background: rgba(32, 44, 63, 0.97);
		border-radius: 6px;
		padding: 8px 14px;
		color: #fff;
		white-space: nowrap;
		opacity: 0;
		pointer-events: none;
		transition: all 0.15s ease;
		box-shadow: 0 6px 24px rgba(0, 0, 0, 0.3);
		z-index: 20;
		.pv-title {
			font-size: 12px;
			font-weight: 600;
		}
		.pv-state {
			font-size: 11px;
			color: #9fb0c0;
			margin-top: 2px;
		}
	}
	/* 仅固定（未运行）条目：无预览状态行 */
	&.pinned-only .preview .pv-state {
		visibility: hidden;
	}
	.jump-list {
		position: absolute;
		bottom: calc(100% + 6px);
		width: 230px;
		background: #fff;
		color: #333;
		border-radius: 6px;
		box-shadow: 0 8px 30px rgba(0, 0, 0, 0.25);
		overflow: hidden;
		z-index: 200;
		padding: 6px 0;
		&.align-left {
			left: 0;
			border-radius: 0 6px 6px 6px;
		}
		&.align-right {
			right: 0;
			border-radius: 6px 0 6px 6px;
		}
		.jl-title {
			padding: 6px 16px;
			font-weight: 600;
			font-size: 13px;
		}
		.jl-item {
			padding: 8px 16px;
			font-size: 13px;
			cursor: pointer;
			&:hover {
				background: #e8f0fa;
			}
		}
		.jl-sep {
			height: 1px;
			background: #eee;
			margin: 4px 0;
		}
	}
	&:hover .preview {
		opacity: 1;
		pointer-events: auto;
		transform: translateX(-50%) translateY(0);
	}
	&.active {
		.indicator {
			background: #76b9ed;
			width: 34px;
		}
	}
	&.minimized {
		.logo img {
			filter: brightness(0.6);
		}
		.indicator {
			background: rgba(118, 185, 237, 0.5);
			width: 18px;
		}
	}
}
</style>
