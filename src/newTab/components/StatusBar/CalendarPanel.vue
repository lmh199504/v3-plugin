<template>
	<div class="cal-panel" @click.stop>
		<div class="cal-head">
			<div class="cal-now">
				<div class="cal-time">{{ nowTime }}</div>
				<div class="cal-date">{{ nowDate }}</div>
			</div>
		</div>
		<div class="cal-body">
			<div class="cal-nav">
				<span class="cal-title">{{ calTitle }}</span>
				<div class="cal-btns">
					<button class="cal-nav-btn" @click="prevMonth">‹</button>
					<button class="cal-nav-btn cal-today" @click="goToday">
						{{ $t('今') }}
					</button>
					<button class="cal-nav-btn" @click="nextMonth">›</button>
				</div>
			</div>
			<div class="cal-grid">
				<span v-for="w in weekHeads" :key="w" class="cal-week">{{ w }}</span>
				<span
					v-for="(d, i) in cells"
					:key="i"
					class="cal-day"
					:class="{
						blank: !d,
						today:
							d === todayDate &&
							viewYear === today.getFullYear() &&
							viewMonth === today.getMonth(),
					}"
				>
					{{ d || '' }}
				</span>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import i18n from '@/newTab/i18n';

const { t } = useI18n();

const today = new Date();
const viewYear = ref(today.getFullYear());
const viewMonth = ref(today.getMonth());
const weekHeads = computed(() =>
	['日', '一', '二', '三', '四', '五', '六'].map(w => t(w))
);

const currentLocale = () =>
	i18n.global.locale.value === 'en' ? 'en-US' : 'zh-CN';

const pad = (n: number) => String(n).padStart(2, '0');
const nowTime = computed(
	() => `${pad(today.getHours())}:${pad(today.getMinutes())}`
);
const nowDate = computed(() =>
	today.toLocaleDateString(currentLocale(), {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	})
);
const calTitle = computed(() =>
	new Date(viewYear.value, viewMonth.value, 1).toLocaleDateString(
		currentLocale(),
		{ year: 'numeric', month: 'long' }
	)
);
const todayDate = today.getDate();

/** 日历格子：前置空白 + 1~末日 */
const cells = computed<number[]>(() => {
	const first = new Date(viewYear.value, viewMonth.value, 1).getDay();
	const days = new Date(viewYear.value, viewMonth.value + 1, 0).getDate();
	return [
		...Array.from({ length: first }, () => 0),
		...Array.from({ length: days }, (_, i) => i + 1),
	];
});

const prevMonth = () => {
	if (viewMonth.value === 0) {
		viewYear.value--;
		viewMonth.value = 11;
	} else viewMonth.value--;
};
const nextMonth = () => {
	if (viewMonth.value === 11) {
		viewYear.value++;
		viewMonth.value = 0;
	} else viewMonth.value++;
};
const goToday = () => {
	viewYear.value = today.getFullYear();
	viewMonth.value = today.getMonth();
};
</script>

<style scoped lang="less">
.cal-panel {
	position: fixed;
	right: 8px;
	bottom: 44px;
	z-index: 900;
	width: 300px;
	background: #f7f7f7;
	border: 1px solid rgba(0, 0, 0, 0.15);
	border-radius: 8px;
	box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
	overflow: hidden;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.cal-head {
		padding: 16px 18px;
		background: #0078d7;
		color: #fff;
		.cal-time {
			font-size: 30px;
			font-weight: 300;
			line-height: 1.1;
		}
		.cal-date {
			font-size: 13px;
			opacity: 0.9;
			margin-top: 2px;
		}
	}
	.cal-body {
		padding: 12px 14px 16px;
		.cal-nav {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 10px;
			.cal-title {
				font-size: 13px;
				color: #333;
			}
			.cal-btns {
				display: flex;
				gap: 4px;
				.cal-nav-btn {
					width: 26px;
					height: 26px;
					border: none;
					background: transparent;
					color: #444;
					font-size: 14px;
					border-radius: 4px;
					cursor: pointer;
					&:hover {
						background: #e3e3e3;
					}
					&.cal-today {
						font-size: 12px;
					}
				}
			}
		}
		.cal-grid {
			display: grid;
			grid-template-columns: repeat(7, 1fr);
			gap: 2px;
			.cal-week {
				text-align: center;
				font-size: 11px;
				color: #888;
				padding: 4px 0;
			}
			.cal-day {
				text-align: center;
				font-size: 12px;
				color: #333;
				padding: 7px 0;
				border-radius: 4px;
				cursor: default;
				&:not(.blank):hover {
					background: #e3e3e3;
				}
				&.today {
					background: #0078d7;
					color: #fff;
					font-weight: 600;
				}
			}
		}
	}
}
</style>
