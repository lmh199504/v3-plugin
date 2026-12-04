<template>
	<div class="weather">
		<div class="wt-header">
			<div class="wt-now">
				<div class="wt-city">{{ city }}</div>
				<div class="wt-temp">{{ current.temp }}°</div>
				<div class="wt-desc">{{ $t(current.desc) }}</div>
			</div>
		</div>
		<div class="wt-week">
			<div v-for="d in current.week" :key="d.day" class="wt-day">
				<span class="wd-name">{{ $t(d.day) }}</span>
				<span class="wd-ico">{{ d.icon }}</span>
				<span class="wd-temp">{{ d.temp }}</span>
			</div>
		</div>
		<div class="wt-more">
			<div class="more-item">
				<span>{{ $t('湿度') }}</span><b>{{ current.humidity }}%</b>
			</div>
			<div class="more-item">
				<span>{{ $t('风速') }}</span><b>{{ current.wind }} km/h</b>
			</div>
			<div class="more-item">
				<span>{{ $t('紫外线') }}</span><b>{{ $t(current.uv) }}</b>
			</div>
		</div>
		<div class="wt-switch">
			<button
				v-for="c in cities"
				:key="c"
				class="btn"
				:class="{ active: city === c }"
				@click="city = c"
			>
				{{ c }}
			</button>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const cities = ['北京', '上海', '广州', '深圳'];
const city = ref('北京');

const data: Record<string, typeof base> = {
	北京: {
		temp: 18,
		desc: '多云',
		humidity: 52,
		wind: 15,
		uv: '中等',
		week: [
			['周一', '☁️', '18°'],
			['周二', '☀️', '20°'],
			['周三', '🌧', '15°'],
			['周四', '☁️', '17°'],
			['周五', '☀️', '22°'],
			['周六', '☀️', '24°'],
			['周日', '🌤', '21°'],
		].map(([day, icon, temp]) => ({
			day: day as string,
			icon: icon as string,
			temp: temp as string,
		})),
	},
	上海: {
		temp: 21,
		desc: '小雨',
		humidity: 78,
		wind: 22,
		uv: '低',
		week: [
			['周一', '🌧', '19°'],
			['周二', '☁️', '20°'],
			['周三', '🌤', '22°'],
			['周四', '☀️', '24°'],
			['周五', '☀️', '25°'],
			['周六', '☀️', '23°'],
			['周日', '🌤', '22°'],
		].map(([day, icon, temp]) => ({
			day: day as string,
			icon: icon as string,
			temp: temp as string,
		})),
	},
	广州: {
		temp: 26,
		desc: '晴',
		humidity: 65,
		wind: 10,
		uv: '高',
		week: [
			['周一', '☀️', '27°'],
			['周二', '☀️', '28°'],
			['周三', '☁️', '26°'],
			['周四', '🌧', '24°'],
			['周五', '☀️', '27°'],
			['周六', '☀️', '29°'],
			['周日', '☀️', '28°'],
		].map(([day, icon, temp]) => ({
			day: day as string,
			icon: icon as string,
			temp: temp as string,
		})),
	},
	深圳: {
		temp: 27,
		desc: '晴朗',
		humidity: 60,
		wind: 12,
		uv: '高',
		week: [
			['周一', '☀️', '28°'],
			['周二', '☀️', '29°'],
			['周三', '🌤', '27°'],
			['周四', '☀️', '28°'],
			['周五', '🌧', '25°'],
			['周六', '☀️', '27°'],
			['周日', '☀️', '28°'],
		].map(([day, icon, temp]) => ({
			day: day as string,
			icon: icon as string,
			temp: temp as string,
		})),
	},
};

const base = {
	temp: 0,
	desc: '',
	humidity: 0,
	wind: 0,
	uv: '',
	week: [] as { day: string; icon: string; temp: string }[],
};

const current = computed(() => data[city.value] || data['北京']);
</script>

<style scoped lang="less">
.weather {
	height: 100%;
	padding: 24px;
	box-sizing: border-box;
	background: linear-gradient(160deg, #2c6fbb, #1b4f8f);
	color: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	overflow-y: auto;
	.wt-header {
		.wt-now {
			.wt-city {
				font-size: 18px;
				opacity: 0.9;
			}
			.wt-temp {
				font-size: 72px;
				font-weight: 200;
				margin: 6px 0;
			}
			.wt-desc {
				font-size: 16px;
				opacity: 0.9;
			}
		}
	}
	.wt-week {
		display: flex;
		gap: 8px;
		margin-top: 30px;
		.wt-day {
			flex: 1;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 8px;
			padding: 12px 4px;
			background: rgba(255, 255, 255, 0.12);
			border-radius: 8px;
			.wd-name {
				font-size: 12px;
				opacity: 0.9;
			}
			.wd-ico {
				font-size: 24px;
			}
			.wd-temp {
				font-size: 14px;
			}
		}
	}
	.wt-more {
		display: flex;
		gap: 10px;
		margin-top: 16px;
		.more-item {
			flex: 1;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 6px;
			padding: 12px;
			background: rgba(255, 255, 255, 0.12);
			border-radius: 8px;
			span {
				font-size: 12px;
				opacity: 0.8;
			}
			b {
				font-size: 16px;
			}
		}
	}
	.wt-switch {
		display: flex;
		gap: 8px;
		margin-top: 20px;
		.btn {
			border: 1px solid rgba(255, 255, 255, 0.4);
			background: transparent;
			color: #fff;
			padding: 6px 16px;
			border-radius: 16px;
			cursor: pointer;
			font-size: 13px;
			&.active {
				background: #fff;
				color: #1b4f8f;
			}
		}
	}
}
</style>
