<template>
	<div class="recycle-bin">
		<div class="rb-toolbar">
			<button class="rb-btn" :disabled="!selectedId" @click="restoreSelected">
				↩ {{ $t('还原选中项') }}
			</button>
			<button
				class="rb-btn danger"
				:disabled="!Object.keys(fs.trash).length"
				@click="emptyAll"
			>
				🗑 {{ $t('清空回收站') }}
			</button>
			<span class="rb-count">{{
				$t('{n} 个项目', { n: entries.length })
			}}</span>
		</div>
		<div class="rb-body">
			<div v-if="!entries.length" class="rb-empty">
				<div class="rb-empty-ico">🗑</div>
				<p>{{ $t('回收站为空') }}</p>
			</div>
			<div v-else class="rb-list">
				<div
					v-for="e in entries"
					:key="e.id"
					class="rb-row"
					:class="{ sel: selectedId === e.id }"
					@click="selectedId = e.id"
					@dblclick="restoreSelected"
					@contextmenu.prevent.stop="openMenu($event, e.id)"
				>
					<span class="rb-ico">{{
						e.node.type === 'folder' ? '📁' : fileIcon(e.node.name)
					}}</span>
					<span class="rb-name">{{ showName(e.node.name) }}</span>
					<span class="rb-path">{{ e.originPath }}</span>
					<span class="rb-time">{{ fmtTime(e.deletedAt) }}</span>
				</div>
			</div>
		</div>
		<div
			v-if="menu.visible"
			class="rb-menu"
			:style="{ left: menu.x + 'px', top: menu.y + 'px' }"
			@click.stop
			@contextmenu.prevent
		>
			<div class="rb-menu-item" @click="menuRestore">{{ $t('还原') }}</div>
			<div class="rb-menu-item danger" @click="menuPurge">
				{{ $t('彻底删除') }}
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { useFsStore, type IFsNode } from '@/newTab/store';
import { fileIco, showName } from '@/newTab/utils/lnk';
import { useI18n } from 'vue-i18n';

const fs = useFsStore();
const { t } = useI18n();
const fileIcon = fileIco;
const selectedId = ref<string | null>(null);

interface IEntry {
	id: string;
	node: IFsNode;
	originPath: string;
	deletedAt: number;
}

const entries = computed<IEntry[]>(() =>
	Object.entries(fs.trash)
		.map(([id, item]) => {
			const node = item.subtree.find(n => n.id === id);
			if (!node) return null;
			// 原位置：从快照父链还原显示名
			const chain: string[] = [];
			let pid = item.originParentId;
			const snapshot = new Map(item.subtree.map(n => [n.id, n]));
			while (pid) {
				const p =
					fs.nodes[pid] ||
					snapshot.get(pid) ||
					Object.values(fs.trash)
						.flatMap(t => t.subtree)
						.find(n => n.id === pid);
				if (!p) break;
				chain.unshift(p.name);
				pid = p.parentId;
			}
			return {
				id,
				node,
				originPath: chain.join(' › ') || t('桌面'),
				deletedAt: item.deletedAt,
			} as IEntry;
		})
		.filter((e): e is IEntry => !!e)
		.sort((a, b) => b.deletedAt - a.deletedAt)
);

const fmtTime = (t: number) => {
	const d = new Date(t);
	const p = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(
		d.getHours()
	)}:${p(d.getMinutes())}`;
};

const restoreSelected = () => {
	if (!selectedId.value) return;
	fs.restoreFromTrash(selectedId.value);
	selectedId.value = null;
};

const emptyAll = () => {
	fs.emptyTrash();
	selectedId.value = null;
};

/* 行右键菜单 */
const menu = reactive({ visible: false, x: 0, y: 0, id: '' });
const openMenu = (e: MouseEvent, id: string) => {
	selectedId.value = id;
	menu.visible = true;
	menu.x = e.clientX;
	menu.y = e.clientY;
	menu.id = id;
};
const menuRestore = () => {
	fs.restoreFromTrash(menu.id);
	selectedId.value = null;
	menu.visible = false;
};
const menuPurge = () => {
	fs.purgeTrash(menu.id);
	selectedId.value = null;
	menu.visible = false;
};
const onDocClick = (e: Event) => {
	const me = e as MouseEvent;
	if (me.button !== undefined && me.button !== 0) return;
	menu.visible = false;
};
onMounted(() => document.addEventListener('click', onDocClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocClick));
</script>

<style scoped lang="less">
.recycle-bin {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	user-select: none;
	.rb-toolbar {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 12px;
		background: #f5f5f5;
		border-bottom: 1px solid #e0e0e0;
		.rb-btn {
			border: 1px solid #ddd;
			background: #fff;
			padding: 5px 12px;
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
			&.danger {
				color: #c42b1c;
			}
		}
		.rb-count {
			margin-left: auto;
			font-size: 12px;
			color: #666;
		}
	}
	.rb-body {
		flex: 1;
		overflow: auto;
		.rb-empty {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			height: 100%;
			color: #999;
			.rb-empty-ico {
				font-size: 52px;
				margin-bottom: 8px;
			}
			p {
				margin: 0;
				font-size: 13px;
			}
		}
		.rb-list {
			.rb-row {
				display: grid;
				grid-template-columns: 34px 1fr 200px 130px;
				gap: 10px;
				align-items: center;
				padding: 7px 14px;
				font-size: 12px;
				cursor: default;
				&:hover {
					background: #e8f0fa;
				}
				&.sel {
					background: #cfe4f7;
				}
				.rb-ico {
					font-size: 18px;
				}
				.rb-name {
					color: #333;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
				.rb-path {
					color: #888;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
				.rb-time {
					color: #888;
					text-align: right;
				}
			}
		}
	}
	.rb-menu {
		position: fixed;
		z-index: 1000;
		min-width: 130px;
		padding: 4px;
		background: #fff;
		border: 1px solid rgba(0, 0, 0, 0.15);
		border-radius: 6px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
		.rb-menu-item {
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
}
</style>
