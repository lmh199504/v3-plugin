<template>
	<Teleport to="body">
		<transition name="fade">
			<div v-if="visible" class="task-view" :style="{ zIndex: zIndex + 1 }">
				<div class="tv-top">
					<span class="tv-title">{{ $t('任务视图') }}</span>
					<span class="tv-close" @click="close">×</span>
				</div>
				<div class="tv-body">
					<div
						v-for="dt in desktops"
						:key="dt.id"
						class="tv-desktop"
						:class="{ active: dt.id === currentId }"
						@click="switchTo(dt.id)"
					>
						<div class="thumb" :class="{ active: dt.id === currentId }">
							<div class="thumb-inner">
								<span class="thumb-title">{{ dt.name }}</span>
							</div>
							<span class="thumb-remove" @click.stop="removeDesktop(dt.id)"
								>×</span
							>
						</div>
					</div>
					<div class="tv-new" @click="addDesktop">
						<span class="plus">＋</span>
						<span>{{ $t('新建桌面') }}</span>
					</div>
				</div>
			</div>
		</transition>
	</Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { useSystemStore, useDesktopStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';

const systemStore = useSystemStore();
const desktopStore = useDesktopStore();
const { showTaskView: visible } = storeToRefs(systemStore);
const { zIndex } = storeToRefs(systemStore);
const { desktops, currentId } = storeToRefs(desktopStore);

const switchTo = (id: string) => {
	desktopStore.switchTo(id);
};
const removeDesktop = (id: string) => {
	desktopStore.removeDesktop(id);
};
const addDesktop = () => {
	desktopStore.addDesktop();
};
const close = () => {
	systemStore.hideKey('showTaskView');
};

const handleKey = (e: KeyboardEvent) => {
	if (e.key === 'Escape') {
		systemStore.hideKey('showTaskView');
	}
};

onMounted(() => {
	desktopStore.init();
	window.addEventListener('keydown', handleKey);
});
onUnmounted(() => window.removeEventListener('keydown', handleKey));
</script>

<style scoped lang="less">
.task-view {
	position: fixed;
	inset: 0;
	background: rgba(16, 24, 32, 0.72);
	backdrop-filter: blur(2px);
	color: #fff;
	display: flex;
	flex-direction: column;
	.tv-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20px 28px;
		.tv-title {
			font-size: 20px;
			font-weight: 600;
		}
		.tv-close {
			font-size: 28px;
			line-height: 1;
			cursor: pointer;
			width: 40px;
			height: 40px;
			display: flex;
			align-items: center;
			justify-content: center;
			border-radius: 6px;
			&:hover {
				background: rgba(255, 255, 255, 0.15);
			}
		}
	}
	.tv-body {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 30px;
		padding: 0 40px;
		overflow-x: auto;
		.tv-desktop {
			flex: 0 0 auto;
			&.active .thumb-title {
				color: #0078d7;
			}
			.thumb {
				position: relative;
				width: 260px;
				height: 180px;
				border: 2px solid rgba(255, 255, 255, 0.25);
				border-radius: 8px;
				background: rgba(255, 255, 255, 0.7);
				cursor: pointer;
				transition: border-color 0.15s;
				&:hover,
				&.active {
					border-color: #0078d7;
				}
				.thumb-inner {
					height: 100%;
					display: flex;
					align-items: center;
					justify-content: center;
				}
				.thumb-title {
					font-size: 14px;
					color: #333;
					background: rgba(255, 255, 255, 0.85);
					padding: 6px 14px;
					border-radius: 20px;
				}
				.thumb-remove {
					position: absolute;
					top: -14px;
					right: -14px;
					width: 26px;
					height: 26px;
					line-height: 26px;
					text-align: center;
					border-radius: 50%;
					background: #0078d7;
					color: #fff;
					cursor: pointer;
					font-size: 16px;
				}
			}
		}
		.tv-new {
			flex: 0 0 auto;
			width: 130px;
			height: 180px;
			border: 2px dashed rgba(255, 255, 255, 0.4);
			border-radius: 8px;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 8px;
			cursor: pointer;
			color: rgba(255, 255, 255, 0.8);
			.plus {
				font-size: 32px;
			}
			&:hover {
				border-color: #0078d7;
				color: #fff;
			}
		}
	}
}
.fade-enter-active,
.fade-leave-active {
	transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
	opacity: 0;
}
</style>
