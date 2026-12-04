<template>
	<div class="photos">
		<div v-if="!preview" class="ph-grid">
			<div
				v-for="(src, i) in photos"
				:key="i"
				class="ph-item"
				@click="preview = src"
			>
				<img :src="src" alt="" />
			</div>
		</div>
		<div v-else class="ph-preview" @click="preview = ''">
			<img :src="preview" alt="" class="ph-big" />
			<span class="ph-close">{{ $t('关闭预览') }}</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const modules = import.meta.glob('/src/assets/images/*.{png,jpg,jpeg,webp}', {
	eager: true,
	import: 'default',
});

const photos = computed<string[]>(() => {
	const list: string[] = [];
	for (const key in modules) {
		const v = modules[key];
		if (typeof v === 'string') list.push(v);
	}
	if (!list.length) {
		// 兜底：至少展示一张桌面背景
		list.push(new URL('@/newTab/assets/desktop_bg.jpg', import.meta.url).href);
	}
	return list;
});

const preview = ref('');
</script>

<style scoped lang="less">
.photos {
	height: 100%;
	overflow: auto;
	background: #1e1e1e;
	.ph-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 4px;
		padding: 4px;
		.ph-item {
			overflow: hidden;
			aspect-ratio: 1;
			cursor: pointer;
			img {
				width: 100%;
				height: 100%;
				object-fit: cover;
				transition: transform 0.2s;
			}
			&:hover img {
				transform: scale(1.05);
			}
		}
	}
	.ph-preview {
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		padding: 20px;
		box-sizing: border-box;
		cursor: zoom-out;
		.ph-big {
			max-width: 90%;
			max-height: 82%;
			border-radius: 6px;
			box-shadow: 0 8px 30px rgba(0, 0, 0, 0.6);
		}
		.ph-close {
			color: #ccc;
			font-size: 13px;
		}
	}
}
</style>
