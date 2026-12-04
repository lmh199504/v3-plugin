import { type Ref } from 'vue';

export type SnapDir = 'left' | 'right' | 'top' | null;

/**
 * 拖拽移动。不在内部修改 DOM，而是通过 onMove 在移动过程中持续上报坐标与贴靠方向，
 * 结束（mouseup）时通过 onUp 返回最终状态。是否响应式跟随由调用方基于回调驱动。
 *
 * 磁吸方向基于鼠标光标位置判断（Win10 风格）：
 * - 拖到屏幕顶部任意 x → top（最大化）
 * - 拖到屏幕左/右边缘 → left / right（半屏贴靠）
 *   （up 阶段若未触发 move 仍按最后一次光标坐标判定，保证松手即生效）
 */
export function useDrag(
	target: Ref<HTMLElement | undefined>,
	options: {
		onMove?: (x: number, y: number, dir: SnapDir) => void;
		onUp?: (x: number, y: number, dir: SnapDir) => void;
	}
) {
	let dragging = false;
	let startX = 0;
	let startY = 0;
	let originLeft = 0;
	let originTop = 0;
	let lastClientX = 0;
	let lastClientY = 0;

	const EDGE = 8;
	const MIN_TOP = 0;

	const detectSnap = (x: number, y: number): SnapDir => {
		const winW = window.innerWidth;
		if (y <= EDGE) return 'top';
		if (x <= EDGE) return 'left';
		if (x >= winW - EDGE) return 'right';
		return null;
	};

	const start = (e: MouseEvent) => {
		e.preventDefault();
		const el = target.value;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		originLeft = rect.left;
		originTop = rect.top;
		startX = e.clientX;
		startY = e.clientY;
		lastClientX = e.clientX;
		lastClientY = e.clientY;
		dragging = true;

		const handleMove = (ev: MouseEvent) => {
			if (!dragging) return;
			lastClientX = ev.clientX;
			lastClientY = ev.clientY;
			const diffX = ev.clientX - startX;
			const diffY = ev.clientY - startY;
			const nx = originLeft + diffX;
			const ny = Math.max(originTop + diffY, MIN_TOP);
			const dir = detectSnap(ev.clientX, ev.clientY);
			options.onMove?.(nx, ny, dir);
		};

		const handleUp = () => {
			dragging = false;
			document.removeEventListener('mousemove', handleMove);
			document.removeEventListener('mouseup', handleUp);
			const rect = target.value?.getBoundingClientRect();
			if (rect) {
				const dir = detectSnap(lastClientX, lastClientY);
				options.onUp?.(rect.left, rect.top, dir);
			}
		};

		document.addEventListener('mousemove', handleMove);
		document.addEventListener('mouseup', handleUp);
	};

	return { start };
}
