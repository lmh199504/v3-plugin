<template>
	<div class="settings">
		<div class="set-head">
			<button v-if="active" class="back-btn" @click="active = ''">
				‹ {{ $t('返回') }}
			</button>
			<span class="set-title"
				>{{ $t('Windows设置') }}{{ active ? ' · ' + activeTitle : '' }}</span
			>
			<div class="search">
				<input :placeholder="$t('查找设置')" />
			</div>
		</div>
		<div class="set-body">
			<!-- 左侧分类栏 -->
			<div class="set-nav">
				<div
					v-for="cat in categories"
					:key="cat.key"
					class="nav-item"
					:class="{ active: active === cat.key }"
					@click="active = cat.key"
				>
					<span class="nav-ico">{{ cat.icon }}</span>
					<span>{{ cat.title }}</span>
				</div>
			</div>

			<!-- 右侧内容 -->
			<div class="set-content">
				<!-- 首页网格 -->
				<div v-if="!active" class="grid">
					<div
						v-for="cat in categories"
						:key="cat.key"
						class="card"
						@click="active = cat.key"
					>
						<span class="card-ico">{{ cat.icon }}</span>
						<div class="card-info">
							<div class="card-title">{{ cat.title }}</div>
							<div class="card-desc">{{ cat.desc }}</div>
						</div>
					</div>
				</div>

				<!-- 个性化：壁纸 -->
				<div v-else-if="active === 'personal'">
					<h3>{{ $t('壁纸') }}</h3>
					<div class="wall-grid">
						<div
							v-for="w in walls"
							:key="w.url"
							class="wall"
							:class="{ active: bgImg === w.url }"
							@click="setWallpaper(w)"
						>
							<img :src="w.url" alt="" />
							<span>{{ $t(w.name) }}</span>
						</div>
						<!-- 本地自定义壁纸预览 -->
						<div
							v-if="bgImg && !walls.some(w => w.url === bgImg)"
							class="wall active"
						>
							<img :src="bgImg" alt="" />
							<span>{{ $t('自定义') }}</span>
						</div>
					</div>
					<!-- 选择本地图片 -->
					<div class="wall-upload">
						<input
							ref="bgFileRef"
							type="file"
							accept="image/*"
							hidden
							@change="onBgFile"
						/>
						<button class="upload-btn" @click="bgFileRef?.click()">
							<svg
								class="upload-icon"
								viewBox="0 0 24 24"
								width="18"
								height="18"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M12 16V4" />
								<path d="M6 10l6-6 6 6" />
								<path d="M4 20h16" />
							</svg>
							<span>{{ $t('浏览本地图片') }}</span>
						</button>
					</div>
					<!-- 背景展示方式（契合度） -->
					<div class="row-item">
						<span>{{ $t('选择契合度') }}</span>
						<select
							class="fit-select"
							:value="systemStore.bgFit"
							@change="onFitChange"
						>
							<option value="fill">{{ $t('填充') }}</option>
							<option value="fit">{{ $t('适应') }}</option>
							<option value="stretch">{{ $t('拉伸') }}</option>
							<option value="tile">{{ $t('平铺') }}</option>
							<option value="center">{{ $t('居中') }}</option>
							<option value="span">{{ $t('跨越') }}</option>
						</select>
					</div>
					<h3>{{ $t('强调色') }}</h3>
					<div class="color-row">
						<div
							v-for="c in colors"
							:key="c"
							class="color-swatch"
							:class="{ active: accent === c }"
							:style="{ background: c }"
							@click="setAccent(c)"
						></div>
					</div>
					<h3>{{ $t('应用模式') }}</h3>
					<div class="row-item">
						<span>{{ $t('深色模式') }}</span>
						<label class="switch"
							><input
								type="checkbox"
								:checked="systemStore.theme === 'dark'"
								@change="systemStore.toggleTheme()" /><span
								class="slider"
							></span
						></label>
					</div>
				</div>

				<!-- 系统：通知与显示 -->
				<div v-else-if="active === 'system'">
					<h3>{{ $t('显示') }}</h3>
					<div class="row-item">
						<span>{{ $t('窗口动画效果') }}</span>
						<label class="switch"
							><input type="checkbox" checked /><span class="slider"></span
						></label>
					</div>
					<h3>{{ $t('通知') }}</h3>
					<div class="row-item">
						<span>{{ $t('获取来自应用的通知') }}</span>
						<label class="switch"
							><input type="checkbox" checked /><span class="slider"></span
						></label>
					</div>
				</div>

				<!-- 设备 -->
				<div v-else-if="active === 'device'">
					<div class="device-body">
						<div class="device-nav">
							<div
								v-for="d in devicePages"
								:key="d.key"
								class="device-nav-item"
								:class="{ active: devicePage === d.key }"
								@click="devicePage = d.key"
							>
								{{ $t(d.title) }}
							</div>
						</div>
						<div class="device-content">
							<!-- 蓝牙 -->
							<template v-if="devicePage === 'bt'">
								<div class="row-item">
									<span>{{ $t('蓝牙') }}</span>
									<label class="switch"
										><input
											type="checkbox"
											:checked="systemStore.bluetoothOn"
											@change="systemStore.toggleBluetooth()" /><span
											class="slider"
										></span
									></label>
								</div>
								<p v-if="systemStore.bluetoothOn" class="device-tip">
									{{ $t('现在可以被设备发现了。') }}
								</p>
							</template>

							<!-- 打印机和扫描仪 -->
							<template v-else-if="devicePage === 'printer'">
								<div class="printer-add">+ {{ $t('添加打印机或扫描仪') }}</div>
								<div v-for="p in printers" :key="p" class="printer-item">
									<span>{{ p }}</span>
									<span class="printer-status">{{ $t('就绪') }}</span>
								</div>
							</template>

							<!-- 鼠标 -->
							<template v-else-if="devicePage === 'mouse'">
								<div class="row-item">
									<span>{{ $t('选择主按钮') }}</span>
									<select class="fit-select" v-model="mousePrimary">
										<option value="left">{{ $t('左') }}</option>
										<option value="right">{{ $t('右') }}</option>
									</select>
								</div>
								<div class="row-item">
									<span>{{ $t('每次滚动的行数') }}</span>
									<input
										type="range"
										min="1"
										max="50"
										v-model.number="scrollLines"
									/>
								</div>
							</template>

							<!-- 触摸板 -->
							<template v-else-if="devicePage === 'touchpad'">
								<div class="row-item">
									<span>{{ $t('触摸板灵敏度') }}</span>
									<select class="fit-select" v-model="touchSens">
										<option value="low">{{ $t('低') }}</option>
										<option value="mid">{{ $t('中') }}</option>
										<option value="high">{{ $t('高') }}</option>
									</select>
								</div>
								<div class="row-item">
									<span>{{ $t('双指滚动') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="twoFingerScroll" /><span
											class="slider"
										></span
									></label>
								</div>
							</template>

							<!-- 自动播放 -->
							<template v-else-if="devicePage === 'autoplay'">
								<div class="row-item">
									<span>{{ $t('所有媒体和设备使用自动播放') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="autoplay" /><span
											class="slider"
										></span
									></label>
								</div>
								<div class="row-item">
									<span>{{ $t('可移动驱动器') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="autoplayRemovable" /><span
											class="slider"
										></span
									></label>
								</div>
							</template>

							<!-- USB -->
							<template v-else>
								<div class="row-item">
									<span>{{ $t('USB 连接通知') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="usbNotify" /><span
											class="slider"
										></span
									></label>
								</div>
								<div class="row-item">
									<span>{{ $t('电池电量过低时通知') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="usbBattery" /><span
											class="slider"
										></span
									></label>
								</div>
							</template>
						</div>
					</div>
				</div>

				<!-- 手机 -->
				<div v-else-if="active === 'phone'">
					<div class="phone-hero">
						<div class="phone-hero-icon">📱</div>
						<div class="phone-hero-info">
							<h3>{{ $t('你的手机') }}</h3>
							<p>
								{{
									$t(
										'链接你的 Android 或 iPhone 设备，即可在此查看照片、发送短信并同步通知。'
									)
								}}
							</p>
						</div>
						<button class="phone-add-btn" @click="addPhone">
							{{ $t('添加手机') }}
						</button>
					</div>

					<h3>{{ $t('链接到 Windows') }}</h3>
					<div class="phone-link-row">
						<div class="qr-shell">
							<div class="qr-grid">
								<div
									v-for="n in 36"
									:key="n"
									class="qr-cell"
									:class="{ dark: qrPattern(n) }"
								></div>
							</div>
						</div>
						<div class="phone-link-info">
							<p>
								{{
									$t('在手机上打开「链接到 Windows」应用，扫描二维码完成配对。')
								}}
							</p>
							<div class="phone-steps">
								<p>{{ $t('1. 在手机应用商店下载「链接到 Windows」') }}</p>
								<p>{{ $t('2. 打开应用并扫描左侧二维码') }}</p>
								<p>{{ $t('3. 按提示完成权限授权') }}</p>
							</div>
						</div>
					</div>

					<template v-if="phones.length">
						<h3>{{ $t('已链接的手机') }}</h3>
						<div v-for="p in phones" :key="p.name" class="phone-item">
							<span class="phone-os-badge">{{
								p.os === 'android' ? 'Android' : 'iOS'
							}}</span>
							<div class="phone-item-info">
								<span class="phone-name">{{ p.name }}</span>
								<span class="phone-status">{{
									p.connected ? $t('已连接') : $t('未连接')
								}}</span>
							</div>
							<button class="phone-unlink" @click="unlinkPhone(p)">
								{{ $t('取消链接') }}
							</button>
						</div>
					</template>
				</div>

				<!-- 网络和 Internet -->
				<div v-else-if="active === 'network'">
					<div class="device-body">
						<div class="device-nav">
							<div
								v-for="n in networkPages"
								:key="n.key"
								class="device-nav-item"
								:class="{ active: networkPage === n.key }"
								@click="networkPage = n.key"
							>
								{{ $t(n.title) }}
							</div>
						</div>
						<div class="device-content">
							<!-- 状态 -->
							<template v-if="networkPage === 'status'">
								<div class="net-status-card">
									<div class="net-status-icon">🌐</div>
									<div class="net-status-info">
										<span class="net-status-title">{{
											systemStore.wifiOn ? 'Home-WiFi-5G' : $t('未连接')
										}}</span>
										<span class="net-status-desc">{{
											systemStore.wifiOn
												? $t('已连接，安全')
												: $t('没有 Internet 连接')
										}}</span>
									</div>
									<div class="net-usage">
										<span>{{ $t('数据使用量（最近 30 天）') }}</span>
										<strong>12.4 GB</strong>
									</div>
								</div>
								<div class="row-item">
									<span>{{ $t('更改连接属性') }}</span>
									<button class="net-link-btn">{{ $t('编辑') }}</button>
								</div>
								<div class="row-item">
									<span>{{ $t('网络疑难解答') }}</span>
									<button class="net-link-btn">{{ $t('疑难解答') }}</button>
								</div>
							</template>

							<!-- WLAN -->
							<template v-else-if="networkPage === 'wlan'">
								<div class="row-item">
									<span>{{ $t('WLAN') }}</span>
									<label class="switch"
										><input
											type="checkbox"
											:checked="systemStore.wifiOn"
											@change="systemStore.toggleWifi()" /><span
											class="slider"
										></span
									></label>
								</div>
								<div class="row-item">
									<span>{{ $t('飞行模式') }}</span>
									<label class="switch"
										><input
											type="checkbox"
											:checked="systemStore.airplaneOn"
											@change="systemStore.toggleAirplane()" /><span
											class="slider"
										></span
									></label>
								</div>
								<template v-if="systemStore.wifiOn">
									<h3>{{ $t('显示可用网络') }}</h3>
									<div
										v-for="w in wifiNetworks"
										:key="w.ssid"
										class="wifi-item"
									>
										<span class="wifi-signal">{{
											'▮'.repeat(w.strength) + '▯'.repeat(4 - w.strength)
										}}</span>
										<span class="wifi-ssid">{{ w.ssid }}</span>
										<span v-if="w.connected" class="wifi-connected">{{
											$t('已连接，安全')
										}}</span>
									</div>
								</template>
								<p v-else class="device-tip">
									{{ $t('WLAN 已关闭，无法显示可用网络。') }}
								</p>
							</template>

							<!-- 以太网 -->
							<template v-else-if="networkPage === 'eth'">
								<div class="row-item">
									<span>{{ $t('以太网') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="ethernetOn" /><span
											class="slider"
										></span
									></label>
								</div>
								<h3>{{ $t('显示可用网络') }}</h3>
								<p class="device-tip">{{ $t('未插入网线。') }}</p>
							</template>

							<!-- VPN -->
							<template v-else-if="networkPage === 'vpn'">
								<div class="printer-add">+ {{ $t('添加 VPN 连接') }}</div>
								<div v-for="v in vpns" :key="v.name" class="wifi-item">
									<span class="wifi-ssid">{{ $t(v.name) }}</span>
									<span class="wifi-connected">{{
										v.connected ? $t('已连接') : $t('未连接')
									}}</span>
								</div>
							</template>

							<!-- 代理 -->
							<template v-else-if="networkPage === 'proxy'">
								<div class="row-item">
									<span>{{ $t('自动检测设置') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="autoDetect" /><span
											class="slider"
										></span
									></label>
								</div>
								<div class="row-item">
									<span>{{ $t('使用设置脚本') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="useScript" /><span
											class="slider"
										></span
									></label>
								</div>
								<div class="row-item">
									<span>{{ $t('使用代理服务器') }}</span>
									<label class="switch"
										><input type="checkbox" v-model="useProxy" /><span
											class="slider"
										></span
									></label>
								</div>
								<template v-if="useProxy">
									<div class="row-item">
										<span>{{ $t('代理地址') }}</span>
										<input
											class="net-input"
											v-model="proxyAddr"
											:placeholder="$t('例如 http://127.0.0.1')"
										/>
									</div>
									<div class="row-item">
										<span>{{ $t('端口') }}</span>
										<input
											class="net-input"
											v-model="proxyPort"
											placeholder="8080"
										/>
									</div>
								</template>
							</template>

							<!-- 拨号 -->
							<template v-else>
								<div class="printer-add">+ {{ $t('设置新连接') }}</div>
								<p class="device-tip">{{ $t('此设备未配置拨号连接。') }}</p>
							</template>
						</div>
					</div>
				</div>

				<!-- 应用 -->
				<div v-else-if="active === 'app'">
					<div class="device-body">
						<div class="device-nav">
							<div
								v-for="n in appPages"
								:key="n.key"
								class="device-nav-item"
								:class="{ active: appPage === n.key }"
								@click="appPage = n.key"
							>
								{{ $t(n.title) }}
							</div>
						</div>
						<div class="device-content">
							<!-- 应用和功能 -->
							<template v-if="appPage === 'features'">
								<p class="device-tip">
									{{
										$t(
											'列出当前模拟会话中的全部应用，卸载后磁贴将从开始菜单消失。'
										)
									}}
								</p>
								<div
									v-for="a in installedList"
									:key="a.appName"
									class="app-fn-item"
								>
									<img class="app-fn-logo" :src="a.logo" alt="" />
									<div class="app-fn-info">
										<span class="app-fn-name">{{ a.appName }}</span>
										<span class="app-fn-size">{{ a.size }}</span>
									</div>
									<button class="net-link-btn danger" @click="uninstall(a)">
										{{ $t('卸载') }}
									</button>
								</div>
								<p v-if="!installedList.length" class="device-tip">
									{{ $t('所有应用均已卸载。') }}
								</p>
							</template>

							<!-- 默认应用 -->
							<template v-else-if="appPage === 'default'">
								<div class="row-item" v-for="d in defaults" :key="d.key">
									<span>{{ $t(d.title) }}</span>
									<select class="fit-select" v-model="d.value">
										<option v-for="o in d.options" :key="o">{{ $t(o) }}</option>
									</select>
								</div>
							</template>

							<!-- 可选功能 -->
							<template v-else-if="appPage === 'optional'">
								<div class="printer-add">+ {{ $t('添加功能') }}</div>
								<div class="row-item">
									<span>{{ $t('已安装功能') }}</span>
									<span>{{
										$t('{n} 项', { n: optionalFeatures.length })
									}}</span>
								</div>
								<div v-for="f in optionalFeatures" :key="f" class="app-fn-item">
									<span class="app-fn-name">{{ $t(f) }}</span>
								</div>
							</template>

							<!-- 启动 -->
							<template v-else>
								<p class="device-tip">
									{{ $t('关闭开机自启动应用可提升启动速度。') }}
								</p>
								<div v-for="a in startupList" :key="a.name" class="row-item">
									<span>{{ $t(a.name) }}</span>
									<label class="switch"
										><input type="checkbox" v-model="a.on" /><span
											class="slider"
										></span
									></label>
								</div>
							</template>
						</div>
					</div>
				</div>

				<!-- 通用分类：账户/时间和语言/游戏/轻松使用/搜索/隐私/更新和安全 -->
				<div v-else-if="subPagesFor(active)">
					<div class="device-body">
						<div class="device-nav">
							<div
								v-for="p in subPagesFor(active)"
								:key="p.key"
								class="device-nav-item"
								:class="{ active: subPageKey(active) === p.key }"
								@click="subPage = p.key"
							>
								{{ $t(p.title) }}
							</div>
						</div>
						<div class="device-content">
							<!-- 账户：你的信息头像卡 -->
							<template
								v-if="active === 'account' && subPageKey(active) === 'info'"
							>
								<div class="acct-card">
									<div class="acct-avatar">
										{{ (userStore.name || 'U').slice(0, 1) }}
									</div>
									<div class="acct-info">
										<span class="acct-name">{{ userStore.name }}</span>
										<span class="acct-mail"
											>simulation\user{{ $t('（本地模拟账户）') }}</span
										>
									</div>
									<button class="phone-add-btn">
										{{ $t('使用 Microsoft 账户登录') }}
									</button>
								</div>
							</template>

							<!-- 时间：当前时间快照卡 -->
							<template
								v-if="active === 'time' && subPageKey(active) === 'date'"
							>
								<div class="net-status-card">
									<div class="net-status-icon">🕐</div>
									<div class="net-status-info">
										<span class="net-status-title">{{ nowTime }}</span>
										<span class="net-status-desc">{{ nowDate }}</span>
									</div>
								</div>
							</template>

							<!-- 更新：状态卡 -->
							<template
								v-if="active === 'update' && subPageKey(active) === 'wu'"
							>
								<div class="net-status-card">
									<div class="net-status-icon">✅</div>
									<div class="net-status-info">
										<span class="net-status-title">{{
											$t('你使用的是最新版本')
										}}</span>
										<span class="net-status-desc">{{
											$t('上次检查时间：{time}', { time: $t(lastCheck) })
										}}</span>
									</div>
									<button class="phone-add-btn" @click="checkUpdate">
										{{ $t('检查更新') }}
									</button>
								</div>
							</template>

							<!-- 更新：安全中心保护区域 -->
							<template
								v-if="active === 'update' && subPageKey(active) === 'sec'"
							>
								<div v-for="z in securityZones" :key="z" class="row-item">
									<span>{{ $t(z) }}</span>
									<span class="sec-ok">✓ {{ $t('无需操作') }}</span>
								</div>
							</template>

							<!-- 通用行渲染 -->
							<div
								v-for="row in subRowsFor(active)"
								:key="row.label"
								class="row-item"
							>
								<span v-if="row.kind !== 'button'">{{ $t(row.label) }}</span>
								<label v-if="row.kind === 'switch'" class="switch"
									><input type="checkbox" v-model="row.value" /><span
										class="slider"
									></span
								></label>
								<label v-else-if="row.kind === 'storeSwitch'" class="switch"
									><input
										type="checkbox"
										:checked="storeVal(row)"
										@change="storeToggle(row)" /><span class="slider"></span
								></label>
								<select
									v-else-if="row.kind === 'select'"
									class="fit-select"
									v-model="row.value"
								>
									<option v-for="o in row.options" :key="o">{{ $t(o) }}</option>
								</select>
								<button v-else-if="row.kind === 'button'" class="net-link-btn">
									{{ $t(row.label) }}
								</button>
							</div>
						</div>
					</div>
				</div>

				<!-- 其它分类：占位描述 -->
				<div v-else>
					<h3>{{ activeTitle }}</h3>
					<p class="placeholder">
						{{ $t('此设置为演示界面，交互将随版本逐步完善。') }}
					</p>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import {
	useSystemStore,
	useUserStore,
	useInstallAppStore,
} from '@/newTab/store';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import i18n from '@/newTab/i18n';

const systemStore = useSystemStore();
const userStore = useUserStore();
const installAppStore = useInstallAppStore();
const { bgImg, customWalls } = storeToRefs(systemStore);

const { t } = useI18n();

/** 窗口应用参数（LoadApp 注入）：settingPage 指定打开时定位的分类页（如账户） */
const props = defineProps<{ appItem?: { settingPage?: string } }>();

const active = ref(props.appItem?.settingPage || '');
// 已打开的设置窗口再次从开始菜单定位（如账户页）→ 跟随切换
watch(
	() => props.appItem?.settingPage,
	page => {
		if (page) active.value = page;
	}
);

// ---------- 设备页 ----------
const devicePage = ref('bt');
const devicePages = [
	{ key: 'bt', title: '蓝牙' },
	{ key: 'printer', title: '打印机和扫描仪' },
	{ key: 'mouse', title: '鼠标' },
	{ key: 'touchpad', title: '触摸板' },
	{ key: 'autoplay', title: '自动播放' },
	{ key: 'usb', title: 'USB' },
];
const printers = [
	'Microsoft Print to PDF',
	'Microsoft XPS Document Writer',
	'Fax',
];
const mousePrimary = ref('left');
const scrollLines = ref(3);
const touchSens = ref('mid');
const twoFingerScroll = ref(true);
const autoplay = ref(true);
const autoplayRemovable = ref(true);
const usbNotify = ref(true);
const usbBattery = ref(false);

// ---------- 手机页 ----------
interface IPhone {
	name: string;
	os: 'android' | 'ios';
	connected: boolean;
}
const phones = ref<IPhone[]>([
	{ name: 'Pixel 7', os: 'android', connected: true },
	{ name: 'iPhone 14', os: 'ios', connected: false },
]);
const addPhone = () => {
	phones.value.push({
		name: t('新手机') + ' ' + (phones.value.length + 1),
		os: 'android',
		connected: false,
	});
};
const unlinkPhone = (p: IPhone) => {
	phones.value = phones.value.filter(x => x !== p);
};
// 伪随机二维码视觉
const qrPattern = (n: number) => (n * 7 + 13) % 5 < 2;

// ---------- 网络和 Internet 页 ----------
const networkPage = ref('status');
const networkPages = [
	{ key: 'status', title: '状态' },
	{ key: 'wlan', title: 'WLAN' },
	{ key: 'eth', title: '以太网' },
	{ key: 'vpn', title: 'VPN' },
	{ key: 'proxy', title: '代理' },
	{ key: 'dial', title: '拨号' },
];
const wifiNetworks = ref([
	{ ssid: 'Home-WiFi-5G', strength: 4, connected: true },
	{ ssid: 'Office-Network', strength: 3, connected: false },
	{ ssid: 'CoffeeShop_Free', strength: 2, connected: false },
	{ ssid: 'Neighbor_2.4G', strength: 1, connected: false },
]);
const vpns = ref([{ name: '公司 VPN', connected: false }]);
const ethernetOn = ref(false);
const autoDetect = ref(true);
const useScript = ref(false);
const useProxy = ref(false);
const proxyAddr = ref('');
const proxyPort = ref('');

// ---------- 应用页 ----------
const appPage = ref('features');
const appPages = [
	{ key: 'features', title: '应用和功能' },
	{ key: 'default', title: '默认应用' },
	{ key: 'optional', title: '可选功能' },
	{ key: 'startup', title: '启动' },
];
const installedList = ref(
	installAppStore.appList.map(a => ({
		appName: a.appName,
		logo: a.logo,
		size: (a.appName.length * 7.3 + 8).toFixed(1) + ' MB',
	}))
);
const uninstall = (a: { appName: string }) => {
	installedList.value = installedList.value.filter(x => x !== a);
};
const defaults = ref([
	{
		key: 'browser',
		title: 'Web 浏览器',
		value: 'Edge（内置）',
		options: ['Edge（内置）', 'Chrome', 'Firefox'],
	},
	{
		key: 'mail',
		title: '电子邮件',
		value: '邮件',
		options: ['邮件', 'Outlook'],
	},
	{
		key: 'music',
		title: '音乐播放器',
		value: 'Groove 音乐',
		options: ['Groove 音乐', 'Windows Media Player'],
	},
	{
		key: 'photo',
		title: '照片查看器',
		value: '照片',
		options: ['照片', '画图'],
	},
	{
		key: 'video',
		title: '视频播放器',
		value: '电影和电视',
		options: ['电影和电视'],
	},
]);
const optionalFeatures = ref([
	'记事本',
	'画图',
	'写字板',
	'Windows Media Player',
]);
const startupList = ref([
	{ name: 'OneDrive', on: true },
	{ name: 'Windows 安全中心', on: true },
	{ name: 'Groove 音乐', on: false },
]);

// ---------- 通用子页分类（账户/时间语言/游戏/轻松使用/搜索/隐私/更新安全） ----------
interface ISubRow {
	kind: 'switch' | 'storeSwitch' | 'select' | 'text' | 'button';
	label: string;
	value?: any;
	options?: string[];
	storeKey?: 'wifiOn' | 'bluetoothOn' | 'airplaneOn';
	toggleName?: string;
}
interface ISubPage {
	key: string;
	title: string;
	rows: ISubRow[];
}
const swRow = (label: string, value = true): ISubRow => ({
	kind: 'switch',
	label,
	value,
});
const subPagesMap: Record<string, ISubPage[]> = reactive({
	account: [
		{
			key: 'info',
			title: '你的信息',
			rows: [
				swRow('在我的 Microsoft 账户上自动保存我的文件'),
				swRow('自动登录到应用'),
			],
		},
		{
			key: 'email',
			title: '电子邮件和账户',
			rows: [
				{ kind: 'button', label: '添加账户' },
				{ kind: 'text', label: 'simulation\\user — 工作或学校账户' },
			],
		},
		{
			key: 'signin',
			title: '登录选项',
			rows: [
				{ kind: 'button', label: '设置 Windows Hello' },
				{ kind: 'button', label: '更改 PIN' },
				swRow('需要登录', true),
			],
		},
		{
			key: 'family',
			title: '家庭和其他用户',
			rows: [{ kind: 'button', label: '添加家庭成员' }],
		},
	],
	time: [
		{
			key: 'date',
			title: '日期和时间',
			rows: [
				swRow('自动设置时间'),
				swRow('自动设置时区', false),
				{
					kind: 'select',
					label: '时区',
					value: '(UTC+08:00) 北京',
					options: ['(UTC+08:00) 北京', '(UTC+09:00) 东京', '(UTC+00:00) 伦敦'],
				},
			],
		},
		{
			key: 'region',
			title: '区域',
			rows: [
				{
					kind: 'select',
					label: '国家或地区',
					value: '中国',
					options: ['中国', '美国', '日本'],
				},
				{ kind: 'text', label: '区域格式：中文（简体，中国）' },
			],
		},
		{
			key: 'lang',
			title: '语言',
			rows: [
				{
					kind: 'select',
					label: 'Windows 显示语言',
					value:
						localStorage.getItem('lang') === 'en'
							? 'English (US)'
							: '中文（简体）',
					options: ['中文（简体）', 'English (US)'],
				},
				{ kind: 'button', label: '添加首选语言' },
				{ kind: 'text', label: '首选语言：中文（简体）' },
			],
		},
	],
	game: [
		{
			key: 'bar',
			title: 'Game Bar',
			rows: [
				swRow('使用 Game Bar 录制游戏剪辑、屏幕截图和广播'),
				{ kind: 'text', label: '快捷键：Win + G 打开 Game Bar' },
			],
		},
		{
			key: 'capture',
			title: '捕获',
			rows: [
				swRow('后台录制', false),
				{
					kind: 'select',
					label: '录制的视频帧率',
					value: '30 fps',
					options: ['30 fps', '60 fps'],
				},
				swRow('录制时捕获音频'),
			],
		},
		{ key: 'mode', title: '游戏模式', rows: [swRow('游戏模式')] },
	],
	easy: [
		{
			key: 'nar',
			title: '讲述人',
			rows: [
				swRow('讲述人', false),
				{
					kind: 'select',
					label: '讲述人语速',
					value: '中',
					options: ['慢', '中', '快'],
				},
			],
		},
		{
			key: 'mag',
			title: '放大镜',
			rows: [
				swRow('放大镜', false),
				{
					kind: 'select',
					label: '缩放增量',
					value: '200%',
					options: ['100%', '200%', '400%'],
				},
			],
		},
		{ key: 'contrast', title: '高对比度', rows: [swRow('高对比度', false)] },
		{
			key: 'pointer',
			title: '鼠标指针',
			rows: [
				{
					kind: 'select',
					label: '指针大小',
					value: '中',
					options: ['小', '中', '大'],
				},
				{
					kind: 'select',
					label: '指针颜色',
					value: '白色',
					options: ['白色', '黑色', '反转'],
				},
			],
		},
	],
	search: [
		{
			key: 'perm',
			title: '权限和历史记录',
			rows: [
				{
					kind: 'select',
					label: '安全搜索',
					value: '中等',
					options: ['关闭', '中等', '严格'],
				},
				swRow('云内容搜索'),
				swRow('历史记录'),
			],
		},
		{
			key: 'win',
			title: '搜索 Windows',
			rows: [
				{
					kind: 'select',
					label: '查找我的文件',
					value: '经典',
					options: ['经典', '增强'],
				},
			],
		},
	],
	privacy: [
		{
			key: 'loc',
			title: '位置',
			rows: [swRow('允许访问此设备上的位置'), swRow('允许应用访问位置')],
		},
		{
			key: 'cam',
			title: '摄像头',
			rows: [swRow('允许访问此设备上的摄像头'), swRow('允许应用访问摄像头')],
		},
		{
			key: 'mic',
			title: '麦克风',
			rows: [swRow('允许访问此设备上的麦克风'), swRow('允许应用访问麦克风')],
		},
		{ key: 'radio', title: '广播', rows: [swRow('允许应用控制广播', false)] },
	],
	update: [
		{
			key: 'wu',
			title: 'Windows 更新',
			rows: [{ kind: 'text', label: '更新历史记录：无待安装更新' }],
		},
		{ key: 'del', title: '传递优化', rows: [swRow('允许从其他电脑下载')] },
		{ key: 'sec', title: 'Windows 安全中心', rows: [swRow('定期扫描威胁')] },
		{
			key: 'backup',
			title: '备份',
			rows: [{ kind: 'button', label: '使用文件历史记录进行备份' }],
		},
	],
});

const subPage = ref('');
const subPagesFor = (cat: string) => subPagesMap[cat];

// 语言切换真实联动：时间和语言 → 语言 → Windows 显示语言
watch(
	() => {
		const row = subPagesMap.time
			?.find(p => p.key === 'lang')
			?.rows.find(r => r.label === 'Windows 显示语言');
		return row?.value;
	},
	v => {
		const locale = v === 'English (US)' ? 'en' : 'zh';
		i18n.global.locale.value = locale;
		localStorage.setItem('lang', locale);
	}
);
const subPageKey = (cat: string) => {
	const pages = subPagesFor(cat);
	if (!pages) return '';
	return pages.some(p => p.key === subPage.value)
		? subPage.value
		: pages[0].key;
};
const subRowsFor = (cat: string) => {
	const pages = subPagesFor(cat);
	return pages?.find(p => p.key === subPageKey(cat))?.rows ?? [];
};
const storeVal = (row: ISubRow) =>
	row.storeKey ? (systemStore as any)[row.storeKey] : false;
const storeToggle = (row: ISubRow) => {
	if (row.toggleName) (systemStore as any)[row.toggleName]();
};

// 更新状态卡与时间快照
const lastCheck = ref('今天');
const checkUpdate = () => {
	lastCheck.value = '刚刚';
};
const securityZones = [
	'病毒和威胁防护',
	'防火墙和网络保护',
	'应用和浏览器控制',
	'设备安全性',
	'账户保护',
];
const nowSnapshot = new Date();
const nowTime = nowSnapshot.toTimeString().slice(0, 8);
const nowDate = computed(() =>
	nowSnapshot.toLocaleDateString(
		i18n.global.locale.value === 'en' ? 'en-US' : 'zh-CN',
		{
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			weekday: 'long',
		}
	)
);

// 打开设置页时，从 IndexedDB 恢复已保存的自定义壁纸
onMounted(() => {
	systemStore.refreshCustomWalls();
});

const categories = computed(() => [
	{ key: 'system', title: t('系统'), desc: t('显示通知电源'), icon: '🖥️' },
	{ key: 'device', title: t('设备'), desc: t('蓝牙打印机鼠标'), icon: '🎧' },
	{ key: 'phone', title: t('手机'), desc: t('连接手机'), icon: '📱' },
	{
		key: 'network',
		title: t('网络和Internet'),
		desc: t('WLANVPN飞行模式'),
		icon: '🌐',
	},
	{ key: 'personal', title: t('个性化'), desc: t('背景锁屏颜色'), icon: '🎨' },
	{ key: 'app', title: t('应用'), desc: t('卸载默认值'), icon: '📦' },
	{ key: 'account', title: t('账户'), desc: t('你的账户电子邮件'), icon: '👤' },
	{ key: 'time', title: t('时间和语言'), desc: t('日期区域语言'), icon: '🕐' },
	{ key: 'game', title: t('游戏'), desc: t('GameBar捕获'), icon: '🎮' },
	{ key: 'easy', title: t('轻松使用'), desc: t('讲述人放大镜'), icon: '♿' },
	{ key: 'search', title: t('搜索'), desc: t('查找文件权限'), icon: '🔍' },
	{ key: 'privacy', title: t('隐私'), desc: t('位置摄像头'), icon: '🔒' },
	{
		key: 'update',
		title: t('更新和安全'),
		desc: t('Windows更新恢复'),
		icon: '🔄',
	},
]);

const activeTitle = computed(
	() => categories.value.find(c => c.key === active.value)?.title || ''
);

// 内置预设壁纸
const presetWalls = [
	{
		name: '默认',
		url: new URL('@/newTab/assets/desktop_bg.jpg', import.meta.url).href,
	},
	{
		name: '背景2',
		url: new URL('@/newTab/images/bg.jpg', import.meta.url).href,
	},
];

// 壁纸列表 = 内置预设 + 用户自定义（IndexedDB 持久化，常驻、可切换）
const walls = computed(() => [
	...presetWalls,
	...customWalls.value.map((w, i) => ({
		id: w.id,
		name: `${t('自定义')} ${i + 1}`,
		url: w.dataUrl,
	})),
]);

const setWallpaper = (w: { url: string }) => {
	systemStore.setBgImg(w.url);
};

const onFitChange = (e: Event) => {
	const v = (e.target as HTMLSelectElement).value as
		'fill' | 'fit' | 'stretch' | 'tile' | 'center' | 'span';
	systemStore.setBgFit(v);
};

// ---------- 本地图片壁纸 ----------
const bgFileRef = ref<HTMLInputElement>();

// 压缩图片，避免 dataURL 撑爆 localStorage
// 最长边 1600、jpeg 0.8：在保真度与存储体积间折中，
// 一张 1600px 壁纸的 base64 通常控制在 ~1MB 内，避免超出 5MB 配额
const compressImage = (dataUrl: string): Promise<string> => {
	return new Promise(resolve => {
		const img = new Image();
		img.onload = () => {
			const MAX = 1600;
			const scale = Math.min(1, MAX / Math.max(img.width, img.height));
			const canvas = document.createElement('canvas');
			canvas.width = Math.round(img.width * scale);
			canvas.height = Math.round(img.height * scale);
			const ctx = canvas.getContext('2d');
			if (!ctx) {
				resolve(dataUrl);
				return;
			}
			ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
			resolve(canvas.toDataURL('image/jpeg', 0.8));
		};
		img.onerror = () => resolve(dataUrl);
		img.src = dataUrl;
	});
};

const onBgFile = async (e: Event) => {
	const input = e.target as HTMLInputElement;
	const file = input.files?.[0];
	if (!file) return;
	const raw = await new Promise<string>(res => {
		const r = new FileReader();
		r.onload = () => res(r.result as string);
		r.readAsDataURL(file);
	});
	const url = await compressImage(raw);
	// 新增的壁纸会追加到自定义列表（IndexedDB 持久化，旧图不移除）
	await systemStore.addCustomWall(url);
	await systemStore.refreshCustomWalls();
	systemStore.setBgImg(url);
	input.value = '';
};

const accent = ref(localStorage.getItem('accent') || '#0078d7');
if (localStorage.getItem('accent')) {
	document.documentElement.style.setProperty('--primary-color', accent.value);
}
const colors = [
	'#0078d7',
	'#10a050',
	'#e91123',
	'#ff8c00',
	'#7b2bd6',
	'#ffc107',
];
const setAccent = (c: string) => {
	accent.value = c;
	document.documentElement.style.setProperty('--primary-color', c);
	localStorage.setItem('accent', c);
};
</script>

<style scoped lang="less">
.settings {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: #fff;
	font-family: 'Segoe UI', 'Microsoft YaHei', sans-serif;
	.set-head {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 16px;
		border-bottom: 1px solid #e6e6e6;
		.back-btn {
			border: none;
			background: transparent;
			font-size: 14px;
			cursor: pointer;
			color: #0078d7;
		}
		.set-title {
			font-size: 16px;
			font-weight: 600;
			color: #222;
		}
		.search {
			margin-left: auto;
			input {
				border: 1px solid #ccc;
				border-radius: 4px;
				padding: 6px 10px;
				font-size: 13px;
				width: 220px;
				outline: none;
				&:focus {
					border-color: #0078d7;
				}
			}
		}
	}
	.set-body {
		flex: 1;
		display: flex;
		min-height: 0;
		.set-nav {
			width: 230px;
			background: #f6f6f6;
			border-right: 1px solid #e6e6e6;
			overflow-y: auto;
			padding: 8px 0;
			.nav-item {
				display: flex;
				align-items: center;
				gap: 12px;
				padding: 10px 20px;
				font-size: 13px;
				color: #333;
				cursor: pointer;
				.nav-ico {
					font-size: 16px;
				}
				&:hover {
					background: #fff;
				}
				&.active {
					background: #fff;
					border-left: 3px solid #0078d7;
					color: #0078d7;
				}
			}
		}
		.set-content {
			flex: 1;
			overflow-y: auto;
			padding: 20px 28px;
			h3 {
				font-size: 15px;
				margin: 14px 0 10px;
				color: #222;
			}
			.placeholder {
				color: #888;
				font-size: 13px;
			}
			.grid {
				display: grid;
				grid-template-columns: repeat(2, 1fr);
				gap: 6px;
				.card {
					display: flex;
					align-items: center;
					gap: 16px;
					padding: 16px;
					cursor: pointer;
					border-bottom: 1px solid #f0f0f0;
					.card-ico {
						font-size: 30px;
					}
					.card-title {
						font-size: 14px;
						color: #0078d7;
					}
					.card-desc {
						font-size: 12px;
						color: #888;
						margin-top: 4px;
					}
					&:hover {
						background: #eef7ff;
					}
				}
			}
			.wall-grid {
				display: flex;
				flex-wrap: wrap;
				gap: 14px;
				.wall {
					width: 140px;
					cursor: pointer;
					img {
						width: 100%;
						height: 88px;
						object-fit: cover;
						border-radius: 4px;
						border: 2px solid transparent;
					}
					span {
						font-size: 12px;
						color: #555;
					}
					&.active img {
						border-color: #0078d7;
					}
				}
			}
			.wall-upload {
				margin-top: 14px;
				.upload-btn {
					display: inline-flex;
					align-items: center;
					gap: 8px;
					padding: 8px 18px;
					font-size: 13px;
					color: #0078d7;
					background: #eaf3fb;
					border: 1px solid #d3e6f7;
					border-radius: 6px;
					cursor: pointer;
					font-family: inherit;
					transition: all 0.18s ease;
					.upload-icon {
						transition: transform 0.18s ease;
					}
					&:hover {
						color: #fff;
						background: #0078d7;
						border-color: #0078d7;
						.upload-icon {
							transform: translateY(-2px);
						}
					}
					&:active {
						background: #0063b1;
						border-color: #0063b1;
						transform: scale(0.97);
					}
					&:focus-visible {
						outline: 2px solid #0078d7;
						outline-offset: 2px;
					}
				}
			}
			.color-row {
				display: flex;
				gap: 10px;
				.color-swatch {
					width: 34px;
					height: 34px;
					border-radius: 8px;
					cursor: pointer;
					border: 2px solid transparent;
					&.active {
						border-color: #000;
					}
				}
			}
			.row-item {
				display: flex;
				justify-content: space-between;
				align-items: center;
				padding: 12px 0;
				border-bottom: 1px solid #f0f0f0;
				font-size: 13px;
				color: #333;
			}
			.fit-select {
				padding: 6px 10px;
				border: 1px solid #ccc;
				border-radius: 4px;
				font-size: 13px;
				color: #333;
				background: #fff;
				cursor: pointer;
				outline: none;
				&:focus {
					border-color: #0078d7;
				}
			}
			.device-body {
				display: flex;
				gap: 24px;
				.device-nav {
					width: 170px;
					flex-shrink: 0;
					border-right: 1px solid #f0f0f0;
					.device-nav-item {
						padding: 10px 12px;
						font-size: 13px;
						color: #333;
						cursor: pointer;
						border-left: 3px solid transparent;
						&:hover {
							background: #f6f6f6;
						}
						&.active {
							border-left-color: #0078d7;
							color: #0078d7;
							background: #fff;
						}
					}
				}
				.device-content {
					flex: 1;
					min-width: 0;
				}
			}
			.device-tip {
				font-size: 12px;
				color: #888;
				margin-top: 8px;
			}
			/* 应用和功能：卡片式应用条目（图标 + 名称/大小 + 操作按钮） */
			.app-fn-item {
				display: flex;
				align-items: center;
				gap: 12px;
				padding: 12px 14px;
				margin-bottom: 8px;
				background: #fff;
				border: 1px solid #e8e8e8;
				border-radius: 6px;
				transition:
					box-shadow 0.15s,
					border-color 0.15s;
				&:hover {
					border-color: #d5d5d5;
					box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
				}
				.app-fn-logo {
					width: 36px;
					height: 36px;
					border-radius: 8px;
					flex-shrink: 0;
				}
				.app-fn-info {
					flex: 1;
					min-width: 0;
					display: flex;
					flex-direction: column;
					gap: 2px;
				}
				.app-fn-name {
					font-size: 13px;
					color: #222;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}
				.app-fn-size {
					font-size: 12px;
					color: #888;
				}
			}
			/* 通用小按钮（网络/账户/应用等页的操作入口） */
			.net-link-btn {
				padding: 5px 14px;
				font-size: 12px;
				color: #333;
				background: #fff;
				border: 1px solid #c8c8c8;
				border-radius: 3px;
				cursor: pointer;
				transition: all 0.15s;
				&:hover {
					color: #0078d7;
					border-color: #0078d7;
					background: #f4faff;
				}
				&.danger {
					color: #c42b1c;
					&:hover {
						color: #fff;
						background: #c42b1c;
						border-color: #c42b1c;
					}
				}
			}
			.acct-card {
				display: flex;
				align-items: center;
				gap: 16px;
				padding: 18px;
				border: 1px solid #eee;
				border-radius: 8px;
				background: #fafbfc;
				margin-bottom: 6px;
				.acct-avatar {
					width: 56px;
					height: 56px;
					border-radius: 50%;
					background: #0078d7;
					color: #fff;
					font-size: 24px;
					display: flex;
					align-items: center;
					justify-content: center;
				}
				.acct-info {
					flex: 1;
					.acct-name {
						display: block;
						font-size: 15px;
						color: #222;
					}
					.acct-mail {
						font-size: 12px;
						color: #888;
					}
				}
			}
			.sec-ok {
				color: #10a050;
				font-size: 12px;
			}
			.printer-add {
				padding: 12px;
				border: 1px dashed #c6c6c6;
				border-radius: 4px;
				color: #0078d7;
				cursor: pointer;
				font-size: 13px;
				margin-bottom: 10px;
				&:hover {
					border-color: #0078d7;
					background: #f4faff;
				}
			}
			.printer-item {
				display: flex;
				justify-content: space-between;
				align-items: center;
				padding: 12px;
				border-bottom: 1px solid #f0f0f0;
				font-size: 13px;
				color: #333;
				.printer-status {
					color: #10a050;
					font-size: 12px;
				}
			}
			.phone-hero {
				display: flex;
				align-items: center;
				gap: 16px;
				padding: 18px;
				border: 1px solid #eee;
				border-radius: 8px;
				background: #fafbfc;
				margin-bottom: 6px;
				.phone-hero-icon {
					font-size: 40px;
				}
				.phone-hero-info {
					flex: 1;
					h3 {
						margin: 0 0 4px;
					}
					p {
						font-size: 12px;
						color: #888;
						margin: 0;
					}
				}
			}
			.phone-add-btn {
				padding: 8px 20px;
				color: #fff;
				background: #0078d7;
				border: none;
				border-radius: 4px;
				font-size: 13px;
				cursor: pointer;
				&:hover {
					background: #0063b1;
				}
			}
			.phone-link-row {
				display: flex;
				gap: 20px;
				padding: 14px 0;
				.qr-shell {
					padding: 10px;
					background: #fff;
					border: 1px solid #eee;
					border-radius: 6px;
				}
				.qr-grid {
					display: grid;
					grid-template-columns: repeat(6, 8px);
					grid-auto-rows: 8px;
					gap: 2px;
					.qr-cell {
						background: #fff;
						&.dark {
							background: #222;
						}
					}
				}
				.phone-link-info {
					flex: 1;
					font-size: 12px;
					color: #555;
					> p {
						margin: 0 0 8px;
					}
					.phone-steps {
						color: #888;
						line-height: 1.9;
						p {
							margin: 0;
						}
					}
				}
			}
			.phone-item {
				display: flex;
				align-items: center;
				gap: 12px;
				padding: 12px;
				border-bottom: 1px solid #f0f0f0;
				font-size: 13px;
				.phone-os-badge {
					padding: 2px 10px;
					font-size: 11px;
					color: #555;
					background: #f0f2f5;
					border-radius: 10px;
				}
				.phone-item-info {
					flex: 1;
					.phone-name {
						display: block;
						color: #333;
					}
					.phone-status {
						font-size: 12px;
						color: #10a050;
					}
				}
				.phone-unlink {
					padding: 4px 12px;
					font-size: 12px;
					color: #c42b1c;
					background: transparent;
					border: 1px solid #c42b1c;
					border-radius: 4px;
					cursor: pointer;
					&:hover {
						background: #fdf3f2;
					}
				}
			}
			.switch {
				position: relative;
				display: inline-block;
				width: 42px;
				height: 22px;
				input {
					opacity: 0;
					width: 0;
					height: 0;
				}
				.slider {
					position: absolute;
					inset: 0;
					background: #aaa;
					border-radius: 22px;
					cursor: pointer;
					transition: 0.2s;
					&::before {
						content: '';
						position: absolute;
						width: 18px;
						height: 18px;
						left: 2px;
						top: 2px;
						background: #fff;
						border-radius: 50%;
						transition: 0.2s;
					}
				}
				input:checked + .slider {
					background: #0078d7;
				}
				input:checked + .slider::before {
					transform: translateX(20px);
				}
			}
		}
	}
}
</style>
