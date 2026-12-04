<template>
	<div class="explorer">
		<!-- 顶部工具栏 -->
		<div class="exp-toolbar">
			<div class="nav-btns">
				<button class="nav-btn" :disabled="!canBack" @click="back">←</button>
				<button class="nav-btn" :disabled="!canForward" @click="forward">
					→
				</button>
			</div>
			<div class="breadcrumb">
				<span v-for="(seg, i) in crumb" :key="seg.id" class="crumb">
					<span class="crumb-sep" v-if="i">›</span>
					<span
						class="crumb-name"
						@click="goto(seg.id)"
						:class="{ root: i === 0 }"
						>{{ seg.name }}</span
					>
				</span>
			</div>
			<div class="view-switch">
				<button
					v-for="v in views"
					:key="v.key"
					class="view-btn"
					:class="{ active: view === v.key }"
					:title="v.title"
					@click="view = v.key"
				>
					{{ v.label }}
				</button>
			</div>
		</div>

		<!-- 操作栏 -->
		<div class="exp-actions">
			<button class="act-btn" @click="createFolder" :title="$t('新建文件夹')">
				{{ $t('📁+ 文件夹') }}
			</button>
			<button class="act-btn" @click="createText" :title="$t('新建文本文档')">
				{{ $t('📄+ 文本文档') }}
			</button>
			<button
				class="act-btn"
				:disabled="!selectedIds.length"
				@click="startRename"
				:title="$t('重命名')"
			>
				{{ $t('✎ 重命名') }}
			</button>
			<button
				class="act-btn"
				@click="copySelected"
				:title="$t('复制 (Ctrl+C)')"
			>
				{{ $t('⧉ 复制') }}
			</button>
			<button class="act-btn" @click="cutSelected" :title="$t('剪切 (Ctrl+X)')">
				{{ $t('✂ 剪切') }}
			</button>
			<button
				class="act-btn"
				:disabled="!fs.clipboard"
				@click="pasteHere"
				:title="$t('粘贴 (Ctrl+V)')"
			>
				{{ $t('📋 粘贴') }}
			</button>
			<button
				class="act-btn"
				:disabled="!selectedIds.length"
				@click="removeSelected"
				:title="$t('删除 (Delete)')"
			>
				{{ $t('🗑 删除') }}
			</button>
			<input
				class="exp-search"
				v-model="keyword"
				:placeholder="$t('搜索当前文件夹')"
			/>
			<select class="sort-select" v-model="sortKey" :title="$t('排序方式')">
				<option value="name">{{ $t('按名称') }}</option>
				<option value="size">{{ $t('按大小') }}</option>
				<option value="mtime">{{ $t('按修改日期') }}</option>
			</select>
		</div>

		<div class="exp-body">
			<!-- 侧边导航 -->
			<div class="exp-sidebar">
				<div
					v-for="node in sideNodes"
					:key="node.id"
					class="side-item"
					:class="{
						active: node.id === currentFolder,
						'drop-hint': hoverDropId === node.id,
					}"
					@click="goto(node.id)"
					@dragover.prevent="hoverDropId = node.id"
					@dragleave="hoverDropId === node.id && (hoverDropId = null)"
					@drop.stop.prevent="onSideDrop(node)"
				>
					<span class="side-ico">{{ node.type === 'folder' ? '▣' : '▤' }}</span>
					<span class="side-name">{{ node.name }}</span>
				</div>
			</div>

			<!-- 内容区：空白处可接收来自桌面/其它目录的拖拽；空白按下可框选 -->
			<div
				class="exp-content"
				ref="contentRef"
				@mousedown.self="onContentMouseDown"
				@dragover.prevent
				@drop.prevent="onContentDrop"
				@contextmenu.prevent.stop="openBlankMenu"
			>
				<!-- 框选选区 -->
				<div
					v-show="selBox.active"
					class="sel-box"
					:style="{
						left: selBox.x + 'px',
						top: selBox.y + 'px',
						width: selBox.w + 'px',
						height: selBox.h + 'px',
					}"
				></div>
				<div v-if="!visibleItems.length" class="empty">
					{{ keyword ? $t('没有匹配的项目') : $t('此文件夹为空') }}
				</div>

				<div v-if="view !== 'list'" class="grid" :class="`view-${view}`">
					<div
						v-for="item in visibleItems"
						:key="item.id"
						class="grid-item"
						:data-node-id="item.id"
						:class="{
							folder: item.type === 'folder',
							sel: selectedIds.includes(item.id),
							cutting: isCutting(item.id),
							'drop-hint': hoverDropId === item.id,
							dragging: dragRowId === item.id,
						}"
						draggable="true"
						@dblclick="openItem(item)"
						@click.stop="onItemClick(item, $event)"
						@dragstart="onRowDragStart($event, item)"
						@dragend="clearDrag"
						@dragover.prevent="onRowDragOver(item)"
						@dragleave="hoverDropId === item.id && (hoverDropId = null)"
						@drop.stop.prevent="onRowDrop(item)"
						@contextmenu.prevent.stop="openRowMenu($event, item)"
					>
						<div class="item-icon">
							<img
								v-if="isLnk(item) && lnkLogo(item)"
								class="lnk-logo"
								:src="lnkLogo(item)"
								alt=""
							/>
							<template v-else>
								{{
									item.type === 'folder'
										? '📁'
										: isLnk(item)
											? '🔗'
											: fileIcon(item.name)
								}}
							</template>
						</div>
						<input
							v-if="renaming === item.id"
							class="rename-input"
							v-model="renameInput"
							@keydown.enter.prevent="commitRename(item)"
							@keydown.esc.prevent="renaming = null"
							@blur="commitRename(item)"
							@click.stop
						/>
						<div v-else class="item-name">{{ showName(item.name) }}</div>
					</div>
				</div>

				<div v-else class="list-view">
					<div class="list-head">
						<span>{{ $t('名称') }}</span><span>{{ $t('类型') }}</span
						><span class="num">{{ $t('大小') }}</span
						><span class="num">{{ $t('修改日期') }}</span>
					</div>
					<div
						v-for="item in visibleItems"
						:key="item.id"
						class="list-row"
						:data-node-id="item.id"
						:class="{
							sel: selectedIds.includes(item.id),
							cutting: isCutting(item.id),
							'drop-hint': hoverDropId === item.id,
							dragging: dragRowId === item.id,
						}"
						draggable="true"
						@dblclick="openItem(item)"
						@click.stop="onItemClick(item, $event)"
						@dragstart="onRowDragStart($event, item)"
						@dragend="clearDrag"
						@dragover.prevent="onRowDragOver(item)"
						@dragleave="hoverDropId === item.id && (hoverDropId = null)"
						@drop.stop.prevent="onRowDrop(item)"
						@contextmenu.prevent.stop="openRowMenu($event, item)"
					>
						<span class="ic">
							<img
								v-if="isLnk(item) && lnkLogo(item)"
								class="lnk-logo"
								:src="lnkLogo(item)"
								alt=""
							/>
							<template v-else>
								{{
									item.type === 'folder'
										? '📁'
										: isLnk(item)
											? '🔗'
											: fileIcon(item.name)
								}}
							</template>
							<template v-if="renaming === item.id">
								<input
									class="rename-input"
									v-model="renameInput"
									@keydown.enter.prevent="commitRename(item)"
									@keydown.esc.prevent="renaming = null"
									@blur="commitRename(item)"
									@click.stop
								/>
							</template>
							<template v-else>{{ showName(item.name) }}</template>
						</span>
						<span>{{
							item.type === 'folder'
								? $t('文件夹')
								: isLnk(item)
									? $t('快捷方式')
									: item.name.includes('.')
										? $t('{n} 文件', {
												n: item.name.split('.').pop()!.toUpperCase(),
											})
										: $t('文件')
						}}</span>
						<span class="num">{{
							item.size || (item.type === 'folder' ? '' : '-')
						}}</span>
						<span class="num">{{ fmtTime(item.mtime) }}</span>
					</div>
				</div>
			</div>
		</div>

		<div class="exp-status">
			{{ $t('{n} 个项目', { n: visibleItems.length })
			}}<template v-if="selectedIds.length">
				| {{ $t('已选中 {n}', { n: selectedSummary }) }}</template
			>
		</div>

		<!-- 行右键菜单：打开 / 复制 / 剪切 / 重命名 / 删除 -->
		<div
			v-if="rowMenu.visible"
			class="row-menu"
			:style="{ left: rowMenu.x + 'px', top: rowMenu.y + 'px' }"
			@click.stop
			@contextmenu.prevent
		>
			<div class="row-menu-item" @click="rowMenuOpen">{{ $t('打开') }}</div>
			<div class="row-menu-item" @click="rowMenuCopy">{{ $t('复制') }}</div>
			<div class="row-menu-item" @click="rowMenuCut">{{ $t('剪切') }}</div>
			<div class="row-menu-item" @click="rowMenuRename">
				{{ $t('重命名') }}
			</div>
			<div
				v-if="rowMenuTarget && /\.(txt|md|lrc)$/i.test(rowMenuTarget.name)"
				class="row-menu-item"
				@click="rowMenuOpenWithNotepad"
			>
				{{ $t('用记事本打开') }}
			</div>
			<div class="row-menu-item" @click="rowMenuProps">{{ $t('属性') }}</div>
			<div
				v-if="rowMenuTarget && isZipName(rowMenuTarget.name)"
				class="row-menu-item"
				@click="rowMenuUnzip"
			>
				{{ $t('解压到当前文件夹') }}
			</div>
			<div v-else-if="rowMenuTarget" class="row-menu-item" @click="rowMenuZip">
				{{ $t('压缩为 ZIP') }}
			</div>
			<div class="row-menu-item danger" @click="rowMenuDelete">
				{{ $t('删除') }}
			</div>
		</div>

		<!-- 空白右键菜单：新建（子菜单）/ 粘贴 -->
		<div
			v-if="blankMenu.visible"
			class="row-menu"
			:style="{ left: blankMenu.x + 'px', top: blankMenu.y + 'px' }"
			@click.stop
			@contextmenu.prevent
		>
			<div
				class="row-menu-item has-sub"
				@mouseenter="blankMenu.newOpen = true"
				@mouseleave="blankMenu.newOpen = false"
			>
				{{ $t('新建') }}
				<span class="sub-arrow">▸</span>
				<!-- 与桌面右键「新建」保持一致的四项 -->
				<div v-if="blankMenu.newOpen" class="row-menu sub-menu">
					<div class="row-menu-item" @click="blankMenuCreate('folder')">
						{{ $t('📁 文件夹') }}
					</div>
					<div class="row-menu-item" @click="blankMenuCreate('text')">
						{{ $t('📝 文本文档') }}
					</div>
					<div class="row-menu-item" @click="blankMenuCreate('ppt')">
						{{ $t('📙 PPT演示文稿') }}
					</div>
					<div class="row-menu-item" @click="closeBlankMenu()">
						{{ $t('🔗 快捷方式') }}
					</div>
				</div>
			</div>
			<div
				class="row-menu-item"
				:class="{ disabled: !fs.clipboard }"
				@click="fs.clipboard && blankMenuPaste()"
			>
				{{ $t('粘贴') }}
			</div>
		</div>
		<FilePropsDialog :node="propsNode" @close="propsNode = null" />
	</div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import {
	computed,
	markRaw,
	onBeforeUnmount,
	onMounted,
	reactive,
	ref,
} from 'vue';
import FileViewer from '@/newTab/components/Apps/FileViewer/index.vue';
import {
	useFsStore,
	useAppStore,
	useInstallAppStore,
	type IFsNode,
} from '@/newTab/store';
import FilePropsDialog from '@/newTab/components/FilePropsDialog.vue';
import {
	fileIco,
	isLnkNode,
	lnkTargetApp,
	showName,
	isZipName,
} from '@/newTab/utils/lnk';

const fs = useFsStore();
const appStore = useAppStore();
const installAppStore = useInstallAppStore();
const { t } = useI18n();

const view = ref('medium');
const views = computed(() => [
	{ key: 'large', label: t('大'), title: t('大图标') },
	{ key: 'medium', label: t('中'), title: t('中图标') },
	{ key: 'small', label: t('小'), title: t('小图标') },
	{ key: 'list', label: '☰', title: t('详细信息') },
]);

// 初始目录：双击桌面文件夹打开时由 appItem.folderId 注入
const props = defineProps<{
	appItem?: { folderId?: string; fsFileId?: string };
}>();

const initialFolder = props.appItem?.folderId || '';
const currentFolder = ref<string>(initialFolder);
const navStack = ref<string[]>([initialFolder]);
const navIndex = ref(0);

const selectedIds = ref<string[]>([]);
const renaming = ref<string | null>(null);
const renameInput = ref('');
const keyword = ref('');
const sortKey = ref<'name' | 'size' | 'mtime'>('name');
const contentRef = ref<HTMLElement>();

const sideNodes = computed(() => {
	const roots = fs.children(null).filter(n => n.type === 'folder');
	// 侧栏：桌面 / 下载 / 文档 / 图片 / 此电脑（根级目录）
	const preferred = ['桌面', '下载', '文档', '图片', '此电脑'];
	return preferred
		.map(name => roots.find(r => r.name === name))
		.filter((n): n is IFsNode => !!n);
});

const crumb = computed(() => fs.pathOf(currentFolder.value));

const sortedItems = computed(() => {
	const items = [...fs.children(currentFolder.value || null)];
	const dir = (n: IFsNode) => (n.type === 'folder' ? 0 : 1);
	items.sort((a, b) => {
		if (sortKey.value === 'name')
			return dir(a) - dir(b) || a.name.localeCompare(b.name, 'zh-CN');
		if (sortKey.value === 'mtime') return dir(a) - dir(b) || b.mtime - a.mtime;
		// 按大小：解析 size 文本为字节数（粗略）
		const parseSize = (n: IFsNode) => {
			if (!n.size) return 0;
			const m = n.size.match(/^([\d.]+)\s*(KB|MB|GB|B)?$/i);
			if (!m) return 0;
			const unit = (m[2] || 'B').toUpperCase();
			const k =
				unit === 'GB' ? 1e9 : unit === 'MB' ? 1e6 : unit === 'KB' ? 1e3 : 1;
			return parseFloat(m[1]) * k;
		};
		return dir(a) - dir(b) || parseSize(b) - parseSize(a);
	});
	return items;
});

const visibleItems = computed(() => {
	const kw = keyword.value.trim().toLowerCase();
	return kw
		? sortedItems.value.filter(n => n.name.toLowerCase().includes(kw))
		: sortedItems.value;
});

const selectedSummary = computed(() => {
	if (selectedIds.value.length === 1) {
		return fs.nodes[selectedIds.value[0]]?.name || '';
	}
	return t('{n} 个项目', { n: selectedIds.value.length });
});

const canBack = computed(() => navIndex.value > 0);
const canForward = computed(() => navIndex.value < navStack.value.length - 1);

const goto = (id: string) => {
	if (id === currentFolder.value) return;
	currentFolder.value = id;
	navStack.value.splice(navIndex.value + 1);
	navStack.value.push(id);
	navIndex.value = navStack.value.length - 1;
	keyword.value = '';
	selectedIds.value = [];
};

const back = () => {
	if (!canBack.value) return;
	navIndex.value--;
	currentFolder.value = navStack.value[navIndex.value];
};
const forward = () => {
	if (!canForward.value) return;
	navIndex.value++;
	currentFolder.value = navStack.value[navIndex.value];
};

const fileIcon = fileIco;

const fmtTime = (t: number) => {
	const d = new Date(t);
	const p = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(
		d.getHours()
	)}:${p(d.getMinutes())}`;
};

/** 同名自动后缀：新建文件夹(2) */
const uniqueName = (base: string, ext?: string) => {
	const siblings = fs.children(currentFolder.value || null).map(n => n.name);
	let name = ext ? `${base}${ext}` : base;
	for (let i = 2; siblings.includes(name); i++) {
		name = ext ? `${base} (${i})${ext}` : `${base} (${i})`;
	}
	return name;
};

const createFolder = () => {
	fs.create(currentFolder.value || null, uniqueName('新建文件夹'), 'folder');
};

const createText = () => {
	fs.create(
		currentFolder.value || null,
		uniqueName('新建文本文档', '.txt'),
		'file'
	);
};

/* ---------- 快捷方式 .lnk：显示目标应用图标 ---------- */
const isLnk = (item: IFsNode) => isLnkNode(item);
const lnkLogo = (item: IFsNode) =>
	lnkTargetApp(item, installAppStore.appList)?.logo || '';

const startRename = () => {
	if (!selectedIds.value.length) return;
	const node = fs.nodes[selectedIds.value[0]];
	if (!node) return;
	renaming.value = node.id;
	renameInput.value = node.name;
};

const commitRename = (item: IFsNode) => {
	if (renaming.value === item.id && renameInput.value.trim()) {
		fs.rename(item.id, renameInput.value);
	}
	renaming.value = null;
};

const removeSelected = () => {
	if (!selectedIds.value.length) return;
	// 音频节点由 fs.remove 联动清理二进制；文件夹递归删除
	selectedIds.value.forEach(id => fs.remove(id));
	selectedIds.value = [];
};

/* ---------- 多选：单击 / Ctrl 单击 ---------- */
const onItemClick = (item: IFsNode, e: MouseEvent) => {
	if (e.ctrlKey || e.metaKey) {
		if (selectedIds.value.includes(item.id)) {
			selectedIds.value = selectedIds.value.filter(id => id !== item.id);
		} else {
			selectedIds.value = [...selectedIds.value, item.id];
		}
		return;
	}
	selectedIds.value = [item.id];
};

/* ---------- 框选（空白按下拖拽） ---------- */
const selBox = reactive({ active: false, x: 0, y: 0, w: 0, h: 0 });
let boxSeed: { x: number; y: number } | null = null;

const onContentMouseDown = (e: MouseEvent) => {
	if (e.button !== 0) return;
	selectedIds.value = [];
	const box = contentRef.value;
	if (!box) return;
	const rect = box.getBoundingClientRect();
	boxSeed = {
		x: e.clientX - rect.left + box.scrollLeft,
		y: e.clientY - rect.top + box.scrollTop,
	};
	selBox.active = true;
	selBox.x = boxSeed.x;
	selBox.y = boxSeed.y;
	selBox.w = 0;
	selBox.h = 0;

	const onMove = (ev: MouseEvent) => {
		if (!boxSeed) return;
		const cur = contentRef.value;
		if (!cur) return;
		const r = cur.getBoundingClientRect();
		const x = ev.clientX - r.left + cur.scrollLeft;
		const y = ev.clientY - r.top + cur.scrollTop;
		selBox.x = Math.min(boxSeed.x, x);
		selBox.y = Math.min(boxSeed.y, y);
		selBox.w = Math.abs(x - boxSeed.x);
		selBox.h = Math.abs(y - boxSeed.y);
		// 实时高亮相交项
		applyBoxSelection();
	};
	const onUp = () => {
		document.removeEventListener('mousemove', onMove);
		document.removeEventListener('mouseup', onUp);
		boxSeed = null;
		applyBoxSelection();
		selBox.active = false;
	};
	document.addEventListener('mousemove', onMove);
	document.addEventListener('mouseup', onUp);
};

/** 选区与磁贴相交检测（命中写入选中集合） */
const applyBoxSelection = () => {
	const box = contentRef.value;
	if (!box) return;
	if (selBox.w <= 4 && selBox.h <= 4) {
		if (!boxSeed) selectedIds.value = [];
		return;
	}
	const hit: string[] = [];
	box.querySelectorAll<HTMLElement>('.grid-item, .list-row').forEach(el => {
		const r = el.getBoundingClientRect();
		const parent = box.getBoundingClientRect();
		const left = r.left - parent.left + box.scrollLeft;
		const top = r.top - parent.top + box.scrollTop;
		if (
			left < selBox.x + selBox.w &&
			left + r.width > selBox.x &&
			top < selBox.y + selBox.h &&
			top + r.height > selBox.y
		) {
			const id = el.getAttribute('data-node-id');
			if (id) hit.push(id);
		}
	});
	selectedIds.value = hit;
};

/* ---------- 复制 / 剪切 / 粘贴 ---------- */
const copySelected = () => {
	if (!selectedIds.value.length) return;
	fs.setClipboard('copy', [...selectedIds.value]);
};
const cutSelected = () => {
	if (!selectedIds.value.length) return;
	fs.setClipboard('cut', [...selectedIds.value]);
};
const pasteHere = () => {
	fs.pasteInto(currentFolder.value || null);
};
const isCutting = (id: string) =>
	fs.clipboard?.mode === 'cut' && fs.clipboard.ids.includes(id);

/* ---------- 快捷键：Ctrl+C/X/V、Delete ---------- */
const onKey = (e: KeyboardEvent) => {
	const el = e.target as HTMLElement | null;
	if (
		el &&
		(el.tagName === 'INPUT' ||
			el.tagName === 'TEXTAREA' ||
			el.tagName === 'SELECT' ||
			el.isContentEditable)
	)
		return;
	if (e.ctrlKey || e.metaKey) {
		if (e.key === 'a' || e.key === 'A') {
			e.preventDefault();
			selectedIds.value = visibleItems.value.map(n => n.id);
			return;
		}
		if (e.key === 'c' || e.key === 'C') {
			copySelected();
		} else if (e.key === 'x' || e.key === 'X') {
			cutSelected();
		} else if (e.key === 'v' || e.key === 'V') {
			pasteHere();
		}
		return;
	}
	if (e.key === 'Delete') removeSelected();
};
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));

/* ---------- 行右键菜单（打开/复制/剪切/重命名/删除） ---------- */
const rowMenu = reactive({ visible: false, x: 0, y: 0, id: '' });
const openRowMenu = (e: MouseEvent, item: IFsNode) => {
	// Win10：右键不在选中集合 → 单选它；已在集合（含多选）→ 保持
	if (!selectedIds.value.includes(item.id)) {
		selectedIds.value = [item.id];
	}
	rowMenu.visible = true;
	rowMenu.x = e.clientX;
	rowMenu.y = e.clientY;
	rowMenu.id = item.id;
};
const closeRowMenu = () => {
	rowMenu.visible = false;
};
const rowMenuOpen = () => {
	const it = fs.nodes[rowMenu.id];
	closeRowMenu();
	if (it) openItem(it);
};
const rowMenuCopy = () => {
	const ids = [...selectedIds.value];
	closeRowMenu();
	fs.setClipboard('copy', ids);
};
const rowMenuCut = () => {
	const ids = [...selectedIds.value];
	closeRowMenu();
	fs.setClipboard('cut', ids);
};
const rowMenuRename = () => {
	const id = rowMenu.id;
	closeRowMenu();
	const node = fs.nodes[id];
	if (node) {
		renaming.value = id;
		renameInput.value = node.name;
	}
};
/** 右键目标节点（压缩/解压入口判断用） */
const rowMenuTarget = computed<IFsNode | null>(
	() => fs.nodes[rowMenu.id] || null
);
const rowMenuZip = () => {
	const ids = selectedIds.value.includes(rowMenu.id)
		? [...selectedIds.value]
		: [rowMenu.id];
	closeRowMenu();
	fs.zipNodes(ids, currentFolder.value || null);
};
const rowMenuUnzip = () => {
	const id = rowMenu.id;
	closeRowMenu();
	fs.unzipNode(id, currentFolder.value || null);
};
const rowMenuOpenWithNotepad = () => {
	const id = rowMenu.id;
	closeRowMenu();
	const item = fs.nodes[id];
	if (!item) return;
	const np = installAppStore.appList.find(a => a.appName === '记事本');
	if (np) {
		appStore.openApp({
			appName: item.name,
			logo: '',
			component: np.component,
			fsFileId: item.id,
		});
	}
};
/** 属性对话框 */
const propsNode = ref<IFsNode | null>(null);
const rowMenuProps = () => {
	const id = rowMenu.id;
	closeRowMenu();
	propsNode.value = fs.nodes[id] || null;
};
const rowMenuDelete = () => {
	const ids = selectedIds.value.includes(rowMenu.id)
		? [...selectedIds.value]
		: [rowMenu.id];
	closeRowMenu();
	ids.forEach(id => fs.nodes[id] && fs.remove(id));
	selectedIds.value = selectedIds.value.filter(id => fs.nodes[id]);
};

/* ---------- 空白右键：新建（子菜单）/ 粘贴 ---------- */
const blankMenu = reactive({ visible: false, x: 0, y: 0, newOpen: false });
const openBlankMenu = (e: MouseEvent) => {
	blankMenu.visible = true;
	blankMenu.x = e.clientX;
	blankMenu.y = e.clientY;
	blankMenu.newOpen = false;
};
/** 空白右键「新建」：在当前浏览的文件夹创建，与桌面右键「新建」一致（含同名后缀） */
const blankMenuCreate = (kind: 'folder' | 'text' | 'ppt') => {
	closeBlankMenu();
	if (kind === 'folder') createFolder();
	else if (kind === 'text') createText();
	else
		fs.create(
			currentFolder.value || null,
			uniqueName('新建演示文稿', '.pptx'),
			'file'
		);
};
const blankMenuPaste = () => {
	closeBlankMenu();
	pasteHere();
};
const closeBlankMenu = () => {
	blankMenu.visible = false;
};
const onDocClick = (e: Event) => {
	// 忽略右键 click（右键松开派发 button=2 的 click，否则刚打开的菜单被立即关闭）
	const me = e as MouseEvent;
	if (me.button !== undefined && me.button !== 0) return;
	closeRowMenu();
	closeBlankMenu();
};
onMounted(() => document.addEventListener('click', onDocClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocClick));

const openNotepad = (item: IFsNode) => {
	appStore.openApp({
		appName: item.name,
		logo: '',
		component: installAppStore.appList.find(a => a.appName === '记事本')
			?.component,
		fsFileId: item.id,
	});
};

const openFileViewer = (item: IFsNode) => {
	appStore.openApp({
		appName: item.name,
		logo: '',
		component: markRaw(FileViewer),
		fsFileId: item.id,
	});
};

/* ---------- 拖拽移动（对齐 Win10：拖到文件夹/侧栏/其它窗口） ---------- */
const dragRowId = ref<string | null>(null);
const hoverDropId = ref<string | null>(null);

const onRowDragStart = (e: DragEvent, item: IFsNode) => {
	dragRowId.value = item.id;
	fs.dragFs = { kind: 'fs', id: item.id, from: currentFolder.value || null };
	e.dataTransfer?.setData('text/plain', 'fs:' + item.id);
};
const clearDrag = () => {
	dragRowId.value = null;
	hoverDropId.value = null;
	fs.dragFs = null;
};
/** 悬停高亮：文件夹行接收文件或应用快捷方式 */
const onRowDragOver = (item: IFsNode) => {
	hoverDropId.value =
		item.type === 'folder' && fs.dragFs && !isSelfDrag(item) ? item.id : null;
};
const isSelfDrag = (item: IFsNode) =>
	fs.dragFs?.kind === 'fs' && fs.dragFs.id === item.id;
/** 放到文件夹行上：文件移入该文件夹 / 应用生成 .lnk（fs.move 自带防循环/重名后缀） */
const onRowDrop = (item: IFsNode) => {
	const drag = fs.dragFs;
	if (drag && item.type === 'folder' && !isSelfDrag(item)) {
		if (drag.kind === 'fs') fs.move(drag.id, item.id);
		else fs.addAppShot(item.id, drag.appName);
	}
	clearDrag();
};
/** 放到内容区空白：来自桌面/其它目录的文件移入当前目录 / 应用生成 .lnk */
const onContentDrop = () => {
	const drag = fs.dragFs;
	if (drag) {
		const here = currentFolder.value || null;
		if (drag.from !== here) {
			if (drag.kind === 'fs') fs.move(drag.id, here);
			else fs.addAppShot(here, drag.appName);
		}
	}
	clearDrag();
};
/** 放到侧栏根目录：移入该根目录 / 应用生成 .lnk */
const onSideDrop = (node: IFsNode) => {
	const drag = fs.dragFs;
	if (drag && node.type === 'folder' && !isSelfDrag(node)) {
		if (drag.kind === 'fs') fs.move(drag.id, node.id);
		else fs.addAppShot(node.id, drag.appName);
	}
	clearDrag();
};

const openItem = (item: IFsNode) => {
	if (item.type === 'folder') {
		goto(item.id);
		return;
	}
	const ext = item.name.split('.').pop()?.toLowerCase() || '';
	// 应用快捷方式：双击打开目标应用
	if (isLnk(item)) {
		const app = lnkTargetApp(item, installAppStore.appList);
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
	// 文本文档 → 记事本（可编辑保存）
	if (ext === 'txt' || ext === 'md') {
		openNotepad(item);
		return;
	}
	// 图片 / PPT / Word / PDF / Excel 等 → 文件查看/编辑器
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
		openFileViewer(item);
	}
};
</script>

<style scoped lang="less">
.explorer {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	user-select: none;
	.exp-toolbar {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 10px;
		background: #f5f5f5;
		border-bottom: 1px solid #e0e0e0;
		.nav-btn {
			border: none;
			background: transparent;
			font-size: 16px;
			cursor: pointer;
			padding: 4px 8px;
			border-radius: 4px;
			&:disabled {
				opacity: 0.4;
				cursor: default;
			}
			&:not(:disabled):hover {
				background: #e0e0e0;
			}
		}
		.breadcrumb {
			flex: 1;
			display: flex;
			overflow: hidden;
			.crumb {
				.crumb-sep {
					margin: 0 4px;
					color: #aaa;
				}
				.crumb-name {
					color: #333;
					cursor: pointer;
					&:hover {
						background: #e6e6e6;
						border-radius: 2px;
					}
				}
			}
		}
		.view-switch {
			display: flex;
			gap: 2px;
			.view-btn {
				border: none;
				background: transparent;
				padding: 4px 8px;
				border-radius: 4px;
				cursor: pointer;
				color: #555;
				&.active {
					background: #d6e9f8;
					color: #0078d7;
				}
			}
		}
	}
	.exp-actions {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 5px 10px;
		background: #fafafa;
		border-bottom: 1px solid #eee;
		.act-btn {
			border: 1px solid #ddd;
			background: #fff;
			padding: 4px 10px;
			font-size: 12px;
			color: #333;
			border-radius: 4px;
			cursor: pointer;
			&:hover:not(:disabled) {
				background: #eef5fd;
				border-color: #0078d7;
			}
			&:disabled {
				opacity: 0.45;
				cursor: default;
			}
		}
		.exp-search {
			margin-left: auto;
			width: 170px;
			padding: 4px 10px;
			border: 1px solid #ddd;
			border-radius: 4px;
			font-size: 12px;
			outline: none;
			&:focus {
				border-color: #0078d7;
			}
		}
		.sort-select {
			padding: 4px 6px;
			border: 1px solid #ddd;
			border-radius: 4px;
			font-size: 12px;
			color: #333;
			background: #fff;
			cursor: pointer;
			outline: none;
		}
	}
	.exp-body {
		flex: 1;
		display: flex;
		min-height: 0;
		/* 拖拽放下目标高亮 / 拖拽中的行 */
		.side-item,
		.grid-item,
		.list-row {
			&.drop-hint {
				outline: 2px solid #0078d7;
				outline-offset: -2px;
				background: rgba(0, 120, 215, 0.12);
			}
			&.dragging {
				opacity: 0.45;
			}
		}
		.exp-sidebar {
			width: 170px;
			background: #fafafa;
			border-right: 1px solid #eee;
			overflow-y: auto;
			padding-top: 6px;
			.side-item {
				display: flex;
				align-items: center;
				gap: 8px;
				padding: 7px 14px;
				cursor: pointer;
				color: #333;
				.side-ico {
					color: #f0b90b;
				}
				&:hover {
					background: #f0f0f0;
				}
				&.active {
					background: #d6e9f8;
				}
			}
		}
		.exp-content {
			flex: 1;
			position: relative;
			overflow: auto;
			padding: 12px;
			/* 框选选区 */
			.sel-box {
				position: absolute;
				z-index: 5;
				background: rgba(0, 120, 215, 0.15);
				border: 1px solid #0078d7;
				pointer-events: none;
			}
			.empty {
				color: #999;
				padding: 30px;
				text-align: center;
			}
			.grid {
				display: grid;
				gap: 10px;
				.grid-item {
					display: flex;
					flex-direction: column;
					align-items: center;
					gap: 6px;
					width: 90px;
					padding: 10px 4px;
					border-radius: 4px;
					cursor: default;
					&.sel {
						background: #cfe4f7;
					}
					/* 剪切中的项：半透明 */
					&.cutting {
						opacity: 0.45;
					}
					.item-icon {
						font-size: 44px;
						line-height: 1;
					}
					.item-name {
						font-size: 12px;
						color: #333;
						text-align: center;
						word-break: break-all;
					}
					.rename-input {
						width: 86px;
						font-size: 12px;
						text-align: center;
						border: 1px solid #0078d7;
						border-radius: 2px;
						outline: none;
					}
					&:hover {
						background: #e8f0fa;
					}
				}
				&.view-large {
					grid-template-columns: repeat(auto-fill, 100px);
					.item-icon {
						font-size: 56px;
					}
				}
				&.view-medium {
					grid-template-columns: repeat(auto-fill, 94px);
				}
				&.view-small {
					grid-template-columns: repeat(auto-fill, 74px);
					.item-icon {
						font-size: 30px;
					}
					.item-name {
						font-size: 11px;
					}
				}
			}
			.list-view {
				.list-head,
				.list-row {
					display: grid;
					grid-template-columns: 1fr 100px 90px 130px;
					gap: 10px;
					padding: 6px 10px;
					font-size: 12px;
				}
				.list-head {
					color: #666;
					border-bottom: 1px solid #eee;
					margin-bottom: 4px;
				}
				.list-row {
					cursor: default;
					align-items: center;
					&.sel {
						background: #cfe4f7;
					}
					&.cutting {
						opacity: 0.45;
					}
					&:hover {
						background: #e8f0fa;
					}
					.ic {
						display: flex;
						align-items: center;
						gap: 4px;
					}
					.rename-input {
						flex: 1;
						width: 120px;
						font-size: 12px;
						border: 1px solid #0078d7;
						border-radius: 2px;
						outline: none;
					}
					.num {
						text-align: right;
					}
				}
				.num {
					text-align: right;
				}
			}
		}
	}
	.exp-status {
		padding: 4px 12px;
		font-size: 12px;
		color: #666;
		background: #f7f7f7;
		border-top: 1px solid #e0e0e0;
	}
	/* 快捷方式：显示目标应用图标 */
	.lnk-logo {
		width: 40px;
		height: 40px;
		object-fit: contain;
		border-radius: 8px;
	}
	.ic .lnk-logo {
		width: 20px;
		height: 20px;
		border-radius: 4px;
	}
	/* 行右键菜单 */
	.row-menu {
		position: fixed;
		z-index: 1000;
		min-width: 130px;
		padding: 4px;
		background: #fff;
		border: 1px solid rgba(0, 0, 0, 0.15);
		border-radius: 6px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
		.row-menu-item {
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
			&.disabled {
				opacity: 0.45;
				cursor: default;
			}
			/* 「新建」带子菜单：悬停展开二级菜单（文件夹/文本文档） */
			&.has-sub {
				position: relative;
				display: flex;
				align-items: center;
				.sub-arrow {
					margin-left: auto;
					padding-left: 14px;
					font-size: 11px;
					color: #888;
					line-height: 1;
				}
				&:hover {
					color: #0078d7;
				}
			}
			.sub-menu {
				position: absolute;
				left: 100%;
				top: -5px;
				min-width: 110px;
			}
		}
	}
}
</style>
