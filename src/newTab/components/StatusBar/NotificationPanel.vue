<template>
	<div class="notif-panel" @click.stop>
		<div class="np-head">
			<span class="np-title">{{ $t('通知中心') }}</span>
			<button
				v-if="systemStore.notifications.length"
				class="np-clear"
				@click="systemStore.clearNotifications()"
			>
				{{ $t('全部清除') }}
			</button>
		</div>
		<div class="np-body">
			<div v-if="!systemStore.notifications.length" class="np-empty">
				{{ $t('无新通知') }}
			</div>
			<div v-for="n in systemStore.notifications" :key="n.id" class="np-item">
				<div class="np-item-title">{{ n.title }}</div>
				<div class="np-item-text">{{ n.body }}</div>
				<div class="np-item-time">{{ fmtTime(n.time) }}</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useSystemStore } from '@/newTab/store';

const systemStore = useSystemStore();
const fmtTime = (t: number) => {
	const d = new Date(t);
	const p = (n: number) => String(n).padStart(2, '0');
	return `${p(d.getHours())}:${p(d.getMinutes())}`;
};
</script>

<style scoped lang="less">
.notif-panel {
	position: fixed;
	right: 8px;
	bottom: 44px;
	z-index: 900;
	width: 320px;
	max-height: 420px;
	display: flex;
	flex-direction: column;
	background: #f7f7f7;
	border: 1px solid rgba(0, 0, 0, 0.15);
	border-radius: 8px;
	box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
	overflow: hidden;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.np-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 12px 16px;
		border-bottom: 1px solid #e5e5e5;
		.np-title {
			font-size: 14px;
			font-weight: 600;
			color: #222;
		}
		.np-clear {
			border: none;
			background: transparent;
			font-size: 12px;
			color: #0078d7;
			cursor: pointer;
			&:hover {
				text-decoration: underline;
			}
		}
	}
	.np-body {
		flex: 1;
		overflow-y: auto;
		padding: 8px;
		.np-empty {
			text-align: center;
			color: #999;
			font-size: 12px;
			padding: 30px 0;
		}
		.np-item {
			background: #fff;
			border: 1px solid #e5e5e5;
			border-radius: 6px;
			padding: 10px 12px;
			margin-bottom: 6px;
			.np-item-title {
				font-size: 13px;
				font-weight: 600;
				color: #222;
			}
			.np-item-text {
				font-size: 12px;
				color: #555;
				margin-top: 3px;
			}
			.np-item-time {
				font-size: 11px;
				color: #999;
				margin-top: 4px;
			}
		}
	}
}
</style>
