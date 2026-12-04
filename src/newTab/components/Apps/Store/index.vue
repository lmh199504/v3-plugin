<template>
	<div class="store-app">
		<div class="st-nav">
			<span class="st-logo">{{ $t('商店') }}</span>
			<div class="st-search">
				<input
					v-model="kw"
					:placeholder="$t('搜索应用、游戏、电影')"
					@input="tab = 'all'"
				/>
			</div>
			<span class="st-account">👤</span>
		</div>

		<div class="st-cats">
			<span
				v-for="c in cats"
				:key="c"
				:class="{ active: tab === c }"
				@click="tab = c"
				>{{ $t(c) }}</span
			>
		</div>

		<div class="st-body">
			<div class="st-hint">
				{{ $t('共 {n} 个结果', { n: filtered.length }) }}
			</div>
			<div class="st-grid">
				<div
					v-for="app in filtered"
					:key="app.name"
					class="st-card"
					@click="detail = app"
				>
					<div class="st-ico">{{ app.emoji }}</div>
					<div class="st-name">{{ app.name }}</div>
					<div class="st-sub">{{ $t(app.sub) }}</div>
					<button class="st-get">{{ $t('获取') }}</button>
				</div>
			</div>
		</div>

		<div v-if="detail" class="st-detail" @click.self="detail = null">
			<div class="st-detail-box">
				<div class="st-d-ico">{{ detail.emoji }}</div>
				<div class="st-d-name">{{ detail.name }}</div>
				<div class="st-d-sub">{{ $t(detail.sub) }}</div>
				<div class="st-d-desc">{{ $t(detail.desc) }}</div>
				<button class="st-get" @click="detail = null">{{ $t('获取') }}</button>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const cats = ['全部', '精选', '应用', '游戏', '工具'];
const tab = ref('全部');
const kw = ref('');

interface StoreApp {
	name: string;
	sub: string;
	emoji: string;
	cat: string;
	desc: string;
}

const apps: StoreApp[] = [
	{
		name: '照片',
		sub: '查看与编辑',
		emoji: '🖼️',
		cat: '应用',
		desc: '轻松浏览、整理与编辑照片。',
	},
	{
		name: '计算器',
		sub: '数学工具',
		emoji: '🧮',
		cat: '工具',
		desc: '标准与科学计算器。',
	},
	{
		name: '画图',
		sub: '创意画板',
		emoji: '🎨',
		cat: '应用',
		desc: '自由绘图与涂鸦。',
	},
	{
		name: '2048',
		sub: '益智游戏',
		emoji: '🕹️',
		cat: '游戏',
		desc: '经典数字合并游戏。',
	},
	{
		name: '记事本',
		sub: '文本编辑',
		emoji: '📝',
		cat: '工具',
		desc: '轻量文本记录。',
	},
	{
		name: '时钟',
		sub: '时间管理',
		emoji: '⏰',
		cat: '工具',
		desc: '世界时钟、计时器与闹钟。',
	},
	{
		name: '天气',
		sub: '天气资讯',
		emoji: '🌤️',
		cat: '应用',
		desc: '查看实时与一周天气。',
	},
	{
		name: '邮件',
		sub: '通讯',
		emoji: '✉️',
		cat: '应用',
		desc: '邮件与日历管理。',
	},
	{
		name: '迷宫逃脱',
		sub: '冒险游戏',
		emoji: '🗺️',
		cat: '游戏',
		desc: '在迷宫中寻找出口。',
	},
	{
		name: '待办清单',
		sub: '效率工具',
		emoji: '✅',
		cat: '工具',
		desc: '管理你的任务列表。',
	},
	{
		name: '像素农场',
		sub: '休闲游戏',
		emoji: '🌾',
		cat: '游戏',
		desc: '种植、收获与经营。',
	},
	{
		name: '影视库',
		sub: '娱乐',
		emoji: '🎞️',
		cat: '精选',
		desc: '在线影视内容聚合。',
	},
];

const filtered = computed(() =>
	apps.filter(a => {
		const okCat = tab.value === '全部' || a.cat === tab.value;
		const okKw = !kw.value.trim() || a.name.includes(kw.value.trim());
		return okCat && okKw;
	})
);

const detail = ref<StoreApp | null>(null);
</script>

<style scoped lang="less">
.store-app {
	height: 100%;
	display: flex;
	flex-direction: column;
	background: #fbfbfd;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.st-nav {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 10px 16px;
		background: #fff;
		border-bottom: 1px solid #e6e6e6;
		.st-logo {
			font-size: 18px;
			font-weight: 700;
			color: #0078d7;
		}
		.st-search {
			flex: 1;
			input {
				width: 100%;
				border: 1px solid #ddd;
				border-radius: 18px;
				padding: 7px 16px;
				outline: none;
				font-size: 13px;
				&:focus {
					border-color: #0078d7;
				}
			}
		}
		.st-account {
			font-size: 16px;
			cursor: pointer;
		}
	}
	.st-cats {
		display: flex;
		gap: 6px;
		padding: 8px 16px;
		span {
			padding: 6px 16px;
			border-radius: 16px;
			cursor: pointer;
			font-size: 13px;
			background: #f0f0f2;
			color: #444;
			&.active {
				background: #0078d7;
				color: #fff;
			}
		}
	}
	.st-body {
		flex: 1;
		overflow-y: auto;
		padding: 8px 16px 20px;
		.st-hint {
			font-size: 12px;
			color: #999;
			margin-bottom: 12px;
		}
		.st-grid {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
			gap: 14px;
			.st-card {
				background: #fff;
				border-radius: 8px;
				padding: 16px;
				cursor: pointer;
				border: 1px solid #f0f0f0;
				transition: box-shadow 0.15s;
				&:hover {
					box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
				}
				.st-ico {
					font-size: 40px;
					margin-bottom: 10px;
				}
				.st-name {
					font-size: 14px;
					font-weight: 600;
				}
				.st-sub {
					font-size: 12px;
					color: #888;
					margin: 3px 0 12px;
				}
				.st-get {
					border: none;
					background: #f0f6ff;
					color: #005fb8;
					border-radius: 14px;
					padding: 5px 20px;
					cursor: pointer;
					font-size: 12px;
					&:hover {
						background: #dbe9ff;
					}
				}
			}
		}
	}
	.st-detail {
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 5;
		.st-detail-box {
			width: 360px;
			background: #fff;
			border-radius: 10px;
			padding: 24px;
			text-align: center;
			.st-d-ico {
				font-size: 56px;
			}
			.st-d-name {
				font-size: 18px;
				font-weight: 700;
				margin-top: 8px;
			}
			.st-d-sub {
				color: #888;
				font-size: 13px;
			}
			.st-d-desc {
				font-size: 13px;
				color: #555;
				margin: 12px 0 16px;
				line-height: 1.6;
			}
			.st-get {
				border: none;
				background: #0078d7;
				color: #fff;
				border-radius: 18px;
				padding: 8px 32px;
				cursor: pointer;
				font-size: 14px;
			}
		}
	}
}
</style>
