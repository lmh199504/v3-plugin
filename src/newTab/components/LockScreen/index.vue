<template>
	<Teleport to="body">
		<div
			v-if="locked"
			class="lock-screen"
			:style="{ top: 0, zIndex: 99999 }"
			@click="unlock"
		>
			<div class="ls-time">{{ hms }}</div>
			<div class="ls-date">{{ dateStr }}</div>
			<div class="ls-hint">{{ $t('点击任意位置解锁') }}</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const systemStore = useSystemStore();
const { locked } = storeToRefs(systemStore);

const hms = ref('--:--');
const dateStr = ref('');

const pad = (n: number) => (n > 9 ? '' + n : '0' + n);
const weekChars = ['日', '一', '二', '三', '四', '五', '六'];

const tick = () => {
	const d = new Date();
	hms.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
	dateStr.value = t('{y}年{m}月{d}日 星期{w}', {
		y: d.getFullYear(),
		m: d.getMonth() + 1,
		d: d.getDate(),
		w: t(`星期${weekChars[d.getDay()]}`),
	});
};

let timer = 0;
onMounted(() => {
	tick();
	timer = window.setInterval(tick, 30000);
});
onUnmounted(() => clearInterval(timer));

const unlock = () => {
	systemStore.unlock();
};
</script>

<style scoped lang="less">
.lock-screen {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	background-image: url(@/newTab/assets/desktop_bg.jpg);
	background-size: cover;
	background-position: center;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	color: #fff;
	cursor: default;
	text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
	user-select: none;
	cursor: pointer;

	.ls-time {
		font-size: 88px;
		font-weight: 200;
		line-height: 1;
	}
	.ls-date {
		font-size: 22px;
		margin-top: 12px;
		opacity: 0.9;
	}
	.ls-hint {
		position: absolute;
		bottom: 40px;
		font-size: 14px;
		opacity: 0.75;
		animation: pulse 2s ease-in-out infinite;
	}
	@keyframes pulse {
		0%,
		100% {
			opacity: 0.4;
		}
		50% {
			opacity: 0.9;
		}
	}
}
</style>
