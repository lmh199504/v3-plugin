<template>
	<div class="power_menu" ref="dialogRef">
		<div class="menu-item" @click="handleRestart">
			<div class="menu-icon"></div>
			<div class="menu-name">{{ $t('重启') }}</div>
		</div>
		<div class="menu-item" @click="handleShut">
			<div class="menu-icon"></div>
			<div class="menu-name">{{ $t('关机') }}</div>
		</div>
		<div class="menu-item" @click="handleSleep">
			<div class="menu-icon"></div>
			<div class="menu-name">{{ $t('睡眠') }}</div>
		</div>
	</div>
</template>
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import gsap from 'gsap';
import { useSystemStore } from '@/newTab/store';
const systemStore = useSystemStore();

const emit = defineEmits<{
	(event: 'hide'): void;
}>();
const dialogRef = ref<HTMLDivElement>();
onMounted(() => {
	if (dialogRef.value) {
		// 无位移淡入：仅透明度 + 轻微缩放（origin 左下角），不做 bottom 位移
		gsap.fromTo(
			dialogRef.value,
			{ opacity: 0, scale: 0.96 },
			{ opacity: 1, scale: 1, duration: 0.18, ease: 'power2.out' }
		);
	}
});
const handleClick = (e: Event) => {
	if (!dialogRef.value?.contains(e.target as Node)) {
		emit('hide');
	}
};
onMounted(() => {
	setTimeout(() => {
		document.addEventListener('click', handleClick);
	});
});
onUnmounted(() => {
	document.removeEventListener('click', handleClick);
});
/**
 * 重启
 */
const handleRestart = () => {
	systemStore.triggerPower('restart');
};
/**
 * 关机
 */
const handleShut = () => {
	systemStore.triggerPower('shutdown');
};
/**
 * 睡眠
 */
const handleSleep = () => {
	systemStore.triggerPower('sleep');
};
</script>
<style scoped lang="less">
.power_menu {
	position: absolute;
	/* 贴左侧栏（收起态宽 40px）右侧弹出：对齐 bottom-menu 里的电源按钮，不与其那排按钮重叠 */
	left: 40px;
	bottom: 40px;
	/* 高于左侧栏（hover 展开宽 250px、z-index 20）：弹出期间保持可见 */
	z-index: 30;
	transform-origin: bottom left;
	background: #242424;
	width: 260px;
	box-shadow: -6px 0 10px 10px #353535;
	.menu-item {
		padding: 10px 20px;
		box-sizing: border-box;
		cursor: pointer;
		&:hover {
			background-color: #393939;
		}
	}
}
</style>
