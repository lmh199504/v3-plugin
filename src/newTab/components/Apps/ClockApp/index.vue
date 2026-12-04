<template>
	<div class="clock-app">
		<div class="ck-tabs">
			<span
				v-for="t in tabs"
				:key="t.key"
				:class="{ active: tab === t.key }"
				@click="tab = t.key"
				>{{ $t(t.label) }}</span
			>
		</div>

		<!-- 世界时钟 -->
		<div v-if="tab === 'world'" class="ck-body">
			<div v-for="wc in worldClocks" :key="wc.city" class="wc-row">
				<div>
					<div class="wc-city">{{ $t(wc.city) }}</div>
					<div class="wc-gmt">{{ wc.gmt }}</div>
				</div>
				<div class="wc-time">{{ formatIn(wc.offset) }}</div>
			</div>
		</div>

		<!-- 计时器 -->
		<div v-else-if="tab === 'timer'" class="ck-body center">
			<div class="big-time">{{ timerDisplay }}</div>
			<div class="timer-btns">
				<button class="btn" @click="startTimer" :disabled="timerRunning">
					{{ $t('开始') }}
				</button>
				<button class="btn" @click="resetTimer">{{ $t('重置') }}</button>
			</div>
		</div>

		<!-- 闹钟 -->
		<div v-else class="ck-body">
			<div v-for="(al, i) in alarms" :key="i" class="alarm-row">
				<div>
					<div class="al-time">{{ al.time }}</div>
					<div class="al-label">{{ $t(al.label) }}</div>
				</div>
				<label class="switch">
					<input type="checkbox" v-model="al.enabled" />
					<span class="slider"></span>
				</label>
			</div>
			<div class="btn add-alarm" @click="addAlarm">{{ $t('＋ 添加闹钟') }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';

const tabs = [
	{ key: 'world', label: '世界时钟' },
	{ key: 'timer', label: '计时器' },
	{ key: 'alarm', label: '闹钟' },
];
const tab = ref('world');

const now = ref(Date.now());
const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
const fmtTime = (d: Date) =>
	`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

const worldClocks = [
	{ city: '北京', gmt: 'UTC+8', offset: 8 },
	{ city: '东京', gmt: 'UTC+9', offset: 9 },
	{ city: '伦敦', gmt: 'UTC+0', offset: 0 },
	{ city: '纽约', gmt: 'UTC-5', offset: -5 },
];
const formatIn = (offset: number) => {
	const d = new Date(now.value + offset * 3600 * 1000);
	return fmtTime(d);
};

// 计时器
const timerSeconds = ref(0);
const timerRunning = ref(false);
let timerInterval = 0;
const timerDisplay = computed(() => {
	const s = timerSeconds.value;
	return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
});
const startTimer = () => {
	if (timerRunning.value) return;
	timerRunning.value = true;
	timerInterval = window.setInterval(() => {
		timerSeconds.value += 1;
	}, 1000);
};
const resetTimer = () => {
	timerRunning.value = false;
	clearInterval(timerInterval);
	timerSeconds.value = 0;
};

// 闹钟
const alarms = ref([
	{ time: '07:30', label: '起床', enabled: true },
	{ time: '13:00', label: '午休', enabled: false },
]);
const addAlarm = () => {
	alarms.value.push({ time: '08:00', label: '新闹钟', enabled: false });
};

let tick = 0;
onMounted(() => {
	tick = window.setInterval(() => (now.value = Date.now()), 1000);
});
onUnmounted(() => {
	clearInterval(tick);
	clearInterval(timerInterval);
});
</script>

<style scoped lang="less">
.clock-app {
	height: 100%;
	display: flex;
	flex-direction: column;
	background: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.ck-tabs {
		display: flex;
		border-bottom: 1px solid #e0e0e0;
		padding: 8px 12px 0;
		gap: 4px;
		span {
			padding: 8px 16px;
			cursor: pointer;
			color: #555;
			font-size: 13px;
			border-bottom: 2px solid transparent;
			&.active {
				color: #0078d7;
				border-bottom-color: #0078d7;
				font-weight: 600;
			}
		}
	}
	.ck-body {
		flex: 1;
		overflow-y: auto;
		padding: 16px;
		&.center {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 20px;
		}
		.big-time {
			font-size: 72px;
			font-weight: 200;
			color: #222;
		}
		.timer-btns {
			display: flex;
			gap: 10px;
		}
		.btn {
			border: none;
			padding: 8px 20px;
			border-radius: 4px;
			background: #0078d7;
			color: #fff;
			cursor: pointer;
			font-size: 14px;
			&:disabled {
				opacity: 0.5;
			}
		}
		.add-alarm {
			margin-top: 12px;
			background: #f0f0f0;
			color: #333;
		}
		.wc-row {
			display: flex;
			justify-content: space-between;
			align-items: center;
			padding: 14px 16px;
			border-bottom: 1px solid #f0f0f0;
			.wc-city {
				font-size: 15px;
				font-weight: 600;
			}
			.wc-gmt {
				font-size: 12px;
				color: #999;
			}
			.wc-time {
				font-size: 24px;
				font-weight: 300;
			}
		}
		.alarm-row {
			display: flex;
			justify-content: space-between;
			align-items: center;
			padding: 14px 16px;
			border-bottom: 1px solid #f0f0f0;
			.al-time {
				font-size: 26px;
				font-weight: 300;
			}
			.al-label {
				font-size: 12px;
				color: #999;
			}
		}
		.switch {
			position: relative;
			display: inline-block;
			width: 42px;
			height: 22px;
			input {
				opacity: 0;
				width: 0;
				height: 0;
			}
			.slider {
				position: absolute;
				inset: 0;
				background: #aaa;
				border-radius: 22px;
				cursor: pointer;
				transition: 0.2s;
				&::before {
					content: '';
					position: absolute;
					width: 18px;
					height: 18px;
					left: 2px;
					top: 2px;
					background: #fff;
					border-radius: 50%;
					transition: 0.2s;
				}
			}
			input:checked + .slider {
				background: #0078d7;
			}
			input:checked + .slider::before {
				transform: translateX(20px);
			}
		}
	}
}
</style>
