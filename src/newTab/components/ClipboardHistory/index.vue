<template>
	<Teleport to="body">
		<transition name="fade">
			<div
				v-if="visible"
				class="clipboard"
				:style="{ zIndex: 99998 }"
				@click.self="close"
			>
				<div class="clip-box">
					<div class="clip-head">
						<span>{{ $t('剪贴板历史') }}</span>
						<span class="clip-clear" @click="clearAll">{{
							$t('全部清除')
						}}</span>
					</div>
					<div class="clip-list">
						<div v-if="!items.length" class="clip-empty">
							{{ $t('暂无剪贴板记录') }}
						</div>
						<div
							v-for="(item, i) in items"
							:key="i"
							class="clip-item"
							@click="copy(item)"
							:title="item"
						>
							<span class="clip-text">{{ item }}</span>
							<span class="clip-op">{{ $t('复制') }}</span>
						</div>
					</div>
					<div class="clip-hint">{{ $t('点击项目复制，Ctrl+V 粘贴') }}</div>
				</div>
			</div>
		</transition>
	</Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';

const systemStore = useSystemStore();
const { showClipboard: visible } = storeToRefs(systemStore);

const items = ref<string[]>(
	JSON.parse(localStorage.getItem('clipboard') || '[]')
);

const persist = () => {
	localStorage.setItem('clipboard', JSON.stringify(items.value.slice(0, 10)));
};

// 捕捉 copy 事件，将选中文本写入历史
const onCopy = () => {
	const sel = window.getSelection()?.toString().trim();
	if (sel) {
		if (!items.value.includes(sel)) {
			items.value.unshift(sel);
			persist();
		}
	}
};

const copy = async (text: string) => {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		/* 忽略写入失败 */
	}
};

const clearAll = () => {
	items.value = [];
	persist();
};
const close = () => systemStore.hideKey('showClipboard');

onMounted(() => document.addEventListener('copy', onCopy));
onUnmounted(() => document.removeEventListener('copy', onCopy));

watch(visible, v => {
	if (v && navigator.clipboard && navigator.clipboard.readText) {
		navigator.clipboard
			.readText()
			.then(t => {
				if (t && !items.value.includes(t)) {
					items.value.unshift(t);
					persist();
				}
			})
			.catch(() => {});
	}
});
</script>

<style scoped lang="less">
.clipboard {
	position: fixed;
	inset: 0;
	background: rgba(0, 0, 0, 0.2);
	display: flex;
	align-items: flex-start;
	justify-content: center;
	padding-top: 80px;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.clip-box {
		width: 460px;
		background: #fff;
		border-radius: 8px;
		box-shadow: 0 12px 48px rgba(0, 0, 0, 0.3);
		overflow: hidden;
		.clip-head {
			display: flex;
			justify-content: space-between;
			padding: 12px 16px;
			background: #f5f5f5;
			font-weight: 600;
			font-size: 14px;
			.clip-clear {
				color: #0078d7;
				cursor: pointer;
				font-size: 12px;
				font-weight: 400;
			}
		}
		.clip-list {
			max-height: 300px;
			overflow-y: auto;
			.clip-empty {
				padding: 24px;
				text-align: center;
				color: #aaa;
				font-size: 13px;
			}
			.clip-item {
				display: flex;
				justify-content: space-between;
				align-items: center;
				gap: 10px;
				padding: 10px 16px;
				border-bottom: 1px solid #f0f0f0;
				cursor: pointer;
				.clip-text {
					flex: 1;
					white-space: nowrap;
					overflow: hidden;
					text-overflow: ellipsis;
					font-size: 13px;
				}
				.clip-op {
					color: #0078d7;
					font-size: 12px;
					opacity: 0;
					transition: opacity 0.15s;
				}
				&:hover {
					background: #f0f7fe;
					.clip-op {
						opacity: 1;
					}
				}
			}
		}
		.clip-hint {
			padding: 8px 16px;
			font-size: 11px;
			color: #999;
			background: #fafafa;
		}
	}
}
.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
	opacity: 0;
}
</style>
