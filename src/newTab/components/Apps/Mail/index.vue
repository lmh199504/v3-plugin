<template>
	<div class="mail-app">
		<div class="ma-side">
			<div
				v-for="s in sections"
				:key="s.key"
				class="ma-sec"
				:class="{ active: section === s.key }"
				@click="section = s.key"
			>
				<span class="ma-ico">{{ s.icon }}</span>
				<span>{{ $t(s.label) }}</span>
			</div>
		</div>

		<!-- 邮件 -->
		<div v-if="section === 'mail'" class="ma-main">
			<div class="mail-list">
				<div
					v-for="m in mails"
					:key="m.id"
					class="mail-row"
					:class="{ selected: selected === m.id }"
					@click="selected = m.id"
				>
					<div class="m-from">{{ m.from }}</div>
					<div class="m-sub">{{ m.subject }}</div>
					<div class="m-time">{{ m.time }}</div>
				</div>
			</div>
			<div class="mail-pane">
				<div v-if="currentMail" class="mail-detail">
					<h3>{{ currentMail.subject }}</h3>
					<div class="m-meta">
						{{ $t('发件人：{name}', { name: currentMail.from }) }}
					</div>
					<p>{{ currentMail.body }}</p>
				</div>
				<div v-else class="empty">{{ $t('选择一个邮件') }}</div>
			</div>
		</div>

		<!-- 日历 -->
		<div v-else-if="section === 'calendar'" class="ma-main cal">
			<div class="cal-compact">
				<div class="cal-head">
					<span>{{ calTitle }}</span>
					<span class="cal-nav">
						<button @click="shift(-1)">‹</button>
						<button @click="shift(1)">›</button>
					</span>
				</div>
				<div class="cal-week">
					<span>{{ $t('一') }}</span><span>{{ $t('二') }}</span
					><span>{{ $t('三') }}</span
					><span>{{ $t('四') }}</span
					><span>{{ $t('五') }}</span
					><span>{{ $t('六') }}</span
					><span>{{ $t('日') }}</span>
				</div>
				<div class="cal-days">
					<span
						v-for="(d, i) in days"
						:key="i"
						class="day"
						:class="{ today: d.isToday, fill: !d.num }"
						>{{ d.num || '' }}</span
					>
				</div>
			</div>
		</div>

		<!-- 人脉 -->
		<div v-else class="ma-main">
			<div class="contact-grid">
				<div v-for="c in contacts" :key="c.name" class="contact-card">
					<span class="avatar">{{ c.name[0] }}</span>
					<span class="cname">{{ c.name }}</span>
					<span class="cmail">{{ c.mail }}</span>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const section = ref('mail');
const sections = [
	{ key: 'mail', label: '邮件', icon: '✉' },
	{ key: 'calendar', label: '日历', icon: '📅' },
	{ key: 'people', label: '人脉', icon: '👥' },
];

const mails = [
	{
		id: 1,
		from: '张伟',
		subject: '项目周会纪要',
		time: '10:20',
		body: '本周三下午 3 点召开项目周会，请提前准备进度汇报。',
	},
	{
		id: 2,
		from: 'Alice',
		subject: 'Re: 设计稿反馈',
		time: '昨天',
		body: '设计稿已确认，细节微调后即可交付开发。',
	},
	{
		id: 3,
		from: '系统通知',
		subject: '账户安全',
		time: '周一',
		body: '检测到新的登录设备，若非本人操作请及时修改密码。',
	},
	{
		id: 4,
		from: '李娜',
		subject: '报销单审批',
		time: '6月',
		body: '你的 6 月差旅报销单已审批通过。',
	},
];
const selected = ref(0);
const currentMail = computed(() => mails.find(m => m.id === selected.value));

// 日历
const cursor = ref(new Date());
const calTitle = computed(() =>
	t('{y}年{m}月', {
		y: cursor.value.getFullYear(),
		m: cursor.value.getMonth() + 1,
	})
);
const days = computed(() => {
	const y = cursor.value.getFullYear();
	const m = cursor.value.getMonth();
	const first = new Date(y, m, 1);
	const start = (first.getDay() + 6) % 7;
	const total = new Date(y, m + 1, 0).getDate();
	const today = new Date();
	const list: { num: number; isToday: boolean }[] = [];
	for (let i = 0; i < start; i++) list.push({ num: 0, isToday: false });
	for (let d = 1; d <= total; d++) {
		list.push({
			num: d,
			isToday:
				today.getFullYear() === y &&
				today.getMonth() === m &&
				today.getDate() === d,
		});
	}
	while (list.length % 7 !== 0) list.push({ num: 0, isToday: false });
	return list;
});
const shift = (d: number) => {
	cursor.value = new Date(
		cursor.value.getFullYear(),
		cursor.value.getMonth() + d,
		1
	);
};

const contacts = [
	{ name: '张伟', mail: 'zhangwei@example.com' },
	{ name: 'Alice', mail: 'alice@example.com' },
	{ name: '李娜', mail: 'lina@example.com' },
	{ name: '王强', mail: 'wangqiang@example.com' },
];
</script>

<style scoped lang="less">
.mail-app {
	display: flex;
	height: 100%;
	background: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.ma-side {
		width: 150px;
		border-right: 1px solid #eee;
		padding-top: 10px;
		background: #fafafa;
		.ma-sec {
			display: flex;
			align-items: center;
			gap: 10px;
			padding: 10px 18px;
			font-size: 13px;
			color: #444;
			cursor: pointer;
			.ma-ico {
				font-size: 16px;
			}
			&:hover {
				background: #f0f0f0;
			}
			&.active {
				background: #e1f1fe;
				color: #0078d7;
			}
		}
	}
	.ma-main {
		flex: 1;
		display: flex;
		min-width: 0;
		.mail-list {
			width: 260px;
			border-right: 1px solid #eee;
			overflow-y: auto;
			.mail-row {
				padding: 12px 14px;
				border-bottom: 1px solid #f4f4f4;
				cursor: pointer;
				.m-from {
					font-weight: 600;
					font-size: 13px;
				}
				.m-sub {
					color: #666;
					font-size: 12px;
					margin: 3px 0;
				}
				.m-time {
					color: #aaa;
					font-size: 11px;
				}
				&:hover {
					background: #f7fafd;
				}
				&.selected {
					background: #e1f1fe;
				}
			}
		}
		.mail-pane {
			flex: 1;
			padding: 24px;
			.mail-detail {
				h3 {
					color: #222;
					margin-bottom: 8px;
				}
				.m-meta {
					font-size: 12px;
					color: #888;
					margin-bottom: 16px;
				}
				p {
					font-size: 14px;
					line-height: 1.7;
					color: #444;
				}
			}
			.empty {
				color: #bbb;
				padding: 40px;
			}
		}
	}
	.cal {
		padding: 24px;
		.cal-compact {
			max-width: 480px;
			.cal-head {
				display: flex;
				justify-content: space-between;
				font-size: 16px;
				font-weight: 600;
				margin-bottom: 10px;
				.cal-nav button {
					border: none;
					background: transparent;
					font-size: 18px;
					cursor: pointer;
				}
			}
			.cal-week,
			.cal-days {
				display: grid;
				grid-template-columns: repeat(7, 1fr);
				text-align: center;
				gap: 2px;
			}
			.cal-week {
				color: #999;
				font-size: 12px;
				padding: 6px 0;
			}
			.cal-days {
				.day {
					padding: 8px 0;
					font-size: 13px;
					border-radius: 4px;
					&.today {
						background: #0078d7;
						color: #fff;
						font-weight: 600;
					}
					&.fill {
						visibility: hidden;
					}
				}
			}
		}
	}
	.contact-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px;
		padding: 20px;
		align-content: start;
		.contact-card {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 6px;
			padding: 18px;
			border: 1px solid #f0f0f0;
			border-radius: 8px;
			.avatar {
				width: 48px;
				height: 48px;
				border-radius: 50%;
				background: #0078d7;
				color: #fff;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 20px;
			}
			.cname {
				font-weight: 600;
				font-size: 14px;
			}
			.cmail {
				font-size: 11px;
				color: #999;
			}
		}
	}
}
</style>
