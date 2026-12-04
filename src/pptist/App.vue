<template>
	<template v-if="slides.length">
		<Screen v-if="screening" />
		<Editor v-else-if="_isPC" />
		<Mobile v-else />
	</template>
	<FullscreenSpin tip="数据初始化中，请稍等 ..." v-else loading :mask="false" />
</template>

<script lang="ts" setup>
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { nanoid } from 'nanoid';
import {
	useScreenStore,
	useMainStore,
	useSnapshotStore,
	useSlidesStore,
} from '@pptist/store';
import { LOCALSTORAGE_KEY_DISCARDED_DB } from '@pptist/configs/storage';
import { deleteDiscardedDB } from '@pptist/utils/database';
import { isPC } from '@pptist/utils/common';
import api from '@pptist/services';

import Editor from './views/Editor/index.vue';
import Screen from './views/Screen/index.vue';
import Mobile from './views/Mobile/index.vue';
import FullscreenSpin from '@pptist/components/FullscreenSpin.vue';

const _isPC = isPC();

const mainStore = useMainStore();
const slidesStore = useSlidesStore();
const snapshotStore = useSnapshotStore();
const screenStore = useScreenStore();
const { databaseId } = storeToRefs(mainStore);
const { slides } = storeToRefs(slidesStore);
const { screening } = storeToRefs(screenStore);

const isAudienceMode =
	new URLSearchParams(window.location.search).get('mode') === 'audience';

/* ---------- iframe 嵌入桥（供外部宿主如浏览器插件加载/保存幻灯片数据） ---------- */
const embedded = window.parent !== window;

// 旧版简单格式 { pages: [{ title, lines: string[] }] } 转换为 PPTist 幻灯片结构
const convertLegacyPages = (pages: any[]): any[] => {
	return pages.map((p, i) => ({
		id: `legacy-${Date.now()}-${i}`,
		elements: [
			{
				type: 'text',
				id: `legacy-t-${i}-0`,
				left: 60,
				top: 60,
				width: 880,
				height: 80,
				rotate: 0,
				content: `<p>${p.title || ''}</p>`,
				defaultFontName: '',
				defaultColor: '#000',
				textType: 'title',
			},
			...((p.lines || []) as string[])
				.filter((ln: string) => ln && ln.trim())
				.map((ln: string, j: number) => ({
					type: 'text',
					id: `legacy-t-${i}-${j + 1}`,
					left: 60,
					top: 180 + j * 90,
					width: 880,
					height: 60,
					rotate: 0,
					content: `<p>${ln}</p>`,
					defaultFontName: '',
					defaultColor: '#333',
					textType: 'content',
				})),
		],
		background: { type: 'solid', color: '#ffffff' },
	}));
};

const onParentMessage = (e: MessageEvent) => {
	const data: any = e.data || {};
	if (data.type === 'pptist:load') {
		let slides: any[] | null = null;
		if (Array.isArray(data.slides) && data.slides.length) slides = data.slides;
		else if (Array.isArray(data.legacyPages) && data.legacyPages.length)
			slides = convertLegacyPages(data.legacyPages);
		if (slides) slidesStore.setSlides(slides);
		if (typeof data.title === 'string' && data.title)
			slidesStore.title = data.title;
	} else if (data.type === 'pptist:save-request') {
		emitSaveToParent();
	}
};

const emitSaveToParent = () => {
	window.parent.postMessage(
		{
			type: 'pptist:save',
			title: slidesStore.title,
			slides: slidesStore.slides,
		},
		'*'
	);
};

// 嵌入模式：Ctrl+S 保存并发回宿主（capture 优先于编辑器内部快捷键）
window.addEventListener(
	'keydown',
	e => {
		if (
			embedded &&
			(e.ctrlKey || e.metaKey) &&
			(e.key === 's' || e.key === 'S')
		) {
			e.preventDefault();
			e.stopPropagation();
			emitSaveToParent();
		}
	},
	true
);
/* ---------- iframe 嵌入桥结束 ---------- */

if (import.meta.env.MODE !== 'development') {
	window.onbeforeunload = () => false;
}

onMounted(async () => {
	if (isAudienceMode) {
		slidesStore.setSlides([
			{
				id: nanoid(10),
				elements: [],
			},
		]);
		screenStore.setScreening(true);
	} else if (embedded) {
		// 嵌入模式：不加载默认演示，等待宿主 postMessage 数据（超时兜底用默认演示）
		await deleteDiscardedDB();
		snapshotStore.initSnapshotDatabase();
		window.addEventListener('message', onParentMessage);
		window.parent.postMessage({ type: 'pptist:ready' }, '*');
		setTimeout(async () => {
			if (!slidesStore.slides.length) {
				const slides = await api.getMockData('slides');
				slidesStore.setSlides(slides);
			}
		}, 1500);
	} else {
		const slides = await api.getMockData('slides');
		slidesStore.setSlides(slides);

		await deleteDiscardedDB();
		snapshotStore.initSnapshotDatabase();
	}
});

// 应用注销时向 localStorage 中记录下本次 indexedDB 的数据库ID，用于之后清除数据库
window.addEventListener('beforeunload', () => {
	const discardedDB = localStorage.getItem(LOCALSTORAGE_KEY_DISCARDED_DB);
	const discardedDBList: string[] = discardedDB ? JSON.parse(discardedDB) : [];

	discardedDBList.push(databaseId.value);

	const newDiscardedDB = JSON.stringify(discardedDBList);
	localStorage.setItem(LOCALSTORAGE_KEY_DISCARDED_DB, newDiscardedDB);
});
</script>

<style lang="scss">
#app {
	height: 100%;
}
</style>
