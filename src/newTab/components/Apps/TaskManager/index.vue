<template>
	<div class="taskmgr">
		<div class="tm-tabs">
			<span
				v-for="t in tabs"
				:key="t.key"
				class="tm-tab"
				:class="{ active: tab === t.key }"
				@click="tab = t.key"
			>
				{{ $t(t.label) }}
				<span v-if="t.key === 'process'" class="tab-count">{{
					processes.length
				}}</span>
			</span>
		</div>

		<!-- 进程 -->
		<div v-if="tab === 'process'" class="tm-body">
			<table class="tm-table">
				<thead>
					<tr>
						<th>{{ $t('名称') }}</th>
						<th>{{ $t('状态') }}</th>
						<th class="num">CPU</th>
						<th class="num">{{ $t('内存') }}</th>
						<th class="num">{{ $t('磁盘') }}</th>
						<th class="num">{{ $t('网络') }}</th>
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="p in processes"
						:key="p.id"
						:class="{ sel: selectedPid === p.id }"
						@click="selectedPid = p.id"
					>
						<td class="cell-name">
							<img v-if="p.logo" class="p-logo" :src="p.logo" alt="" />
							{{ p.name }}
						</td>
						<td>{{ $t(p.status) }}</td>
						<td class="num">{{ p.cpu }}%</td>
						<td class="num">{{ p.mem }} MB</td>
						<td class="num">{{ p.disk }} {{ $t('MB/秒') }}</td>
						<td class="num">{{ p.net }} {{ $t('MB/秒') }}</td>
					</tr>
				</tbody>
			</table>
			<div class="tm-footer">
				<button class="tm-end-btn" :disabled="!selectedPid" @click="endTask">
					{{ $t('结束任务') }}
				</button>
			</div>
		</div>

		<!-- 性能 -->
		<div v-else-if="tab === 'perf'" class="tm-body perf">
			<div class="perf-card">
				<div class="perf-label">CPU</div>
				<div class="perf-bar">
					<div class="fill" :style="{ width: cpu + '%' }"></div>
				</div>
				<div class="perf-val">{{ cpu }}%</div>
			</div>
			<div class="perf-card">
				<div class="perf-label">{{ $t('内存') }}</div>
				<div class="perf-bar">
					<div class="fill mem" :style="{ width: memUsed + '%' }"></div>
				</div>
				<div class="perf-val">
					{{
						$t('{v}%（{u} / {t} GB）', {
							v: memUsed.toFixed(0),
							u: usedG.toFixed(1),
							t: totalG,
						})
					}}
				</div>
			</div>
			<div class="perf-card">
				<div class="perf-label">{{ $t('磁盘') }}</div>
				<div class="perf-bar">
					<div class="fill disk" :style="{ width: disk + '%' }"></div>
				</div>
				<div class="perf-val">{{ disk.toFixed(1) }}%</div>
			</div>
		</div>

		<!-- 启动 -->
		<div v-else class="tm-body">
			<table class="tm-table">
				<thead>
					<tr>
						<th>{{ $t('名称') }}</th>
						<th>{{ $t('发布者') }}</th>
						<th>{{ $t('状态') }}</th>
						<th>{{ $t('启动影响') }}</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="s in startups" :key="s.name">
						<td class="cell-name">{{ s.name }}</td>
						<td>{{ s.publisher }}</td>
						<td>
							<span
								class="toggle"
								:class="{ on: s.enabled }"
								@click="s.enabled = !s.enabled"
							>
								{{ s.enabled ? $t('已启用') : $t('已禁用') }}
							</span>
						</td>
						<td>{{ $t(s.impact) }}</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { useAppStore } from '@/newTab/store';

const appStore = useAppStore();

const tabs = [
	{ key: 'process', label: '进程' },
	{ key: 'perf', label: '性能' },
	{ key: 'startup', label: '启动' },
];
const tab = ref('process');

const names = [
	'System',
	'chrome.exe',
	'explorer.exe',
	'vscode.exe',
	'dwm.exe',
	'discord.exe',
	'node.exe',
	'svchost.exe',
	'SearchApp.exe',
	'ext.exe',
];
interface Proc {
	name: string;
	status: string;
	cpu: number;
	mem: number;
	disk: number;
	net: number;
}
const processes = reactive<Proc[]>([]);
const selectedPid = ref<string | null>(null);

/** 进程 = 正在运行的应用窗口（真实，可结束）+ 系统进程（模拟） */
const refreshProcs = () => {
	const real = appStore.appList.map(w => ({
		id: w.id,
		name: w.appName,
		logo: w.logo || '',
		status: w.show ? '正在运行' : '已最小化',
		cpu: Math.round((2 + Math.random() * 12) * 10) / 10,
		mem: Math.round(80 + Math.random() * 400),
		disk: Math.round(Math.random() * 8),
		net: Math.round(Math.random() * 5) / 10,
	}));
	const sys = names.map(n => ({
		id: 'sys:' + n,
		name: n,
		logo: '',
		status: '正在运行',
		cpu: Math.round(Math.random() * 6 * 10) / 10,
		mem: Math.round(12 + Math.random() * 160),
		disk: Math.round(Math.random() * 4),
		net: Math.round(Math.random() * 2) / 10,
	}));
	processes.length = 0;
	processes.push(...real, ...sys);
};

/** 结束运行：关闭选中应用窗口（系统进程不可结束） */
const endTask = () => {
	if (!selectedPid.value) return;
	if (String(selectedPid.value).startsWith('sys:')) {
		selectedPid.value = null;
		return;
	}
	appStore.closeApp(selectedPid.value);
	selectedPid.value = null;
};

const initProcs = refreshProcs;

const cpu = ref(0);
const memUsed = ref(30);
const usedG = ref(4.2);
const totalG = 16;
const disk = ref(50);

const tick = () => {
	// 轻微波动，模拟实时刷新
	const drift = () => Math.max(0, Math.min(100, (Math.random() - 0.5) * 14));
	cpu.value = Math.max(3, Math.min(97, cpu.value + drift()));
	memUsed.value = Math.max(
		8,
		Math.min(95, memUsed.value + (Math.random() - 0.5) * 4)
	);
	usedG.value = (totalG * memUsed.value) / 100;
	disk.value = Math.max(5, Math.min(95, disk.value + drift()));
	// 重建进程列表：实时反映窗口的打开/关闭
	refreshProcs();
	processes.forEach(p => {
		p.cpu = Math.max(0.1, Math.min(99, p.cpu + (Math.random() - 0.5) * 3));
		p.mem = Math.max(1, Math.round(p.mem + (Math.random() - 0.5) * 40));
	});
};

const startups = reactive([
	{ name: 'OneDrive', publisher: 'Microsoft', enabled: true, impact: '高' },
	{ name: 'Chrome', publisher: 'Google', enabled: true, impact: '高' },
	{ name: 'Steam', publisher: 'Valve', enabled: false, impact: '低' },
	{ name: 'iCloud', publisher: 'Apple', enabled: false, impact: '无' },
	{ name: '微信', publisher: 'Tencent', enabled: true, impact: '中' },
]);

let timer = 0;
onMounted(() => {
	initProcs();
	timer = window.setInterval(tick, 1200);
});
onUnmounted(() => clearInterval(timer));
</script>

<style scoped lang="less">
.taskmgr {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #f6f6f6;
	font-size: 12px;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.tm-tabs {
		display: flex;
		gap: 2px;
		background: #fff;
		border-bottom: 1px solid #e0e0e0;
		padding: 6px 8px 0;
		.tm-tab {
			padding: 6px 16px;
			cursor: pointer;
			color: #555;
			border-bottom: 2px solid transparent;
			&.active {
				color: #0078d7;
				border-bottom-color: #0078d7;
				font-weight: 600;
			}
			.tab-count {
				color: #999;
				margin-left: 4px;
			}
		}
	}
	.tm-body {
		flex: 1;
		overflow: auto;
	}
	.p-logo {
		width: 16px;
		height: 16px;
		border-radius: 3px;
		vertical-align: -3px;
		margin-right: 6px;
	}
	tr.sel td {
		background: #cfe4f7;
	}
	.tm-footer {
		padding: 10px 4px 0;
		.tm-end-btn {
			border: 1px solid #ddd;
			background: #fff;
			padding: 6px 18px;
			font-size: 12px;
			color: #333;
			border-radius: 4px;
			cursor: pointer;
			&:hover:not(:disabled) {
				background: #eef5fd;
				border-color: #0078d7;
			}
			&:disabled {
				opacity: 0.45;
				cursor: default;
			}
		}
	}
	.tm-table {
		width: 100%;
		border-collapse: collapse;
		thead th {
			text-align: left;
			padding: 8px 10px;
			background: #f0f0f0;
			color: #666;
			font-weight: 600;
			position: sticky;
			top: 0;
		}
		tbody tr {
			border-bottom: 1px solid #f0f0f0;
			&:hover {
				background: #edf7fd;
			}
			td {
				padding: 7px 10px;
			}
			.cell-name {
				font-weight: 600;
			}
			.num {
				text-align: right;
			}
			.toggle {
				padding: 2px 10px;
				border-radius: 10px;
				background: #ddd;
				color: #666;
				cursor: pointer;
				&.on {
					background: #c7e4f8;
					color: #0078d7;
				}
			}
		}
	}
	.perf {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px;
		.perf-card {
			background: #fff;
			border-radius: 6px;
			padding: 12px 16px;
			.perf-label {
				font-size: 13px;
				font-weight: 600;
				margin-bottom: 8px;
			}
			.perf-bar {
				height: 12px;
				background: #eaeaea;
				border-radius: 6px;
				overflow: hidden;
				.fill {
					height: 100%;
					background: #0078d7;
					transition: width 0.5s ease;
				}
				.fill.mem {
					background: #10a050;
				}
				.fill.disk {
					background: #c89000;
				}
			}
			.perf-val {
				margin-top: 8px;
				color: #444;
			}
		}
	}
}
</style>
