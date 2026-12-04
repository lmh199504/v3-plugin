<template>
	<div class="notepad">
		<div class="np-toolbar">
			<span class="np-menu" @click="save">{{ $t('保存') }}</span>
			<span class="np-menu" @click="newFile">{{ $t('新建') }}</span>
			<span class="np-file-name" v-if="fileName">{{ fileName }}</span>
		</div>
		<div class="np-edit">
			<textarea
				v-model="content"
				spellcheck="false"
				:placeholder="$t('在此输入文本…')"
			></textarea>
		</div>
		<div class="np-status">
			{{ status }} | {{ $t('{n} 行', { n: lineCount }) }}，{{
				$t('{n} 字符', { n: charCount })
			}}
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useFsStore } from '@/newTab/store';

const props = defineProps<{
	/** 窗口应用参数（LoadApp 注入），fsFileId 关联虚拟文件系统节点 */
	appItem?: { fsFileId?: string };
}>();

const fs = useFsStore();
const { t } = useI18n();
const content = ref('');
const status = ref(t('就绪'));
// 当前绑定的文件节点 id（保存写回；「新建」后解绑）
const fileId = ref<string | undefined>(props.appItem?.fsFileId);
const fileName = ref('');

onMounted(() => {
	if (fileId.value) {
		const node = fs.nodes[fileId.value];
		if (node) {
			content.value = node.content || '';
			fileName.value = node.name;
			status.value = t('已打开 {n}', { n: node.name });
		}
	}
});

const lineCount = computed(() =>
	content.value ? content.value.split('\n').length : 1
);
const charCount = computed(() => content.value.length);

const save = () => {
	// 绑定了虚拟文件系统文件：内容写回（再次读取时可恢复）
	if (fileId.value && fs.nodes[fileId.value]) {
		fs.updateContent(fileId.value, content.value);
		status.value = t('已保存 {n}', { n: fs.nodes[fileId.value].name });
		return;
	}
	// 未绑定文件：退化为本地下载
	const blob = new Blob([content.value], { type: 'text/plain;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = '文档.txt';
	a.click();
	URL.revokeObjectURL(url);
	status.value = t('已保存（本地下载）');
};

const newFile = () => {
	content.value = '';
	fileId.value = undefined;
	fileName.value = '';
	status.value = t('新建文档');
};
</script>

<style scoped lang="less">
.notepad {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #fff;
	font-family: Consolas, 'Courier New', monospace;
	.np-toolbar {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 6px 10px;
		background: #f7f7f7;
		border-bottom: 1px solid #e0e0e0;
		.np-menu {
			padding: 4px 10px;
			border-radius: 3px;
			font-size: 13px;
			color: #333;
			cursor: pointer;
			&:hover {
				background: #e0e0e0;
			}
		}
		.np-file-name {
			margin-left: 8px;
			font-size: 12px;
			color: #888;
		}
	}
	.np-edit {
		flex: 1;
		textarea {
			width: 100%;
			height: 100%;
			border: none;
			outline: none;
			resize: none;
			padding: 12px;
			box-sizing: border-box;
			font-size: 14px;
			line-height: 1.6;
		}
	}
	.np-status {
		padding: 4px 12px;
		font-size: 12px;
		color: #888;
		background: #f7f7f7;
		border-top: 1px solid #e0e0e0;
	}
}
</style>
