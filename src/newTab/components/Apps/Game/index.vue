<template>
	<div class="game2048">
		<div class="g-head">
			<div>
				<div class="g-title">2048</div>
				<div class="g-sub">{{ $t('用方向键合并方块') }}</div>
			</div>
			<div class="g-scores">
				<div class="score-box">
					<span>{{ $t('分数') }}</span>
					<b>{{ score }}</b>
				</div>
				<div class="score-box">
					<span>{{ $t('最高') }}</span>
					<b>{{ best }}</b>
				</div>
			</div>
		</div>
		<div class="g-board" ref="boardRef">
			<div
				v-for="(cell, i) in flatBoard"
				:key="i"
				class="g-cell"
				:class="tileClass(cell)"
			>
				{{ cell || '' }}
			</div>
		</div>
		<div v-if="over" class="g-over">
			<div>{{ $t('游戏结束') }}</div>
			<button @click="restart">{{ $t('重新开始') }}</button>
		</div>
		<div class="g-hint">{{ $t('← ↑ → ↓ 键 或 点击四周按钮') }}</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';

const size = 4;
const board = ref<number[][]>(empty());
const score = ref(0);
const best = ref(parseInt(localStorage.getItem('g2048-best') || '0'));
const over = ref(false);

function empty(): number[][] {
	return Array.from({ length: size }, () => new Array(size).fill(0));
}

const flatBoard = computed(() => board.value.flat());

const addTile = () => {
	const emptyCells: [number, number][] = [];
	board.value.forEach((row, r) =>
		row.forEach((v, c) => {
			if (v === 0) emptyCells.push([r, c]);
		})
	);
	if (!emptyCells.length) return;
	const [r, c] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
	board.value[r][c] = Math.random() < 0.9 ? 2 : 4;
};

const move = (dir: 'up' | 'down' | 'left' | 'right') => {
	if (over.value) return;
	const target: number[][] = empty();

	const line = (arr: number[]) => {
		const nums = arr.filter(v => v !== 0);
		const res: number[] = [];
		let i = 0;
		while (i < nums.length) {
			if (i + 1 < nums.length && nums[i] === nums[i + 1]) {
				res.push(nums[i] * 2);
				score.value += nums[i] * 2;
				i += 2;
			} else {
				res.push(nums[i]);
				i++;
			}
		}
		while (res.length < size) res.push(0);
		return res;
	};

	for (let i = 0; i < size; i++) {
		let seq = board.value[i].slice();
		if (dir === 'up' || dir === 'down') {
			seq = Array.from({ length: size }, (_, r) => board.value[r][i]);
		}
		if (dir === 'right' || dir === 'down') seq = seq.reverse();
		const merged = line(seq);
		const final = dir === 'right' || dir === 'down' ? merged.reverse() : merged;
		for (let j = 0; j < size; j++) {
			if (dir === 'left') target[i][j] = final[j];
			if (dir === 'right') target[i][j] = final[j];
			if (dir === 'up') target[j][i] = final[j];
			if (dir === 'down') target[j][i] = final[j];
		}
	}

	// moved 判断（简化：比较 target 与 board）
	const moved = JSON.stringify(target) !== JSON.stringify(board.value);
	if (moved) {
		board.value = target;
		if (score.value > best.value) {
			best.value = score.value;
			localStorage.setItem('g2048-best', String(best.value));
		}
		addTile();
		checkOver();
	}
};

const checkOver = () => {
	for (let r = 0; r < size; r++)
		for (let c = 0; c < size; c++) {
			const v = board.value[r][c];
			if (v === 0) {
				over.value = false;
				return;
			}
			if (c + 1 < size && board.value[r][c + 1] === v) {
				over.value = false;
				return;
			}
			if (r + 1 < size && board.value[r + 1][c] === v) {
				over.value = false;
				return;
			}
		}
	over.value = true;
};

const restart = () => {
	board.value = empty();
	score.value = 0;
	over.value = false;
	addTile();
	addTile();
};

const onKey = (e: KeyboardEvent) => {
	const map: Record<string, Parameters<typeof move>[0]> = {
		ArrowUp: 'up',
		ArrowDown: 'down',
		ArrowLeft: 'left',
		ArrowRight: 'right',
	};
	if (map[e.key]) {
		e.preventDefault();
		move(map[e.key]);
	}
};

const boardRef = ref<HTMLDivElement>();
onMounted(() => {
	restart();
	window.addEventListener('keydown', onKey);
});
onUnmounted(() => window.removeEventListener('keydown', onKey));

const tileClass = (v: number) => ({
	'v-0': v === 0,
	'v-2': v === 2,
	'v-4': v === 4,
	'v-8': v === 8,
	'v-16': v === 16,
	'v-32': v === 32,
	'v-64': v === 64,
	'v-128': v >= 128,
});
</script>

<style scoped lang="less">
.game2048 {
	position: relative;
	height: 100%;
	box-sizing: border-box;
	background: #faf8ef;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 14px;
	user-select: none;
	.g-head {
		width: 360px;
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		.g-title {
			font-size: 34px;
			color: #776e65;
			font-weight: 700;
		}
		.g-sub {
			font-size: 12px;
			color: #aaa;
		}
		.g-scores {
			display: flex;
			gap: 6px;
			.score-box {
				background: #bbada0;
				color: #fff;
				border-radius: 4px;
				padding: 5px 10px;
				display: flex;
				flex-direction: column;
				align-items: center;
				span {
					font-size: 10px;
				}
				b {
					font-size: 16px;
				}
			}
		}
	}
	.g-board {
		position: relative;
		width: 360px;
		height: 360px;
		background: #bbada0;
		border-radius: 8px;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		grid-template-rows: repeat(4, 1fr);
		gap: 8px;
		padding: 8px;
		box-sizing: border-box;
		.g-cell {
			display: flex;
			align-items: center;
			justify-content: center;
			font-size: 32px;
			font-weight: 700;
			border-radius: 4px;
			background: rgba(238, 228, 218, 0.35);
			color: #776e65;
		}
		.v-2 {
			background: #eee4da;
		}
		.v-4 {
			background: #ede0c8;
		}
		.v-8 {
			background: #f2b179;
			color: #fff;
		}
		.v-16 {
			background: #f59563;
			color: #fff;
		}
		.v-32 {
			background: #f67c5f;
			color: #fff;
		}
		.v-64 {
			background: #f65e3b;
			color: #fff;
		}
		.v-128 {
			background: #edcf72;
			color: #fff;
		}
	}
	.g-over {
		position: absolute;
		inset: 0;
		background: rgba(255, 255, 255, 0.7);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		font-size: 28px;
		color: #776e65;
		button {
			border: none;
			padding: 10px 22px;
			border-radius: 4px;
			background: #8f7a66;
			color: #fff;
			font-size: 15px;
			cursor: pointer;
		}
	}
	.g-hint {
		font-size: 12px;
		color: #bbb;
	}
}
</style>
