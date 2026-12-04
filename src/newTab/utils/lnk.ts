/**
 * 快捷方式（.lnk）与文件图标公共工具
 * 收口桌面磁贴 / 资源管理器两处重复的判断、图标与显示名逻辑
 */
import type { IFsNode } from '@/newTab/store/fs';

/** 文件名是否为快捷方式 */
export const isLnkName = (name: string) => /\.lnk$/i.test(name);

/** 节点是否为快捷方式文件 */
export const isLnkNode = (node: IFsNode | null | undefined) =>
	!!node && node.type === 'file' && isLnkName(node.name);

/** 解析快捷方式内容中的应用名（坏数据返回 undefined） */
export const lnkShot = (content: string | undefined): string | undefined => {
	try {
		return JSON.parse(content || '{}')?.appshot as string | undefined;
	} catch {
		return undefined;
	}
};

/** 快捷方式显示名：不带 .lnk 后缀（真实文件名保留后缀） */
export const showName = (name: string) => name.replace(/\.lnk$/i, '');

/** 音频文件扩展名集合（音乐播放器可播放） */
const MUSIC_EXTS = ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac'];

/** 文件名是否为音频文件 */
export const isMusicName = (name: string) => {
	const ext = name.split('.').pop()?.toLowerCase() || '';
	return MUSIC_EXTS.includes(ext);
};

/** 文件名是否为 ZIP 压缩包 */
export const isZipName = (name: string) => /\.zip$/i.test(name);

/** 文件名是否为 LRC 歌词文件 */
export const isLrcName = (name: string) => /\.lrc$/i.test(name);

/** 去扩展名的文件基础名 */
export const baseName = (name: string) => name.replace(/\.[^.]+$/, '');

/** 按扩展名匹配文件 emoji 图标（文件夹用 📁、无 logo 快捷方式用 🔗） */
export const fileIco = (name: string) => {
	const ext = name.split('.').pop()?.toLowerCase() || '';
	if (isLnkName(name)) return '🔗';
	const map: Record<string, string> = {
		txt: '📝',
		md: '📝',
		png: '🖼️',
		jpg: '🖼️',
		jpeg: '🖼️',
		gif: '🖼️',
		pptx: '📙',
		ppt: '📙',
		docx: '📘',
		doc: '📘',
		pdf: '📕',
		xlsx: '📗',
		xls: '📗',
		csv: '📗',
		exe: '⚙️',
		zip: '🗜️',
		gz: '🗜️',
		lrc: '📃',
	};
	if (MUSIC_EXTS.includes(ext)) return '🎵';
	return map[ext] || '📄';
};

/** 节点图标（文件夹 📁 / 快捷方式应用 logo / 普通文件 emoji） */
export const nodeIco = (node: IFsNode, appLogo: (app: string) => string) => {
	if (node.type === 'folder') return { type: 'emoji' as const, value: '📁' };
	if (isLnkName(node.name)) {
		const shot = lnkShot(node.content);
		const logo = shot ? appLogo(shot) : '';
		if (logo) return { type: 'img' as const, value: logo };
		return { type: 'emoji' as const, value: '🔗' };
	}
	return { type: 'emoji' as const, value: fileIco(node.name) };
};

/** 快捷方式目标应用（从安装列表查找） */
export const lnkTargetApp = (
	node: IFsNode,
	appList: Array<{
		appName: string;
		logo?: string;
		url?: string;
		component?: any;
	}>
) => {
	const shot = lnkShot(node.content);
	return shot ? appList.find(a => a.appName === shot) : undefined;
};
