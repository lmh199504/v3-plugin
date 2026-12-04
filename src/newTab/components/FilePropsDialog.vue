<template>
	<Teleport to="body">
		<div v-if="node" class="fp-mask" @click.self="$emit('close')">
			<div class="fp-dialog">
				<div class="fp-title">{{ showName(node.name) }} {{ $t('属性') }}</div>
				<div class="fp-body">
					<div class="fp-ico">
						{{ node.type === 'folder' ? '📁' : fileIcon(node.name) }}
					</div>
					<div class="fp-rows">
						<div class="fp-row">
							<span class="fp-k">{{ $t('名称：') }}</span>
							<span>{{ showName(node.name) }}</span>
						</div>
						<div class="fp-row">
							<span class="fp-k">{{ $t('类型：') }}</span>
							<span>{{ typeText }}</span>
						</div>
						<div class="fp-row">
							<span class="fp-k">{{ $t('位置：') }}</span>
							<span>{{ location }}</span>
						</div>
						<div class="fp-row">
							<span class="fp-k">{{ $t('大小：') }}</span>
							<span>{{
								node.size || (node.type === 'folder' ? '—' : '-')
							}}</span>
						</div>
						<div class="fp-row">
							<span class="fp-k">{{ $t('修改时间：') }}</span>
							<span>{{ fmtTime(node.mtime) }}</span>
						</div>
					</div>
				</div>
				<div class="fp-footer">
					<button class="fp-btn" @click="$emit('close')">
						{{ $t('确定') }}
					</button>
				</div>
			</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useFsStore, type IFsNode } from '@/newTab/store';
import { fileIco, showName } from '@/newTab/utils/lnk';

const props = defineProps<{ node: IFsNode | null }>();
defineEmits<{ (e: 'close'): void }>();
const { t } = useI18n();

const fs = useFsStore();
const fileIcon = fileIco;

const typeText = computed(() => {
	if (props.node?.type === 'folder') return t('文件夹');
	const ext = props.node?.name.split('.').pop()?.toUpperCase() || '';
	return ext ? `${ext} ${t('文件')}` : t('文件');
});

const location = computed(() => {
	if (!props.node) return '';
	const chain = fs.pathOf(props.node.id).slice(0, -1);
	return chain.length ? chain.map(n => n.name).join(' › ') : t('此电脑');
});

const fmtTime = (t: number) => {
	const d = new Date(t);
	const p = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(
		d.getHours()
	)}:${p(d.getMinutes())}`;
};
</script>

<style scoped lang="less">
.fp-mask {
	position: fixed;
	inset: 0;
	z-index: 1300;
	background: rgba(0, 0, 0, 0.25);
	display: flex;
	align-items: center;
	justify-content: center;
}
.fp-dialog {
	width: 400px;
	background: #f0f0f0;
	border: 1px solid rgba(0, 0, 0, 0.2);
	border-radius: 8px;
	box-shadow: 0 18px 60px rgba(0, 0, 0, 0.4);
	overflow: hidden;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.fp-title {
		padding: 10px 16px;
		font-size: 14px;
		font-weight: 600;
		color: #222;
		background: #fff;
		border-bottom: 1px solid #e0e0e0;
	}
	.fp-body {
		display: flex;
		gap: 18px;
		padding: 18px 16px;
		.fp-ico {
			font-size: 48px;
			line-height: 1;
			flex-shrink: 0;
		}
		.fp-rows {
			flex: 1;
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 10px 14px;
			align-content: start;
			font-size: 13px;
			color: #333;
			min-width: 0;
			.fp-k {
				color: #777;
				white-space: nowrap;
			}
			span:last-child {
				word-break: break-all;
			}
		}
	}
	.fp-footer {
		padding: 10px 16px 14px;
		text-align: right;
		.fp-btn {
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
