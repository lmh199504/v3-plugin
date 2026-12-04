<template>
	<div class="paint">
		<div class="pn-toolbar">
			<div class="color-row">
				<div
					v-for="c in colors"
					:key="c"
					class="swatch"
					:class="{ active: color === c }"
					:style="{ background: c }"
					@click="color = c"
				></div>
			</div>
			<div class="size-row">
				<button
					v-for="s in sizes"
					:key="s"
					class="size-btn"
					:class="{ active: size === s }"
					@click="size = s"
				>
					{{ s }}px
				</button>
			</div>
			<div class="tools">
				<button
					class="tool"
					:class="{ active: tool === 'pen' }"
					@click="tool = 'pen'"
				>
					{{ $t('✏ 笔') }}
				</button>
				<button
					class="tool"
					:class="{ active: tool === 'eraser' }"
					@click="tool = 'eraser'"
				>
					{{ $t('◇ 橡皮') }}
				</button>
				<button class="tool" @click="clearCanvas">{{ $t('🗑 清空') }}</button>
			</div>
		</div>
		<div class="pn-canvas-wrap">
			<canvas
				ref="canvas"
				class="pn-canvas"
				@mousedown="down"
				@mousemove="move"
				@mouseup="up"
				@mouseleave="up"
			></canvas>
		</div>
	</div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

const color = ref('#000000');
const size = ref(4);
const tool = ref<'pen' | 'eraser'>('pen');
const colors = [
	'#000000',
	'#ff0000',
	'#ff8c00',
	'#ffd400',
	'#00aa00',
	'#0078d7',
	'#7b2bd6',
	'#ffffff',
];
const sizes = [2, 4, 8, 14];

const canvas = ref<HTMLCanvasElement>();
let ctx: CanvasRenderingContext2D | null = null;
let drawing = false;

onMounted(() => {
	if (canvas.value) {
		const dpr = window.devicePixelRatio || 1;
		const w = canvas.value.clientWidth;
		const h = canvas.value.clientHeight;
		canvas.value.width = w * dpr;
		canvas.value.height = h * dpr;
		ctx = canvas.value.getContext('2d');
		if (ctx) {
			ctx.scale(dpr, dpr);
			ctx.fillStyle = '#fff';
			ctx.fillRect(0, 0, w, h);
			ctx.lineCap = 'round';
			ctx.lineJoin = 'round';
		}
	}
});

const pos = (e: MouseEvent) => {
	const rect = canvas.value!.getBoundingClientRect();
	return { x: e.clientX - rect.left, y: e.clientY - rect.top };
};

const down = (e: MouseEvent) => {
	drawing = true;
	if (!ctx) return;
	const p = pos(e);
	ctx.beginPath();
	ctx.moveTo(p.x, p.y);
};

const move = (e: MouseEvent) => {
	if (!drawing || !ctx) return;
	const p = pos(e);
	ctx.strokeStyle = tool.value === 'eraser' ? '#ffffff' : color.value;
	ctx.lineWidth = tool.value === 'eraser' ? size.value * 4 : size.value;
	ctx.lineTo(p.x, p.y);
	ctx.stroke();
};

const up = () => {
	drawing = false;
	if (ctx) ctx.closePath();
};

const clearCanvas = () => {
	if (!ctx || !canvas.value) return;
	const dpr = window.devicePixelRatio || 1;
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, canvas.value.width, canvas.value.height);
	ctx.restore();
	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, canvas.value.width / dpr, canvas.value.height / dpr);
};
</script>

<style scoped lang="less">
.paint {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #f4f4f4;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.pn-toolbar {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 8px 12px;
		background: #fff;
		border-bottom: 1px solid #e0e0e0;
		flex-wrap: wrap;
		.color-row {
			display: flex;
			gap: 6px;
			.swatch {
				width: 20px;
				height: 20px;
				border-radius: 4px;
				border: 2px solid transparent;
				cursor: pointer;
				&.active {
					border-color: #0078d7;
					transform: scale(1.15);
				}
			}
		}
		.size-row {
			display: flex;
			gap: 4px;
			.size-btn {
				border: 1px solid #ccc;
				background: #fff;
				border-radius: 4px;
				font-size: 11px;
				padding: 3px 8px;
				cursor: pointer;
				&.active {
					background: #e1f1fe;
					border-color: #0078d7;
				}
			}
		}
		.tools {
			display: flex;
			gap: 6px;
			.tool {
				border: 1px solid #ccc;
				background: #fff;
				border-radius: 4px;
				padding: 4px 10px;
				font-size: 12px;
				cursor: pointer;
				&.active {
					background: #e1f1fe;
					border-color: #0078d7;
				}
			}
		}
	}
	.pn-canvas-wrap {
		flex: 1;
		min-height: 0;
		.pn-canvas {
			width: 100%;
			height: 100%;
			display: block;
			background: #fff;
			cursor: crosshair;
		}
	}
}
</style>
