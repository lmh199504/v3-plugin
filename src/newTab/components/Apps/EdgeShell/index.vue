<template>
	<div class="edge">
		<!-- 标签栏 -->
		<div class="edge-tabs">
			<div class="tab active">
				<span>{{ activeTabTitle }}</span>
			</div>
			<div class="new-tab" @click="newTab">＋</div>
		</div>
		<!-- 工具栏 -->
		<div class="edge-toolbar">
			<div class="nav-btns">
				<button class="tb-btn" @click="back">←</button>
				<button class="tb-btn" disabled>→</button>
				<button class="tb-btn" @click="reload">↻</button>
			</div>
			<div class="addr">
				<span class="lock">🔒</span>
				<span class="addr-text">{{ currentName }}</span>
			</div>
			<div class="bookmarks">
				<span
					v-for="bm in bookmarks"
					:key="bm.name"
					class="bm-item"
					@click="goBm(bm)"
				>
					{{ bm.emoji }} {{ bm.name }}
				</span>
			</div>
		</div>
		<!-- 内容 -->
		<div class="edge-body">
			<iframe v-if="frameSrc" :src="frameSrc" class="edge-frame"></iframe>
			<div v-else class="news">
				<h2>{{ $t('欢迎使用 Edge 演示') }}</h2>
				<p>
					{{
						$t(
							'点击上方书签查看本地示例页。为安全起见，默认仅展示本地生成内容，不加载外部站点。'
						)
					}}
				</p>
				<div class="qm-grid">
					<div
						v-for="bm in bookmarks"
						:key="bm.name"
						class="qm"
						@click="goBm(bm)"
					>
						<span class="qm-logo">{{ bm.emoji }}</span>
						<span>{{ bm.name }}</span>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const localPage = (title: string, body: string) =>
	'data:text/html;charset=utf-8,' +
	encodeURIComponent(`<html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:'Segoe UI','Microsoft YaHei',sans-serif;margin:40px;color:#222;line-height:1.8}h1{color:#0078d7}</style></head>
<body><h1>${title}</h1><p>${body}</p><p><a href="#" onclick="return false">（这是本地生成的静态页）</a></p></body></html>`);

const bookmarks = computed(() => [
	{
		name: t('本地首页'),
		emoji: '🏠',
		page: localPage(
			t('本地首页'),
			t('这是一个完全本地生成的示例页面，不依赖任何外部网络。')
		),
	},
	{
		name: t('说明页'),
		emoji: '📘',
		page: localPage(
			t('说明'),
			t('外部站点的内容已被本地占位替代，避免依赖外网。）')
		),
	},
]);

interface Bm {
	name: string;
	emoji: string;
	page: string;
}

const frameSrc = ref('');
const currentName = ref('edge://newtab');

const activeTabTitle = computed(() =>
	frameSrc.value ? currentName.value : t('新标签页')
);

const goBm = (bm: Bm) => {
	frameSrc.value = bm.page;
	currentName.value = bm.name;
};
const newTab = () => {
	frameSrc.value = '';
	currentName.value = 'edge://newtab';
};
const back = () => newTab();
const reload = () => {
	const src = frameSrc.value;
	frameSrc.value = '';
	setTimeout(() => (frameSrc.value = src), 0);
};
</script>

<style scoped lang="less">
.edge {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.edge-tabs {
		display: flex;
		align-items: flex-end;
		height: 34px;
		background: #dee1e6;
		padding-top: 6px;
		.tab {
			display: flex;
			align-items: center;
			gap: 8px;
			height: 28px;
			padding: 0 18px;
			background: #fff;
			border-radius: 6px 6px 0 0;
			font-size: 12px;
			color: #333;
		}
		.new-tab {
			padding: 0 10px;
			height: 28px;
			display: flex;
			align-items: center;
			cursor: pointer;
			font-size: 16px;
			color: #555;
			&:hover {
				color: #0078d7;
			}
		}
	}
	.edge-toolbar {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 10px;
		background: #fff;
		.nav-btns {
			display: flex;
			gap: 4px;
			.tb-btn {
				border: none;
				background: transparent;
				font-size: 15px;
				cursor: pointer;
				color: #444;
				&:disabled {
					opacity: 0.4;
				}
				&:not(:disabled):hover {
					color: #0078d7;
				}
			}
		}
		.addr {
			flex: 1;
			display: flex;
			align-items: center;
			gap: 6px;
			background: #f1f3f4;
			border-radius: 16px;
			padding: 5px 14px;
			font-size: 13px;
			color: #555;
			.lock {
				font-size: 11px;
			}
		}
		.bookmarks {
			.bm-item {
				font-size: 12px;
				color: #444;
				padding: 4px 8px;
				border-radius: 4px;
				cursor: pointer;
				&:hover {
					background: #eef1f4;
				}
			}
		}
	}
	.edge-body {
		flex: 1;
		min-height: 0;
		.edge-frame {
			width: 100%;
			height: 100%;
			border: none;
		}
		.news {
			height: 100%;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 14px;
			color: #444;
			h2 {
				color: #0078d7;
			}
			.qm-grid {
				display: grid;
				grid-template-columns: repeat(auto-fill, 110px);
				gap: 12px;
				margin-top: 16px;
				.qm {
					display: flex;
					flex-direction: column;
					align-items: center;
					gap: 8px;
					padding: 16px 8px;
					border-radius: 8px;
					background: #f5f6f8;
					cursor: pointer;
					font-size: 12px;
					.qm-logo {
						font-size: 30px;
					}
					&:hover {
						background: #e8edf2;
					}
				}
			}
		}
	}
}
</style>
