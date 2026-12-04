<template>
	<Teleport to="body">
		<div
			v-if="visible"
			class="run-dialog"
			:style="{ zIndex: 99995 }"
			@click.self="close"
		>
			<div class="run-box" ref="boxRef">
				<div class="run-title">{{ $t('运行') }}</div>
				<div class="run-input">
					<label>{{ $t('打开(O):') }}</label>
					<input
						v-model="cmd"
						ref="input"
						@keyup.enter="run"
						@keyup.esc="close"
					/>
				</div>
				<div class="run-btns">
					<button @click="run">{{ $t('确定') }}</button>
					<button @click="close">{{ $t('取消') }}</button>
				</div>
			</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
	useSystemStore,
	useInstallAppStore,
	useAppStore,
} from '@/newTab/store';

const { t } = useI18n();
const systemStore = useSystemStore();
const installAppStore = useInstallAppStore();
const appStore = useAppStore();

const cmd = ref('');
const input = ref<HTMLInputElement>();

watch(
	() => systemStore.showRunDialog,
	val => {
		if (val) {
			cmd.value = '';
			nextTick(() => input.value?.focus());
		}
	}
);

const close = () => systemStore.hideKey('showRunDialog');

const openByName = (name: string) => {
	const app = installAppStore.appList.find(a => a.appName === name);
	if (app) open(app);
};

const open = (app: {
	appName: string;
	url?: string;
	logo: string;
	component?: any;
}) => {
	appStore.openApp({
		appName: app.appName,
		url: app.url,
		logo: app.logo,
		component: app.component,
	});
};

const run = () => {
	const key = cmd.value.trim().toLowerCase();
	if (key) {
		const app = installAppStore.appList.find(
			a => a.appName.toLowerCase() === key
		);
		if (app) {
			open(app);
		} else if (['explorer', '文件资源管理器'].includes(key)) {
			openByName('文件资源管理器');
		} else if (['calc', '计算器'].includes(key)) {
			openByName('计算器');
		} else if (['notepad', '记事本'].includes(key)) {
			openByName('记事本');
		} else if (['taskmgr', '任务管理器'].includes(key)) {
			openByName('任务管理器');
		} else if (key === 'mspaint') {
			openByName('照片');
		} else if (key === 'cmd' || key === 'powershell') {
			alert(t('终端壳为规划预留，即将支持。'));
		}
	}
	close();
};
</script>

<style scoped lang="less">
.run-dialog {
	position: fixed;
	inset: 0;
	background: rgba(0, 0, 0, 0.25);
	display: flex;
	align-items: center;
	justify-content: center;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.run-box {
		width: 420px;
		background: #fff;
		border-radius: 8px;
		box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
		padding: 18px 20px;
		.run-title {
			font-size: 16px;
			font-weight: 600;
			margin-bottom: 14px;
		}
		.run-input {
			display: flex;
			align-items: center;
			gap: 10px;
			margin-bottom: 16px;
			label {
				font-size: 13px;
				color: #444;
			}
			input {
				flex: 1;
				border: 1px solid #ccc;
				border-radius: 4px;
				padding: 7px 10px;
				font-size: 13px;
				outline: none;
				&:focus {
					border-color: #0078d7;
				}
			}
		}
		.run-btns {
			display: flex;
			justify-content: flex-end;
			gap: 8px;
			button {
				border: none;
				padding: 7px 24px;
				border-radius: 4px;
				font-size: 13px;
				cursor: pointer;
				background: #eee;
				color: #333;
				&:active {
					background: #dcdcdc;
				}
			}
		}
	}
}
</style>
