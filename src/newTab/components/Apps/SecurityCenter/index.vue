<template>
	<div class="seccenter">
		<div class="sc-header">
			<h2>{{ $t('Windows 安全中心') }}</h2>
			<p>{{ $t('查看设备的安全与运行状况（演示界面，不执行真实扫描）') }}</p>
		</div>

		<div class="sc-status">
			<div class="sc-green">
				<span class="dot"></span>
				<span>{{ $t('设备运行正常。未发现异常。') }}</span>
			</div>
		</div>

		<div class="sc-grid">
			<div
				v-for="tile in tiles"
				:key="tile.name"
				class="sc-tile"
				@click="tile.selected = !tile.selected"
			>
				<div class="tile-icon">{{ tile.icon }}</div>
				<div class="tile-name">{{ $t(tile.name) }}</div>
				<div class="tile-status" :class="{ ok: tile.ok }">
					{{ tile.selected ? $t('已开启') : $t('已关闭') }}
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';

const tiles = reactive([
	{ name: '病毒和威胁防护', icon: '🛡️', ok: true, selected: true },
	{ name: '账户保护', icon: '🔐', ok: true, selected: true },
	{ name: '防火墙和网络保护', icon: '🔥', ok: true, selected: true },
	{ name: '应用和浏览器控制', icon: '🌐', ok: true, selected: true },
	{ name: '设备安全性', icon: '💻', ok: true, selected: true },
	{ name: '设备性能和运行状况', icon: '📊', ok: true, selected: true },
]);
</script>

<style scoped lang="less">
.seccenter {
	height: 100%;
	overflow-y: auto;
	padding: 24px;
	box-sizing: border-box;
	background: #f1f3f5;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.sc-header {
		margin-bottom: 16px;
		h2 {
			color: #222;
			margin-bottom: 4px;
		}
		p {
			color: #888;
			font-size: 13px;
		}
	}
	.sc-status {
		background: #e6f7ee;
		border: 1px solid #b8e4cc;
		border-radius: 6px;
		padding: 12px 16px;
		margin-bottom: 20px;
		.sc-green {
			display: flex;
			align-items: center;
			gap: 10px;
			color: #1b7a3d;
			font-size: 14px;
			.dot {
				width: 12px;
				height: 12px;
				border-radius: 50%;
				background: #2eaa57;
			}
		}
	}
	.sc-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
		gap: 14px;
		.sc-tile {
			background: #fff;
			border-radius: 8px;
			padding: 18px;
			cursor: pointer;
			border: 1px solid #eee;
			transition: border-color 0.15s;
			&:hover {
				border-color: #0078d7;
			}
			.tile-icon {
				font-size: 30px;
				margin-bottom: 10px;
			}
			.tile-name {
				font-size: 14px;
				font-weight: 600;
				color: #333;
			}
			.tile-status {
				margin-top: 8px;
				font-size: 12px;
				color: #c42b1c;
				&.ok {
					color: #2eaa57;
				}
			}
		}
	}
}
</style>
