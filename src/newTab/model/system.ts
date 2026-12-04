export interface ISystem {
	/**
	 * 显示开始菜单
	 */
	showStart: boolean;
	/**
	 * 状态栏高度
	 */
	statusBarHeight: number;
	/**
	 * 显示搜索框
	 */
	showSearch: boolean;
	/**
	 * 背景图
	 */
	bgImg: string;
	/**
	 * 背景展示方式：填充 / 适应 / 拉伸 / 平铺 / 居中 / 跨越
	 */
	bgFit: 'fill' | 'fit' | 'stretch' | 'tile' | 'center' | 'span';
	/** 桌面图标大小：大 / 中 / 小 */
	desktopIconSize: 'large' | 'medium' | 'small';
	/** 桌面图标自动排列（按名称排序） */
	desktopAutoArrange: boolean;
	/** 桌面图标与网格对齐（关闭则自由摆放） */
	desktopGridAlign: boolean;
	/** 是否显示桌面图标 */
	desktopIconsVisible: boolean;
	/**
	 * 用户自定义壁纸列表（IndexedDB 持久化，可无限添加）
	 */
	customWalls: { id: number; dataUrl: string }[];
	/**
	 * 当前最大的 z-index
	 */
	zIndex: number;
	/**
	 * 显示操作中心（右侧滑出）
	 */
	showActionCenter: boolean;
	/**
	 * 显示隐藏托盘溢出菜单
	 */
	showTrayMenu: boolean;
	/**
	 * 任务栏「更多(^)」按钮右边缘距视口右侧的距离（托盘弹窗对齐按钮用）
	 */
	trayAnchorRight: number;
	/**
	 * 显示任务视图（虚拟桌面）
	 */
	showTaskView: boolean;
	/**
	 * 任务栏托盘常驻图标（有序）
	 */
	trayPinned: string[];
	/**
	 * 托盘溢出弹窗中的图标（有序）
	 */
	trayHidden: string[];
	/**
	 * 拖拽中的托盘图标名（dragend 清空；运行中应用项形如 win:窗口id）
	 */
	dragTrayIcon: string | null;
	/**
	 * 音乐播放器关闭窗口时是否最小化到托盘（true）/ 直接退出（false）
	 */
	musicCloseToTray: boolean;
	/**
	 * 输入法状态：中 / 英（托盘「输入法」图标切换）
	 */
	inputMethod: '中' | '英';
	/**
	 * 是否处于锁屏
	 */
	locked: boolean;
	/**
	 * 主题：浅色 / 深色
	 */
	theme: 'light' | 'dark';
	/**
	 * 显示运行对话框（近似 Win+R）
	 */
	showRunDialog: boolean;
	/**
	 * 显示 Alt+Tab 窗口切换面板
	 */
	showAltTab: boolean;
	/**
	 * 显示剪贴板历史（近似 Win+V）
	 */
	showClipboard: boolean;
	/**
	 * 电源过渡动画状态：'' 无操作 / 'shutdown' 关机 / 'sleep' 睡眠 / 'restart' 重启
	 */
	powerAction: '' | 'shutdown' | 'sleep' | 'restart';
	/**
	 * 系统音量 0-100
	 */
	volume: number;
	/**
	 * 是否静音
	 */
	muted: boolean;
	/**
	 * WLAN 是否开启（联动托盘与操作中心）
	 */
	wifiOn: boolean;
	/**
	 * 蓝牙是否开启
	 */
	bluetoothOn: boolean;
	/**
	 * 飞行模式是否开启
	 */
	airplaneOn: boolean;
	/**
	 * 显示音量弹窗
	 */
	showVolume: boolean;
	/**
	 * 显示网络 / WLAN 面板
	 */
	showNetwork: boolean;
	/**
	 * 固定到任务栏的应用名列表（localStorage 持久化）
	 */
	pinnedApps: string[];
	/**
	 * 当前展开 Jump List 的任务栏图标 id（同时只允许一个）
	 */
	openJumpAppId: string | null;
	/**
	 * 显示日历面板（点击任务栏时钟）
	 */
	showCalendar: boolean;
	/**
	 * 显示通知中心面板（点击任务栏铃铛）
	 */
	showNotifCenter: boolean;
	/**
	 * Toast 横幅（右下角，自动消失）
	 */
	toast: { title: string; body: string } | null;
	/**
	 * 通知中心条目
	 */
	notifications: { id: number; title: string; body: string; time: number }[];
	/** Toast 自动消失定时器（运行时私有，不入响应式流程） */
	_toastTimer?: ReturnType<typeof setTimeout>;
}

/**
 * Shell 面板开关键，可用于统一 toggle/hide
 */
export type StatusMenuKey =
	| 'showSearch'
	| 'showStart'
	| 'showActionCenter'
	| 'showTrayMenu'
	| 'showTaskView'
	| 'showRunDialog'
	| 'showAltTab'
	| 'showClipboard'
	| 'showVolume'
	| 'showNetwork'
	| 'showCalendar'
	| 'showNotifCenter';
