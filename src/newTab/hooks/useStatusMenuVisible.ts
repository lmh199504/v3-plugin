import {
	CSSProperties,
	ComputedRef,
	computed,
	onMounted,
	onUnmounted,
	ref,
} from 'vue';
import { useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';
import type { StatusMenuKey } from '@/newTab/model/system';
import gsap from 'gsap';

const useStatusMenuVisible = (key: StatusMenuKey) => {
	const dialogRef = ref<HTMLDivElement>();
	const systemStore = useSystemStore();
	const { statusBarHeight, zIndex } = storeToRefs(systemStore);
	const style: ComputedRef<CSSProperties> = computed(() => {
		return {
			bottom: statusBarHeight.value + 'px',
			zIndex: zIndex.value + 1,
		};
	});
	// 用 pointerdown（按下即判外部点击）而非 click：
	// pointerdown 先于触发器 target 阶段的 toggleKey，打开菜单的那次按下
	// 到达 document 时 showStart 仍为 false，天然短路，不会误关刚打开的菜单
	const handlePointerDown = (e: Event) => {
		// 任务栏按钮自带 toggle 逻辑，交给其自身处理，避免「关了又被 click 重开」
		if ((e.target as HTMLElement)?.closest?.('.status-bar, .statusbar')) {
			return;
		}
		if (systemStore[key] && !dialogRef.value?.contains(e.target as Node)) {
			systemStore.toggleKey(key);
		}
	};
	// 卸载防护：组件卸载后监听不得残留（残留监听的 dialogRef 已脱离文档，
	// contains 恒为 false，会导致菜单内点击也被判定为外部点击而关闭）
	const disposeController = new AbortController();
	onMounted(() => {
		gsap.fromTo(
			dialogRef.value as object,
			{ bottom: '-40px' },
			{ bottom: statusBarHeight.value + 'px', duration: 0.2 }
		);
		document.addEventListener('pointerdown', handlePointerDown, {
			signal: disposeController.signal,
		});
	});
	onUnmounted(() => {
		disposeController.abort();
		document.removeEventListener('pointerdown', handlePointerDown);
	});
	return {
		style,
		dialogRef,
	};
};

export default useStatusMenuVisible;
