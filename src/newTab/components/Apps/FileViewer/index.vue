<template>
	<div class="file-viewer">
		<div class="fv-head">
			<span class="fv-ico">{{ icon }}</span>
			<span class="fv-name">{{ node?.name || $t('未知文件') }}</span>
			<span class="fv-meta">{{ metaText }}</span>
			<div class="fv-actions" v-if="editable">
				<button v-if="!editing" class="fv-btn" @click="startEdit">
					{{ $t('✎ 编辑') }}
				</button>
				<template v-else>
					<button class="fv-btn primary" @click="save" :disabled="!dirty">
						{{ $t('💾 保存') }}
					</button>
					<button class="fv-btn" @click="cancelEdit">{{ $t('取消') }}</button>
				</template>
			</div>
		</div>
		<div class="fv-state">
			{{
				kind === 'slides'
					? $t('PPTist 编辑器 · 编辑后按 Ctrl+S 保存到文件')
					: editing
						? dirty
							? $t('有未保存的修改（Ctrl+S 保存）')
							: $t('编辑中')
						: $t('查看模式')
			}}
		</div>

		<!-- 图片查看（无真实位图数据，展示视觉壳） -->
		<div v-if="kind === 'image'" class="fv-body fv-image">
			<div class="img-frame">
				<div class="img-placeholder">
					<span>🖼️</span>
					<p>{{ node?.name }}</p>
					<em>{{ $t('图片预览（演示视觉壳）') }}</em>
				</div>
			</div>
		</div>

		<!-- PPT：每个窗口独立 Vue 子应用挂载 PPTist 编辑器（独立 pinia，多窗口数据完全隔离） -->
		<div v-else-if="kind === 'slides'" class="fv-body fv-pptist">
			<div ref="pptistHost" class="pptist-host"></div>
		</div>

		<!-- Word / PDF：查看 / 编辑 -->
		<div v-else-if="kind === 'doc'" class="fv-body fv-doc">
			<div class="paper">
				<template v-if="editing">
					<input
						class="edit-doc-title"
						v-model="draftText.title"
						@input="dirty = true"
						:placeholder="$t('文档标题')"
					/>
					<textarea
						class="edit-doc-body"
						v-model="draftText.body"
						@input="dirty = true"
						:placeholder="$t('输入文档内容…')"
					></textarea>
				</template>
				<template v-else>
					<div class="paper-title">{{ doc2.title }}</div>
					<div
						v-for="(ln, i) in docLines"
						:key="i"
						class="paper-line"
						:class="{ empty: !ln }"
					>
						{{ ln || ' ' }}
					</div>
				</template>
			</div>
		</div>

		<!-- Excel：查看 / 编辑 -->
		<div v-else-if="kind === 'sheet'" class="fv-body fv-sheet">
			<table>
				<thead>
					<tr>
						<th></th>
						<th v-for="c in cols" :key="c">
							{{ String.fromCharCode(64 + c) }}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(row, r) in rows2" :key="r">
						<td class="row-no">{{ r + 1 }}</td>
						<td v-for="(cell, c) in row" :key="c" :class="{ head: r === 0 }">
							<input
								v-if="editing"
								class="cell-input"
								v-model="rows2[r][c]"
								@input="dirty = true"
							/>
							<template v-else>{{ cell }}</template>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<!-- 无法预览 -->
		<div v-else class="fv-body fv-unknown">
			<div class="unknown-card">
				<span class="big-ico">{{ icon }}</span>
				<p>{{ $t('Windows 无法预览此文件类型') }}</p>
				<em>{{ $t('该文件类型在演示壳中不支持查看') }}</em>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import {
	computed,
	createApp,
	defineComponent,
	h,
	onMounted,
	onUnmounted,
	reactive,
	ref,
} from 'vue';
import type { App as VueApp } from 'vue';
import { createPinia, storeToRefs } from 'pinia';
import { useFsStore } from '@/newTab/store';
import i18n from '@/newTab/i18n';
import {
	useScreenStore,
	useSlidesStore,
	useSnapshotStore,
} from '@pptist/store';
import { deleteDiscardedDB } from '@pptist/utils/database';
import PPTistEditor from '@pptist/views/Editor/index.vue';
import PPTistScreen from '@pptist/views/Screen/index.vue';
import PPTistDirective from '@pptist/directive';

const props = defineProps<{
	/** 窗口应用参数（LoadApp 注入） */
	appItem?: { fsFileId?: string };
}>();

const fs = useFsStore();
const node = computed(() =>
	props.appItem?.fsFileId ? fs.nodes[props.appItem.fsFileId] : undefined
);

/* ---------- PPT：每窗口独立 pinia 子应用（多窗口数据隔离） ---------- */
const localPinia = createPinia();
const slidesStore = useSlidesStore(localPinia);
const snapshotStore = useSnapshotStore(localPinia);
const pptistHost = ref<HTMLElement>();
let pptistApp: VueApp | null = null;

/** 顶层切换层：等价 PPTist App.vue 的 <Screen v-if="screening" />，
 * 否则放映时只请求全屏而不渲染放映视图 */
const PPTistRoot = defineComponent({
	name: 'PPTistRoot',
	setup() {
		const screenStore = useScreenStore(localPinia);
		const { screening } = storeToRefs(screenStore);
		return () => (screening.value ? h(PPTistScreen) : h(PPTistEditor));
	},
});

const mountPptist = () => {
	if (pptistApp || !pptistHost.value) return;
	pptistApp = createApp({ render: () => h(PPTistRoot) });
	pptistApp.use(localPinia);
	pptistApp.use(PPTistDirective);
	pptistApp.mount(pptistHost.value);
};

const ext = computed(() =>
	node.value?.name.includes('.')
		? node.value.name.split('.').pop()!.toLowerCase()
		: ''
);

const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'];
const SLIDE_EXTS = ['pptx', 'ppt'];
const DOC_EXTS = ['docx', 'doc', 'pdf'];
const SHEET_EXTS = ['xlsx', 'xls', 'csv'];

const kind = computed(() => {
	if (IMAGE_EXTS.includes(ext.value)) return 'image';
	if (SLIDE_EXTS.includes(ext.value)) return 'slides';
	if (DOC_EXTS.includes(ext.value)) return 'doc';
	if (SHEET_EXTS.includes(ext.value)) return 'sheet';
	return 'unknown';
});

/** 编辑能力：doc/sheet 用内置编辑 UI；slides 直接嵌入 PPTist 编辑器（自带编辑） */
const editable = computed(() => ['doc', 'sheet'].includes(kind.value));

const icon = computed(() => {
	const map: Record<string, string> = {
		png: '🖼️',
		jpg: '🖼️',
		jpeg: '🖼️',
		gif: '🖼️',
		bmp: '🖼️',
		webp: '🖼️',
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
	return map[ext.value] || '📄';
});

const metaText = computed(() => {
	const n = node.value;
	if (!n) return '';
	const dateLocale = i18n.global.locale.value === 'en' ? 'en-US' : 'zh-CN';
	return `${n.size || '—'} · ${new Date(n.mtime).toLocaleString(dateLocale)}`;
});

/* ---------- 编辑状态与数据 ---------- */
const editing = ref(false);
const dirty = ref(false);

const cols = 6;
const rows2 = ref<string[][]>([]);
const doc2 = reactive({ title: '', body: '' });
const draftText = reactive({ title: '', body: '' });

/** 旧版简单格式 { pages: [{title, lines}] } → PPTist 幻灯片结构 */
const convertLegacyPages = (pages: { title: string; lines: string[] }[]) =>
	pages.map((p, i) => ({
		id: `legacy-${Date.now()}-${i}`,
		elements: [
			{
				type: 'text',
				id: `legacy-t-${i}-0`,
				left: 60,
				top: 60,
				width: 880,
				height: 80,
				rotate: 0,
				content: `<p>${p.title || ''}</p>`,
				defaultFontName: '',
				defaultColor: '#000',
				textType: 'title',
			},
			...(p.lines || [])
				.filter(ln => ln && ln.trim())
				.map((ln, j) => ({
					type: 'text',
					id: `legacy-t-${i}-${j + 1}`,
					left: 60,
					top: 180 + j * 90,
					width: 880,
					height: 60,
					rotate: 0,
					content: `<p>${ln}</p>`,
					defaultFontName: '',
					defaultColor: '#333',
					textType: 'content',
				})),
		],
		background: { type: 'solid', color: '#ffffff' },
	}));

const defaultSlides = () =>
	convertLegacyPages([
		{ title: '季度经营汇报', lines: ['汇报人：产品部', '日期：2026 Q3'] },
		{
			title: '核心指标',
			lines: ['营收同比 +18%', '新增客户 320 家', '续费率 92%'],
		},
		{ title: '重点项目', lines: ['中台改造按期交付', '移动端 2.0 上线'] },
		{ title: '问题与风险', lines: ['供应链成本上升', '核心人手紧张'] },
		{ title: '下季度计划', lines: ['拓客目标 500 家', '启动海外试点'] },
		{ title: '谢谢', lines: ['Q & A'] },
	]);

/** 解析节点 content（JSON）；无内容时给出默认草稿 */
const loadContent = () => {
	const n = node.value;
	if (!n) return;
	let data: any = null;
	if (n.content) {
		try {
			data = JSON.parse(n.content);
		} catch {
			data = null;
		}
	}
	if (kind.value === 'sheet') {
		rows2.value =
			Array.isArray(data?.rows) && data.rows.length
				? data.rows
				: [
						['产品', '数量', '单价', '金额', '备注', '状态'],
						['Type-C 线缆', '120', '12.5', '1500', '', '在库'],
						['蓝牙耳机', '35', '199', '6965', '', '在库'],
						['移动电源', '58', '89', '5162', '', '补货中'],
						['充电器 65W', '76', '69', '5244', '', '在库'],
						['手机壳', '210', '19.9', '4179', '多色', '在库'],
						['钢化膜', '180', '9.9', '1782', '', '在库'],
						['数据线磁吸', '64', '29', '1856', '', '滞销'],
						['车载支架', '42', '49', '2058', '', '在库'],
						['桌面支架', '88', '35', '3080', '', '在库'],
					];
		while (rows2.value.length < 10) rows2.value.push(new Array(cols).fill(''));
	}
	if (kind.value === 'slides') {
		// PPT：直接把数据注入 PPTist 编辑器
		if (Array.isArray(data?.pptist) && data.pptist.length) {
			slidesStore.setSlides(data.pptist);
			if (typeof data.title === 'string') slidesStore.title = data.title;
		} else if (Array.isArray(data?.pages) && data.pages.length) {
			slidesStore.setSlides(convertLegacyPages(data.pages));
		} else {
			slidesStore.setSlides(defaultSlides());
		}
	}
	if (kind.value === 'doc') {
		doc2.title = typeof data?.title === 'string' ? data.title : n.name;
		doc2.body =
			typeof data?.body === 'string'
				? data.body
				: '本文档为演示壳内置内容。\n\n在此处编写正文，点击「编辑」后可修改标题与正文，保存后写入虚拟文件系统，再次打开可恢复。';
	}
};

const startEdit = () => {
	if (kind.value === 'doc') {
		draftText.title = doc2.title;
		draftText.body = doc2.body;
	}
	editing.value = true;
	dirty.value = false;
};

const cancelEdit = () => {
	editing.value = false;
	dirty.value = false;
};

const save = () => {
	if (!node.value) return;
	if (kind.value === 'sheet') {
		if (!dirty.value) return;
		fs.updateContent(node.value.id, JSON.stringify({ rows: rows2.value }));
	} else if (kind.value === 'doc') {
		if (!dirty.value) return;
		doc2.title = draftText.title;
		doc2.body = draftText.body;
		fs.updateContent(
			node.value.id,
			JSON.stringify({ title: doc2.title, body: doc2.body })
		);
	} else if (kind.value === 'slides') {
		// PPTist 编辑器内容写回虚拟文件系统
		fs.updateContent(
			node.value.id,
			JSON.stringify({
				pptist: slidesStore.slides,
				title: slidesStore.title,
			})
		);
	}
	dirty.value = false;
};

const onKeydown = (e: KeyboardEvent) => {
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
		if (kind.value === 'slides' || (editing.value && editable.value)) {
			e.preventDefault();
			save();
		}
	}
};
onMounted(() => {
	loadContent();
	// PPT：内容注入完成后，以独立子应用挂载编辑器（独立 pinia，多窗口隔离）
	mountPptist();
	// PPTist 撤销/重做依赖的快照数据库（App.vue 嵌入时由其自身初始化，此处直连需手动初始化）
	deleteDiscardedDB().then(() => snapshotStore.initSnapshotDatabase());
	window.addEventListener('keydown', onKeydown);
});
onUnmounted(() => {
	window.removeEventListener('keydown', onKeydown);
	pptistApp?.unmount();
	pptistApp = null;
});

const docLines = computed(() => doc2.body.split('\n'));
</script>

<style scoped lang="less">
.file-viewer {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #f3f3f3;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	user-select: none;
	.fv-head {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 14px;
		background: #fff;
		border-bottom: 1px solid #e4e4e4;
		.fv-ico {
			font-size: 20px;
		}
		.fv-name {
			font-size: 13px;
			color: #222;
			font-weight: 600;
		}
		.fv-meta {
			font-size: 12px;
			color: #888;
			margin-left: auto;
		}
		.fv-actions {
			display: flex;
			gap: 6px;
			margin-left: 10px;
			.fv-btn {
				border: 1px solid #ddd;
				background: #fff;
				padding: 4px 12px;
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
				&.primary {
					background: #0078d7;
					border-color: #0078d7;
					color: #fff;
					&:hover:not(:disabled) {
						background: #0063b1;
					}
				}
			}
		}
	}
	.fv-state {
		padding: 3px 14px;
		font-size: 11px;
		color: #888;
		background: #fafafa;
		border-bottom: 1px solid #eee;
	}
	.fv-body {
		flex: 1;
		min-height: 0;
		overflow: auto;
	}
	/* 图片 */
	.fv-image {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
		.img-frame {
			width: 80%;
			height: 88%;
			background: #202020;
			border-radius: 6px;
			display: flex;
			align-items: center;
			justify-content: center;
			.img-placeholder {
				text-align: center;
				span {
					font-size: 72px;
				}
				p {
					color: #eee;
					font-size: 14px;
					margin: 12px 0 6px;
				}
				em {
					color: #888;
					font-size: 12px;
				}
			}
		}
	}
	/* PPT：PPTist 编辑器容器 */
	.fv-pptist {
		position: relative;
		.pptist-host {
			width: 100%;
			height: 100%;
		}
		.pptist-editor {
			height: 100%;
		}
		.pptist-loading {
			padding: 40px;
			text-align: center;
			color: #999;
			font-size: 13px;
		}
	}
	/* Word/PDF */
	.fv-doc {
		display: flex;
		justify-content: center;
		padding: 20px;
		.paper {
			width: 76%;
			background: #fff;
			box-shadow: 0 4px 18px rgba(0, 0, 0, 0.12);
			border-radius: 4px;
			padding: 34px 40px;
			height: fit-content;
			.paper-title {
				font-size: 16px;
				font-weight: 600;
				color: #222;
				margin-bottom: 18px;
			}
			.paper-line {
				font-size: 13px;
				color: #444;
				line-height: 1.9;
				min-height: 22px;
				border-bottom: 1px dashed #f0f0f0;
			}
			.edit-doc-title {
				width: 100%;
				font-size: 16px;
				font-weight: 600;
				color: #222;
				border: 1px solid #0078d7;
				border-radius: 4px;
				padding: 6px 10px;
				margin-bottom: 14px;
				outline: none;
			}
			.edit-doc-body {
				width: 100%;
				min-height: 320px;
				font-size: 13px;
				color: #444;
				line-height: 1.8;
				border: 1px solid #ddd;
				border-radius: 4px;
				padding: 10px;
				outline: none;
				resize: vertical;
				box-sizing: border-box;
				font-family: inherit;
				&:focus {
					border-color: #0078d7;
				}
			}
		}
	}
	/* Excel */
	.fv-sheet {
		padding: 20px;
		table {
			border-collapse: collapse;
			background: #fff;
			box-shadow: 0 4px 18px rgba(0, 0, 0, 0.1);
			th,
			td {
				border: 1px solid #d9d9d9;
				min-width: 90px;
				height: 30px;
				padding: 0 8px;
				font-size: 12px;
				color: #333;
			}
			th {
				background: #f0f0f0;
				color: #666;
				font-size: 11px;
				font-weight: 400;
			}
			.row-no {
				background: #f0f0f0;
				color: #666;
				font-size: 11px;
				text-align: center;
				width: 36px;
			}
			.head {
				background: #e8f2fb;
				font-weight: 600;
			}
			.cell-input {
				width: 100%;
				border: none;
				outline: none;
				background: transparent;
				font-size: 12px;
				color: #333;
				font-family: inherit;
				&:focus {
					background: #eef5fd;
				}
			}
		}
	}
	/* 无法预览 */
	.fv-unknown {
		display: flex;
		align-items: center;
		justify-content: center;
		.unknown-card {
			text-align: center;
			background: #fff;
			border-radius: 8px;
			padding: 34px 46px;
			box-shadow: 0 4px 18px rgba(0, 0, 0, 0.1);
			.big-ico {
				font-size: 56px;
			}
			p {
				font-size: 14px;
				color: #222;
				margin: 14px 0 6px;
			}
			em {
				font-size: 12px;
				color: #999;
			}
		}
	}
}
</style>
