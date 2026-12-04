<template>
	<Transition name="fade">
		<div
			v-if="systemStore.showNetwork"
			ref="panel"
			class="system-panel network-panel"
			:style="{
				right: 0,
				bottom: systemStore.statusBarHeight + 'px',
				zIndex: 300,
			}"
		>
			<div class="net-toggle">
				<button
					class="toggle"
					:class="{ on: systemStore.wifiOn }"
					@click="systemStore.toggleWifi()"
				>
					{{ systemStore.wifiOn ? $t('WLAN：已开启') : $t('WLAN：已关闭') }}
				</button>
			</div>

			<div v-if="systemStore.wifiOn" class="net-list">
				<div class="wifi-state">{{ $t('可用的网络') }}</div>
				<div
					v-for="net in networks"
					:key="net.name"
					class="net-row"
					:class="{ active: net.connected }"
				>
					<span class="sig">{{ wifiBars(net.signal) }}</span>
					<span class="net-name">{{ net.name }}</span>
					<span v-if="net.lock" class="lock">🔒</span>
					<span v-if="net.connected" class="connected">{{ $t('已连接') }}</span>
				</div>
			</div>
			<div v-else class="net-off">
				<span>{{ $t('Wi-Fi 已关闭') }}</span>
			</div>

			<div class="net-actions">
				<span class="act">{{ $t('网络和 Internet 设置 ›') }}</span>
				<span class="act">{{ $t('个人热点') }}</span>
			</div>
		</div>
	</Transition>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useSystemStore } from '@/newTab/store';

const systemStore = useSystemStore();
const panel = ref<HTMLDivElement>();

const networks = [
	{ name: 'CIMC-Guest', signal: 3, lock: false, connected: true },
	{ name: 'CIMC-5G', signal: 4, lock: true, connected: false },
	{ name: 'Home_WiFi', signal: 2, lock: true, connected: false },
	{ name: 'TP-LINK_8F2A', signal: 1, lock: true, connected: false },
];

const wifiBars = (s: number) => {
	const filled = '▂'.repeat(s) + '▁'.repeat(4 - s);
	return filled;
};

const outside = (e: Event) => {
	if (systemStore.showNetwork && !panel.value?.contains(e.target as Node)) {
		systemStore.hideKey('showNetwork');
	}
};
onMounted(() => document.addEventListener('click', outside));
onUnmounted(() => document.removeEventListener('click', outside));
</script>

<style scoped lang="less">
.system-panel {
	position: fixed;
	width: 360px;
	background: rgba(245, 247, 250, 0.98);
	color: #333;
	border-radius: 8px 8px 0 0;
	box-shadow: 0 -6px 30px rgba(0, 0, 0, 0.25);
	padding: 16px;
	box-sizing: border-box;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
}
.net-toggle {
	margin-bottom: 10px;
	.toggle {
		border: none;
		border-radius: 6px;
		padding: 9px 16px;
		background: #e1e1e1;
		color: #444;
		font-size: 13px;
		cursor: pointer;
		&.on {
			background: #0078d7;
			color: #fff;
		}
	}
}
.net-list {
	.wifi-state {
		font-size: 12px;
		color: #888;
		margin: 4px 0 8px;
	}
	.net-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 5px;
		cursor: default;
		font-size: 13px;
		.sig {
			letter-spacing: 0;
			color: #0078d7;
		}
		.net-name {
			flex: 1;
		}
		.connected {
			color: #0078d7;
			font-size: 12px;
		}
		&:hover {
			background: #e8eef4;
		}
		&.active {
			background: #dceaf7;
		}
	}
}
.net-off {
	color: #888;
	padding: 18px 4px;
	font-size: 13px;
}
.net-actions {
	display: flex;
	justify-content: space-between;
	margin-top: 14px;
	padding-top: 12px;
	border-top: 1px solid #e2e2e2;
	.act {
		font-size: 12px;
		color: #0078d7;
		cursor: pointer;
		&:hover {
			text-decoration: underline;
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
