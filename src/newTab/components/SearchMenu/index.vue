<template>
	<div class="search-wrapper" ref="dialogRef" :style="style">
		<div class="search-box">
			<div class="search-input">
				<svg-icon name="sousuo" />
				<input
					v-model="keyword"
					:placeholder="$t('在此处输入以搜索')"
					autofocus
					@focus="focused = true"
				/>
			</div>
		</div>
		<div class="search-body">
			<template v-if="keyword.trim()">
				<div class="group">{{ $t('应用') }}</div>
				<div
					v-for="app in shownAppResults"
					:key="app.appName"
					class="result-line"
					@click="openApp(app)"
				>
					<img :src="app.logo" alt="" />
					<span>{{ app.appName }}</span>
				</div>
				<button
					v-if="appResults.length > APP_PREVIEW && !expandedApps"
					class="more-btn"
					@click="expandedApps = true"
				>
					{{ $t('显示更多应用（{n}）', { n: appResults.length }) }}
				</button>
				<div v-if="!appResults.length && !settingResults.length" class="empty">
					{{ $t('没有找到匹配的结果 “{kw}”', { kw: keyword }) }}
				</div>
				<div v-if="settingResults.length" class="group">{{ $t('设置') }}</div>
				<div v-for="s in shownSettingResults" :key="s" class="result-line">
					<svg-icon name="setting" />
					<span>{{ s }}</span>
				</div>
				<button
					v-if="settingResults.length > SETTING_PREVIEW && !expandedSettings"
					class="more-btn"
					@click="expandedSettings = true"
				>
					{{ $t('显示更多设置') }}
				</button>
			</template>
			<template v-else>
				<div class="group">
					{{ showMyApps ? $t('我的应用') : $t('最常用') }}
				</div>
				<div
					v-for="app in shownDefault"
					:key="app.appName"
					class="result-line"
					@click="openApp(app)"
				>
					<img :src="app.logo" alt="" />
					<span>{{ app.appName }}</span>
				</div>
				<button class="more-btn" @click="showMyApps = !showMyApps">
					{{ showMyApps ? $t('显示最常用') : $t('显示我的应用') }}
				</button>
			</template>
		</div>
	</div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import SvgIcon from '@/newTab/components/SvgIcon.vue';
import useStatusMenuVisible from '@/newTab/hooks/useStatusMenuVisible';
import { useInstallAppStore, useAppStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';

const { style, dialogRef } = useStatusMenuVisible('showSearch');
const installAppStore = useInstallAppStore();
const appStore = useAppStore();
const { appList } = storeToRefs(installAppStore);

const keyword = ref('');
const focused = ref(true);

// 「显示我的应用 / 显示更多」展开状态
const APP_PREVIEW = 3;
const SETTING_PREVIEW = 2;
const expandedApps = ref(false);
const expandedSettings = ref(false);
const showMyApps = ref(false);
watch(keyword, () => {
	// 关键词变化时重置展开状态
	expandedApps.value = false;
	expandedSettings.value = false;
});

const settings = [
	'系统',
	'设备',
	'网络和 Internet',
	'个性化',
	'应用',
	'账户',
	'时间和语言',
	'游戏',
	'轻松使用',
	'更新和安全',
];

const fix = (arr: string[]) => Array.from(new Set(arr));

const appResults = computed(() =>
	appList.value.filter(a => a.appName.includes(keyword.value.trim()))
);
const settingResults = computed(() =>
	fix(settings.filter(s => s.includes(keyword.value.trim())))
);
const commonApps = computed(() => appList.value.slice(0, 6));
// 有关键词：超出预览条数时折叠，供「显示更多」展开
const shownAppResults = computed(() =>
	expandedApps.value ? appResults.value : appResults.value.slice(0, APP_PREVIEW)
);
const shownSettingResults = computed(() =>
	expandedSettings.value
		? settingResults.value
		: settingResults.value.slice(0, SETTING_PREVIEW)
);
// 无关键词：最常用 / 我的应用（全部）视图切换
const shownDefault = computed(() =>
	showMyApps.value ? appList.value : commonApps.value
);

const openApp = (app: {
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
</script>
<style scoped lang="less">
.search-wrapper {
	position: fixed;
	left: 48px;
	min-height: 40vh;
	background-color: var(--start-menu-bg);
	color: var(--white);
	min-width: 600px;
	z-index: 9;
	height: 480px;
	overflow: hidden;
	display: flex;
	flex-direction: column;
	.search-box {
		padding: 18px;
		.search-input {
			display: flex;
			align-items: center;
			gap: 10px;
			background: #fff;
			border-radius: 18px;
			padding: 10px 16px;
			color: #333;
			font-size: 16px;
			input {
				flex: 1;
				border: none;
				outline: none;
				background: transparent;
				font-size: 14px;
				color: #222;
			}
		}
	}
	.search-body {
		flex: 1;
		overflow-y: auto;
		padding: 0 18px 20px;
		.group {
			font-size: 13px;
			color: #9fb0c0;
			margin: 12px 0 6px;
		}
		.result-line {
			display: flex;
			align-items: center;
			gap: 12px;
			padding: 8px;
			border-radius: 4px;
			cursor: pointer;
			img,
			svg {
				width: 26px;
				height: 26px;
				border-radius: 4px;
			}
			span {
				font-size: 13px;
			}
			&:hover {
				background: rgba(255, 255, 255, 0.14);
			}
		}
		.empty {
			font-size: 13px;
			color: #9fb0c0;
			padding: 16px 4px;
		}
		.more-btn {
			display: block;
			margin: 6px 0 4px;
			padding: 6px 12px;
			font-size: 12px;
			color: #cfd8e3;
			background: transparent;
			border: none;
			border-radius: 4px;
			cursor: pointer;
			&:hover {
				background: rgba(255, 255, 255, 0.14);
				color: #fff;
			}
		}
	}
}
</style>
