<template>
	<div class="console" @click="focus">
		<div class="con-lines" ref="linesRef">
			<div v-for="(line, i) in lines" :key="i" class="con-line">{{ line }}</div>
		</div>
		<div class="con-input">
			<span class="con-prompt">C:\Windows\system32&gt;</span>
			<input
				ref="inputRef"
				v-model="cmd"
				@keyup.enter="exec"
				spellcheck="false"
				autocomplete="off"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const lines = ref<string[]>([
	'Microsoft Windows [版本 10.0.19045]',
	'(c) Microsoft Corporation。保留所有权利。',
	'',
	t('键入 help 获取命令列表。'),
	'',
]);
const cmd = ref('');
const inputRef = ref<HTMLInputElement>();
const linesRef = ref<HTMLDivElement>();

const COM = 'C:\\Windows\\system32>';
const push = (s: string) => lines.value.push(s);
const focus = () => inputRef.value?.focus();

const exec = () => {
	const input = cmd.value;
	if (!input) return;
	push(COM + input);
	const text = input.trim().toLowerCase();
	switch (text.split(' ')[0]) {
		case 'help':
			push(t('可用的命令：help, dir, ver, whoami, echo <text>, clr, about'));
			break;
		case 'dir':
			push(' 目录中的项目：');
			push('  .   1.2 KB  配置说明.txt');
			push('  ..  2.4 KB  README.md');
			push('      0 个目录，2 个文件');
			break;
		case 'ver':
			push('Microsoft Windows [版本 10.0.19045.3758]');
			break;
		case 'whoami':
			push('simulation\\user ' + t('(这是浏览器内的模拟会话)'));
			break;
		case 'echo':
			push(input.slice(5));
			break;
		case 'clr':
			lines.value = [COM || 'Microsoft Windows CMD'];
			break;
		case 'about':
			push(t('命令控制台（模拟壳）：仅演示界面，不执行真实系统命令。'));
			break;
		default:
			push(
				t("'{cmd}' 不是内部或外部命令，也不是可运行的程序或批处理文件。", {
					cmd: input.split(' ')[0],
				})
			);
	}
	cmd.value = '';
	nextTick(() => {
		if (linesRef.value) linesRef.value.scrollTop = linesRef.value.scrollHeight;
	});
};
</script>

<style scoped lang="less">
.console {
	height: 100%;
	background: #0c0c0c;
	color: #ccc;
	padding: 12px 16px;
	box-sizing: border-box;
	font-family: Consolas, 'Courier New', monospace;
	font-size: 13px;
	display: flex;
	flex-direction: column;
	cursor: text;
	.con-lines {
		flex: 1;
		overflow-y: auto;
		line-height: 1.5;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.con-input {
		display: flex;
		align-items: center;
		.con-prompt {
			color: #55ff55;
			margin-right: 6px;
			white-space: nowrap;
		}
		input {
			flex: 1;
			background: transparent;
			border: none;
			outline: none;
			color: #ccc;
			font-family: Consolas, 'Courier New', monospace;
			font-size: 13px;
		}
	}
}
</style>
