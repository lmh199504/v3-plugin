<template>
	<div
		class="desktop"
		@contextmenu="onContextMenu"
		@mousedown="startBoxSelect"
		id="desktop"
		:style="bgStyle"
	>
		<AppList
			:key="desktopKey"
			:box-keys="boxKeys"
			@menu="onContextMenu"
			@selection-change="selKeys = $event"
		/>
		<ContextMenu
			v-model:visible="visible"
			:position="position"
			:kind="kind"
			:target-app-name="targetAppName"
			:has-selection="selKeys.length > 0"
			@refresh="handleRefresh"
			@delete-selected="selKeys = []"
		/>

		<!-- 框选选区 -->
		<div
			v-show="sel.active"
			class="selection-box"
			:style="{
				left: sel.x + 'px',
				top: sel.y + 'px',
				width: sel.w + 'px',
				height: sel.h + 'px',
			}"
		></div>

		<WindowManager />
	</div>
</template>

<script setup lang="ts">
import AppList from '@/newTab/components/Application/app-list.vue';
import ContextMenu from '@/newTab/components/ContextMenu/index.vue';
import WindowManager from '@/newTab/components/WindowManager/index.vue';
import { computed, reactive, ref } from 'vue';
import { useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';

const visible = ref(false);
const position = reactive({ x: 0, y: 0 });
const kind = ref<'desktop' | 'app'>('desktop');
const targetAppName = ref('');
const desktopKey = ref(0);
const systemStore = useSystemStore();

const { bgImg, bgFit } = storeToRefs(systemStore);

// 桌面刷新：通过更新 key 重挂载应用图标，模拟刷新动画
const handleRefresh = () => {
	desktopKey.value += 1;
};

// 默认壁纸地址（与设置页「默认」一致）
const defaultBgUrl = new URL('@/newTab/assets/desktop_bg.jpg', import.meta.url)
	.href;

// Win10 背景展示方式 → CSS 背景属性
// 填充 fill  对应 cover（等比缩放填满，可能裁切）
// 适应 fit   对应 contain（完整等比缩放显示，留黑边）
// 拉伸 stretch 对应 100% 100%（非等比拉伸填满）
// 平铺 tile  对应 repeat + auto
// 居中 center 对应 no-repeat + auto + center
// 跨越 span  近似 cover（多显示器场景，浏览器内视为填充）
const bgStyle = computed<Record<string, string>>(() => {
	// 无自定义背景时，兜底使用默认壁纸
	const url = bgImg.value || defaultBgUrl;
	const base: Record<string, string> = {
		backgroundRepeat: 'no-repeat',
		backgroundPosition: 'center center',
	};
	switch (bgFit.value) {
		case 'tile':
			base.backgroundRepeat = 'repeat';
			base.backgroundSize = 'auto';
			break;
		case 'fit':
			base.backgroundSize = 'contain';
			break;
		case 'stretch':
			base.backgroundSize = '100% 100%';
			break;
		case 'center':
			base.backgroundSize = 'auto';
			break;
		case 'fill':
		case 'span':
		default:
			base.backgroundSize = 'cover';
			break;
	}
	return {
		backgroundImage: `url(${url})`,
		...base,
	};
});

const sel = reactive({ active: false, x: 0, y: 0, w: 0, h: 0 });
let seed: { x: number; y: number } | null = null;
/** 框选命中的磁贴 key（fs:id / app:应用名），同步给应用列表选中集合 */
const boxKeys = ref<string[]>([]);
/** 应用列表当前选中集合（含框选/点击），桌面右键删除用 */
const selKeys = ref<string[]>([]);

/** 从 DOM 高亮状态收集框选命中的磁贴 key */
const collectBoxSelected = () => {
	const keys: string[] = [];
	document
		.querySelectorAll<HTMLElement>('.application-list .box-selected')
		.forEach(el => {
			const fsId = el.getAttribute('data-fs-id');
			const appName = el.getAttribute('data-app-name');
			if (fsId) keys.push('fs:' + fsId);
			else if (appName) keys.push('app:' + appName);
		});
	return keys;
};

const onContextMenu = (e: MouseEvent) => {
	e.preventDefault();
	e.stopPropagation();
	// 根据右键目标判断菜单类型：落在应用图标上是应用菜单，其余为桌面菜单
	const appEl = (e.target as HTMLElement).closest('.application');
	kind.value = appEl ? 'app' : 'desktop';
	// 应用图标菜单：记录右键目标应用（桌面文件磁贴有独立的文件菜单，不经过这里）
	targetAppName.value = appEl?.getAttribute('data-app-name') || '';
	visible.value = true;
	position.x = e.x;
	position.y = e.y;
};

const startBoxSelect = (e: MouseEvent) => {
	// 左键、且按下点不在磁贴/窗口/菜单上才触发框选（磁贴区内的空隙也可框选）
	if (e.button !== 0) return;
	if (
		(e.target as HTMLElement).closest(
			'.application, .fs-app, .app-wrapper, .fs-menu, .fs-rename'
		)
	)
		return;
	const deskEl = e.currentTarget as HTMLElement;
	if (!deskEl) return;
	const rect = deskEl.getBoundingClientRect();
	seed = { x: e.clientX - rect.left, y: e.clientY - rect.top };
	sel.active = true;
	sel.x = seed.x;
	sel.y = seed.y;
	sel.w = 0;
	sel.h = 0;

	const handleMove = (ev: MouseEvent) => {
		if (!seed) return;
		const cur = document.querySelector('#desktop');
		if (!cur) return;
		const r = cur.getBoundingClientRect();
		const x = ev.clientX - r.left;
		const y = ev.clientY - r.top;
		sel.x = Math.min(seed.x, x);
		sel.y = Math.min(seed.y, y);
		sel.w = Math.abs(x - seed.x);
		sel.h = Math.abs(y - seed.y);
		// 拖拽过程中实时高亮与选区相交的图标
		updateSelection();
	};
	const handleUp = () => {
		document.removeEventListener('mousemove', handleMove);
		document.removeEventListener('mouseup', handleUp);
		seed = null;
		updateSelection();
		// 框选结果写入选中集合：Delete / 右键删除作用于全部选中磁贴
		boxKeys.value = collectBoxSelected();
		sel.active = false;
	};
	document.addEventListener('mousemove', handleMove);
	document.addEventListener('mouseup', handleUp);
};

/** 选区与图标相交检测：应用磁贴 + 桌面文件磁贴统一处理 */
const updateSelection = () => {
	clearSelection();
	if (sel.w <= 4 || sel.h <= 4) return;
	const deskEl = document.querySelector('#desktop');
	if (!deskEl) return;
	const desk = deskEl.getBoundingClientRect();
	document
		.querySelectorAll<HTMLElement>(
			'#desktop .application-list .application, #desktop .application-list .fs-app'
		)
		.forEach(el => {
			const r = el.getBoundingClientRect();
			const iconLeft = r.left - desk.left;
			const iconTop = r.top - desk.top;
			if (
				iconLeft < sel.x + sel.w &&
				iconLeft + r.width > sel.x &&
				iconTop < sel.y + sel.h &&
				iconTop + r.height > sel.y
			) {
				el.classList.add('box-selected');
			}
		});
};

const clearSelection = () => {
	document
		.querySelectorAll<HTMLElement>('.application-list .box-selected')
		.forEach(el => el.classList.remove('box-selected'));
};
</script>
<style scoped lang="less">
.desktop {
	flex: 1;
	overflow: hidden;
	min-height: 0px;
	min-width: 0px;
	position: relative;
	.selection-box {
		position: absolute;
		z-index: 30;
		background: rgba(0, 120, 215, 0.15);
		border: 1px solid #0078d7;
		pointer-events: none;
	}
}
</style>
