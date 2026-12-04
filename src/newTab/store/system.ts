import type { ISystem, StatusMenuKey } from '@/newTab/model/system';
import { defineStore } from 'pinia';
import { getAllBg, addBg, removeBg } from './bgStore';
import { useAppStore } from './app';
import { useInstallAppStore } from './installedApp';
import {
	DEFAULT_TRAY_HIDDEN,
	DEFAULT_TRAY_PINNED,
	isWinTrayItem,
	winTrayId,
	winTrayName,
} from '@/newTab/utils/tray';

/** 托盘图标集合持久化（任务栏常驻 + 溢出弹窗两个有序列表） */
const persistTray = (pinned: string[], hidden: string[]) => {
	localStorage.setItem('trayPinned', JSON.stringify(pinned));
	localStorage.setItem('trayHidden', JSON.stringify(hidden));
};

export const useSystemStore = defineStore('system', {
	state: (): ISystem => ({
		showStart: false,
		statusBarHeight: 40,
		showSearch: false,
		bgImg: localStorage.getItem('bgImg') || '',
		bgFit: (localStorage.getItem('bgFit') as ISystem['bgFit']) || 'fill',
		/** 桌面图标大小：大 / 中 / 小 */
		desktopIconSize:
			(localStorage.getItem('desktopIconSize') as
				'large' | 'medium' | 'small') || 'medium',
		/** 桌面图标自动排列（按名称排序） */
		desktopAutoArrange: localStorage.getItem('desktopAutoArrange') !== '0',
		/** 桌面图标与网格对齐（关闭则自由摆放） */
		desktopGridAlign: localStorage.getItem('desktopGridAlign') !== '0',
		/** 是否显示桌面图标 */
		desktopIconsVisible: localStorage.getItem('desktopIconsVisible') !== '0',
		customWalls: [],
		zIndex: 100,
		showActionCenter: false,
		showTrayMenu: false,
		/** 「更多(^)」按钮右边缘距视口右侧距离（点开时记录，托盘弹窗贴按钮对齐） */
		trayAnchorRight: 0,
		/** 任务栏托盘常驻图标（拖拽进出弹窗，localStorage 持久化） */
		trayPinned: (() => {
			let pinned: string[] = DEFAULT_TRAY_PINNED;
			let hidden: string[] = DEFAULT_TRAY_HIDDEN;
			try {
				const v = JSON.parse(localStorage.getItem('trayPinned') || 'null');
				if (Array.isArray(v)) pinned = v;
			} catch {
				/* 忽略损坏数据 */
			}
			try {
				const v = JSON.parse(localStorage.getItem('trayHidden') || 'null');
				if (Array.isArray(v)) hidden = v;
			} catch {
				/* 忽略损坏数据 */
			}
			// 自愈：默认图标若在两个集合中都丢失（脏数据）→ 补回任务栏，避免图标"消失"
			const lost = DEFAULT_TRAY_PINNED.filter(
				n => !pinned.includes(n) && !hidden.includes(n)
			);
			if (lost.length) {
				pinned = [...pinned, ...lost];
				localStorage.setItem('trayPinned', JSON.stringify(pinned));
			}
			return pinned;
		})(),
		/** 托盘溢出弹窗中的图标 */
		trayHidden: (() => {
			try {
				const v = JSON.parse(localStorage.getItem('trayHidden') || 'null');
				if (Array.isArray(v)) return v;
			} catch {
				/* 忽略损坏数据 */
			}
			return DEFAULT_TRAY_HIDDEN;
		})(),
		/** 拖拽中的托盘图标名（dragend 清空；运行中应用项形如 win:窗口id） */
		dragTrayIcon: null as string | null,
		/** 音乐播放器关闭窗口时是否最小化到托盘（默认关闭即退出） */
		musicCloseToTray: localStorage.getItem('musicCloseToTray') === '1',
		/** 输入法状态：中 / 英（托盘「输入法」图标点击切换） */
		inputMethod: (localStorage.getItem('inputMethod') as '中' | '英') || '中',
		showTaskView: false,
		locked: false,
		theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
		showRunDialog: false,
		showAltTab: false,
		showClipboard: false,
		powerAction: '',
		volume: 70,
		muted: false,
		wifiOn: true,
		bluetoothOn: false,
		airplaneOn: false,
		showVolume: false,
		showNetwork: false,
		showCalendar: false,
		showNotifCenter: false,
		/** Toast 横幅（右下角，自动消失） */
		toast: null as { title: string; body: string } | null,
		/** 通知中心条目 */
		notifications: [] as {
			id: number;
			title: string;
			body: string;
			time: number;
		}[],
		pinnedApps: (() => {
			try {
				return JSON.parse(
					localStorage.getItem('pinnedApps') || '[]'
				) as string[];
			} catch {
				return [];
			}
		})(),
		/** 当前展开 Jump List 的任务栏图标 id（同时只允许一个） */
		openJumpAppId: null as string | null,
	}),
	actions: {
		/**
		 * 设置桌面背景图并持久化到 localStorage
		 * @param url 图片地址（预设图 URL 或自定义壁纸 DataURL）
		 */
		setBgImg(url: string) {
			this.bgImg = url;
			try {
				localStorage.setItem('bgImg', url);
			} catch {
				// 配额异常不影响内存中的当前背景
			}
		},
		/**
		 * 设置背景展示方式并持久化
		 */
		setBgFit(fit: ISystem['bgFit']) {
			this.bgFit = fit;
			localStorage.setItem('bgFit', fit);
		},
		/**
		 * 设置桌面图标大小（大/中/小）并持久化
		 */
		setIconSize(size: 'large' | 'medium' | 'small') {
			this.desktopIconSize = size;
			localStorage.setItem('desktopIconSize', size);
		},
		/**
		 * 切换桌面图标自动排列（按名称排序，关闭则使用手动拖拽顺序）并持久化
		 */
		setAutoArrange(on: boolean) {
			this.desktopAutoArrange = on;
			localStorage.setItem('desktopAutoArrange', on ? '1' : '0');
		},
		/**
		 * 切换桌面图标网格对齐（关闭则自由摆放）并持久化
		 */
		setGridAlign(on: boolean) {
			this.desktopGridAlign = on;
			localStorage.setItem('desktopGridAlign', on ? '1' : '0');
		},
		/**
		 * 切换桌面图标显示/隐藏并持久化
		 */
		setIconsVisible(on: boolean) {
			this.desktopIconsVisible = on;
			localStorage.setItem('desktopIconsVisible', on ? '1' : '0');
		},
		/**
		 * 切换应用「固定到任务栏」并持久化
		 */
		togglePinApp(appName: string) {
			if (this.pinnedApps.includes(appName)) {
				this.pinnedApps = this.pinnedApps.filter(n => n !== appName);
			} else {
				this.pinnedApps = [...this.pinnedApps, appName];
			}
			localStorage.setItem('pinnedApps', JSON.stringify(this.pinnedApps));
		},
		/**
		 * 从任务栏取消固定
		 */
		unpinApp(appName: string) {
			this.pinnedApps = this.pinnedApps.filter(n => n !== appName);
			localStorage.setItem('pinnedApps', JSON.stringify(this.pinnedApps));
		},
		/**
		 * 从 IndexedDB 刷新自定义壁纸列表（启动时调用）
		 */
		async refreshCustomWalls() {
			try {
				const list = await getAllBg();
				this.customWalls = list.map(r => ({
					id: r.id ?? 0,
					dataUrl: r.dataUrl,
				}));
			} catch {
				this.customWalls = [];
			}
		},
		/**
		 * 添加一张自定义壁纸到 IndexedDB 并更新列表。不限张数。
		 */
		async addCustomWall(dataUrl: string): Promise<number | undefined> {
			try {
				const id = await addBg(dataUrl);
				this.customWalls = [...this.customWalls, { id, dataUrl }];
				return id;
			} catch {
				return undefined;
			}
		},
		/**
		 * 删除一张自定义壁纸。若当前正用该壁纸则恢复为默认。
		 */
		async removeCustomWall(id: number) {
			try {
				const target = this.customWalls.find(w => w.id === id);
				await removeBg(id);
				this.customWalls = this.customWalls.filter(w => w.id !== id);
				if (target && this.bgImg === target.dataUrl) {
					this.setBgImg('');
				}
			} catch {
				// 忽略删除失败
			}
		},
		/**
		 * 推送一条通知：入列通知中心 + 右下角 Toast 横幅（4 秒自动消失）
		 */
		pushNotify(title: string, body: string) {
			this.notifications.unshift({
				id: Date.now(),
				title,
				body,
				time: Date.now(),
			});
			this.toast = { title, body };
			if (this._toastTimer) clearTimeout(this._toastTimer);
			this._toastTimer = setTimeout(() => {
				this.toast = null;
			}, 4000);
		},
		closeToast() {
			this.toast = null;
		},
		clearNotifications() {
			this.notifications = [];
		},
		setWindowStart(visible: boolean) {
			this.showStart = visible;
		},
		toggleWindowStart() {
			this.showStart = !this.showStart;
		},
		toggleKey(key: StatusMenuKey) {
			this[key] = !this[key];
		},
		hideKey(key: StatusMenuKey) {
			this[key] = false;
		},
		/**
		 * 关闭所有层叠面板
		 */
		closeAllPanels() {
			this.showStart = false;
			this.showSearch = false;
			this.showActionCenter = false;
			this.showTrayMenu = false;
			this.showTaskView = false;
			this.showRunDialog = false;
			this.showAltTab = false;
			this.showClipboard = false;
			this.showVolume = false;
			this.showNetwork = false;
			this.showCalendar = false;
			this.showNotifCenter = false;
		},
		setVolume(v: number) {
			this.volume = Math.max(0, Math.min(100, Math.round(v)));
			if (this.volume === 0) this.muted = true;
			else this.muted = false;
			localStorage.setItem('volume', String(this.volume));
		},
		toggleMute() {
			this.muted = !this.muted;
		},
		toggleWifi() {
			this.wifiOn = !this.wifiOn;
			this.airplaneOn = false;
		},
		toggleBluetooth() {
			this.bluetoothOn = !this.bluetoothOn;
		},
		toggleAirplane() {
			this.airplaneOn = !this.airplaneOn;
			if (this.airplaneOn) this.wifiOn = false;
		},
		setTheme(theme: 'light' | 'dark') {
			this.theme = theme;
			if (typeof document !== 'undefined') {
				document.documentElement.setAttribute('theme', theme);
			}
			localStorage.setItem('theme', theme);
		},
		toggleTheme() {
			this.setTheme(this.theme === 'light' ? 'dark' : 'light');
		},
		lock() {
			this.locked = true;
			this.closeAllPanels();
		},
		unlock() {
			this.locked = false;
		},
		triggerPower(action: '' | 'shutdown' | 'sleep' | 'restart') {
			this.powerAction = action;
			this.closeAllPanels();
		},

		/** 托盘图标点击统一分发（任务栏常驻图标与溢出弹窗共用） */
		toggleTrayIcon(name: string) {
			// 运行中的应用：点击恢复/最小化对应窗口
			if (isWinTrayItem(name)) {
				const appStore = useAppStore();
				const id = winTrayId(name);
				const win = appStore.appList.find(w => w.id === id);
				if (win) appStore.toggleShow(id);
				this.closeAllPanels();
				return;
			}
			switch (name) {
				case '网络':
					this.toggleKey('showNetwork');
					break;
				case '音量':
					this.toggleKey('showVolume');
					break;
				case '蓝牙':
					this.bluetoothOn = !this.bluetoothOn;
					this.pushNotify(
						'蓝牙',
						this.bluetoothOn ? '蓝牙已开启' : '蓝牙已关闭'
					);
					break;
				case '输入法':
					this.inputMethod = this.inputMethod === '中' ? '英' : '中';
					localStorage.setItem('inputMethod', this.inputMethod);
					this.pushNotify(
						'输入法',
						this.inputMethod === '中'
							? '已切换到中文输入法'
							: '已切换到英文输入法'
					);
					break;
				case 'OneDrive':
					this.pushNotify('OneDrive', '文件已同步，所有文件都是最新版本');
					break;
				case '安全中心': {
					const installAppStore = useInstallAppStore();
					const appStore = useAppStore();
					const app = installAppStore.appList.find(
						a => a.appName === 'Windows 安全中心'
					);
					if (app) {
						appStore.openApp({
							appName: app.appName,
							logo: app.logo,
							component: app.component,
						});
					}
					break;
				}
			}
		},

		/** 托盘图标：从溢出弹窗固定到任务栏（追加到 ^ 右侧末尾） */
		pinTrayIcon(name: string) {
			if (!this.trayHidden.includes(name)) return;
			this.trayHidden = this.trayHidden.filter(n => n !== name);
			if (!this.trayPinned.includes(name))
				this.trayPinned = [...this.trayPinned, name];
			persistTray(this.trayPinned, this.trayHidden);
		},

		/** 托盘图标：从任务栏移入溢出弹窗（可指定插到弹窗内某项之前） */
		unpinTrayIcon(name: string, before?: string) {
			if (!this.trayPinned.includes(name)) return;
			this.trayPinned = this.trayPinned.filter(n => n !== name);
			if (!this.trayHidden.includes(name)) {
				const list = [...this.trayHidden];
				const idx =
					before && list.includes(before) ? list.indexOf(before) : list.length;
				list.splice(idx, 0, name);
				this.trayHidden = list;
			}
			persistTray(this.trayPinned, this.trayHidden);
		},

		/** 任务栏托盘图标重排：from 移到 to 位置 */
		moveTrayPinned(from: string, to: string) {
			const list = [...this.trayPinned];
			const fi = list.indexOf(from);
			const ti = list.indexOf(to);
			if (fi === -1 || ti === -1 || fi === ti) return;
			list.splice(fi, 1);
			list.splice(ti, 0, from);
			this.trayPinned = list;
			persistTray(this.trayPinned, this.trayHidden);
		},

		/** 溢出弹窗内图标重排：from 移到 to 位置 */
		moveTrayHidden(from: string, to: string) {
			const list = [...this.trayHidden];
			const fi = list.indexOf(from);
			const ti = list.indexOf(to);
			if (fi === -1 || ti === -1 || fi === ti) return;
			list.splice(fi, 1);
			list.splice(ti, 0, from);
			this.trayHidden = list;
			persistTray(this.trayPinned, this.trayHidden);
		},

		/** 将运行中的应用窗口加入任务栏托盘常驻区（已存在则忽略） */
		addWinToTray(id: string) {
			const name = winTrayName(id);
			if (this.trayPinned.includes(name) || this.trayHidden.includes(name))
				return;
			this.trayPinned = [...this.trayPinned, name];
			persistTray(this.trayPinned, this.trayHidden);
		},

		/** 从任务栏托盘常驻区移除运行中的应用窗口 */
		removeWinFromTray(id: string) {
			const name = winTrayName(id);
			if (!this.trayPinned.includes(name)) return;
			this.trayPinned = this.trayPinned.filter(n => n !== name);
			persistTray(this.trayPinned, this.trayHidden);
		},

		/** 清理已关闭窗口的托盘项（应用关闭后调用，避免托盘残留死图标） */
		syncTrayWindows(aliveIds: string[]) {
			const alive = new Set(aliveIds);
			const keep = (n: string) => !isWinTrayItem(n) || alive.has(winTrayId(n));
			const pinned = this.trayPinned.filter(keep);
			const hidden = this.trayHidden.filter(keep);
			if (
				pinned.length !== this.trayPinned.length ||
				hidden.length !== this.trayHidden.length
			) {
				this.trayPinned = pinned;
				this.trayHidden = hidden;
				persistTray(pinned, hidden);
			}
		},

		/** 设置音乐播放器关闭行为：true = 最小化到托盘，false = 退出 */
		setMusicCloseToTray(on: boolean) {
			this.musicCloseToTray = on;
			localStorage.setItem('musicCloseToTray', on ? '1' : '0');
		},
	},
});
