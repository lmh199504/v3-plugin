<template>
	<div
		class="application"
		:class="[
			`size-${systemStore.desktopIconSize}`,
			{
				'drop-target': dropTarget && (isFolder || isRecycleBin),
				selected: selected,
			},
		]"
		:data-app-name="fsNode ? undefined : appItem?.appName"
		:data-fs-id="fsNode?.id || undefined"
		draggable="true"
		@contextmenu="handleContextMenu"
		@dblclick="handleDBClick"
		@click="emit('click', $event)"
		@dragstart="emit('dragstart', $event)"
		@dragover.prevent="emit('dragover', $event)"
		@drop.prevent="emit('drop', $event)"
		@dragend="emit('dragend')"
	>
		<div class="logo">
			<img v-if="!fsNode" :src="appItem?.logo" alt="" />
			<img
				v-if="fsNode && isLnk && lnkLogo"
				class="lnk-logo"
				:src="lnkLogo"
				alt=""
			/>
			<div v-if="fsNode && !(isLnk && lnkLogo)" class="fs-ico">
				{{ fsNode.type === 'folder' ? '📁' : fileIco(fsNode.name) }}
			</div>
		</div>
		<input
			v-if="renaming"
			class="name-input"
			:value="renameModel"
			@input="
				emit('update:renameModel', ($event.target as HTMLInputElement).value)
			"
			@keydown.enter.prevent="emit('commitRename')"
			@keydown.esc.stop.prevent="emit('cancelRename')"
			@blur="emit('commitRename')"
			@click.stop
			@dblclick.stop
		/>
		<div v-else class="name">{{ displayName }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
	useAppStore,
	useInstallAppStore,
	useSystemStore,
	type IFsNode,
} from '@/newTab/store';
import { fileIco, isLnkNode, lnkTargetApp, showName } from '@/newTab/utils/lnk';

const appStore = useAppStore();
const installAppStore = useInstallAppStore();
const systemStore = useSystemStore();

const props = defineProps<{
	/** 应用数据（与 fsNode 二选一） */
	appItem?: {
		appName: string;
		url?: string;
		logo?: string;
		component?: any;
	} | null;
	/** 虚拟文件系统节点（文件/文件夹磁贴） */
	fsNode?: IFsNode | null;
	/** 重命名状态（文件磁贴用） */
	renaming?: boolean;
	renameModel?: string;
	/** 拖拽悬停目标高亮（文件夹接收文件时） */
	dropTarget?: boolean;
	/** 单击选中高亮 */
	selected?: boolean;
}>();

const emit = defineEmits<{
	(event: 'menu', e: MouseEvent): void;
	(event: 'click', e: MouseEvent): void;
	(event: 'dragstart', e: DragEvent): void;
	(event: 'dragover', e: DragEvent): void;
	(event: 'drop', e: DragEvent): void;
	(event: 'dragend'): void;
	(event: 'open'): void;
	(event: 'update:renameModel', v: string): void;
	(event: 'commitRename'): void;
	(event: 'cancelRename'): void;
}>();

const displayName = computed(() =>
	props.fsNode
		? // 快捷方式显示名不带 .lnk 后缀（真实文件名保留）
			showName(props.fsNode.name)
		: props.appItem?.appName || ''
);
const isFolder = computed(() => props.fsNode?.type === 'folder');
/** 回收站磁贴：接收文件/应用拖放执行删除，需要拖放高亮 */
const isRecycleBin = computed(() => props.appItem?.appName === '回收站');

/** 应用快捷方式 .lnk：显示目标应用图标 */
const isLnk = computed(() => isLnkNode(props.fsNode));
const lnkLogo = computed(() =>
	props.fsNode
		? lnkTargetApp(props.fsNode, installAppStore.appList)?.logo || ''
		: ''
);

const handleContextMenu = (e: MouseEvent) => {
	e.stopPropagation();
	e.preventDefault();
	emit('menu', e);
};
const handleDBClick = () => {
	if (props.fsNode) {
		emit('open');
		return;
	}
	appStore.openApp({
		component: props.appItem?.component,
		appName: props.appItem?.appName || '',
		url: props.appItem?.url,
		logo: props.appItem?.logo,
	});
};
</script>
<style scoped lang="less">
.application {
	display: flex;
	flex-direction: column;
	align-items: center;
	cursor: pointer;
	/* 固定宽度 = 图标宽度：文字超宽一律截断省略，磁贴整齐不外溢 */
	width: 40px;
	animation: app-fade-in 0.4s ease;

	@keyframes app-fade-in {
		from {
			opacity: 0;
			transform: scale(0.92);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}
	.logo {
		width: 100%;
		height: 40px;
		margin-bottom: 4px;
		img {
			height: 100%;
			width: 100%;
			border-radius: 8px;
		}
		.lnk-logo {
			object-fit: contain;
		}
		.fs-ico {
			width: 100%;
			height: 100%;
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 34px;
			line-height: 1;
		}
	}
	.name,
	.name-input {
		width: 100%;
		text-align: center;
		font-size: 12px;
		color: #fff;
		text-shadow: #000 4px 4px 4px;
		box-sizing: border-box;
	}
	.name {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.name-input {
		border: 1px solid #0078d7;
		border-radius: 2px;
		outline: none;
		background: rgba(0, 0, 0, 0.5);
	}
	&.drop-target {
		background: rgba(0, 120, 215, 0.55);
		.logo .fs-ico {
			transform: scale(1.15);
		}
	}
	/* 单击选中：与应用磁贴框选高亮一致的视觉 */
	&.selected {
		.logo {
			img,
			.fs-ico {
				box-shadow: 0 0 0 2px #0078d7;
				border-radius: 8px;
			}
		}
		.name {
			background: rgba(0, 120, 215, 0.35);
			border-radius: 4px;
			padding: 0 4px;
		}
	}
	&.size-large {
		width: 56px;
		.logo {
			height: 56px;
			.fs-ico {
				font-size: 48px;
			}
		}
		.name,
		.name-input {
			font-size: 13px;
		}
	}
	&.size-small {
		width: 30px;
		.logo {
			height: 30px;
			.fs-ico {
				font-size: 24px;
			}
		}
		.name,
		.name-input {
			font-size: 11px;
		}
	}
}
</style>
<style lang="less">
/* 桌面框选高亮（非 scoped，供 Desktop 通过 JS 添加的 class 生效） */
.application.box-selected {
	.logo {
		img,
		.fs-ico {
			box-shadow: 0 0 0 2px #0078d7;
		}
	}
	.name {
		background: rgba(0, 120, 215, 0.35);
		border-radius: 4px;
		padding: 0 4px;
	}
}
</style>
