export interface APPITEM {
	appName: string;
	url?: string;
	index: number;
	show: boolean;
	width: number;
	height: number;
	full: boolean;
	id: string;
	logo?: string;
	component?: any;
	/**
	 * 关联的虚拟文件系统节点 id（记事本等应用读写文件用）
	 */
	fsFileId?: string;
	/**
	 * 资源管理器初始目录 id（双击桌面文件夹打开时定位）
	 */
	folderId?: string;
	/**
	 * 设置应用初始分类页 id（开始菜单「账户」入口定位到账户页）
	 */
	settingPage?: string;
	/**
	 * 窗口左偏移
	 */
	x?: number;
	/**
	 * 窗口顶部偏移
	 */
	y?: number;
	/**
	 * 是否最小化
	 */
	minimized?: boolean;
	/**
	 * 最小化请求标记：置 true 通知窗口组件播放「沉向任务栏」动画，动画结束再真正隐藏
	 */
	minimizeRequested?: boolean;
	/**
	 * 是否最大化（占满工作区，不含任务栏）
	 */
	maximized?: boolean;
	/**
	 * 最大化前的窗口几何（width/height/x/y），用于还原
	 */
	prevRect?: {
		width: number;
		height: number;
		x: number;
		y: number;
	};
}

export interface IAPP_DATA {
	appList: APPITEM[];
}
