<template>
	<div
		v-if="systemStore.desktopIconsVisible"
		class="application-list"
		:class="[`icon-${systemStore.desktopIconSize}`, { 'free-mode': freeMode }]"
		@dragover.prevent
		@drop.prevent="onDropToBlank"
		@click="onBlankClick"
	>
		<!-- 应用与桌面文件混合渲染：可互相穿插排列 -->
		<Application
			v-for="tile in orderedTiles"
			:key="tile.key"
			:app-item="tile.kind === 'app' ? tile.app : undefined"
			:fs-node="tile.kind === 'fs' ? tile.fs : undefined"
			:style="freeMode ? tileStyle(tile.key) : undefined"
			:renaming="tile.kind === 'fs' && renamingId === tile.fs.id"
			:rename-model="renameInput"
			:drop-target="dropTargetKey === tile.key"
			:selected="selectedKeys.includes(tile.key)"
			@menu="
				tile.kind === 'fs' ? openFsMenu($event, tile.fs) : handleMenu($event)
			"
			@open="openFsItem(tile.fs)"
			@click.stop="onTileClick(tile, $event)"
			@update:rename-model="renameInput = $event"
			@commit-rename="tile.kind === 'fs' && commitRename(tile.fs)"
			@cancel-rename="renamingId = null"
			@dragstart="onTileDragStart($event, tile)"
			@dragover="onTileDragOver($event, tile)"
			@drop.stop="onTileDrop($event, tile)"
			@dragend="onDragEnd"
		/>

		<!-- 桌面文件右键菜单（打开/重命名/删除） -->
		<div
			v-if="fsMenu.visible"
			class="fs-menu"
			:style="{ left: fsMenu.x + 'px', top: fsMenu.y + 'px' }"
			@click.stop
			@contextmenu.prevent
		>
			<div class="fs-menu-item" @click="menuOpen">{{ $t('打开') }}</div>
			<div class="fs-menu-item" @click="menuRename">{{ $t('重命名') }}</div>
			<div
				v-if="fsZipTarget && isZipName(fsZipTarget.name)"
				class="fs-menu-item"
				@click="menuUnzip"
			>
				{{ $t('解压到当前文件夹') }}
			</div>
			<div v-else-if="fsZipTarget" class="fs-menu-item" @click="menuZip">
				{{ $t('压缩为 ZIP') }}
			</div>
			<div
				v-if="fsZipTarget && isTextFile(fsZipTarget.name)"
				class="fs-menu-item"
				@click="menuOpenWith('notepad')"
			>
				{{ $t('用记事本打开') }}
			</div>
			<div
				v-if="fsZipTarget && isImageFile(fsZipTarget.name)"
				class="fs-menu-item"
				@click="menuOpenWith('viewer')"
			>
				{{ $t('用照片查看') }}
			</div>
			<div class="fs-menu-item" @click="menuProps">{{ $t('属性') }}</div>
			<div class="fs-menu-item danger" @click="menuDelete">
				{{ $t('删除') }}
			</div>
		</div>
	</div>
	<FilePropsDialog :node="propsNode" @close="propsNode = null" />
</template>
<script setup lang="ts">
import {
	computed,
	markRaw,
	onBeforeUnmount,
	onMounted,
	reactive,
	ref,
	watch,
} from 'vue';
import FileViewer from '@/newTab/components/Apps/FileViewer/index.vue';
import MusicPlayer from '@/newTab/components/Apps/MusicPlayer/index.vue';
import {
	useFsStore,
	useInstallAppStore,
	useAppStore,
	useSystemStore,
	type IFsNode,
} from '@/newTab/store';
import {
	isLnkNode,
	lnkTargetApp,
	isMusicName,
	isLrcName,
	isZipName,
} from '@/newTab/utils/lnk';
import FilePropsDialog from '@/newTab/components/FilePropsDialog.vue';
import Application from './app-item.vue';
import { storeToRefs } from 'pinia';

const installAppStore = useInstallAppStore();
const appStore = useAppStore();
const fs = useFsStore();
const systemStore = useSystemStore();

const { appList } = storeToRefs(installAppStore);
const emit = defineEmits<{
	(event: 'menu', e: MouseEvent): void;
	(event: 'selection-change', keys: string[]): void;
}>();
const handleMenu = (e: MouseEvent) => {
	emit('menu', e);
};
/** 桌面框选命中的磁贴 key（Desktop 收集后传入） */
const props = defineProps<{ boxKeys?: string[] }>();

/* ---------- 统一磁贴模型：应用、桌面文件混合，可互相穿插 ---------- */
interface ITile {
	key: string; // 'app:应用名' | 'fs:文件id'
	kind: 'app' | 'fs';
	displayName: string;
	app?: (typeof appList.value)[number];
	fs?: IFsNode;
}

const desktopFiles = computed(() =>
	fs.desktopId ? fs.children(fs.desktopId) : []
);

/** 被移入文件夹的应用（桌面不再显示磁贴，文件夹内生成 .lnk 快捷方式）——状态在 fs store */

const allTiles = computed<ITile[]>(() => [
	...desktopFiles.value.map(f => ({
		key: 'fs:' + f.id,
		kind: 'fs' as const,
		displayName: f.name,
		fs: f,
	})),
	...appList.value
		.filter(a => !fs.movedApps.includes(a.appName))
		.map(a => ({
			key: 'app:' + a.appName,
			kind: 'app' as const,
			displayName: a.appName,
			app: a,
		})),
]);

/** 混合排序键：文件夹优先，其余按显示名 */
const sortName = (t: ITile) =>
	(t.fs?.type === 'folder' ? '0' : '1') + t.displayName;

const ORDER_KEY = 'desktopTileOrder';
const tileOrder = ref<string[]>(
	(() => {
		try {
			return JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
		} catch {
			return [];
		}
	})()
);
const persistOrder = () => {
	localStorage.setItem(ORDER_KEY, JSON.stringify(tileOrder.value));
};

const orderedTiles = computed<ITile[]>(() => {
	const list = [...allTiles.value];
	// 自动排列：混合按名称排序（文件夹优先）
	if (systemStore.desktopAutoArrange) {
		return list.sort((a, b) => sortName(a).localeCompare(sortName(b), 'zh-CN'));
	}
	// 手动顺序：tileOrder 里的按其中索引；未收录的按名称追加
	const order = tileOrder.value;
	return list.sort((a, b) => {
		const ia = order.indexOf(a.key);
		const ib = order.indexOf(b.key);
		if (ia === -1 && ib === -1)
			return sortName(a).localeCompare(sortName(b), 'zh-CN');
		if (ia === -1) return 1;
		if (ib === -1) return -1;
		return ia - ib;
	});
});

/* ---------- 拖拽状态 ---------- */
const dragKey = ref<string | null>(null);
const dropTargetKey = ref<string | null>(null);

/** 回收站磁贴：文件/应用磁贴拖入即删除（文件移入回收站，应用磁贴从桌面移除） */
const isRecycleTile = (t: ITile) =>
	t.kind === 'app' && t.app?.appName === '回收站';

const onDragEnd = () => {
	dragKey.value = null;
	dropTargetKey.value = null;
	fs.dragFs = null;
};

const onTileDragStart = (e: DragEvent, tile: ITile) => {
	dragKey.value = tile.key;
	e.dataTransfer?.setData('text/plain', tile.key);
	// 记录跨窗口拖拽载荷（资源管理器可作为放下目标）：文件 → 移动；应用 → 生成 .lnk
	if (tile.kind === 'fs') {
		fs.dragFs = { kind: 'fs', id: tile.fs.id, from: fs.desktopId ?? null };
	} else {
		fs.dragFs = {
			kind: 'app',
			appName: tile.app.appName,
			from: fs.desktopId ?? null,
		};
	}
};
const onTileDragOver = (e: DragEvent, tile: ITile) => {
	// 外来拖拽（资源管理器 ↔ 桌面）：文件夹磁贴高亮接收
	if (!dragKey.value) {
		dropTargetKey.value =
			!!fs.dragFs && tile.kind === 'fs' && tile.fs?.type === 'folder'
				? tile.key
				: null;
		return;
	}
	if (dragKey.value === tile.key) return;
	// 文件夹接收文件拖入 / 回收站接收删除的高亮优先
	const targetIsFolder = tile.kind === 'fs' && tile.fs?.type === 'folder';
	const targetIsRecycle = isRecycleTile(tile);
	if (targetIsFolder || targetIsRecycle) {
		dropTargetKey.value = tile.key;
		return;
	}
	dropTargetKey.value = null;
	// 实时穿插换位：被拖磁贴插到目标位置
	const keys = orderedTiles.value.map(t => t.key);
	const from = keys.indexOf(dragKey.value);
	const to = keys.indexOf(tile.key);
	if (from === -1 || to === -1) return;
	keys.splice(from, 1);
	keys.splice(to, 0, dragKey.value);
	tileOrder.value = keys;
};
const onTileDrop = (e: DragEvent, tile: ITile) => {
	// 外来拖拽：文件 → 文件夹磁贴移入/其余移到桌面；应用 → 文件夹磁贴生成 .lnk，其余取消
	if (!dragKey.value && fs.dragFs) {
		const drag = fs.dragFs;
		const onFolder = tile.kind === 'fs' && tile.fs?.type === 'folder';
		if (onFolder) {
			if (drag.kind === 'fs') {
				if (tile.fs.id !== drag.id) fs.move(drag.id, tile.fs.id);
			} else if (tile.fs.id !== fs.desktopId) {
				fs.addAppShot(tile.fs.id, drag.appName);
			}
		} else if (drag.kind === 'fs') {
			fs.move(drag.id, fs.desktopId ?? null);
		}
		onDragEnd();
		return;
	}
	// 拖到回收站磁贴 → 删除：文件移入回收站，应用磁贴从桌面移除
	const isRecycleTarget = isRecycleTile(tile) && dragKey.value !== tile.key;
	if (isRecycleTarget && dragKey.value?.startsWith('fs:')) {
		fs.remove(dragKey.value.slice(3));
		const rm = dragKey.value;
		tileOrder.value = tileOrder.value.filter(k => k !== rm);
		persistOrder();
		selectedKeys.value = selectedKeys.value.filter(k => k !== rm);
		onDragEnd();
		return;
	}
	if (isRecycleTarget && dragKey.value?.startsWith('app:')) {
		fs.hideAppTile(dragKey.value.slice(4));
		const rm = dragKey.value;
		tileOrder.value = tileOrder.value.filter(k => k !== rm);
		persistOrder();
		selectedKeys.value = selectedKeys.value.filter(k => k !== rm);
		onDragEnd();
		return;
	}
	const isFolderTarget =
		tile.kind === 'fs' &&
		tile.fs?.type === 'folder' &&
		dragKey.value !== tile.key;
	// 文件拖入文件夹 → 真实移动节点
	if (isFolderTarget && dragKey.value?.startsWith('fs:')) {
		fs.move(dragKey.value.slice(3), tile.fs.id);
		// 从穿插顺序中清理已移走的文件
		const rm = dragKey.value;
		tileOrder.value = tileOrder.value.filter(k => k !== rm);
		persistOrder();
		selectedKeys.value = selectedKeys.value.filter(k => k !== rm);
	}
	// 应用拖入文件夹 → 生成 .lnk 快捷方式节点并隐藏桌面磁贴
	else if (isFolderTarget && dragKey.value?.startsWith('app:')) {
		fs.addAppShot(tile.fs.id, dragKey.value.slice(4));
		const rm = dragKey.value;
		tileOrder.value = tileOrder.value.filter(k => k !== rm);
		persistOrder();
		selectedKeys.value = selectedKeys.value.filter(k => k !== rm);
	} else if (dragKey.value) {
		// freeMode：按鼠标落点摆放该磁贴（其它磁贴固化不动）
		if (freeMode.value && e) {
			setTilePos(dragKey.value, e.clientX, e.clientY);
		} else {
			persistOrder();
		}
	}
	onDragEnd();
};

/* ---------- 选中状态（Win10 交互） ---------- */
const selectedKeys = ref<string[]>([]);
const anchorKey = ref<string | null>(null);

// 框选结果同步：Desktop 收集的命中磁贴写入本地选中集合
watch(
	() => props.boxKeys,
	keys => {
		if (keys && keys.length) {
			selectedKeys.value = [...keys];
			anchorKey.value = keys[keys.length - 1] || null;
		}
	}
);
// 选中集合变化上报（桌面右键「删除」的可用性判断）
watch(selectedKeys, keys => emit('selection-change', [...keys]));

const onTileClick = (tile: ITile, e: MouseEvent) => {
	closeFsMenu();
	// Ctrl/Cmd + 单击：切换选中（多选）
	if (e.ctrlKey || e.metaKey) {
		if (selectedKeys.value.includes(tile.key)) {
			selectedKeys.value = selectedKeys.value.filter(k => k !== tile.key);
		} else {
			selectedKeys.value = [...selectedKeys.value, tile.key];
		}
		anchorKey.value = tile.key;
		return;
	}
	// Shift + 单击：从锚点到当前的范围多选
	if (e.shiftKey) {
		const keys = orderedTiles.value.map(t => t.key);
		const ai = anchorKey.value
			? keys.indexOf(anchorKey.value)
			: keys.indexOf(tile.key);
		const bi = keys.indexOf(tile.key);
		if (ai !== -1 && bi !== -1) {
			const [s, t2] = ai < bi ? [ai, bi] : [bi, ai];
			selectedKeys.value = keys.slice(s, t2 + 1);
		}
		return;
	}
	// 单击：单选
	selectedKeys.value = [tile.key];
	anchorKey.value = tile.key;
};

const onBlankClick = () => {
	closeFsMenu();
	selectedKeys.value = [];
};

/** 当前选中的虚拟文件节点 id（仅文件/文件夹磁贴） */
const selectedFileIds = () =>
	selectedKeys.value
		.filter(k => k.startsWith('fs:'))
		.map(k => k.slice(3))
		.filter(id => fs.nodes[id]);

const deleteFiles = (ids: string[]) => {
	if (!ids.length) return;
	ids.forEach(id => fs.remove(id));
	const rmKeys = ids.map(id => 'fs:' + id);
	const rm = new Set(rmKeys);
	selectedKeys.value = selectedKeys.value.filter(k => !rm.has(k));
	tileOrder.value = tileOrder.value.filter(k => !rm.has(k));
	persistOrder();
};

/** 删除全部选中磁贴：文件节点真删（音频联动清 Blob）；应用磁贴从桌面移除 */
const deleteSelectedAll = () => {
	const keys = selectedKeys.value;
	if (!keys.length) return;
	deleteFiles(
		keys
			.filter(k => k.startsWith('fs:'))
			.map(k => k.slice(3))
			.filter(id => fs.nodes[id])
	);
	keys
		.filter(k => k.startsWith('app:'))
		.forEach(k => fs.hideAppTile(k.slice(4)));
	const rm = new Set(keys);
	selectedKeys.value = selectedKeys.value.filter(k => !rm.has(k));
	tileOrder.value = tileOrder.value.filter(k => !rm.has(k));
	persistOrder();
};

/* ---------- 键盘操作（Win10：Delete 删除 / F2 重命名 / Enter 打开 / Esc 取消） ---------- */
const onDocKey = (e: KeyboardEvent) => {
	const el = e.target as HTMLElement | null;
	if (
		el &&
		(el.tagName === 'INPUT' ||
			el.tagName === 'TEXTAREA' ||
			el.isContentEditable)
	)
		return;
	const ids = selectedFileIds();
	if (e.key === 'Escape') {
		selectedKeys.value = [];
	} else if (e.key === 'Delete') {
		deleteSelectedAll();
	} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
		// 全选（文件磁贴 + 应用磁贴）
		e.preventDefault();
		selectedKeys.value = orderedTiles.value.map(t => t.key);
	} else if (e.key === 'F2') {
		if (ids[0]) {
			renamingId.value = ids[0];
			renameInput.value = fs.nodes[ids[0]].name;
		}
	} else if (e.key === 'Enter') {
		if (ids[0]) {
			openFsItem(fs.nodes[ids[0]]);
		}
	}
};

/* ---------- 桌面文件：右键菜单 / 重命名 / 打开 ---------- */
const fsMenu = reactive({ visible: false, x: 0, y: 0, id: '' });
const renamingId = ref<string | null>(null);
const renameInput = ref('');

const openFsMenu = (e: MouseEvent, f: IFsNode) => {
	// Win10：右键的图标不在选中集合 → 单选它；已在选中集合（含多选）→ 保持
	const key = 'fs:' + f.id;
	if (!selectedKeys.value.includes(key)) {
		selectedKeys.value = [key];
		anchorKey.value = key;
	}
	fsMenu.visible = true;
	fsMenu.x = e.clientX;
	fsMenu.y = e.clientY;
	fsMenu.id = f.id;
};
const closeFsMenu = () => {
	fsMenu.visible = false;
};
/** 右键菜单作用目标 = 选中集合中的文件；兜底右键的那一个 */
const menuFileIds = () => {
	const ids = selectedFileIds();
	if (ids.length) return ids;
	return fsMenu.id && fs.nodes[fsMenu.id] ? [fsMenu.id] : [];
};
const menuOpen = () => {
	const ids = menuFileIds();
	closeFsMenu();
	if (ids[0]) openFsItem(fs.nodes[ids[0]]);
};
const menuRename = () => {
	const ids = menuFileIds();
	closeFsMenu();
	if (!ids[0]) return;
	renamingId.value = ids[0];
	renameInput.value = fs.nodes[ids[0]].name;
};
const menuDelete = () => {
	const ids = menuFileIds();
	closeFsMenu();
	deleteFiles(ids);
};
/** 右键目标 fs 节点（压缩/解压入口判断用） */
const fsZipTarget = computed<IFsNode | null>(() => {
	const ids = menuFileIds();
	return ids[0] ? fs.nodes[ids[0]] || null : null;
});
const menuZip = () => {
	const ids = menuFileIds();
	closeFsMenu();
	fs.zipNodes(ids, fs.desktopId ?? null);
};
const isTextFile = (name: string) => /\.(txt|md|lrc)$/i.test(name);
const isImageFile = (name: string) => /\.(png|jpe?g|gif|bmp|webp)$/i.test(name);
/** 打开方式：指定应用打开文件 */
const menuOpenWith = (which: 'notepad' | 'viewer') => {
	const id = fsZipTarget.value?.id;
	closeFsMenu();
	if (!id || !fs.nodes[id]) return;
	const item = fs.nodes[id];
	if (which === 'notepad') {
		const np = installAppStore.appList.find(a => a.appName === '记事本');
		if (np) {
			appStore.openApp({
				appName: item.name,
				logo: '',
				component: np.component,
				fsFileId: item.id,
			});
		}
		return;
	}
	openFsItem(item);
};
/** 属性对话框 */
const propsNode = ref<IFsNode | null>(null);
const menuProps = () => {
	const id = fsZipTarget.value?.id;
	closeFsMenu();
	if (id) propsNode.value = fs.nodes[id] || null;
};
const menuUnzip = () => {
	const id = fsZipTarget.value?.id;
	closeFsMenu();
	if (id) fs.unzipNode(id, fs.desktopId ?? null);
};
const commitRename = (f: IFsNode) => {
	if (renamingId.value === f.id && renameInput.value.trim()) {
		fs.rename(f.id, renameInput.value);
	}
	renamingId.value = null;
};

const onDocClick = (e?: Event) => {
	// 忽略右键 click（右键松开派发 button=2 的 click，否则刚打开的文件菜单被立即关闭）
	if (
		e &&
		(e as MouseEvent).button !== undefined &&
		(e as MouseEvent).button !== 0
	)
		return;
	closeFsMenu();
};
onMounted(() => {
	document.addEventListener('click', onDocClick);
	document.addEventListener('keydown', onDocKey);
	// 桌面右键菜单「删除」：删除全部选中磁贴
	document.addEventListener('desktop-delete-selected', deleteSelectedAll);
});
onBeforeUnmount(() => {
	document.removeEventListener('click', onDocClick);
	document.removeEventListener('keydown', onDocKey);
	document.removeEventListener('desktop-delete-selected', deleteSelectedAll);
});

/* ---------- 自由摆放模式（关闭「网格对齐」时启用） ---------- */
/* 规则：位置固化——拖拽只影响被拖磁贴，其它磁贴永不重排；
 * 落点钳制留边距不贴屏幕边缘；吸附仅在「网格对齐」开启时生效；磁贴不重叠（就近找空槽） */
const FREE_POS_KEY = 'desktopFreePos_v3';
const freePos = ref<Record<string, { x: number; y: number }>>(
	(() => {
		try {
			return JSON.parse(localStorage.getItem(FREE_POS_KEY) || '{}');
		} catch {
			return {};
		}
	})()
);
const freeMode = computed(() => !systemStore.desktopGridAlign);
/** 容器内边距（落点最小边距，不贴屏幕边缘） */
const FREE_PAD = 15;

/** 磁贴视觉尺寸（重叠判定用实际渲染尺寸而非槽位尺寸） */
const iconW = () =>
	systemStore.desktopIconSize === 'large'
		? 56
		: systemStore.desktopIconSize === 'small'
			? 30
			: 40;
/** 网格槽位尺寸（随「查看-图标大小」变化，与 CSS 网格槽位保持一致） */
const tileW = () => (iconW() === 30 ? 44 : iconW() === 56 ? 70 : 88);
const tileH = () => (iconW() === 30 ? 52 : iconW() === 56 ? 84 : 92);
/** 网格槽位步长 = 槽位尺寸 + 间距（与 CSS Grid 的 gap: 4px 10px 保持一致） */
const stepX = () => tileW() + 10;
const stepY = () => tileH() + 4;
const tileVisualH = () => iconW() + 21;

const freeRows = () => {
	const container = document.querySelector('.application-list');
	if (!container) {
		// DOM 未就绪：按视口高度估算
		return Math.max(1, Math.floor((window.innerHeight - 130) / stepY()));
	}
	return Math.max(1, Math.floor((container.clientHeight - 30) / stepY()));
};

const persistFreePos = () => {
	localStorage.setItem(FREE_POS_KEY, JSON.stringify(freePos.value));
};

/** 位置固化：未分配位置的磁贴按列优先分配空槽并持久化。
 * 已固化的磁贴位置不再参与计算——拖拽/增删磁贴不会导致其它磁贴重排 */
const assignFreeSlots = () => {
	if (!freeMode.value) return;
	const used = new Set<string>();
	for (const p of Object.values(freePos.value)) {
		used.add(`${Math.round(p.x / stepX())},${Math.round(p.y / stepY())}`);
	}
	const rows = freeRows();
	let changed = false;
	const next = { ...freePos.value };
	outer: for (const t of orderedTiles.value) {
		if (next[t.key]) continue;
		for (let c = 0; c < 60; c++) {
			for (let r = 0; r < rows; r++) {
				if (!used.has(`${c},${r}`)) {
					used.add(`${c},${r}`);
					next[t.key] = {
						x: c * stepX() + FREE_PAD,
						y: r * stepY() + FREE_PAD,
					};
					changed = true;
					continue outer;
				}
			}
		}
	}
	if (changed) {
		freePos.value = next;
		persistFreePos();
	}
};

/** 磁贴当前坐标（freeMode 下位置都已固化，兜底容器原点） */
const tileXY = (key: string) => {
	const saved = freePos.value[key];
	if (saved) return { x: saved.x, y: saved.y };
	return { x: FREE_PAD, y: FREE_PAD };
};

const tileStyle = (key: string) => {
	const { x, y } = tileXY(key);
	return { position: 'absolute', left: x + 'px', top: y + 'px' };
};

const rectsOverlap = (
	a: { x: number; y: number },
	b: { x: number; y: number }
) =>
	a.x < b.x + iconW() &&
	a.x + iconW() > b.x &&
	a.y < b.y + tileVisualH() &&
	a.y + tileVisualH() > b.y;

const setTilePos = (key: string, clientX: number, clientY: number) => {
	const container = document.querySelector('.application-list');
	if (!container) return;
	const r = container.getBoundingClientRect();
	const cols = Math.max(1, Math.floor((r.width - FREE_PAD * 2) / stepX()));
	const rows = Math.max(1, Math.floor((r.height - FREE_PAD * 2) / stepY()));
	// 自由落点：钳制在网格区域内，磁贴不可被裁剪、不贴屏幕边缘
	let x = Math.max(
		FREE_PAD,
		Math.min(clientX - r.left - iconW() / 2, (cols - 1) * stepX() + FREE_PAD)
	);
	let y = Math.max(
		FREE_PAD,
		Math.min(
			clientY - r.top - tileVisualH() / 2,
			(rows - 1) * stepY() + FREE_PAD
		)
	);
	// 「网格对齐」开启时：接近网格线自动吸附（阈值内吸附到槽位线，两轴独立判断）
	if (systemStore.desktopGridAlign) {
		const colN = Math.round((x - FREE_PAD) / stepX());
		const rowN = Math.round((y - FREE_PAD) / stepY());
		x = colN * stepX() + FREE_PAD;
		y = rowN * stepY() + FREE_PAD;
	}
	// 其它磁贴位置固化不动：落点重叠 → 从落点起就近找空槽放置
	const occupied = allTiles.value
		.filter(t => t.key !== key)
		.map(t => ({ key: t.key, ...tileXY(t.key) }));
	const hit = occupied.find(o => rectsOverlap({ x, y }, o));
	if (hit) {
		const c0 = Math.round((x - FREE_PAD) / stepX());
		const r0 = Math.round((y - FREE_PAD) / stepY());
		outer: for (let dc = 0; dc < cols; dc++) {
			for (let dcx = 0; dcx <= dc; dcx++) {
				const candidates: Array<[number, number]> = [
					[c0 + dcx, r0 + (dc - dcx)],
					[c0 - dcx, r0 + (dc - dcx)],
					[c0 + dcx, r0 - (dc - dcx)],
					[c0 - dcx, r0 - (dc - dcx)],
				];
				for (const [c, rr] of candidates) {
					if (c < 0 || c >= cols || rr < 0 || rr >= rows) continue;
					const px = c * stepX() + FREE_PAD;
					const py = rr * stepY() + FREE_PAD;
					if (!occupied.some(o => rectsOverlap({ x: px, y: py }, o))) {
						x = px;
						y = py;
						break outer;
					}
				}
			}
		}
	}
	freePos.value = { ...freePos.value, [key]: { x, y } };
	persistFreePos();
};

/* 重排策略（freeMode 下其它磁贴位置固化，仅以下时机整体重排） */
// 进入 free 模式：清空固化位置，重新分配
watch(freeMode, on => {
	if (!on) return;
	freePos.value = {};
	assignFreeSlots();
});
// 新磁贴出现：只为新增磁贴分配空槽，已固化的磁贴不动
watch(orderedTiles, () => assignFreeSlots());
// 切换「自动排列」/「排序方式」/「图标大小」：清空固化位置，按当前顺序重新排列
watch(
	() => [
		systemStore.desktopAutoArrange,
		fs.desktopSortKey,
		systemStore.desktopIconSize,
	],
	() => {
		if (!freeMode.value) return;
		freePos.value = {};
		assignFreeSlots();
	}
);
// DOM 就绪后固化初始布局（freeMode 下）
onMounted(() => assignFreeSlots());

// 磁贴拖到桌面空白处：自由摆放模式下记录落点位置；
// 外来拖拽：文件移到桌面目录；开始菜单等拖来的应用 → 桌面生成快捷方式
const onDropToBlank = (e?: DragEvent) => {
	if (!dragKey.value && fs.dragFs) {
		const drag = fs.dragFs;
		if (drag.kind === 'fs') {
			fs.move(drag.id, fs.desktopId ?? null);
		} else if (drag.from !== fs.desktopId) {
			fs.addAppShot(fs.desktopId ?? null, drag.appName);
		}
		onDragEnd();
		return;
	}
	if (freeMode.value && e && dragKey.value) {
		setTilePos(dragKey.value, e.clientX, e.clientY);
	}
	onDragEnd();
};

/* ---------- 打开文件 ---------- */
const openFsItem = (f: IFsNode) => {
	if (f.type === 'folder') {
		appStore.openApp({
			appName: f.name,
			logo: '',
			component: installAppStore.appList.find(
				a => a.appName === '文件资源管理器'
			)?.component,
			// 定位到该文件夹：资源管理器直接展示其中的内容
			folderId: f.id,
		});
		return;
	}
	const ext = f.name.split('.').pop()?.toLowerCase() || '';
	// 应用快捷方式（应用拖入文件夹/开始菜单发送生成）：双击打开对应应用
	if (isLnkNode(f)) {
		const app = lnkTargetApp(f, installAppStore.appList);
		if (app) {
			appStore.openApp({
				appName: app.appName,
				logo: app.logo,
				component: app.component,
				url: app.url,
			});
		}
		return;
	}
	if (ext === 'txt' || ext === 'md' || isLrcName(f.name)) {
		appStore.openApp({
			appName: f.name,
			logo: '',
			component: installAppStore.appList.find(a => a.appName === '记事本')
				?.component,
			fsFileId: f.id,
		});
		return;
	}
	// 音频文件：双击打开 Groove 音乐播放器并播放该文件
	if (isMusicName(f.name)) {
		appStore.openApp({
			appName: f.name,
			logo: '',
			component: markRaw(MusicPlayer),
			fsFileId: f.id,
		});
		return;
	}
	const viewable = [
		'png',
		'jpg',
		'jpeg',
		'gif',
		'bmp',
		'webp',
		'pptx',
		'ppt',
		'docx',
		'doc',
		'pdf',
		'xlsx',
		'xls',
		'csv',
	];
	if (viewable.includes(ext)) {
		appStore.openApp({
			appName: f.name,
			logo: '',
			component: markRaw(FileViewer),
			fsFileId: f.id,
		});
	}
};
</script>
<style scoped lang="less">
.application-list {
	/* Win10 桌面式列优先网格：从上到下排满再换列，保证所有图标在视口内 */
	display: grid;
	grid-template-rows: repeat(auto-fill, 92px);
	grid-auto-flow: column;
	grid-auto-columns: 88px;
	gap: 4px 10px;
	align-content: start;
	padding: 15px;
	max-height: 100%;
	overflow: hidden auto;
	/* 网格槽位随「查看-图标大小」变化（与 free-mode 步长 tileW/tileH 一致） */
	&.icon-small {
		grid-template-rows: repeat(auto-fill, 52px);
		grid-auto-columns: 44px;
	}
	&.icon-large {
		grid-template-rows: repeat(auto-fill, 84px);
		grid-auto-columns: 70px;
	}
	/* 自由摆放模式：脱离网格，磁贴按坐标绝对定位；容器撑满高度防止磁贴被裁剪 */
	&.free-mode {
		display: block;
		position: relative;
		min-height: 100%;
		.fs-app,
		:deep(.application) {
			position: absolute;
			margin: 0;
		}
	}
}
/* 桌面文件右键菜单 */
.fs-menu {
	position: fixed;
	z-index: 1000;
	min-width: 140px;
	padding: 4px;
	background: #fff;
	border: 1px solid rgba(0, 0, 0, 0.15);
	border-radius: 6px;
	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
	.fs-menu-item {
		padding: 7px 14px;
		font-size: 13px;
		color: #333;
		border-radius: 4px;
		cursor: pointer;
		&:hover {
			background: #eef5fd;
		}
		&.danger {
			color: #c42b1c;
		}
	}
}
</style>
