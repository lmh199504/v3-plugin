import { type Ref } from 'vue';

export type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface ResizeRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

const MIN_W = 300;
const MIN_H = 200;

/**
 * 窗口尺寸调整（8 方向）。不在内部改 DOM，通过 onMove 持续上报最新矩形（由调用方写入响应式状态），
 * 结束时通过 onUp 返回最终矩形，便于写回 store 持久化。
 */
export function useResize(
	target: Ref<HTMLElement | undefined>,
	options: {
		onMove?: (rect: ResizeRect) => void;
		onUp?: (rect: ResizeRect) => void;
	}
) {
	const start = (e: MouseEvent, dir: ResizeDir) => {
		e.preventDefault();
		e.stopPropagation();
		const el = target.value;
		if (!el) return;

		const r = el.getBoundingClientRect();
		const startX = e.clientX;
		const startY = e.clientY;
		const origin = {
			left: r.left,
			top: r.top,
			width: r.width,
			height: r.height,
		};

		const calc = (dx: number, dy: number): ResizeRect => {
			let left = origin.left;
			let top = origin.top;
			let width = origin.width;
			let height = origin.height;

			if (dir.includes('e')) width = origin.width + dx;
			else if (dir.includes('w')) {
				width = origin.width - dx;
				left = origin.left + dx;
			}
			if (dir.includes('s')) height = origin.height + dy;
			else if (dir.includes('n')) {
				height = origin.height - dy;
				top = origin.top + dy;
			}

			width = Math.max(MIN_W, width);
			height = Math.max(MIN_H, height);
			if (dir.includes('w')) left = origin.left + origin.width - width;
			if (dir.includes('n')) top = origin.top + origin.height - height;
			top = Math.max(top, 0);

			return { x: left, y: top, width, height };
		};

		const handleMove = (ev: MouseEvent) => {
			options.onMove?.(calc(ev.clientX - startX, ev.clientY - startY));
		};
		const handleUp = (ev: MouseEvent) => {
			document.removeEventListener('mousemove', handleMove);
			document.removeEventListener('mouseup', handleUp);
			options.onUp?.(calc(ev.clientX - startX, ev.clientY - startY));
		};

		document.addEventListener('mousemove', handleMove);
		document.addEventListener('mouseup', handleUp);
	};

	return { start };
}
