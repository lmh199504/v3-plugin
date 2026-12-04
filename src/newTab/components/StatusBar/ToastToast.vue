<template>
	<Teleport to="body">
		<Transition name="toast-slide">
			<div
				v-if="systemStore.toast"
				class="sys-toast"
				@click="systemStore.closeToast()"
			>
				<div class="st-accent"></div>
				<div class="st-body">
					<div class="st-title">{{ systemStore.toast.title }}</div>
					<div class="st-text">{{ systemStore.toast.body }}</div>
				</div>
				<span class="st-close">✕</span>
			</div>
		</Transition>
	</Teleport>
</template>

<script setup lang="ts">
import { useSystemStore } from '@/newTab/store';

const systemStore = useSystemStore();
</script>

<style scoped lang="less">
.sys-toast {
	position: fixed;
	right: 12px;
	bottom: 48px;
	z-index: 2000;
	width: 320px;
	display: flex;
	background: #1f1f1f;
	border: 1px solid rgba(255, 255, 255, 0.14);
	border-radius: 6px;
	box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
	overflow: hidden;
	cursor: pointer;
	user-select: none;
	.st-accent {
		width: 4px;
		background: #0078d7;
		flex-shrink: 0;
	}
	.st-body {
		flex: 1;
		padding: 12px 14px;
		min-width: 0;
		.st-title {
			font-size: 13px;
			font-weight: 600;
			color: #fff;
		}
		.st-text {
			font-size: 12px;
			color: #bbb;
			margin-top: 4px;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
	}
	.st-close {
		padding: 10px 12px;
		color: #888;
		font-size: 11px;
		&:hover {
			color: #fff;
		}
	}
}
.toast-slide-enter-active,
.toast-slide-leave-active {
	transition: all 0.25s ease;
}
.toast-slide-enter-from,
.toast-slide-leave-to {
	transform: translateY(16px);
	opacity: 0;
}
</style>
