/**
 * 托盘图标（任务栏常驻区 + 溢出弹窗）共用定义
 */
/** 图标名 → SvgIcon 名映射 */
export const TRAY_ICON_MAP: Record<string, string> = {
	网络: 'wifi',
	音量: '音量',
	输入法: '搜索',
	OneDrive: 'doc',
	蓝牙: '音响',
	安全中心: '隐私',
};

export const trayIconName = (name: string) => TRAY_ICON_MAP[name] || '隐私';

/* ---------- 运行中的应用窗口托盘项 ---------- */

/** 「运行中应用」托盘项前缀，如 win:1701234567890 */
export const WIN_TRAY_PREFIX = 'win:';

/** 是否运行中应用托盘项 */
export const isWinTrayItem = (name: string) => name.startsWith(WIN_TRAY_PREFIX);

/** 由托盘项解析窗口 id（非窗口项返回空串） */
export const winTrayId = (name: string) =>
	isWinTrayItem(name) ? name.slice(WIN_TRAY_PREFIX.length) : '';

/** 由窗口 id 生成托盘项名 */
export const winTrayName = (id: string) => WIN_TRAY_PREFIX + id;

/** 默认常驻任务栏的托盘图标（有序） */
export const DEFAULT_TRAY_PINNED = ['网络', '音量'];

/** 默认收纳在溢出弹窗中的托盘图标（有序） */
export const DEFAULT_TRAY_HIDDEN = ['输入法', 'OneDrive', '蓝牙', '安全中心'];
