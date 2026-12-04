<template>
	<Teleport to="body">
		<transition name="slide">
			<div
				v-if="visible"
				class="action-center"
				:style="{
					right: 0,
					bottom: statusBarHeight + 'px',
					zIndex: zIndex + 1,
				}"
				ref="rootRef"
			>
				<div class="ac-body">
					<!-- 快速操作 -->
					<div class="quick-actions">
						<div
							v-for="act in quickActions"
							:key="act.key"
							class="qa-item"
							:class="{ active: isActive(act) }"
							@click="toggleQuick(act)"
						>
							<SvgIcon :name="act.icon" />
							<span class="qa-label">{{ $t(act.label) }}</span>
						</div>
					</div>
					<!-- 通知 -->
					<div class="notifications">
						<div class="notif-head">
							<span>{{ $t('通知') }}</span>
						</div>
						<div v-if="!notifications.length" class="notif-empty">
							{{ $t('没有新通知') }}
						</div>
						<div
							v-for="(notice, i) in notifications"
							:key="i"
							class="notif-item"
						>
							<div class="notif-title">
								<span>{{ $t(notice.title) }}</span>
								<span class="notif-close" @click="dismiss(i)">×</span>
							</div>
							<div class="notif-body">{{ $t(notice.body) }}</div>
						</div>
					</div>
					<!-- 日历 -->
					<div class="ac-calendar">
						<div class="cal-head">
							<span>{{ calTitle }}</span>
							<div class="cal-nav">
								<span class="cal-btn" @click="shiftMonth(-1)">‹</span>
								<span class="cal-btn" @click="shiftMonth(1)">›</span>
							</div>
						</div>
						<div class="cal-grid cal-week">
							<span v-for="w in week" :key="w">{{ $t(w) }}</span>
						</div>
						<div class="cal-grid cal-days">
							<span
								v-for="(d, i) in days"
								:key="i"
								class="cal-day"
								:class="{ today: d.isToday }"
							>
								{{ d.num }}
							</span>
						</div>
					</div>
				</div>
			</div>
		</transition>
	</Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, onMounted, onUnmounted } from 'vue';
import { useSystemStore } from '@/newTab/store';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import SvgIcon from '@/newTab/components/SvgIcon.vue';

const { t } = useI18n();

const systemStore = useSystemStore();
const {
	showActionCenter: visible,
	statusBarHeight,
	zIndex,
} = storeToRefs(systemStore);
const rootRef = ref<HTMLDivElement>();

const handleOutside = (e: Event) => {
	if (visible.value && !rootRef.value?.contains(e.target as Node)) {
		systemStore.hideKey('showActionCenter');
	}
};
onMounted(() => document.addEventListener('click', handleOutside));
onUnmounted(() => document.removeEventListener('click', handleOutside));

type QuickItem = {
	key: string;
	label: string;
	icon: string;
	active: boolean;
};

const quickActions = reactive<QuickItem[]>([
	{ key: 'wlan', label: 'WLAN', icon: 'wifi', active: true },
	{ key: 'bluetooth', label: '蓝牙', icon: '音响', active: false },
	{ key: 'flight', label: '飞行模式', icon: '手机', active: false },
	{ key: 'hotspot', label: '移动热点', icon: '网络', active: false },
	{ key: 'battery', label: '省电模式', icon: '音量', active: false },
	{ key: 'night', label: '夜间模式', icon: '已使用', active: false },
	{ key: 'project', label: '投影', icon: '笔记本', active: false },
	{ key: 'location', label: '定位', icon: '账户', active: false },
	{ key: 'focus', label: '专注助手', icon: '时间', active: false },
	{ key: 'all', label: '所有设置', icon: '设置', active: false },
]);

const isActive = (item: QuickItem) => {
	switch (item.key) {
		case 'wlan':
			return systemStore.wifiOn;
		case 'bluetooth':
			return systemStore.bluetoothOn;
		case 'flight':
			return systemStore.airplaneOn;
		default:
			return item.active;
	}
};

const toggleQuick = (item: QuickItem) => {
	switch (item.key) {
		case 'wlan':
			systemStore.toggleWifi();
			break;
		case 'bluetooth':
			systemStore.toggleBluetooth();
			break;
		case 'flight':
			systemStore.toggleAirplane();
			break;
		default:
			item.active = !item.active;
	}
};

const notifications = reactive([
	{ title: 'Windows 已就绪', body: '已开启自动更新，帮助你保持安全和高效。' },
	{ title: '清理建议', body: '建议清理低使用率的应用，释放空间。' },
]);

const dismiss = (i: number) => {
	notifications.splice(i, 1);
};

const week = ['一', '二', '三', '四', '五', '六', '日'];
const calCursor = ref(new Date());

const calTitle = computed(() => {
	const d = calCursor.value;
	return t('{y}年{m}月', { y: d.getFullYear(), m: d.getMonth() + 1 });
});

const days = computed(() => {
	const year = calCursor.value.getFullYear();
	const month = calCursor.value.getMonth();
	const first = new Date(year, month, 1);
	const startWeekday = (first.getDay() + 6) % 7; // 周一起始
	const total = new Date(year, month + 1, 0).getDate();
	const today = new Date();
	const list: { num: number; isToday: boolean }[] = [];
	for (let i = 0; i < startWeekday; i++) list.push({ num: 0, isToday: false });
	for (let d = 1; d <= total; d++) {
		list.push({
			num: d,
			isToday:
				today.getFullYear() === year &&
				today.getMonth() === month &&
				today.getDate() === d,
		});
	}
	return list;
});

const shiftMonth = (delta: number) => {
	calCursor.value = new Date(
		calCursor.value.getFullYear(),
		calCursor.value.getMonth() + delta,
		1
	);
};
</script>

<style scoped lang="less">
.action-center {
	position: fixed;
	width: 360px;
	height: calc(100vh - 40px);
	background: rgba(32, 44, 63, 0.95);
	color: #fff;
	box-shadow: -6px 0 20px rgba(0, 0, 0, 0.4);
	overflow: hidden;
	padding: 14px;
	box-sizing: border-box;
	.ac-body {
		height: 100%;
		overflow-y: auto;
		scrollbar-width: thin;
	}
}
.slide-enter-active,
.slide-leave-active {
	transition: transform 0.25s ease;
}
.slide-enter-from,
.slide-leave-to {
	transform: translateX(100%);
}

.quick-actions {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 8px;
	margin-bottom: 16px;
	.qa-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 12px 6px;
		border-radius: 6px;
		background: rgba(255, 255, 255, 0.08);
		cursor: pointer;
		font-size: 18px;
		transition: background 0.15s;
		.qa-label {
			font-size: 11px;
			color: #cfd8e3;
		}
		&:hover {
			background: rgba(255, 255, 255, 0.16);
		}
		&.active {
			background: #0078d7;
			.qa-label {
				color: #fff;
			}
		}
	}
}

.notifications {
	background: rgba(255, 255, 255, 0.05);
	border-radius: 6px;
	padding: 8px;
	margin-bottom: 16px;
	.notif-head {
		font-size: 13px;
		font-weight: 600;
		padding: 4px 2px 8px;
	}
	.notif-empty {
		font-size: 12px;
		color: #9aa7b5;
		padding: 12px 4px;
	}
	.notif-item {
		background: rgba(0, 0, 0, 0.25);
		border-radius: 6px;
		padding: 8px 10px;
		margin-bottom: 6px;
		.notif-title {
			display: flex;
			justify-content: space-between;
			font-size: 12px;
			font-weight: 600;
			margin-bottom: 4px;
			.notif-close {
				cursor: pointer;
				color: #9aa7b5;
				padding: 0 4px;
				&:hover {
					color: #fff;
				}
			}
		}
		.notif-body {
			font-size: 11px;
			color: #c6d0da;
			line-height: 1.5;
		}
	}
}

.ac-calendar {
	background: rgba(255, 255, 255, 0.05);
	border-radius: 6px;
	padding: 10px;
	.cal-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 13px;
		font-weight: 600;
		padding-bottom: 8px;
		.cal-nav {
			display: flex;
			gap: 6px;
			.cal-btn {
				cursor: pointer;
				padding: 0 6px;
				border-radius: 4px;
				font-size: 16px;
				&:hover {
					background: rgba(255, 255, 255, 0.15);
				}
			}
		}
	}
	.cal-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 2px;
		text-align: center;
		font-size: 11px;
	}
	.cal-week {
		color: #9aa7b5;
		padding: 4px 0;
	}
	.cal-days {
		.cal-day {
			padding: 6px 0;
			border-radius: 4px;
			&.today {
				background: #0078d7;
				color: #fff;
				font-weight: 600;
			}
		}
	}
}
</style>
