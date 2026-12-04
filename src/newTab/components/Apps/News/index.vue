<template>
	<div class="news-app">
		<div class="nw-tabs">
			<span
				v-for="cat in categories"
				:key="cat"
				:class="{ active: category === cat }"
				@click="category = cat"
				>{{ $t(cat) }}</span
			>
		</div>
		<div class="nw-feed">
			<div
				v-for="(item, i) in articles"
				:key="i"
				class="nw-card"
				:class="{ featured: i === 0 && category === '头条' }"
			>
				<div class="nw-thumb">
					<div class="nw-img">{{ item.emoji }}</div>
				</div>
				<div class="nw-body">
					<div class="nw-title">{{ item.title }}</div>
					<div class="nw-desc">{{ item.desc }}</div>
					<div class="nw-meta">{{ item.source }} · {{ item.time }}</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const categories = ['头条', '科技', '财经', '体育', '娱乐'];
const category = ref('头条');

interface Article {
	title: string;
	desc: string;
	source: string;
	time: string;
	emoji: string;
	cat: string;
}

const pool: Article[] = [
	{
		title: '新一代云计算平台正式发布',
		desc: '面向企业的高可用云服务能力全面提升。',
		source: '科技快讯',
		time: '10 分钟前',
		emoji: '☁️',
		cat: '科技',
	},
	{
		title: '全球市场今日高开',
		desc: '主要股指集体走强，科技股领涨。',
		source: '财经日报',
		time: '25 分钟前',
		emoji: '📈',
		cat: '财经',
	},
	{
		title: '国内联赛昨晚收官',
		desc: '决赛战至加时，冠军悬念保持到最后一刻。',
		source: '运动频道',
		time: '1 小时前',
		emoji: '🏆',
		cat: '体育',
	},
	{
		title: '新剧上线引发热议',
		desc: '年度大剧首播收视率走高。',
		source: '娱乐前沿',
		time: '2 小时前',
		emoji: '🎬',
		cat: '娱乐',
	},
	{
		title: 'AI 助手进入日常生活',
		desc: '越来越多用户用智能助手处理日常事务。',
		source: '科技快讯',
		time: '3 小时前',
		emoji: '🤖',
		cat: '科技',
	},
	{
		title: '金融科技开放日举办',
		desc: '一批创新产品在现场集中亮相。',
		source: '财经日报',
		time: '4 小时前',
		emoji: '💳',
		cat: '财经',
	},
	{
		title: '冬季训练营启动',
		desc: '各地选拔年轻选手进入集训。',
		source: '运动频道',
		time: '5 小时前',
		emoji: '⛸️',
		cat: '体育',
	},
	{
		title: '电影档期公布',
		desc: '多重类型影片相继定档。',
		source: '娱乐前沿',
		time: '6 小时前',
		emoji: '🍿',
		cat: '娱乐',
	},
	{
		title: '绿色能源技术再突破',
		desc: '新一代储能方案效率显著提升。',
		source: '科技快讯',
		time: '8 小时前',
		emoji: '🔋',
		cat: '科技',
	},
	{
		title: '政策利好提振市场信心',
		desc: '最新指引释放积极信号。',
		source: '财经日报',
		time: '9 小时前',
		emoji: '🏦',
		cat: '财经',
	},
	{
		title: '本次世巡赛收官战告捷',
		desc: '选手状态火热，刷新个人最好成绩。',
		source: '运动频道',
		time: '11 小时前',
		emoji: '🎽',
		cat: '体育',
	},
	{
		title: '音乐节阵容官宣',
		desc: '多位歌手确认出席。',
		source: '娱乐前沿',
		time: '12 小时前',
		emoji: '🎵',
		cat: '娱乐',
	},
];

const head0: Article = {
	title: '今日头条：产业变革加速推进',
	desc: '多领域协同创新，数字化升级进入新阶段。',
	source: '今日要闻',
	time: '刚刚',
	emoji: '📰',
	cat: '头条',
};
const head1: Article = {
	title: '科技新政出台，创新迎来新机遇',
	desc: '政策持续加码，为研发与产业化注入动力。',
	source: '科技快讯',
	time: '5 分钟前',
	emoji: '🚀',
	cat: '头条',
};
const head2: Article = {
	title: '今日起这些新规正式施行',
	desc: '涉及民生与行业的系列举措陆续生效。',
	source: '今日要闻',
	time: '15 分钟前',
	emoji: '📋',
	cat: '头条',
};

const articles = computed(() =>
	category.value === '头条'
		? [head0, head1, ...pool.slice(0, 3), head2, ...pool.slice(3, 7)]
		: pool.filter(a => a.cat === category.value).slice(0, 8)
);
</script>

<style scoped lang="less">
.news-app {
	height: 100%;
	display: flex;
	flex-direction: column;
	background: #f4f6f8;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.nw-tabs {
		display: flex;
		gap: 4px;
		padding: 8px 12px 0;
		background: #fff;
		border-bottom: 1px solid #e6e6e6;
		span {
			padding: 8px 16px;
			cursor: pointer;
			font-size: 13px;
			color: #555;
			border-bottom: 2px solid transparent;
			&.active {
				color: #0078d7;
				border-bottom-color: #0078d7;
				font-weight: 600;
			}
		}
	}
	.nw-feed {
		flex: 1;
		overflow-y: auto;
		padding: 12px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		.nw-card {
			display: flex;
			gap: 12px;
			background: #fff;
			border-radius: 8px;
			padding: 12px;
			box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
			.nw-thumb {
				flex: 0 0 auto;
				.nw-img {
					width: 72px;
					height: 72px;
					border-radius: 6px;
					background: linear-gradient(135deg, #dbeafe, #e0f2fe);
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 32px;
				}
			}
			.nw-body {
				flex: 1;
				.nw-title {
					font-size: 14px;
					font-weight: 600;
					color: #222;
					margin-bottom: 4px;
					line-height: 1.4;
				}
				.nw-desc {
					font-size: 12px;
					color: #666;
					line-height: 1.5;
				}
				.nw-meta {
					margin-top: 6px;
					font-size: 11px;
					color: #999;
				}
			}
			&.featured {
				.nw-img {
					width: 120px;
					height: 90px;
					font-size: 48px;
				}
				.nw-title {
					font-size: 17px;
				}
			}
		}
	}
}
</style>
