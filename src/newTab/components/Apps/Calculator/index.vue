<template>
	<div class="calc">
		<div class="calc-head">
			<div class="mode-switch">
				<span :class="{ active: mode === 'basic' }" @click="mode = 'basic'">{{
					$t('标准')
				}}</span>
				<span :class="{ active: mode === 'sci' }" @click="mode = 'sci'">{{
					$t('科学')
				}}</span>
			</div>
			<div class="display">
				<div class="expression">{{ expressionStr }}</div>
				<div class="current">{{ display }}</div>
			</div>
		</div>

		<div class="calc-body" :class="{ sci: mode === 'sci' }">
			<template v-if="mode === 'sci'">
				<div class="row">
					<button
						v-for="f in sciFuncs"
						:key="f.label"
						class="key op"
						@click="applyUnary(f.fn)"
					>
						{{ f.label }}
					</button>
				</div>
				<div class="row">
					<button class="key op" @click="pushNum(Math.PI)">π</button>
					<button class="key op" @click="applyUnary('x2')">x²</button>
					<button class="key num" @click="pressNum('7')">7</button>
					<button class="key num" @click="pressNum('8')">8</button>
					<button class="key num" @click="pressNum('9')">9</button>
					<button class="key op" @click="pushOp('/')">÷</button>
				</div>
				<div class="row">
					<button class="key op" @click="pushNum(Math.E)">e</button>
					<button class="key op" @click="applyUnary('sqrt')">√</button>
					<button class="key num" @click="pressNum('4')">4</button>
					<button class="key num" @click="pressNum('5')">5</button>
					<button class="key num" @click="pressNum('6')">6</button>
					<button class="key op" @click="pushOp('*')">×</button>
				</div>
				<div class="row">
					<button class="key op" @click="clear">AC</button>
					<button class="key op" @click="applyUnary('percent')">%</button>
					<button class="key num" @click="pressNum('1')">1</button>
					<button class="key num" @click="pressNum('2')">2</button>
					<button class="key num" @click="pressNum('3')">3</button>
					<button class="key op" @click="pushOp('+')">＋</button>
				</div>
				<div class="row">
					<button class="key op" @click="toggleSign">+/−</button>
					<button class="key num" @click="pressNum('0')">0</button>
					<button class="key num" @click="pressDot">.</button>
					<button class="key eq" @click="evaluate">=</button>
					<button class="key op" @click="backspace">⌫</button>
					<button class="key op" @click="pushOp('-')">−</button>
				</div>
			</template>

			<template v-else>
				<div class="row">
					<button class="key op" @click="clear">AC</button>
					<button class="key op" @click="toggleSign">+/−</button>
					<button class="key op" @click="applyUnary('percent')">%</button>
					<button class="key op" @click="pushOp('/')">÷</button>
				</div>
				<div class="row">
					<button class="key num" @click="pressNum('7')">7</button>
					<button class="key num" @click="pressNum('8')">8</button>
					<button class="key num" @click="pressNum('9')">9</button>
					<button class="key op" @click="pushOp('*')">×</button>
				</div>
				<div class="row">
					<button class="key num" @click="pressNum('4')">4</button>
					<button class="key num" @click="pressNum('5')">5</button>
					<button class="key num" @click="pressNum('6')">6</button>
					<button class="key op" @click="pushOp('-')">−</button>
				</div>
				<div class="row">
					<button class="key num" @click="pressNum('1')">1</button>
					<button class="key num" @click="pressNum('2')">2</button>
					<button class="key num" @click="pressNum('3')">3</button>
					<button class="key op" @click="pushOp('+')">＋</button>
				</div>
				<div class="row">
					<button class="key num zero" @click="pressNum('0')">0</button>
					<button class="key num" @click="pressDot">.</button>
					<button class="key eq" @click="evaluate">=</button>
				</div>
			</template>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const mode = ref<'basic' | 'sci'>('basic');

type Token = { type: 'num'; value: number } | { type: 'op'; op: string };

const tokens = ref<Token[]>([]);
const current = ref('');
const history = ref('');
const overwrite = ref(false);

const display = computed(() => (current.value === '' ? '0' : current.value));

const expressionStr = computed(() =>
	tokens.value
		.map(t => (t.type === 'num' ? fmt(t.value) : symbolOf(t.op)))
		.join(' ')
);

const fmt = (n: number) => {
	if (!isFinite(n)) return t('错误');
	if (Number.isInteger(n)) return String(n);
	return String(Math.round(n * 1e10) / 1e10);
};

const symbolOf = (op: string) =>
	({ '+': '＋', '-': '−', '*': '×', '/': '÷' })[op] || op;

const pushNum = (val: number) => {
	const n = fmt(val);
	if (current.value === '' || overwrite.value) {
		current.value = n;
		overwrite.value = false;
	} else {
		current.value = n;
	}
};

const pressNum = (d: string) => {
	if (overwrite.value) {
		current.value = d;
		overwrite.value = false;
	} else {
		current.value += d;
	}
};

const pressDot = () => {
	if (current.value.includes('.')) return;
	if (overwrite.value) {
		current.value = '0.';
		overwrite.value = false;
	} else {
		current.value += current.value === '' ? '0.' : '.';
	}
};

const getValue = () => {
	if (current.value === '') return 0;
	const v = parseFloat(current.value);
	return isNaN(v) ? 0 : v;
};

const pushOp = (op: string) => {
	if (current.value !== '' && !overwrite.value) {
		tokens.value.push({ type: 'num', value: getValue() });
	}
	tokens.value.push({ type: 'op', op });
	current.value = '';
	overwrite.value = false;
};

const clear = () => {
	tokens.value = [];
	current.value = '';
	history.value = '';
	overwrite.value = false;
};

const backspace = () => {
	current.value = current.value.slice(0, -1);
};

const toggleSign = () => {
	current.value = String(-getValue());
};

const applyUnary = (fn: string) => {
	const v = getValue();
	let r = v;
	switch (fn) {
		case 'percent':
			r = v / 100;
			break;
		case 'sqrt':
			r = Math.sqrt(v);
			break;
		case 'x2':
			r = v * v;
			break;
		case 'sin':
			r = Math.sin(v);
			break;
		case 'cos':
			r = Math.cos(v);
			break;
		case 'tan':
			r = Math.tan(v);
			break;
		case 'log':
			r = Math.log10(v);
			break;
		case 'ln':
			r = Math.log(v);
			break;
		case 'abs':
			r = Math.abs(v);
			break;
		default:
			return;
	}
	current.value = fmt(r);
	overwrite.value = true;
};

// --- 安全求值：shunting-yard + 后缀栈计算（不使用 eval / Function） ---
const prec = (op: string) => (op === '+' || op === '-' ? 1 : 2);

const evaluate = () => {
	const exp: Token[] = [...tokens.value];
	if (current.value !== '' && !overwrite.value) {
		exp.push({ type: 'num', value: getValue() });
	}
	history.value =
		exp.map(t => (t.type === 'num' ? fmt(t.value) : symbolOf(t.op))).join(' ') +
		' =';
	const result = evalTokens(exp);
	tokens.value = [];
	current.value = fmt(result);
	overwrite.value = true;
};

function evalTokens(exp: Token[]): number {
	const out: number[] = [];
	const ops: string[] = [];
	for (const t of exp) {
		if (t.type === 'num') {
			out.push(t.value);
		} else {
			while (ops.length && prec(ops[ops.length - 1]) >= prec(t.op)) {
				applyOp(out, ops.pop()!);
			}
			ops.push(t.op);
		}
	}
	while (ops.length) applyOp(out, ops.pop()!);
	return out.length ? out[out.length - 1] : 0;
}

function applyOp(out: number[], op: string) {
	const b = out.pop() ?? 0;
	const a = out.pop() ?? 0;
	switch (op) {
		case '+':
			out.push(a + b);
			break;
		case '-':
			out.push(a - b);
			break;
		case '*':
			out.push(a * b);
			break;
		case '/':
			out.push(b === 0 ? NaN : a / b);
			break;
	}
}

const sciFuncs = [
	{ label: 'sin', fn: 'sin' },
	{ label: 'cos', fn: 'cos' },
	{ label: 'tan', fn: 'tan' },
	{ label: 'log', fn: 'log' },
	{ label: 'ln', fn: 'ln' },
	{ label: '|x|', fn: 'abs' },
];
</script>

<style scoped lang="less">
.calc {
	display: flex;
	flex-direction: column;
	height: 100%;
	box-sizing: border-box;
	background: #f2f2f2;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.calc-head {
		background: #fff;
		padding: 10px 14px;
		border-bottom: 1px solid #e0e0e0;
		.mode-switch {
			display: inline-flex;
			border: 1px solid #ccc;
			border-radius: 14px;
			overflow: hidden;
			font-size: 12px;
			margin-bottom: 8px;
			span {
				padding: 4px 14px;
				cursor: pointer;
				color: #666;
				&.active {
					background: #0078d7;
					color: #fff;
				}
			}
		}
		.display {
			text-align: right;
			.expression {
				font-size: 13px;
				color: #999;
				min-height: 18px;
				overflow: hidden;
				white-space: nowrap;
			}
			.current {
				font-size: 42px;
				font-weight: 300;
				min-height: 52px;
				line-height: 52px;
				overflow: hidden;
				white-space: nowrap;
			}
		}
	}
	.calc-body {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px;
		box-sizing: border-box;
		overflow: hidden;
		.row {
			display: flex;
			gap: 8px;
			flex: 1;
			.key {
				flex: 1;
				border: none;
				border-radius: 6px;
				font-size: 16px;
				cursor: pointer;
				&.num {
					background: #fff;
					&:hover {
						background: #e8e8e8;
					}
				}
				&.op {
					background: #f7f7f7;
					&:hover {
						background: #e2e2e2;
					}
				}
				&.eq {
					background: #0078d7;
					color: #fff;
					&:hover {
						background: #106ebe;
					}
				}
				&:active {
					transform: scale(0.98);
				}
			}
			.zero {
				flex: 2;
			}
		}
	}
}
</style>
