<template>
	<div class="start-menu" :style="mergedStyle" ref="dialogRef">
		<!-- 开始菜单体 -->
		<div class="start-body">
			<div class="system-menu">
				<div class="top-menu">
					<div class="menu-item">
						<div class="menu-icon">
							<svg-icon name="menu" />
						</div>
						<div class="menu-name">{{ $t('system.menu.开始') }}</div>
					</div>
				</div>
				<div class="bottom-menu">
					<div class="menu-item" @click="openStartFolder('文档')">
						<div class="menu-icon">
							<svg-icon name="doc" />
						</div>
						<div class="menu-name">{{ $t('system.menu.文档') }}</div>
					</div>
					<div class="menu-item" @click="openStartFolder('图片')">
						<div class="menu-icon">
							<svg-icon name="picture" />
						</div>
						<div class="menu-name">{{ $t('system.menu.图片') }}</div>
					</div>
					<div class="menu-item" @click="openAccount">
						<div class="menu-icon">
							<svg-icon name="user" />
						</div>
						<div class="menu-name">{{ userStore.name }}</div>
					</div>
					<div class="menu-item" @click="openSetting">
						<div class="menu-icon">
							<svg-icon name="setting" />
						</div>
						<div class="menu-name">{{ $t('system.menu.设置') }}</div>
					</div>
					<div class="menu-item" @click="handlePower">
						<div class="menu-icon">
							<svg-icon name="power" />
						</div>
						<div class="menu-name">{{ $t('system.menu.电源') }}</div>
					</div>
					<div class="menu-item" @click="handleLock">
						<div class="menu-icon">
							<svg-icon name="user" />
						</div>
						<div class="menu-name">{{ $t('system.menu.锁定') }}</div>
					</div>
					<div class="menu-item" @click="handleRun">
						<div class="menu-icon">
							<svg-icon name="menu" />
						</div>
						<div class="menu-name">{{ $t('system.menu.运行') }}</div>
					</div>
				</div>
			</div>
			<div class="scroll-menu">
				<!-- 字母网格视图：点击分组标题字母后，覆盖中间列显示所有字母供选择 -->
				<div
					v-if="alphaPopup"
					class="alpha-close-layer"
					@click.stop="alphaPopup = false"
				></div>
				<div v-if="alphaPopup" class="alpha-grid">
					<span
						v-for="letter in allAlpha"
						:key="letter"
						class="alpha-cell"
						:class="{ 'has-app': allLetters.includes(letter) }"
						@click.stop="chooseLetter(letter)"
					>
						{{ letter }}
					</span>
				</div>

				<!-- 中间栏：常用网站 + 所有应用（字母分组列表） -->
				<div class="all-app-column" ref="allAppColumn">
					<div class="alpha-group site-group">
						<div class="alpha-letter">
							{{ $t('system.menu.常用网站') }}
						</div>
						<div
							v-for="site in sites"
							:key="site.url"
							class="alpha-app site-item"
							@click="openSite(site)"
						>
							<img
								v-if="site.favicon && !faviconErr.has(site.url)"
								:src="site.favicon"
								alt=""
								@error="faviconErr.add(site.url)"
							/>
							<div
								v-else
								class="site-letter"
								:style="{ background: site.color }"
							>
								{{ site.letter }}
							</div>
							<span>{{ site.title }}</span>
						</div>
					</div>
					<div
						v-for="group in groupedApps"
						:key="group.letter"
						class="alpha-group"
						:data-group="group.letter"
					>
						<div class="alpha-letter" @click="openAlphaPopup">
							{{ group.letter }}
						</div>
						<div
							v-for="app in group.apps"
							:key="app.appName"
							class="alpha-app"
							draggable="true"
							@click="openApp(app)"
							@contextmenu.prevent.stop="
								openTileMenu($event, 'app', { appName: app.appName })
							"
							@dragstart="onAppDragStart($event, app)"
							@dragend="clearAppDrag"
						>
							<img :src="app.logo" alt="" />
							<span>{{ app.appName }}</span>
						</div>
					</div>
				</div>

				<!-- 右侧栏：磁吸磁贴（可拖拽网格） -->
				<div class="tiles-column">
					<div class="tiles-grid" @dragover.prevent @drop.prevent="onGridDrop">
						<template v-for="(item, index) in grid" :key="itemKey(item)">
							<!-- 组原地展开块：收起磁贴 + 首个应用 + 组名 + 其余应用大磁贴 -->
							<div
								v-if="item.type === 'group' && openGroupId === item.id"
								class="tile expand-block"
								@dragover.prevent
								@drop.prevent="onExpandDrop(item)"
							>
								<div class="expand-row">
									<div
										class="expand-tile expand-collapse"
										@click.stop="openGroupId = null"
									>
										<svg
											viewBox="0 0 24 24"
											width="24"
											height="24"
											fill="none"
											stroke="#d7dee5"
											stroke-width="1.8"
											stroke-linecap="round"
											stroke-linejoin="round"
										>
											<polyline points="6 15 12 9 18 15" />
										</svg>
									</div>
									<div
										v-if="groupApps(item)[0]"
										class="expand-tile"
										:class="{
											'app-dragging': dragFrom === groupApps(item)[0].appName,
										}"
										draggable="true"
										@click="openApp(groupApps(item)[0])"
										@dragstart="
											onModalDragStart($event, groupApps(item)[0].appName)
										"
										@dragend="onDragEnd"
										@dragover.prevent
										@drop.prevent="onModalDrop(groupApps(item)[0].appName)"
									>
										<img :src="groupApps(item)[0].logo" alt="" />
										<span class="tile-name">{{
											groupApps(item)[0].appName
										}}</span>
									</div>
								</div>
								<div
									class="expand-name"
									@dblclick.stop="startRename(item)"
									@contextmenu.prevent.stop="
										openTileMenu($event, 'group', { groupId: item.id })
									"
								>
									<input
										v-if="editingId === item.id"
										v-model="editName"
										class="expand-name-input"
										@click.stop
										@keydown.enter.prevent="commitRename"
										@keydown.esc.prevent="cancelRename"
										@blur="commitRename"
									/>
									<span v-else>{{ item.name }}</span>
								</div>
								<div class="expand-grid">
									<div
										v-for="app in groupApps(item).slice(1)"
										:key="app.appName"
										class="expand-tile"
										:class="{ 'app-dragging': dragFrom === app.appName }"
										draggable="true"
										@click="openApp(app)"
										@dragstart="onModalDragStart($event, app.appName)"
										@dragend="onDragEnd"
										@dragover.prevent
										@drop.prevent="onModalDrop(app.appName)"
									>
										<img :src="app.logo" alt="" />
										<span class="tile-name">{{ app.appName }}</span>
									</div>
								</div>
							</div>

							<!-- 普通磁贴 / 收起组磁贴 -->
							<div
								v-else
								class="tile"
								:class="[
									item.type,
									{
										'drag-over':
											dragOverIdx === index && mergeTargetIdx !== index,
										'merge-target': mergeTargetIdx === index,
									},
								]"
								draggable="true"
								@click="onTileClick(item)"
								@dblclick.self="item.type === 'group' && startRename(item)"
								@dragstart="onDragStart($event, index)"
								@dragend="onDragEnd"
								@dragover.prevent="onTileDragOver(index)"
								@dragleave="onTileDragLeave(index)"
								@drop.prevent="onDrop(index)"
								@contextmenu.prevent.stop="
									item.type === 'group'
										? openTileMenu($event, 'group', { groupId: item.id })
										: openTileMenu($event, 'app', { appName: item.appName })
								"
							>
								<!-- 普通应用磁贴 -->
								<template v-if="item.type === 'app'">
									<img :src="item.logo" alt="" />
									<span class="tile-name">{{ item.name }}</span>
								</template>

								<!-- 组磁贴（收起态）：组内小图标 3×3 网格，最多显示 9 个不超出组 -->
								<template v-else>
									<div class="group-icons">
										<div
											v-for="app in groupApps(item).slice(0, 9)"
											:key="app.appName"
											class="group-icon"
										>
											<img :src="app.logo" alt="" />
										</div>
									</div>
									<input
										v-if="editingId === item.id"
										class="group-name-input"
										v-model="editName"
										@click.stop
										@keydown.enter.prevent="commitRename"
										@keydown.esc.prevent="cancelRename"
										@blur="commitRename"
									/>
								</template>
							</div>
						</template>
					</div>
				</div>
			</div>
			<!-- 右侧调宽手柄 -->
			<div class="resize-edge" @mousedown.prevent="startResize"></div>
			<!-- 磁贴右键菜单：应用(发送到桌面) / 组(重命名、解散磁贴组) -->
			<div
				v-if="tileMenu.visible"
				class="tile-menu"
				:style="{ left: tileMenu.x + 'px', top: tileMenu.y + 'px' }"
				@contextmenu.prevent.stop
			>
				<template v-if="tileMenu.kind === 'app'">
					<div class="tile-menu-item" @click="sendToDesktop">
						{{ $t('system.menu.发送到桌面快捷方式') }}
					</div>
				</template>
				<template v-else>
					<div class="tile-menu-item" @click="menuRename">
						{{ $t('system.menu.重命名') }}
					</div>
					<div class="tile-menu-item" @click="menuDissolve">
						{{ $t('system.menu.取消磁吸') }}
					</div>
				</template>
			</div>
			<PowerMenu v-if="showPower" @hide="handleHide" />
		</div>
	</div>
</template>
<script setup lang="ts">
import {
	computed,
	onBeforeUnmount,
	onMounted,
	reactive,
	ref,
	watch,
} from 'vue';
import SvgIcon from '../SvgIcon.vue';
import PowerMenu from './PowerMenu.vue';
import useStatusMenuVisible from '@/newTab/hooks/useStatusMenuVisible';
import {
	useFsStore,
	useUserStore,
	useInstallAppStore,
	useAppStore,
	useSystemStore,
} from '@/newTab/store';
import { storeToRefs } from 'pinia';
import { pinyin } from 'pinyin-pro';
import { loadTopSites, type ISiteItem } from '@/newTab/utils/topSites';
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
const userStore = useUserStore();
const installAppStore = useInstallAppStore();
const appStore = useAppStore();
const systemStore = useSystemStore();
const fs = useFsStore();
const { appList } = storeToRefs(installAppStore);
const { style, dialogRef } = useStatusMenuVisible('showStart');
const showPower = ref(false);

// ---------- 开始菜单：调整宽度 ----------
const menuWidth = ref(readNum(localStorage.getItem('startMenuWidth'), 720));

function readNum(v: string | null, def: number) {
	const n = parseFloat(v || '');
	return isNaN(n) ? def : n;
}

watch(menuWidth, () => {
	localStorage.setItem('startMenuWidth', String(menuWidth.value));
});

const mergedStyle = computed(() => ({
	...style.value,
	width: menuWidth.value + 'px',
	display: style.value.display,
}));

let resizeStartX = 0;
let resizeStartWidth = 0;

const clampWidth = (w: number) => {
	const maxW = window.innerWidth - 8;
	return Math.max(560, Math.min(w, maxW));
};

const startResize = (e: MouseEvent) => {
	resizeStartX = e.clientX;
	resizeStartWidth = menuWidth.value;
	const move = (ev: MouseEvent) => {
		const dw = ev.clientX - resizeStartX;
		menuWidth.value = clampWidth(resizeStartWidth + dw);
	};
	const up = () => {
		document.removeEventListener('mousemove', move);
		document.removeEventListener('mouseup', up);
	};
	document.addEventListener('mousemove', move);
	document.addEventListener('mouseup', up);
};

const handlePower = () => {
	showPower.value = true;
};
const handleHide = () => {
	setTimeout(() => {
		showPower.value = false;
	});
};

const handleLock = () => {
	systemStore.lock();
};
const handleRun = () => {
	systemStore.toggleKey('showRunDialog');
};

// ---------- 混排磁贴网格（应用 + 组，均可拖拽排序） ----------
type TileApp = {
	type: 'app';
	id: string;
	name: string;
	appName: string;
	logo: string;
	url?: string;
	component?: any;
};
type TileGroup = {
	type: 'group';
	id: string;
	name: string;
	apps: string[];
};
type Tile = TileApp | TileGroup;

const STORAGE_KEY = 'startMenuGrid';

// 从 localStorage 恢复；否则所有应用按原顺序铺成一个网格
const grid = ref<Tile[]>(loadGrid());

function loadGrid(): Tile[] {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw) as Tile[];
			if (Array.isArray(parsed) && parsed.length) {
				return sanitizeGrid(parsed);
			}
		}
	} catch {
		/* 忽略损坏数据 */
		return freshGrid();
	}
	return freshGrid();
}

function freshGrid(): Tile[] {
	return appList.value.map(a => appTile(a));
}

function appTile(a: {
	appName: string;
	logo: string;
	url?: string;
	component?: any;
}): TileApp {
	return { type: 'app', id: 'app-' + a.appName, name: a.appName, ...a };
}

// 清洗：移除已不存在的应用、空组
function sanitizeGrid(tiles: Tile[]): Tile[] {
	const valid = new Set(appList.value.map(a => a.appName));
	const out: Tile[] = [];
	for (const t of tiles) {
		if (t.type === 'app') {
			if (valid.has(t.appName)) {
				const a = appList.value.find(x => x.appName === t.appName)!;
				out.push(appTile(a));
			}
		} else {
			const apps = t.apps.filter(n => valid.has(n));
			if (apps.length)
				out.push({ type: 'group', id: t.id, name: t.name, apps });
		}
	}
	return out.length ? out : freshGrid();
}

// 持久化网格
watch(
	grid,
	() => localStorage.setItem(STORAGE_KEY, JSON.stringify(grid.value)),
	{ deep: true }
);

const groupApps = (group: TileGroup) => {
	return group.apps
		.map(name => appList.value.find(a => a.appName === name))
		.filter((a): a is Exclude<typeof a, undefined> => !!a);
};

const itemKey = (item: Tile) => item.id;

// ---------- 视图切换：固定磁贴 / 所有应用 ----------
// 所有应用列容器（用于字母跳转滚动）
const allAppColumn = ref<HTMLElement>();

// 所有应用按首字符分组（英文按字母、中文按拼音首字母展示）
const groupedApps = computed(() => {
	const groups: { letter: string; apps: typeof appList.value }[] = [];
	const map = new Map<string, typeof appList.value>();
	for (const app of appList.value) {
		const first = app.appName.trim()[0] || '#';
		// 中文取拼音首字母，英文取首字母，其余归为 #
		const ch = /[a-zA-Z]/.test(first)
			? first.toUpperCase()
			: /[\u4e00-\u9fa5]/.test(first)
				? pinyin(first, { pattern: 'first', toneType: 'none' })[0].toUpperCase()
				: '#';
		if (!map.has(ch)) map.set(ch, []);
		map.get(ch)!.push(app);
	}
	for (const [letter, apps] of map) {
		groups.push({ letter, apps });
	}
	groups.sort((a, b) => (a.letter < b.letter ? -1 : 1));
	return groups;
});

// 点击分组标题字母 → 弹出所有字母供选择
const alphaPopup = ref(false);

// 完整字母网格（# 在最前，参考 Win10）
const allAlpha = ['#'].concat(
	Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))
);

// 实际存在的分组字母（浮层中高亮）
const allLetters = computed(() => {
	const set = new Set<string>();
	for (const g of groupedApps.value) set.add(g.letter);
	return Array.from(set);
});

const openAlphaPopup = () => {
	alphaPopup.value = true;
};

const chooseLetter = (letter: string) => {
	alphaPopup.value = false;
	scrollToLetter(letter);
};

const scrollToLetter = (letter: string) => {
	const container = allAppColumn.value;
	if (!container) return;
	const el = container.querySelector<HTMLElement>(
		'[data-group="' + letter + '"]'
	);
	if (!el) return;
	// 仅滚动所有应用列容器，避免 scrollIntoView 连带滚动外层
	const containerRect = container.getBoundingClientRect();
	const elRect = el.getBoundingClientRect();
	container.scrollTo({
		top: container.scrollTop + (elRect.top - containerRect.top),
		behavior: 'smooth',
	});
};

/* ---- 拖拽（HTML5 DnD）---- */
const dragging = ref<Tile | null>(null);
const dragIdx = ref<number>(-1);
const dragFrom = ref<string | null>(null); // 从组弹窗拖出时记录 appName
const modalGroupId = ref<string | null>(null);

// 磁吸组：应用悬停到应用磁贴上一段时间后触发合并（参考 Win10）
const dragOverIdx = ref(-1);
const mergeTargetIdx = ref(-1);
let mergeTimer: ReturnType<typeof setTimeout> | null = null;
let hoverIdx = -1; // dragover 高频触发，仅目标变化时才重置计时

const clearMergeTimer = () => {
	if (mergeTimer !== null) {
		clearTimeout(mergeTimer);
		mergeTimer = null;
	}
};

const onTileDragOver = (index: number) => {
	dragOverIdx.value = index;
	// 磁吸态已建立或仍是同一目标：高频触发不重置计时器
	if (mergeTargetIdx.value === index) return;
	if (hoverIdx === index && mergeTimer !== null) return;
	hoverIdx = index;
	if (mergeTargetIdx.value !== -1) mergeTargetIdx.value = -1;
	clearMergeTimer();
	// 仅「应用拖到应用」且非自身时，悬停 500ms 进入磁吸态
	const src = dragging.value;
	const target = grid.value[index];
	if (
		src &&
		src.type === 'app' &&
		target &&
		target.type === 'app' &&
		dragIdx.value !== index
	) {
		mergeTimer = setTimeout(() => {
			mergeTargetIdx.value = index;
			mergeTimer = null;
		}, 500);
	}
};

const onTileDragLeave = (index: number) => {
	if (dragOverIdx.value === index) dragOverIdx.value = -1;
	if (mergeTargetIdx.value === index) {
		mergeTargetIdx.value = -1;
		hoverIdx = -1;
		clearMergeTimer();
	}
};

const onDragStart = (e: DragEvent, index: number) => {
	dragging.value = grid.value[index];
	dragIdx.value = index;
	dragFrom.value = null;
	if (e.dataTransfer) {
		e.dataTransfer.effectAllowed = 'move';
		e.dataTransfer.setData('text/plain', grid.value[index].id);
	}
};

const onModalDragStart = (e: DragEvent, appName: string) => {
	dragFrom.value = appName;
	dragging.value = null;
	dragIdx.value = -1;
	modalGroupId.value = openGroupId.value;
	if (e.dataTransfer) {
		e.dataTransfer.effectAllowed = 'move';
		e.dataTransfer.setData('text/plain', appName);
	}
};

const onDragEnd = () => {
	dragging.value = null;
	dragIdx.value = -1;
	dragFrom.value = null;
	modalGroupId.value = null;
	dragOverIdx.value = -1;
	mergeTargetIdx.value = -1;
	hoverIdx = -1;
	clearMergeTimer();
};

// 磁贴区空白 drop：组内应用拖出 → 作为独立磁贴追加到网格末尾
const onGridDrop = () => {
	if (dragFrom.value && dragIdx.value === -1) {
		ejectFromGroup(dragFrom.value, grid.value.length);
	}
	onDragEnd();
};

// 网格内 drop：磁贴排序。若拖的是应用到组磁贴上 → 并入该组。
const onDrop = (targetIndex: number) => {
	// 从组弹窗拖出，落到网格普通位置 → 移出原组成为独立磁贴
	if (dragFrom.value && dragIdx.value === -1) {
		ejectFromGroup(dragFrom.value, targetIndex);
		onDragEnd();
		return;
	}
	if (!dragging.value || dragIdx.value === -1) return;

	const src = grid.value[dragIdx.value];
	const target = grid.value[targetIndex];

	// 应用拖到组磁贴上 → 加入该组，并从网格移除该应用磁贴
	if (src.type === 'app' && target.type === 'group') {
		mergeIntoGroup(src, target);
		cleanupGroups();
		onDragEnd();
		return;
	}

	// 应用磁吸到应用上（悬停触发）→ 两个应用合并为一个新组
	if (
		src.type === 'app' &&
		target.type === 'app' &&
		mergeTargetIdx.value === targetIndex
	) {
		createGroupFromTiles(src, target);
		onDragEnd();
		return;
	}

	// 组/应用磁贴之间：普通重排
	const removed = grid.value.splice(dragIdx.value, 1)[0];
	const nto = grid.value.indexOf(target);
	grid.value.splice(nto, 0, removed);
	onDragEnd();
};

// 应用到组磁贴上 → 并入组
function mergeIntoGroup(src: TileApp, target: TileGroup) {
	const group = grid.value.find(
		g => g.type === 'group' && g.id === target.id
	) as TileGroup | undefined;
	if (!group) return;
	if (!group.apps.includes(src.appName)) group.apps.push(src.appName);
	// 从网格移除该应用磁贴
	const idx = grid.value.findIndex(t => t.id === src.id);
	if (idx > -1) grid.value.splice(idx, 1);
}

// 两个应用磁吸 → 在目标位置创建新组（磁吸组）
function createGroupFromTiles(src: TileApp, target: TileApp) {
	const idx = grid.value.findIndex(t => t.id === target.id);
	if (idx === -1) return;
	const group: TileGroup = {
		type: 'group',
		id: 'group-' + Date.now().toString(36),
		name: t('新磁贴组'),
		apps: [target.appName, src.appName],
	};
	// 目标位置替换为组，随后移除来源应用磁贴
	grid.value.splice(idx, 1, group);
	const sidx = grid.value.findIndex(t => t.id === src.id);
	if (sidx > -1) grid.value.splice(sidx, 1);
}

// 从组弹窗拖出应用到网格指定位置 → 成为独立磁贴
function ejectFromGroup(appName: string, targetIndex: number) {
	const modalGroup = grid.value.find(
		g => g.type === 'group' && g.id === modalGroupId.value
	) as TileGroup | undefined;
	if (!modalGroup) return;
	const app = groupApps(modalGroup).find(a => a.appName === appName);
	if (!app) return;
	modalGroup.apps = modalGroup.apps.filter(n => n !== appName);
	const tile: TileApp = appTile(app);
	grid.value.splice(targetIndex, 0, tile);
	cleanupGroups();
}

// 组弹窗内部：组内应用重排
const onModalDrop = (targetName: string) => {
	if (!dragFrom.value || !modalGroupId.value) return;
	if (dragFrom.value === targetName) return;
	const group = grid.value.find(
		g => g.type === 'group' && g.id === modalGroupId.value
	) as TileGroup | undefined;
	if (!group) return;
	const from = group.apps.indexOf(dragFrom.value);
	const to = group.apps.indexOf(targetName);
	if (from === -1 || to === -1) return;
	group.apps.splice(from, 1);
	const nto = group.apps.indexOf(targetName);
	group.apps.splice(nto, 0, dragFrom.value);
	onDragEnd();
};

// 展开块空白处 drop：网格内应用拖入 → 加入该组；从组内拖出的应用落回 → 复原
const onExpandDrop = (group: TileGroup) => {
	if (dragFrom.value) {
		onDragEnd();
		return;
	}
	if (!dragging.value || dragIdx.value === -1) {
		onDragEnd();
		return;
	}
	const src = grid.value[dragIdx.value];
	if (src.type === 'app') {
		mergeIntoGroup(src, group);
		cleanupGroups();
	}
	onDragEnd();
};

// 解散规则：组内应用只剩 1 个 → 解散该组，该应用作为独立磁贴放回网格
function cleanupGroups() {
	const eject: { name: string; afterIndex: number }[] = [];
	grid.value = grid.value.filter(t => {
		if (t.type === 'group') {
			if (t.apps.length <= 1) {
				if (t.apps.length === 1) {
					const a = groupApps(t)[0];
					if (a)
						eject.push({ name: a.appName, afterIndex: grid.value.indexOf(t) });
				}
				return false;
			}
			return true;
		}
		return true;
	});
	for (const e of eject) {
		const a = appList.value.find(x => x.appName === e.name);
		if (a) grid.value.splice(e.afterIndex, 0, appTile(a));
	}
}

/* ---------- 常用网站（chrome.topSites）：所有应用列顶部展示，点击新标签页打开 ---------- */
const sites = ref<ISiteItem[]>([]);
/** favicon 加载失败的站点 url：切换为首字母圆块兜底 */
const faviconErr = reactive(new Set<string>());
onMounted(async () => {
	sites.value = await loadTopSites();
});
const openSite = (site: ISiteItem) => {
	window.open(site.url, '_blank');
};

/* ---------- 应用拖拽载荷：拖到桌面/资源管理器文件夹生成快捷方式 ---------- */
const onAppDragStart = (e: DragEvent, app: { appName: string }) => {
	fs.dragFs = { kind: 'app', appName: app.appName, from: null };
	e.dataTransfer?.setData('text/plain', 'app:' + app.appName);
};
const clearAppDrag = () => {
	fs.dragFs = null;
};

/* ---------- 磁贴右键菜单：应用发送到桌面 / 组取消磁吸（解散） ---------- */
const tileMenu = reactive({
	visible: false,
	x: 0,
	y: 0,
	kind: 'app' as 'app' | 'group',
	appName: '',
	groupId: '',
});
const openTileMenu = (
	e: MouseEvent,
	kind: 'app' | 'group',
	payload: { appName?: string; groupId?: string }
) => {
	tileMenu.visible = true;
	tileMenu.x = e.clientX;
	tileMenu.y = e.clientY;
	tileMenu.kind = kind;
	tileMenu.appName = payload.appName || '';
	tileMenu.groupId = payload.groupId || '';
};
const closeTileMenu = () => {
	tileMenu.visible = false;
};
const onDocClickForMenu = (e: Event) => {
	const me = e as MouseEvent;
	if (me.button !== undefined && me.button !== 0) return;
	closeTileMenu();
};
onMounted(() => document.addEventListener('click', onDocClickForMenu));
onBeforeUnmount(() => document.removeEventListener('click', onDocClickForMenu));
/** 已在桌面（正常磁贴或已有 .lnk）→ 不重复生成；否则生成 .lnk 到桌面 */
const sendToDesktop = () => {
	const appName = tileMenu.appName;
	closeTileMenu();
	if (!appName) return;
	const app = appList.value.find(a => a.appName === appName);
	const hasLnk = fs.desktopId
		? Object.values(fs.nodes).some(
				n => n.parentId === fs.desktopId && n.name === `${appName}.lnk`
			)
		: false;
	const normalDesktop = app?.showInDesktop && !fs.movedApps.includes(appName);
	if (hasLnk || normalDesktop) return;
	fs.addAppShot(fs.desktopId ?? null, appName);
};

// 右键取消磁吸：解散组，组内应用按原顺序放回组位置成为独立磁贴
function dissolveGroup(groupId: string) {
	const idx = grid.value.findIndex(t => t.type === 'group' && t.id === groupId);
	if (idx === -1) return;
	const group = grid.value[idx] as TileGroup;
	const tiles = groupApps(group).map(a => appTile(a));
	grid.value.splice(idx, 1, ...tiles);
	if (openGroupId.value === groupId) openGroupId.value = null;
}

const menuDissolve = () => {
	const id = tileMenu.groupId;
	closeTileMenu();
	dissolveGroup(id);
};
const menuRename = () => {
	const g = grid.value.find(
		t => t.type === 'group' && t.id === tileMenu.groupId
	);
	closeTileMenu();
	if (g) startRename(g as TileGroup);
};

// 点击：应用 → 打开；组 → 网格内原地展开/收起
const openGroupId = ref<string | null>(null);
const onTileClick = (item: Tile) => {
	if (item.type === 'app') {
		openApp(item);
	} else if (item.type === 'group') {
		openGroupId.value = openGroupId.value === item.id ? null : item.id;
	}
};

/* 组改名（网格内双击磁贴触发） */
const editingId = ref<string | null>(null);
const editName = ref('');

const startRename = (item: TileGroup) => {
	editingId.value = item.id;
	editName.value = item.name;
};

const commitRename = () => {
	if (editingId.value) {
		const g = grid.value.find(
			t => t.type === 'group' && t.id === editingId.value
		) as TileGroup | undefined;
		if (g) g.name = (editName.value || g.name).trim();
	}
	editingId.value = null;
};

const cancelRename = () => {
	editingId.value = null;
};

/* 打开应用 */
const openApp = (app: {
	appName: string;
	url?: string;
	logo: string;
	component?: any;
}) => {
	console.log('打开应用', app.appName);
	appStore.openApp({
		appName: app.appName,
		url: app.url,
		logo: app.logo,
		component: app.component,
	});
};

const openSetting = () => {
	const setting = appList.value.find(a => a.appName === '设置');
	if (setting) openApp(setting);
};

/** 开始菜单「文档/图片」：打开根目录同名文件夹（资源管理器定位） */
const openStartFolder = (name: string) => {
	const dir = Object.values(fs.nodes).find(
		n => n.parentId === null && n.type === 'folder' && n.name === name
	);
	if (!dir) return;
	appStore.openApp({
		appName: name,
		logo: '',
		component: installAppStore.appList.find(a => a.appName === '文件资源管理器')
			?.component,
		folderId: dir.id,
	});
};

/** 开始菜单「账户」：打开设置并定位到账户页（设置窗口已打开时同步跳转） */
const openAccount = () => {
	const setting = appList.value.find(a => a.appName === '设置');
	if (setting) appStore.openApp({ ...setting, settingPage: 'account' });
};
</script>
<style scoped lang="less">
.start-menu {
	user-select: none;
	position: fixed;
	left: 0;
	min-height: 40vh;
	background-color: var(--start-menu-bg);
	z-index: 9;
	height: 500px;
	width: 720px;
	color: var(--white);
	overflow: hidden;
	display: flex;
	flex-direction: column;

	.start-body {
		flex: 1;
		min-height: 0;
		display: flex;
		position: relative;

		.resize-edge {
			position: absolute;
			right: 0;
			top: 0;
			bottom: 0;
			width: 6px;
			cursor: ew-resize;
			&:hover {
				background: rgba(0, 120, 215, 0.5);
			}
		}
	}

	.system-menu {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: 40px;
		z-index: 20;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		background-color: var(--start-menu-bg);
		&:hover {
			width: 250px;
			box-shadow: 6px 0 20px rgba(0, 0, 0, 0.4);
			transition: all 0.3s linear;
			transition-delay: 0.3s;
		}
		.top-menu {
			flex: 1;
		}
		.menu-item {
			display: flex;
			width: 250px;
			&:hover {
				background-color: #575757;
			}
			.menu-icon {
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				height: 40px;
				width: 40px;
				font-size: 20px;
			}
			.menu-name {
				line-height: 40px;
			}
		}
	}
	.scroll-menu {
		position: relative;
		flex: 1;
		min-width: 0;
		display: flex;
		gap: 16px;
		padding: 16px 16px 16px 56px;
		box-sizing: border-box;
		overflow: hidden;

		/*** 中间栏：所有应用（独立滚动） ***/
		.all-app-column {
			flex: 0 0 auto;
			width: 260px;
			min-width: 0;
			overflow-y: auto;
			padding-right: 6px;
			box-sizing: border-box;
			scrollbar-width: thin;
			scrollbar-color: rgba(255, 255, 255, 0.35) transparent;
			&::-webkit-scrollbar {
				width: 8px;
			}
			&::-webkit-scrollbar-track {
				background: transparent;
			}
			&::-webkit-scrollbar-thumb {
				background: rgba(255, 255, 255, 0.35);
				border-radius: 4px;
				border: 2px solid transparent;
				background-clip: padding-box;
			}
		}

		/*** 右侧栏：磁吸磁贴（独立滚动） ***/
		.tiles-column {
			flex: 1;
			min-width: 0;
			overflow-y: auto;
			box-sizing: border-box;
			scrollbar-width: thin;
			scrollbar-color: rgba(255, 255, 255, 0.35) transparent;
			&::-webkit-scrollbar {
				width: 8px;
			}
			&::-webkit-scrollbar-track {
				background: transparent;
			}
			&::-webkit-scrollbar-thumb {
				background: rgba(255, 255, 255, 0.35);
				border-radius: 4px;
				border: 2px solid transparent;
				background-clip: padding-box;
			}
		}

		/*** 右侧磁贴网格（Win10 medium 磁贴 96×96，列数随菜单宽度自适应） ***/
		.tiles-grid {
			display: grid;
			grid-template-columns: repeat(auto-fill, 96px);
			align-content: start;
			gap: 8px;

			.tile {
				height: 96px;
				background: rgba(255, 255, 255, 0.08);
				border-radius: 4px;
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				gap: 6px;
				cursor: default;
				transition: background 0.15s;
				box-sizing: border-box;
				&:hover {
					background: rgba(255, 255, 255, 0.2);
				}
				/*** 拖拽悬停：磁吸目标提示 ***/
				&.drag-over {
					background: rgba(0, 120, 215, 0.45);
					transform: translateY(4px);
					transition:
						transform 0.2s ease,
						background 0.2s ease;
				}
				/*** 磁吸态（悬停 500ms）：即将合并为新组 ***/
				&.merge-target {
					background: #0078d7;
					transform: scale(1.08);
					box-shadow: 0 0 0 2px #4aa8ff;
					transition:
						transform 0.15s ease,
						box-shadow 0.15s ease,
						background 0.15s ease;
				}

				/*** 应用磁贴 ***/
				img {
					width: 44px;
					height: 44px;
					border-radius: 8px;
					pointer-events: none;
				}
				.tile-name {
					font-size: 11px;
					color: #d7dee5;
					max-width: 84px;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}

				/*** 组磁贴（收起态：组内图标横排 + 组名，对齐 Win10 原生） ***/
				&.group {
					background: rgba(255, 255, 255, 0.08);
					.group-icons {
						display: grid;
						grid-template-columns: repeat(3, 26px);
						grid-auto-rows: 26px;
						align-items: center;
						justify-content: center;
						gap: 4px;
						.group-icon {
							display: flex;
							align-items: center;
							justify-content: center;
							img {
								width: 22px;
								height: 22px;
								border-radius: 4px;
							}
						}
					}
					.group-name-input {
						width: 80px;
						font-size: 11px;
						text-align: center;
						background: rgba(0, 0, 0, 0.3);
						color: #fff;
						border: 1px solid #0078d7;
						border-radius: 2px;
						outline: none;
						padding: 1px 2px;
					}
				}

				/*** 组原地展开块（对齐 Win10 文件夹展开） ***/
				&.expand-block {
					grid-column: 1 / -1;
					height: auto;
					padding: 0;
					display: block;
					background: transparent;
					&:hover {
						background: transparent;
					}

					.expand-row {
						display: flex;
						gap: 8px;
					}

					.expand-tile {
						width: 96px;
						height: 96px;
						display: flex;
						flex-direction: column;
						align-items: center;
						justify-content: center;
						gap: 6px;
						background: rgba(255, 255, 255, 0.08);
						border-radius: 4px;
						cursor: default;
						transition: background 0.15s;
						img {
							width: 44px;
							height: 44px;
							border-radius: 8px;
						}
						.tile-name {
							font-size: 11px;
							max-width: 84px;
						}
						&:hover {
							background: rgba(255, 255, 255, 0.2);
						}
						&.app-dragging {
							opacity: 0.4;
						}
					}

					.expand-collapse {
						background: rgba(255, 255, 255, 0.12);
						&:hover {
							background: rgba(255, 255, 255, 0.22);
						}
					}

					.expand-name {
						font-size: 12px;
						color: #d7dee5;
						margin: 10px 0 8px;
						.expand-name-input {
							width: 160px;
							font-size: 12px;
							color: #fff;
							background: rgba(0, 0, 0, 0.3);
							border: 1px solid #0078d7;
							border-radius: 2px;
							outline: none;
							padding: 2px 4px;
						}
					}

					.expand-grid {
						display: flex;
						flex-wrap: wrap;
						gap: 8px;
					}
				}
			}
		}

		/*** 所有应用列：字母索引入口 ***/
		.alpha-nav {
			position: sticky;
			top: 0;
			z-index: 5;
			margin-bottom: 12px;
			padding: 6px 0;
			background: var(--start-menu-bg);
			.alpha-toggle {
				border: none;
				cursor: pointer;
				background: rgba(255, 255, 255, 0.08);
				color: #c9d2da;
				font-size: 12px;
				padding: 4px 12px;
				border-radius: 4px;
				transition: background 0.15s;
				&:hover {
					background: rgba(0, 120, 215, 0.5);
					color: #fff;
				}
			}
		}

		.alpha-group {
			margin-bottom: 18px;
			padding-left: 10px;
			.alpha-letter {
				font-size: 14px;
				font-weight: 600;
				color: #9fb0c0;
				margin-bottom: 6px;
				cursor: pointer;
				&:hover {
					color: #fff;
				}
			}
			.alpha-app {
				display: flex;
				align-items: center;
				gap: 12px;
				padding: 7px 0;
				border-radius: 4px;
				cursor: pointer;
				img {
					width: 26px;
					height: 26px;
					border-radius: 4px;
				}
				span {
					font-size: 13px;
					color: #e8edf2;
				}
				&:hover {
					background: rgba(255, 255, 255, 0.14);
				}
			}
			/* 常用网站条目：favicon 缺失/加载失败时首字母圆块兜底 */
			.site-item {
				.site-letter {
					width: 26px;
					height: 26px;
					display: flex;
					align-items: center;
					justify-content: center;
					border-radius: 4px;
					color: #fff;
					font-size: 14px;
					font-weight: 600;
					line-height: 1;
					flex-shrink: 0;
				}
				span {
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}
			}
		}
	}

	/*** 字母网格视图（参考 Win10：覆盖所有应用列，无卡片无遮罩） ***/
	.alpha-close-layer {
		position: fixed;
		inset: 0;
		z-index: 9;
	}

	.alpha-grid {
		position: absolute;
		left: 56px;
		top: 16px;
		bottom: 16px;
		width: 260px;
		z-index: 10;
		background: var(--start-menu-bg);
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		align-content: start;
		gap: 10px 4px;
		padding: 28px 10px 16px;
		overflow-y: auto;
		box-sizing: border-box;
		.alpha-cell {
			height: 44px;
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 15px;
			font-weight: 600;
			color: #5f6a73;
			border-radius: 4px;
			cursor: pointer;
			user-select: none;
			transition: background 0.12s;
			&.has-app {
				color: #fff;
			}
			&:hover {
				background: rgba(255, 255, 255, 0.1);
			}
		}
	}
}

/* 磁贴右键菜单（fixed 定位，跟随右键坐标） */
.tile-menu {
	position: fixed;
	z-index: 3000;
	min-width: 150px;
	padding: 4px 0;
	background: #2b2b2b;
	border: 1px solid rgba(255, 255, 255, 0.12);
	border-radius: 4px;
	box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
	user-select: none;
	.tile-menu-item {
		padding: 7px 16px;
		font-size: 13px;
		color: #e8e8e8;
		cursor: pointer;
		white-space: nowrap;
		&:hover {
			background: rgba(255, 255, 255, 0.12);
		}
	}
}
</style>
