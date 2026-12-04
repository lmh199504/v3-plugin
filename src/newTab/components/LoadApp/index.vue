<template>
	<div
		class="app-wrapper"
		:class="{ 'no-transition': dragging || resizing }"
		:style="styles"
		ref="app"
		@click="setMaxIndex"
	>
		<div class="app-area">
			<div
				class="app-head"
				draggable="false"
				@mousedown="onHeadMouseDown"
				@dblclick="toggleMaximize"
			>
				<div class="left">
					<div class="app-name">{{ props.appItem.appName }}</div>
				</div>
				<div class="right">
					<div class="menu app-hide" @click="handleMinimize">
						<SvgIcon name="minimize" />
					</div>
					<div
						v-if="!maximized"
						class="menu app-full"
						@click.stop="maximizeApp"
					>
						<SvgIcon name="full-screen" />
					</div>
					<div v-else class="menu app-full" @click.stop="restoreApp">
						<SvgIcon name="un-full" />
					</div>
					<div class="menu app-close" @click.stop="closeApp">
						<SvgIcon name="close" />
					</div>
				</div>
			</div>
			<div class="app-content">
				<iframe v-if="props.appItem.url" :src="props.appItem.url"></iframe>
				<div v-else-if="props.appItem.component">
					<AppCom :app-item="props.appItem" />
				</div>
			</div>
		</div>

		<!-- 8 方向 resize 手柄 -->
		<template v-if="!maximized">
			<div
				v-for="dir in resizeDirs"
				:key="dir"
				class="resize-handle"
				:class="`resize-${dir}`"
				@mousedown="onResizeStart($event, dir)"
			/>
		</template>

		<!-- 磁吸占位预览（Win10 风格） -->
		<div
			v-if="snapPreview"
			class="snap-preview"
			:class="`snap-${snapPreview}`"
		></div>
	</div>
</template>

<script setup lang="ts">
import {
	computed,
	onMounted,
	nextTick,
	reactive,
	ref,
	shallowRef,
	watch,
} from 'vue';
import type { APPITEM } from '@/newTab/model/app';
import SvgIcon from '@/newTab/components/SvgIcon.vue';
import { useAppStore, useSystemStore } from '@/newTab/store';
import { useDrag, SnapDir } from '@/newTab/hooks/useDrag';
import { useResize, ResizeDir, ResizeRect } from '@/newTab/hooks/useResize';

const systemStore = useSystemStore();
const app = ref<HTMLDivElement>();
const props = withDefaults(
	defineProps<{
		appItem: APPITEM;
	}>(),
	{
		appItem: () => ({
			appName: '',
			index: 1,
			show: false,
			height: 0,
			width: 0,
			full: false,
			id: '',
		}),
	}
);

const AppCom = shallowRef(props.appItem.component);
const appStore = useAppStore();

const maximized = computed(() => !!props.appItem.maximized);
const dragging = ref(false);
const resizing = ref(false);
const resizeDirs: ResizeDir[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

// 任务栏上本应用图标中心 → 窗口中心的位移（最小化/恢复动画目标）
const calcTaskbarOffset = () => {
	const win = app.value?.getBoundingClientRect();
	if (!win) return { x: 0, y: window.innerHeight / 2 };
	let tx = 0;
	let ty =
		window.innerHeight -
		systemStore.statusBarHeight / 2 -
		(win.top + win.height / 2);
	const icon = document.querySelector(
		`.shot-app[data-app-id="${props.appItem.id}"]`
	);
	if (icon) {
		const ir = icon.getBoundingClientRect();
		tx = ir.left + ir.width / 2 - (win.left + win.width / 2);
		ty = ir.top + ir.height / 2 - (win.top + win.height / 2);
	}
	return { x: tx, y: ty };
};

// 窗口几何由本地响应式 rect 驱动，拖拽/缩放实时更新，松手写回 store，避免 store 其它更新重置位置
const rect = reactive({
	x: 0,
	y: 0,
	width: props.appItem.width || 800,
	height: props.appItem.height || 600,
});

const styles = computed(() => {
	const item = props.appItem;
	if (item.maximized) {
		return {
			'z-index': item.index,
			display: item.show ? 'block' : 'none',
			width: '100%',
			height: '100%',
			left: 0,
			top: 0,
			'border-radius': 0,
		};
	}
	return {
		'z-index': item.index,
		display: item.show ? 'block' : 'none',
		width: rect.width + 'px',
		height: rect.height + 'px',
		left: rect.x + 'px',
		top: rect.y + 'px',
	};
});

const persistRect = () => {
	appStore.updateAppData(props.appItem.id, {
		x: rect.x,
		y: rect.y,
		width: rect.width,
		height: rect.height,
	});
};

const centerApp = () => {
	const winW = window.innerWidth;
	const winH = window.innerHeight;
	const index = Math.max(
		appStore.appList.findIndex(a => a.id === props.appItem.id),
		0
	);
	const off = (index % 8) * 28;
	rect.x = Math.max(0, (winW - rect.width) / 2 + off);
	rect.y = Math.max(0, (winH - rect.height) / 2 + off);
	persistRect();
};

// 拖拽：实时更新本地 rect（自由移动），并上报磁吸方向以显示占位预览
const snapPreview = ref<SnapDir>(null);

const { start: startDrag } = useDrag(app, {
	onMove: (x, y, dir) => {
		rect.x = x;
		rect.y = y;
		snapPreview.value = dir;
	},
	onUp: (_x, _y, dir) => {
		dragging.value = false;
		snapPreview.value = null;
		if (dir) {
			applySnap(dir);
		} else {
			persistRect();
		}
	},
});

// 缩放：实时更新本地 rect
const { start: startResize } = useResize(app, {
	onMove: (r: ResizeRect) => {
		rect.x = r.x;
		rect.y = r.y;
		rect.width = r.width;
		rect.height = r.height;
	},
	onUp: () => {
		resizing.value = false;
		persistRect();
	},
});

const onHeadMouseDown = (e: MouseEvent) => {
	if (e.detail > 1) return;
	dragging.value = true;
	startDrag(e);
};

const onResizeStart = (e: MouseEvent, dir: ResizeDir) => {
	resizing.value = true;
	startResize(e, dir);
};

const applySnap = (dir: SnapDir) => {
	const winW = window.innerWidth;
	const desktopH = window.innerHeight - systemStore.statusBarHeight;
	persistRect();
	if (dir === 'left' || dir === 'right') {
		rect.x = dir === 'left' ? 0 : Math.ceil(winW / 2);
		rect.y = 0;
		rect.width = Math.ceil(winW / 2);
		rect.height = desktopH;
		appStore.updateAppData(props.appItem.id, {
			maximized: false,
			x: rect.x,
			y: 0,
			width: rect.width,
			height: rect.height,
		});
	} else if (dir === 'top') {
		appStore.maximizeApp(props.appItem.id);
	}
};

// 播放「缩小沉向任务栏本应用图标」动画，结束后真正隐藏（fill:forwards 防闪烁）
const playMinimizeAnim = () => {
	const el = app.value;
	if (!el) {
		appStore.minimizeApp(props.appItem.id);
		return;
	}
	const { x, y } = calcTaskbarOffset();
	const anim = el.animate(
		[
			{ transform: 'none', opacity: 1 },
			{ transform: `translate(${x}px, ${y}px) scale(0.1)`, opacity: 0 },
		],
		{ duration: 220, easing: 'ease', fill: 'forwards' }
	);
	anim.onfinish = () => {
		appStore.minimizeApp(props.appItem.id);
		anim.cancel();
	};
};

// 任何来源的最小化请求（标题栏按钮 / 任务栏点击）统一经此播放动画
watch(
	() => props.appItem.minimizeRequested,
	v => {
		if (!v) return;
		appStore.updateAppData(props.appItem.id, { minimizeRequested: false });
		playMinimizeAnim();
	}
);

const handleMinimize = (e: MouseEvent) => {
	e.stopPropagation();
	appStore.requestMinimize(props.appItem.id);
};

const maximize = () => {
	persistRect();
	appStore.maximizeApp(props.appItem.id);
};

const toggleMaximize = () => {
	if (props.appItem.maximized) {
		unMaximize();
	} else {
		maximize();
	}
};

const unMaximize = () => {
	appStore.restoreApp(props.appItem.id);
	nextTick(() => {
		rect.x = props.appItem.x ?? rect.x;
		rect.y = props.appItem.y ?? rect.y;
		rect.width = props.appItem.width || rect.width;
		rect.height = props.appItem.height || rect.height;
	});
};

const maximizeApp = () => maximize();
const restoreApp = () => unMaximize();
const closeApp = () => {
	// 音乐播放器：设置为「最小化到托盘」时，关闭仅最小化并驻留托盘继续播放
	if (props.appItem.appName === '音乐' && systemStore.musicCloseToTray) {
		systemStore.addWinToTray(props.appItem.id);
		appStore.requestMinimize(props.appItem.id);
		return;
	}
	appStore.closeApp(props.appItem.id);
};

const setMaxIndex = () => {
	appStore.updateAppData(props.appItem.id, {
		index: systemStore.zIndex + 1,
	});
	systemStore.zIndex = systemStore.zIndex + 1;
};

onMounted(() => {
	// 优先使用 store 已记录的几何；否则居中（多窗口级联偏移避免重叠）
	if (props.appItem.x === undefined || props.appItem.y === undefined) {
		centerApp();
	} else {
		rect.x = props.appItem.x;
		rect.y = props.appItem.y;
		rect.width = props.appItem.width || 800;
		rect.height = props.appItem.height || 600;
		persistRect();
	}
});

// 外部（如运行框/开始菜单）重复打开时，若 store 几何变化则同步（最大化恢复场景）
watch(
	() => props.appItem.maximized,
	() => {
		// 几何恢复已在 unMaximize 处理，此处仅保证默认位置
		if (!props.appItem.maximized && props.appItem.x !== undefined) {
			rect.x = props.appItem.x;
			rect.y = props.appItem.y;
			rect.width = props.appItem.width || rect.width;
			rect.height = props.appItem.height || rect.height;
		}
	}
);

// 窗口显示（首次打开 / 最小化恢复）时：从任务栏本应用图标位置缩放升起
// animate() 起始帧立即生效，不依赖 class/transition 时序，无闪烁
watch(
	() => props.appItem.show,
	show => {
		if (!show) return;
		nextTick(() => {
			const el = app.value;
			if (!el) return;
			const { x, y } = calcTaskbarOffset();
			el.animate(
				[
					{ transform: `translate(${x}px, ${y}px) scale(0.1)`, opacity: 0 },
					{ transform: 'none', opacity: 1 },
				],
				{ duration: 220, easing: 'ease' }
			);
		});
	}
);
</script>

<style scoped lang="less">
.app-wrapper {
	position: absolute;
	width: 800px;
	height: 600px;
	background-color: #fff;
	box-shadow: rgba(100, 100, 111, 0.2) 0px 7px 29px 0px;
	border-radius: 2px;
	transition:
		width 0.18s ease,
		height 0.18s ease,
		left 0.18s ease,
		top 0.18s ease;

	&.no-transition,
	&.no-transition * {
		transition: none !important;
	}

	.app-area {
		display: flex;
		flex-direction: column;
		height: 100%;
		width: 100%;
	}
	.app-head {
		user-select: none;
		display: flex;
		justify-content: space-between;
		padding: 12px;
		cursor: move;
		.right {
			display: flex;
			gap: 4px;
			cursor: pointer;
			.menu {
				color: #a1a1a1;
				font-size: 16px;
				&:hover {
					color: #149eff;
				}
			}
		}
	}
	.app-content {
		flex: 1;
		min-height: 0;
		overflow: hidden;
		/* 组件容器沾满内容区：应用根元素 height:100% 才能生效（撑满窗口），
		   内容超出时提供兜底滚动，避免底部露白不一致 */
		> div {
			height: 100%;
			overflow: auto;
		}
		iframe {
			height: 100%;
			width: 100%;
			border: none;
		}
	}

	.resize-handle {
		position: absolute;
		z-index: 999;
		&.resize-n {
			top: 0;
			left: 8px;
			right: 8px;
			height: 6px;
			cursor: n-resize;
		}
		&.resize-s {
			bottom: 0;
			left: 8px;
			right: 8px;
			height: 6px;
			cursor: s-resize;
		}
		&.resize-e {
			right: 0;
			top: 8px;
			bottom: 8px;
			width: 6px;
			cursor: e-resize;
		}
		&.resize-w {
			left: 0;
			top: 8px;
			bottom: 8px;
			width: 6px;
			cursor: w-resize;
		}
		&.resize-ne {
			top: 0;
			right: 0;
			width: 10px;
			height: 10px;
			cursor: ne-resize;
		}
		&.resize-nw {
			top: 0;
			left: 0;
			width: 10px;
			height: 10px;
			cursor: nw-resize;
		}
		&.resize-se {
			bottom: 0;
			right: 0;
			width: 12px;
			height: 12px;
			cursor: se-resize;
		}
		&.resize-sw {
			bottom: 0;
			left: 0;
			width: 12px;
			height: 12px;
			cursor: sw-resize;
		}
	}

	.snap-preview {
		position: fixed;
		z-index: 2147483647;
		top: 0;
		bottom: 0;
		margin: 8px;
		border: 2px solid #2f8bff;
		background: rgba(47, 139, 255, 0.12);
		border-radius: 6px;
		box-sizing: border-box;
		pointer-events: none;
		transition:
			left 0.08s ease,
			width 0.08s ease;
		&.snap-left {
			left: 0;
			width: 50%;
		}
		&.snap-right {
			left: 50%;
			width: 50%;
		}
		&.snap-top {
			left: 0;
			width: 100%;
		}
	}
}
</style>
