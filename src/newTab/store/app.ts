import type { APPITEM, IAPP_DATA } from '@/newTab/model/app';
import { defineStore } from 'pinia';
import { useSystemStore } from './system';
import { useInstallAppStore } from './installedApp';

export const useAppStore = defineStore('appOpen', {
	state: (): IAPP_DATA => ({
		appList: [],
	}),
	actions: {
		openApp(
			app: Pick<
				APPITEM,
				| 'appName'
				| 'url'
				| 'logo'
				| 'component'
				| 'fsFileId'
				| 'folderId'
				| 'settingPage'
			>
		) {
			const systemStore = useSystemStore();

			// 单实例应用（onlyOne）：已存在窗口则激活置顶，不再新开
			const installAppStore = useInstallAppStore();
			const def = installAppStore.appList.find(a => a.appName === app.appName);
			if (def?.onlyOne) {
				const exist = this.appList.find(w => w.appName === app.appName);
				if (exist) {
					exist.show = true;
					exist.minimized = false;
					// 已打开的单实例应用被再次打开：同步新的初始页参数（如定位到账户页）
					if (app.settingPage) exist.settingPage = app.settingPage;
					systemStore.zIndex = systemStore.zIndex + 1;
					exist.index = systemStore.zIndex;
					return;
				}
			}

			this.appList.push({
				...app,
				index: systemStore.zIndex + 1,
				show: true,
				height: 600,
				width: 800,
				full: false,
				minimized: false,
				maximized: false,
				prevRect: undefined,
				id: Date.now() + '',
			});
			systemStore.zIndex = systemStore.zIndex + 1;
		},
		hideApp(id: string) {
			this.minimizeApp(id);
		},
		/**
		 * 请求最小化：置标记通知窗口组件先播放动画，动画结束由组件调 minimizeApp 真正隐藏
		 */
		requestMinimize(id: string) {
			this.updateAppData(id, { minimizeRequested: true });
		},
		minimizeApp(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index != -1) {
				this.appList[index].minimized = true;
				this.appList[index].show = false;
			}
		},
		restoreFromMinimized(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index != -1) {
				this.appList[index].minimized = false;
				this.appList[index].show = true;
			}
		},
		toggleShow(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index == -1) return;
			const item = this.appList[index];
			if (item.show) {
				this.requestMinimize(id);
			} else {
				this.restoreFromMinimized(id);
				this.updateAppData(id, { index: useSystemStore().zIndex + 1 });
				useSystemStore().zIndex = useSystemStore().zIndex + 1;
			}
		},
		maximizeApp(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index != -1) {
				const item = this.appList[index];
				if (item.maximized) {
					this.restoreApp(id);
					return;
				}
				item.prevRect = {
					width: item.width,
					height: item.height,
					x: item.x ?? 0,
					y: item.y ?? 0,
				};
				item.maximized = true;
				item.full = true;
				item.minimized = false;
				item.show = true;
			}
		},
		restoreApp(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index != -1) {
				const item = this.appList[index];
				item.maximized = false;
				item.full = false;
				if (item.prevRect) {
					item.width = item.prevRect.width;
					item.height = item.prevRect.height;
					item.x = item.prevRect.x;
					item.y = item.prevRect.y;
				}
			}
		},
		// 根据当前状态还原（最大化或最小化通用入口）
		restore(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index == -1) return;
			const item = this.appList[index];
			if (item.maximized) {
				this.restoreApp(id);
			} else if (item.minimized) {
				this.restoreFromMinimized(id);
			}
		},
		fullApp(id: string) {
			this.maximizeApp(id);
		},
		closeApp(id: string) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index != -1) {
				this.appList.splice(index, 1);
			}
			// 清理托盘上该窗口的图标（应用彻底退出后不留死图标）
			const systemStore = useSystemStore();
			systemStore.syncTrayWindows(this.appList.map(w => w.id));
		},
		updateAppData(id: string, upVal: Partial<APPITEM>) {
			const index = this.appList.findIndex(item => item.id == id);
			if (index != -1) {
				Object.assign(this.appList[index], upVal);
			}
		},
	},
});
