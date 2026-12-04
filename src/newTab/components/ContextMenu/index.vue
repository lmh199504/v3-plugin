<template>
	<Teleport to="body">
		<div
			v-if="visibleMenu"
			class="context-menu"
			:style="style"
			ref="menuRef"
			@contextmenu.prevent
		>
			<template v-for="(item, i) in items" :key="i">
				<div v-if="item.separator" class="cm-sep"></div>
				<template v-else>
					<div
						class="cm-item"
						:class="{ disabled: item.disabled, 'has-children': item.children }"
						@click="onItem(item)"
						@mouseenter="setOpenSub(item)"
						@mouseleave="clearSub(item)"
					>
						<span class="cm-icon">{{ item.icon }}</span>
						<span class="cm-label">{{ item.label }}</span>
						<span class="cm-arrow" v-if="item.children">›</span>
						<!-- 子菜单 -->
						<div
							v-if="item.children && openSub === item.label"
							class="cm-submenu"
							:style="subStyle"
							@click.stop
						>
							<div
								v-for="(c, j) in item.children"
								:key="j"
								class="cm-item"
								:class="{ checked: false }"
								@click="onSub(item, c)"
							>
								<span class="cm-icon">{{ c.icon || '' }}</span>
								<span class="cm-label">{{ c.label }}</span>
								<span class="cm-check" v-if="c.checked">✓</span>
							</div>
						</div>
					</div>
				</template>
			</template>
		</div>

		<!-- 应用属性对话框（Win10 属性壳） -->
		<div
			v-if="propDialog && targetApp"
			class="prop-mask"
			@click.self="propDialog = false"
		>
			<div class="prop-dialog">
				<div class="prop-title">
					{{ $t('{name} 属性', { name: targetApp.appName }) }}
				</div>
				<div class="prop-body">
					<img class="prop-logo" :src="targetApp.logo" alt="" />
					<div class="prop-rows">
						<div class="prop-row">
							<span class="prop-k">{{ $t('名称：') }}</span>
							<span>{{ targetApp.appName }}</span>
						</div>
						<div class="prop-row">
							<span class="prop-k">{{ $t('类型：') }}</span>
							<span>{{ $t('应用程序') }}</span>
						</div>
						<div class="prop-row">
							<span class="prop-k">{{ $t('位置：') }}</span>
							<span>{{ $t('C:\\Users\\用户\\Desktop') }}</span>
						</div>
						<div class="prop-row">
							<span class="prop-k">{{ $t('创建日期：') }}</span>
							<span>{{ propDate }}</span>
						</div>
					</div>
				</div>
				<div class="prop-footer">
					<button class="prop-btn" @click="propDialog = false">
						{{ $t('确定') }}
					</button>
				</div>
			</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
	useAppStore,
	useInstallAppStore,
	useFsStore,
	useSystemStore,
} from '@/newTab/store';

const { t } = useI18n();
const fsStore = useFsStore();
const systemStore = useSystemStore();

interface MenuChild {
	label: string;
	icon?: string;
	checked?: boolean;
	action?: () => void;
}

interface MenuItem {
	label?: string;
	icon?: string;
	separator?: boolean;
	disabled?: boolean;
	children?: MenuChild[];
	action?: () => void;
}

interface Props {
	visible: boolean;
	position: { x: number; y: number };
	kind?: 'desktop' | 'app' | 'blank';
	/** 应用图标右键目标（kind=app 时使用） */
	targetAppName?: string;
	/** 桌面存在选中磁贴时显示「删除」项 */
	hasSelection?: boolean;
}

const emit = defineEmits<{
	(e: 'update:visible', value: boolean): void;
	(e: 'refresh'): void;
	(e: 'delete-selected'): void;
}>();

const props = withDefaults(defineProps<Props>(), {
	kind: 'desktop',
});

const menuRef = ref<HTMLDivElement>();
// 记录展开的子菜单标识（item.label）。存对象引用不可靠：items 重渲染时会重新生成对象，引用比较会失效
const openSub = ref<string | null>(null);
const subDirection = ref<'right' | 'left'>('right');
const appStore = useAppStore();
const installAppStore = useInstallAppStore();

/** 打开设置应用并定位到指定分类页（个性化/显示等右键入口复用） */
const openSettingsApp = (page?: string) => {
	const app = installAppStore.appList.find(a => a.appName === '设置');
	if (app) {
		appStore.openApp({
			appName: app.appName,
			url: app.url,
			logo: app.logo,
			component: app.component,
			settingPage: page,
		});
	}
};

const emitClose = () => emit('update:visible', false);

// ---------- 动作 ----------
const doRefresh = () => {
	emit('refresh');
	emitClose();
};

/* ---------- 应用图标右键：打开 / 固定到任务栏 / 删除 / 属性 ---------- */
/** 右键目标应用（从注册表取完整数据） */
const targetApp = computed(() =>
	installAppStore.appList.find(a => a.appName === props.targetAppName)
);
const isPinned = computed(() =>
	targetApp.value
		? systemStore.pinnedApps.includes(targetApp.value.appName)
		: false
);
const openTargetApp = () => {
	const app = targetApp.value;
	if (app) {
		appStore.openApp({
			appName: app.appName,
			url: app.url,
			logo: app.logo,
			component: app.component,
		});
	}
	emitClose();
};
const togglePinTarget = () => {
	if (targetApp.value) systemStore.togglePinApp(targetApp.value.appName);
	emitClose();
};
/** 删除桌面图标 = 从桌面移除磁贴（不卸载应用，开始菜单仍可启动） */
const removeTargetTile = () => {
	if (targetApp.value) fsStore.hideAppTile(targetApp.value.appName);
	emitClose();
};
/** 属性对话框 */
const propDialog = ref(false);
const showProps = () => {
	emitClose();
	propDialog.value = true;
};
const today = new Date();
const propDate = `${today.getFullYear()}/${String(today.getMonth() + 1).padStart(2, '0')}/${String(today.getDate()).padStart(2, '0')} ${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
const openPersonalize = () => {
	// 定位到设置的「个性化」分类
	openSettingPage('personal');
};
const openDisplay = () => {
	// 显示设置位于设置的「系统」分类（显示/通知/电源）
	openSettingPage('system');
};
const openSettingPage = (page?: string) => {
	openSettingsApp(page);
	emitClose();
};
const newFolder = () => {
	// 在虚拟文件系统桌面目录真实创建（桌面磁贴区与资源管理器联动）
	if (fsStore.desktopId) {
		const base = '新建文件夹';
		const siblings = fsStore.children(fsStore.desktopId).map(n => n.name);
		let name = base;
		for (let i = 2; siblings.includes(name); i++) {
			name = `${base} (${i})`;
		}
		fsStore.create(fsStore.desktopId, name, 'folder');
	}
	emitClose();
};
const newTextFile = () => {
	if (fsStore.desktopId) {
		const base = '新建文本文档';
		const siblings = fsStore.children(fsStore.desktopId).map(n => n.name);
		let name = `${base}.txt`;
		for (let i = 2; siblings.includes(name); i++) {
			name = `${base} (${i}).txt`;
		}
		fsStore.create(fsStore.desktopId, name, 'file');
	}
	emitClose();
};
const newPPT = () => {
	if (fsStore.desktopId) {
		const base = '新建演示文稿';
		const siblings = fsStore.children(fsStore.desktopId).map(n => n.name);
		let name = `${base}.pptx`;
		for (let i = 2; siblings.includes(name); i++) {
			name = `${base} (${i}).pptx`;
		}
		fsStore.create(fsStore.desktopId, name, 'file');
	}
	emitClose();
};
/** 删除全部选中磁贴（app-list 监听该事件执行） */
const deleteSelected = () => {
	emitClose();
	document.dispatchEvent(new CustomEvent('desktop-delete-selected'));
	emit('delete-selected');
};

// ---------- 菜单数据 ----------
const buildItems = (): MenuItem[] => {
	if (props.kind === 'app') {
		if (!targetApp.value) return [];
		return [
			{ label: t('打开'), icon: '↗', action: openTargetApp },
			{
				label: isPinned.value ? t('从任务栏取消固定') : t('固定到任务栏'),
				icon: '📌',
				action: togglePinTarget,
			},
			{ separator: true },
			{ label: t('删除'), icon: '🗑', action: removeTargetTile },
			{ separator: true },
			{ label: t('属性'), icon: 'ℹ️', action: showProps },
		];
	}
	return [
		{
			label: t('查看'),
			icon: '🖼️',
			children: [
				{
					label: t('大图标'),
					checked: systemStore.desktopIconSize === 'large',
					action: () => {
						systemStore.setIconSize('large');
						emitClose();
					},
				},
				{
					label: t('中等图标'),
					checked: systemStore.desktopIconSize === 'medium',
					action: () => {
						systemStore.setIconSize('medium');
						emitClose();
					},
				},
				{
					label: t('小图标'),
					checked: systemStore.desktopIconSize === 'small',
					action: () => {
						systemStore.setIconSize('small');
						emitClose();
					},
				},
				{ separator: true },
				{
					label: t('自动排列图标'),
					checked: systemStore.desktopAutoArrange,
					action: () => {
						systemStore.setAutoArrange(!systemStore.desktopAutoArrange);
						emitClose();
					},
				},
				{
					label: t('将图标与网格对齐'),
					checked: systemStore.desktopGridAlign,
					action: () => {
						systemStore.setGridAlign(!systemStore.desktopGridAlign);
						emitClose();
					},
				},
				{ separator: true },
				{
					label: t('显示桌面图标'),
					checked: systemStore.desktopIconsVisible,
					action: () => {
						systemStore.setIconsVisible(!systemStore.desktopIconsVisible);
						emitClose();
					},
				},
			],
		},
		{
			label: t('排序方式'),
			icon: '↕️',
			children: [
				{
					label: t('名称'),
					checked: fsStore.desktopSortKey === 'name',
					action: () => {
						fsStore.setDesktopSortKey('name');
						emitClose();
					},
				},
				{
					label: t('大小'),
					checked: fsStore.desktopSortKey === 'size',
					action: () => {
						fsStore.setDesktopSortKey('size');
						emitClose();
					},
				},
				{
					label: t('修改日期'),
					checked: fsStore.desktopSortKey === 'mtime',
					action: () => {
						fsStore.setDesktopSortKey('mtime');
						emitClose();
					},
				},
			],
		},
		{ label: t('刷新'), icon: '🔄', action: doRefresh },
		// 框选/选中磁贴后：提供批量删除入口
		...(props.hasSelection
			? [
					{ separator: true } as MenuItem,
					{ label: t('删除'), icon: '🗑', action: deleteSelected } as MenuItem,
				]
			: []),
		{ separator: true },
		{
			label: t('新建'),
			icon: '📄',
			children: [
				{ label: t('文件夹'), icon: '📁', action: newFolder },
				{ label: t('文本文档'), icon: '📝', action: newTextFile },
				{ label: t('PPT演示文稿'), icon: '📙', action: newPPT },
				{ label: t('快捷方式'), icon: '🔗', action: () => emitClose() },
			],
		},
		{ separator: true },
		{ label: t('显示设置'), icon: '🖥️', action: openDisplay },
		{ label: t('个性化'), icon: '🎨', action: openPersonalize },
	];
};

const items = computed<MenuItem[]>(() => buildItems());

// ---------- 定位与边界 ----------
const style = computed(() => {
	const { x, y } = props.position;
	const winW = window.innerWidth;
	const winH = window.innerHeight;
	const MARGIN = 4;
	const mW = 240;
	const mH = items.value.length * 32 + 8;
	let left = x;
	let top = y;
	if (left + mW > winW - MARGIN) left = Math.max(MARGIN, winW - mW - MARGIN);
	if (top + mH > winH - MARGIN) top = Math.max(MARGIN, winH - mH - MARGIN);
	return { left: left + 'px', top: top + 'px' };
});

const subStyle = computed(() => {
	return {
		right: subDirection.value === 'left' ? '100%' : 'auto',
		left: subDirection.value === 'right' ? '100%' : 'auto',
		top: '0',
	} as Record<string, string>;
});

const setOpenSub = (item: MenuItem) => {
	if (item.children) {
		// 防溢出：子菜单宽度估计
		subDirection.value =
			props.position.x + 240 + 200 > window.innerWidth ? 'left' : 'right';
		openSub.value = item.label ?? null;
	}
};
const clearSub = (item: MenuItem) => {
	if (openSub.value === item.label) openSub.value = null;
};

const onItem = (item: MenuItem) => {
	if (item.disabled) return;
	if (item.children) {
		// 点击切换子菜单展开（与 hover 双通道）
		openSub.value = openSub.value === item.label ? null : (item.label ?? null);
		return;
	}
	item.action?.();
};
const onSub = (item: MenuItem, c: MenuChild) => {
	openSub.value = item.label ?? null;
	c.action?.();
};

// ---------- 外部点击关闭 ----------
const handleDocClick = (e: Event) => {
	// 忽略右键/中键的 click：右键松开时浏览器会派发 button=2 的 click，
	// 若不忽略会把刚打开的菜单立即关闭（Win10 真实行为：右键 click 不关菜单）
	if ((e as MouseEvent).button !== undefined && (e as MouseEvent).button !== 0)
		return;
	if (props.visible && !menuRef.value?.contains(e.target as Node)) {
		emitClose();
	}
};
const handleKey = (e: KeyboardEvent) => {
	if (e.key === 'Escape') emitClose();
};

onMounted(() => {
	document.addEventListener('click', handleDocClick);
	window.addEventListener('keydown', handleKey);
});
onBeforeUnmount(() => {
	document.removeEventListener('click', handleDocClick);
	window.removeEventListener('keydown', handleKey);
});

const visibleMenu = computed({
	get: () => props.visible,
	set: (val: boolean) => emit('update:visible', val),
});
</script>

<style scoped lang="less">
.context-menu {
	position: fixed;
	z-index: 1000;
	min-width: 220px;
	padding: 6px;
	background: #ffffff;
	border: 1px solid rgba(0, 0, 0, 0.15);
	border-radius: 8px;
	box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
	user-select: none;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	box-sizing: border-box;

	.cm-sep {
		height: 1px;
		background: #ececec;
		margin: 4px 8px;
	}

	.cm-item {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 7px 10px;
		border-radius: 5px;
		font-size: 13px;
		color: #333;
		cursor: default;

		.cm-icon {
			width: 18px;
			text-align: center;
			font-size: 16px;
			color: #444;
		}
		.cm-label {
			flex: 1;
		}
		.cm-arrow {
			color: #999;
			font-size: 14px;
		}
		.cm-check {
			color: #0078d7;
			font-size: 13px;
		}

		&:hover {
			background: #eef4fb;
			color: #1c1c1c;
		}
		&.disabled {
			color: #bbb;
			cursor: default;
			&:hover {
				background: transparent;
			}
		}

		.cm-submenu {
			position: absolute;
			top: 0;
			min-width: 200px;
			padding: 6px;
			background: #fff;
			border: 1px solid rgba(0, 0, 0, 0.15);
			border-radius: 8px;
			box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
		}
	}
}

/* 应用属性对话框 */
.prop-mask {
	position: fixed;
	inset: 0;
	z-index: 1100;
	background: rgba(0, 0, 0, 0.25);
	display: flex;
	align-items: center;
	justify-content: center;
}
.prop-dialog {
	width: 380px;
	background: #f0f0f0;
	border: 1px solid rgba(0, 0, 0, 0.2);
	border-radius: 8px;
	box-shadow: 0 18px 60px rgba(0, 0, 0, 0.4);
	overflow: hidden;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.prop-title {
		padding: 10px 16px;
		font-size: 14px;
		font-weight: 600;
		color: #222;
		background: #fff;
		border-bottom: 1px solid #e0e0e0;
	}
	.prop-body {
		display: flex;
		gap: 18px;
		padding: 18px 16px;
		.prop-logo {
			width: 56px;
			height: 56px;
			border-radius: 8px;
			flex-shrink: 0;
		}
		.prop-rows {
			flex: 1;
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 10px 14px;
			align-content: start;
			font-size: 13px;
			color: #333;
			.prop-k {
				color: #777;
				white-space: nowrap;
			}
		}
	}
	.prop-footer {
		padding: 10px 16px 14px;
		text-align: right;
		.prop-btn {
			min-width: 76px;
			padding: 6px 14px;
			font-size: 13px;
			border: 1px solid #adadad;
			border-radius: 3px;
			background: #e1e1e1;
			cursor: pointer;
			&:hover {
				background: #d5e9fb;
				border-color: #0078d7;
			}
		}
	}
}
</style>
