<template>
	<div class="help-app">
		<div class="hp-header">
			<h2>{{ $t('获取帮助') }}</h2>
			<div class="hp-search">
				<input v-model="kw" :placeholder="$t('描述你的问题')" />
			</div>
		</div>

		<div class="hp-topics">
			<div
				v-for="t in topics"
				:key="t.name"
				class="hp-topic"
				:class="{ active: selected === t.name }"
				@click="selected = t.name"
			>
				<span class="hp-ico">{{ t.icon }}</span>
				<span>{{ $t(t.name) }}</span>
			</div>
		</div>

		<div class="hp-content">
			<div v-if="!selected && !keyword">
				{{ $t('点击上方主题，查看针对性建议。') }}
			</div>
			<div v-else-if="keyword" class="hp-result">
				<h3>{{ $t('针对“{kw}”的建议', { kw: keyword }) }}</h3>
				<div class="hp-step">{{ $t('1. 前往「设置」检查相关配置。') }}</div>
				<div class="hp-step">{{ $t('2. 尝试重启应用或设备。') }}</div>
				<div class="hp-step">{{ $t('3. 若无改善，请查看演示文档更新。') }}</div>
			</div>
			<div v-else class="hp-result">
				<h3>{{ $t(selected) }}</h3>
				<div v-for="(step, i) in currentSteps" :key="i" class="hp-step">
					{{ $t(step) }}
				</div>
				<button class="hp-btn" @click="runFix(selected)">
					{{ $t('尝试自动修复') }}
				</button>
				<div v-if="fixed" class="hp-ok">
					{{ $t('✅ 已为你修复：{name}', { name: $t(fixed) }) }}
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const topics = [
	{ name: '网络连接', icon: '📶' },
	{ name: '声音问题', icon: '🔊' },
	{ name: '显示问题', icon: '🖥️' },
	{ name: '系统更新', icon: '🔄' },
	{ name: '账户安全', icon: '🔐' },
	{ name: '性能优化', icon: '⚡' },
];

const stepsMap: Record<string, string[]> = {
	网络连接: ['检查 WLAN 是否已开启', '尝试关闭再重新连接', '重启路由器'],
	声音问题: ['检查音量是否静音', '确认输出设备已选择', '重启音频服务'],
	显示问题: ['调整显示器分辨率', '更新显卡驱动', '检查连接线'],
	系统更新: ['检查更新', '确保网络连接', '重启后重试'],
	账户安全: ['修改密码', '开启两步验证', '检查登录设备'],
	性能优化: ['关闭后台不必要应用', '清理临时文件', '检查磁盘空间'],
};

const fixes: Record<string, string> = {
	网络连接: '网络配置已重置',
	声音问题: '音频服务已重启',
	显示问题: '分辨率已应用',
	系统更新: '更新检查已完成',
	账户安全: '安全建议已应用',
	性能优化: '临时文件已清理',
};

const selected = ref('');
const kw = ref('');
const fixed = ref('');

const currentSteps = computed(() => stepsMap[selected.value] || []);
const keyword = computed(() => kw.value.trim());

const runFix = (name: string) => {
	fixed.value = fixes[name] || '已处理';
};
</script>

<style scoped lang="less">
.help-app {
	height: 100%;
	overflow-y: auto;
	padding: 20px 24px;
	box-sizing: border-box;
	background: #f4f6f8;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.hp-header {
		h2 {
			color: #222;
			margin-bottom: 12px;
		}
		.hp-search {
			input {
				width: 100%;
				border: 1px solid #ccc;
				border-radius: 4px;
				padding: 8px 12px;
				font-size: 13px;
				outline: none;
				&:focus {
					border-color: #0078d7;
				}
			}
		}
	}
	.hp-topics {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		margin: 20px 0;
		.hp-topic {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 8px;
			padding: 16px;
			background: #fff;
			border-radius: 8px;
			border: 1px solid #eee;
			cursor: pointer;
			font-size: 13px;
			color: #444;
			.hp-ico {
				font-size: 26px;
			}
			&.active {
				border-color: #0078d7;
				color: #0078d7;
				background: #eef7ff;
			}
		}
	}
	.hp-content {
		background: #fff;
		border-radius: 8px;
		padding: 18px;
		h3 {
			color: #333;
			margin-bottom: 12px;
		}
		.hp-step {
			padding: 8px 0;
			font-size: 13px;
			color: #555;
			border-bottom: 1px solid #f3f3f3;
		}
		.hp-btn {
			margin-top: 16px;
			border: none;
			background: #0078d7;
			color: #fff;
			border-radius: 4px;
			padding: 8px 18px;
			cursor: pointer;
			font-size: 13px;
		}
		.hp-ok {
			margin-top: 12px;
			color: #2eaa57;
			font-size: 13px;
		}
	}
}
</style>
