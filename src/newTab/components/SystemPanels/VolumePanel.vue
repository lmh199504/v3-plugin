<template>
	<Transition name="fade">
		<div
			v-if="systemStore.showVolume"
			ref="panel"
			class="system-panel volume-panel"
			:style="{
				right: 0,
				bottom: systemStore.statusBarHeight + 'px',
				zIndex: 300,
			}"
		>
			<div class="sp-row">
				<h4>{{ $t('系统音量') }}</h4>
			</div>
			<div class="vol-row">
				<button class="mute-btn" @click="toggleMute">
					{{ muteIcon }}
				</button>
				<input
					class="vol-slider"
					type="range"
					min="0"
					max="100"
					:value="systemStore.muted ? 0 : systemStore.volume"
					@input="onVolume"
				/>
				<span class="vol-text"
					>{{ systemStore.muted ? 0 : systemStore.volume }}%</span
				>
			</div>
			<div class="sp-divider"></div>
			<div class="device-label">{{ $t('选择输出设备') }}</div>
			<div class="device-row">
				<span class="dev-ico">🎧</span>
				<span>{{ $t('扬声器（Realtek Audio）') }}</span>
			</div>
			<div class="device-row">
				<span class="dev-ico">🎤</span>
				<span>{{ $t('麦克风阵列') }}</span>
			</div>
		</div>
	</Transition>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useSystemStore } from '@/newTab/store';

const systemStore = useSystemStore();
const panel = ref<HTMLDivElement>();

const muteIcon = computed(() =>
	systemStore.muted ? '🔇' : systemStore.volume === 0 ? '🔇' : '🔊'
);

const onVolume = (e: Event) => {
	const v = Number((e.target as HTMLInputElement).value);
	systemStore.setVolume(v);
};

const toggleMute = () => systemStore.toggleMute();

const outside = (e: Event) => {
	if (systemStore.showVolume && !panel.value?.contains(e.target as Node)) {
		systemStore.hideKey('showVolume');
	}
};
onMounted(() => document.addEventListener('click', outside));
onUnmounted(() => document.removeEventListener('click', outside));
</script>

<style scoped lang="less">
.system-panel {
	position: fixed;
	width: 340px;
	background: rgba(245, 247, 250, 0.98);
	color: #333;
	border-radius: 8px 8px 0 0;
	box-shadow: 0 -6px 30px rgba(0, 0, 0, 0.25);
	padding: 16px;
	box-sizing: border-box;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
}
.sp-row h4 {
	margin: 0 0 12px;
	font-size: 14px;
}
.vol-row {
	display: flex;
	align-items: center;
	gap: 12px;
	.mute-btn {
		border: none;
		background: transparent;
		font-size: 22px;
		cursor: pointer;
		padding: 0;
	}
	.vol-slider {
		flex: 1;
		accent-color: #0078d7;
	}
	.vol-text {
		width: 46px;
		text-align: right;
		font-size: 13px;
		color: #555;
	}
}
.sp-divider {
	height: 1px;
	background: #e2e2e2;
	margin: 14px 0;
}
.device-label {
	font-size: 12px;
	color: #888;
	margin-bottom: 8px;
}
.device-row {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 8px 6px;
	border-radius: 5px;
	font-size: 13px;
	cursor: default;
	&:hover {
		background: #e8eef4;
	}
	.dev-ico {
		font-size: 16px;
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
