<template>
	<LoadApp v-for="item in appList" :key="item.id" :app-item="item" />
</template>

<script setup lang="ts">
import LoadApp from '@/newTab/components/LoadApp/index.vue';
import { useAppStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';

const appStore = useAppStore();
const { appList } = storeToRefs(appStore);
</script>
