<template>
	<Teleport to="body">
		<transition name="fade">
			<div
				v-if="powerAction"
				class="power-overlay"
				:class="{ done: done }"
				:style="{ zIndex: 100000 }"
			>
				<div class="po-box">
					<!-- Win10 风格点阵转圈：一圈白点依次明暗，非连续圆环 -->
					<div class="po-dots">
						<span v-for="i in 10" :key="i" :style="{ '--i': i }"></span>
					</div>
					<div class="po-status">{{ statusText }}</div>
				</div>
			</div>
		</transition>
	</Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const systemStore = useSystemStore();
const { powerAction } = storeToRefs(systemStore);
const done = ref(false);

const statusText = computed(() => {
	switch (powerAction.value) {
		case 'shutdown':
			return t('正在关机…');
		case 'sleep':
			return t('正在睡眠…');
		case 'restart':
			return t('正在重新启动…');
		default:
			return '';
	}
});

watch(powerAction, val => {
	if (!val) return;
	done.value = false;
	setTimeout(() => (done.value = true), 900);
	if (val === 'restart') {
		// 重启：回到桌面
		setTimeout(() => {
			systemStore.powerAction = '';
			systemStore.unlock();
			window.location.reload();
		}, 1600);
	} else if (val === 'sleep') {
		// 睡眠：变暗后锁屏
		setTimeout(() => {
			systemStore.powerAction = '';
			systemStore.lock();
		}, 1600);
	} else {
		// 关机：保持黑屏
		setTimeout(() => {
			done.value = true;
		}, 1000);
	}
});
</script>

<style scoped lang="less">
.power-overlay {
	position: fixed;
	inset: 0;
	/* Win10 关机/重启的纯蓝全屏背景 */
	background: #0078d7;
	display: flex;
	align-items: center;
	justify-content: center;
	transition: background 0.6s ease;
	&.done {
		background: #000;
		.po-box {
			opacity: 0;
		}
	}
	.po-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		transition: opacity 0.5s ease;
	}
	/* Win10 点阵转圈：一圈白点依次明暗 */
	.po-dots {
		position: relative;
		width: 80px;
		height: 80px;
		span {
			position: absolute;
			left: 50%;
			top: 50%;
			width: 6px;
			height: 6px;
			margin: -3px 0 0 -3px;
			border-radius: 50%;
			background: #fff;
			transform: rotate(calc(var(--i) * 36deg)) translateY(-32px);
			animation: dot-pulse 1.2s linear infinite;
			animation-delay: calc(var(--i) * -0.12s);
		}
	}
	/* 状态文字在点阵下方（不挤在环内） */
	.po-status {
		margin-top: 24px;
		font-size: 15px;
		color: #fff;
	}
	@keyframes dot-pulse {
		0%,
		100% {
			opacity: 0.15;
		}
		50% {
			opacity: 1;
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
