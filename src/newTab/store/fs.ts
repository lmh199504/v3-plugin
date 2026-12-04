/**
 * 虚拟文件系统存储：树形节点 + localStorage 持久化
 * id 为自增字符串，父子关系由 parentId 派生，路径动态计算（重命名不影响层级）
 */
import { defineStore } from 'pinia';
import { getMusic, putMusic, removeMusic } from './musicDB';
import { isMusicName } from '@/newTab/utils/lnk';

export interface IFsNode {
	id: string;
	name: string;
	type: 'folder' | 'file';
	parentId: string | null;
	/** 文件大小展示文本 */
	size?: string;
	/** 修改时间戳 */
	mtime: number;
	/** 文件内容（文本文档） */
	content?: string;
}

/** 回收站条目：原父级 + 删除时间 + 子树快照 */
export interface ITrashItem {
	originParentId: string | null;
	deletedAt: number;
	subtree: IFsNode[];
}

const STORAGE_KEY = 'winFsNodes';

let idSeq = 1;
const nextId = () => String(idSeq++);

function seedNodes(): Record<string, IFsNode> {
	const nodes: Record<string, IFsNode> = {};
	const now = Date.now();
	const add = (
		name: string,
		type: IFsNode['type'],
		parentId: string | null,
		size?: string,
		content?: string
	): IFsNode => {
		const node: IFsNode = {
			id: nextId(),
			name,
			type,
			parentId,
			mtime: now,
		};
		if (size) node.size = size;
		if (content !== undefined) node.content = content;
		nodes[node.id] = node;
		return node;
	};

	// 根级
	const desktop = add('桌面', 'folder', null);
	const download = add('下载', 'folder', null);
	const docs = add('文档', 'folder', null);
	const pics = add('图片', 'folder', null);
	add('音乐', 'folder', null);
	const pc = add('此电脑', 'folder', null);

	// 桌面
	const projDocs = add('项目文档', 'folder', desktop.id);
	add('Q3 总结.pptx', 'file', projDocs.id, '2.4 MB');
	add('readme.md', 'file', desktop.id, '4 KB');
	add('截图.png', 'file', desktop.id, '2.1 MB');

	// 下载
	add('WebStorm.tar.gz', 'file', download.id, '320 MB');
	add('chrome-setup.exe', 'file', download.id, '98 MB');
	const dlPics = add('图片', 'folder', download.id);
	add('wallpaper.jpg', 'file', dlPics.id, '5 MB');
	add('screenshot.png', 'file', dlPics.id, '1.2 MB');

	// 文档
	const work = add('工作汇报', 'folder', docs.id);
	add('KPI 表格.xlsx', 'file', work.id, '45 KB');
	add('需求文档.docx', 'file', docs.id, '88 KB');
	add(
		'会议纪要.md',
		'file',
		docs.id,
		'12 KB',
		'# 会议纪要\n\n- 讨论 Q4 计划\n- 明确分工与里程碑'
	);

	// 图片
	const trip = add('2023旅行', 'folder', pics.id);
	add('DSC_001.jpg', 'file', trip.id, '4 MB');
	add('DSC_002.jpg', 'file', trip.id, '3.8 MB');
	add('avatar.png', 'file', pics.id, '600 KB');

	// 此电脑
	const c = add('本地磁盘 (C:)', 'folder', pc.id);
	const d = add('本地磁盘 (D:)', 'folder', pc.id);
	add('Windows', 'folder', c.id);
	add('Program Files', 'folder', c.id);
	const users = add('Users', 'folder', c.id);
	const home = add('LinMaoHua', 'folder', users.id);
	add('游戏备份', 'folder', d.id);
	add('资料库', 'folder', d.id);
	// C:/Users/LinMaoHua 下的同名目录
	add('桌面', 'folder', home.id);
	add('文档', 'folder', home.id);
	add('下载', 'folder', home.id);

	return nodes;
}

function loadNodes(): Record<string, IFsNode> {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw) as Record<string, IFsNode>;
			if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) {
				// 恢复 id 序列
				idSeq =
					Object.keys(parsed).reduce(
						(max, k) => Math.max(max, parseInt(k, 10) || 0),
						0
					) + 1;
				// 清理历史脏数据（旧载荷缺陷生成的无效快捷方式）
				for (const k of Object.keys(parsed)) {
					if (parsed[k].name === 'undefined.lnk') delete parsed[k];
				}
				return parsed;
			}
		}
	} catch {
		/* 忽略损坏数据 */
	}
	const seeded = seedNodes();
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
	} catch {
		/* 配额异常忽略 */
	}
	return seeded;
}

export const useFsStore = defineStore('fs', {
	state: () => ({
		nodes: loadNodes() as Record<string, IFsNode>,
		/** 桌面文件排序键（右键「排序方式」） */
		desktopSortKey:
			(localStorage.getItem('desktopSortKey') as 'name' | 'size' | 'mtime') ||
			'name',
		/** 跨窗口拖拽中的载荷（资源管理器 ↔ 桌面），dragend 清空 */
		dragFs: null as
			| { kind: 'fs'; id: string; from: string | null }
			| { kind: 'app'; appName: string; from: string | null }
			| null,
		/** 被移入文件夹而隐藏桌面的应用名（localStorage 键 desktopMovedApps 互通） */
		movedApps: (() => {
			try {
				return JSON.parse(
					localStorage.getItem('desktopMovedApps') || '[]'
				) as string[];
			} catch {
				return [];
			}
		})(),
		/** 文件剪贴板（跨窗口共享）：copy 复制 / cut 剪切 + 节点 id 集合 */
		clipboard: null as { mode: 'copy' | 'cut'; ids: string[] } | null,
		/** 回收站：顶层节点 id → { 原父级、删除时间、子树快照 }（localStorage 持久化） */
		trash: (() => {
			try {
				return JSON.parse(localStorage.getItem('winFsTrash') || '{}') as Record<
					string,
					ITrashItem
				>;
			} catch {
				return {};
			}
		})(),
	}),
	getters: {
		/** 根级「桌面」目录 id（桌面图标区 / 右键新建目标） */
		desktopId(): string | undefined {
			return Object.values(this.nodes).find(
				n => n.parentId === null && n.name === '桌面' && n.type === 'folder'
			)?.id;
		},
		children(): (id: string | null) => IFsNode[] {
			return id =>
				Object.values(this.nodes)
					.filter(n => n.parentId === id)
					.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
		},
		/** 从根到该节点的祖先链（含自身） */
		pathOf(): (id: string) => IFsNode[] {
			return id => {
				const chain: IFsNode[] = [];
				let cur: IFsNode | undefined = this.nodes[id];
				while (cur) {
					chain.unshift(cur);
					cur = cur.parentId ? this.nodes[cur.parentId] : undefined;
				}
				return chain;
			};
		},
	},
	actions: {
		persist() {
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(this.nodes));
				localStorage.setItem('winFsTrash', JSON.stringify(this.trash));
			} catch {
				/* 配额异常忽略 */
			}
		},
		setDesktopSortKey(key: 'name' | 'size' | 'mtime') {
			this.desktopSortKey = key;
			localStorage.setItem('desktopSortKey', key);
		},
		/** 根级「音乐」目录 id（音乐库文件默认落位，不存在则创建） */
		ensureMusicDir(): string | undefined {
			const dir = Object.values(this.nodes).find(
				n => n.parentId === null && n.name === '音乐' && n.type === 'folder'
			);
			if (dir) return dir.id;
			return this.create(null, '音乐', 'folder')?.id;
		},
		/** 应用移入文件夹：隐藏桌面磁贴（删除其 .lnk 后恢复） */
		hideAppTile(appName: string) {
			if (!this.movedApps.includes(appName)) {
				this.movedApps = [...this.movedApps, appName];
				localStorage.setItem(
					'desktopMovedApps',
					JSON.stringify(this.movedApps)
				);
			}
		},
		/** 应用拖入文件夹目录：生成 .lnk 快捷方式（幂等，防重复）并隐藏桌面磁贴 */
		addAppShot(parentId: string | null, appName: string) {
			if (!appName) return;
			const shotName = `${appName}.lnk`;
			const exists = Object.values(this.nodes).some(
				n => n.parentId === parentId && n.name === shotName
			);
			if (exists) return;
			const node = this.create(parentId, shotName, 'file');
			this.updateContent(node.id, JSON.stringify({ appshot: appName }));
			this.hideAppTile(appName);
		},
		create(parentId: string | null, name: string, type: IFsNode['type']) {
			const node: IFsNode = {
				id: nextId(),
				name,
				type,
				parentId,
				mtime: Date.now(),
			};
			if (type === 'file') node.content = '';
			this.nodes[node.id] = node;
			this.persist();
			return node;
		},
		rename(id: string, name: string) {
			const node = this.nodes[id];
			if (node && name.trim()) {
				node.name = name.trim();
				node.mtime = Date.now();
				this.persist();
			}
		},
		/** 移动节点到新父级（拖拽进文件夹）。防循环移入自身/后代，同目录重名自动 (2) 后缀 */
		move(id: string, newParentId: string | null) {
			const node = this.nodes[id];
			if (!node || node.parentId === newParentId) return;
			if (node.type === 'folder' && newParentId) {
				// 不能移入自身或自己的后代
				let p: string | null = newParentId;
				while (p) {
					if (p === id) return;
					p = this.nodes[p]?.parentId ?? null;
				}
			}
			// 同目录重名自动后缀
			const siblings = Object.values(this.nodes).filter(
				n => n.parentId === newParentId && n.id !== id
			);
			let name = node.name;
			if (siblings.some(s => s.name === name)) {
				const dot = node.name.lastIndexOf('.');
				const isFile = node.type === 'file' && dot > 0;
				const base = isFile ? node.name.slice(0, dot) : node.name;
				const ext = isFile ? node.name.slice(dot) : '';
				let i = 2;
				while (siblings.some(s => s.name === name)) {
					name = `${base} (${i++})${ext}`;
				}
			}
			node.parentId = newParentId;
			node.name = name;
			node.mtime = Date.now();
			this.persist();
		},
		remove(id: string) {
			// 删除 → 移入回收站（保留子树快照与音频二进制，可还原）
			this.moveToTrash(id);
		},
		/** 移入回收站：记录顶层节点及其子树快照 */
		moveToTrash(id: string) {
			const node = this.nodes[id];
			if (!node) return;
			// 收集子树快照（含自身）
			const subtree: IFsNode[] = [];
			const collect = (nid: string) => {
				const n = this.nodes[nid];
				if (!n) return;
				subtree.push({ ...n });
				Object.values(this.nodes)
					.filter(c => c.parentId === nid)
					.forEach(c => collect(c.id));
			};
			collect(id);
			this.trash[id] = {
				originParentId: node.parentId,
				deletedAt: Date.now(),
				subtree,
			};
			// 从活动文件系统移除（音频 Blob 保留，恢复后 id 不变可直接播放）
			Object.values(this.nodes)
				.filter(n => n.parentId === id)
				.forEach(n => this.hardRemove(n.id));
			delete this.nodes[id];
			this.persist();
		},
		/** 硬删除（不进回收站）：递归移除 + 音频二进制联动清理 */
		hardRemove(id: string) {
			Object.values(this.nodes)
				.filter(n => n.parentId === id)
				.forEach(n => this.hardRemove(n.id));
			const node = this.nodes[id];
			if (node?.type === 'file' && isMusicName(node.name)) {
				removeMusic(id).catch(() => {});
			}
			delete this.nodes[id];
		},
		/** 从回收站还原（放回原位置，重名自动后缀；音频 Blob 以原 id 仍在库中） */
		restoreFromTrash(id: string) {
			const item = this.trash[id];
			if (!item) return;
			const top = item.subtree.find(n => n.id === id);
			if (!top) return;
			const parentOk =
				item.originParentId === null || !!this.nodes[item.originParentId];
			const parentId = parentOk
				? item.originParentId
				: (this.desktopId ?? null);
			// 同目录重名后缀
			top.name = this.uniqueNameIn(parentId, top.name, top.id);
			// 重建子树（id 不变，音频等二进制继续有效）
			item.subtree.forEach(n => {
				this.nodes[n.id] = { ...n };
			});
			this.nodes[id].parentId = parentId;
			delete this.trash[id];
			this.persist();
		},
		/** 彻底删除回收站中的条目（联动音频二进制） */
		purgeTrash(id: string) {
			const item = this.trash[id];
			if (!item) return;
			item.subtree.forEach(n => {
				if (n.type === 'file' && isMusicName(n.name)) {
					removeMusic(n.id).catch(() => {});
				}
			});
			delete this.trash[id];
		},
		/** 清空回收站 */
		emptyTrash() {
			Object.keys(this.trash).forEach(id => this.purgeTrash(id));
		},
		updateContent(id: string, content: string) {
			const node = this.nodes[id];
			if (node) {
				node.content = content;
				node.mtime = Date.now();
				this.persist();
			}
		},

		/* ---------- 复制 / 剪切 / 粘贴 ---------- */
		/** 写入剪贴板（复制或剪切模式） */
		setClipboard(mode: 'copy' | 'cut', ids: string[]) {
			this.clipboard = { mode, ids: ids.filter(id => this.nodes[id]) };
		},
		clearClipboard() {
			this.clipboard = null;
		},
		/** 同目录重名自动 (2) 后缀 */
		uniqueNameIn(parentId: string | null, name: string, excludeId?: string) {
			const siblings = Object.values(this.nodes)
				.filter(n => n.parentId === parentId && n.id !== excludeId)
				.map(n => n.name);
			if (!siblings.includes(name)) return name;
			const dot = name.lastIndexOf('.');
			const isFile = dot > 0;
			const base = isFile ? name.slice(0, dot) : name;
			const ext = isFile ? name.slice(dot) : '';
			let i = 2;
			while (siblings.includes(`${base} (${i})${ext}`)) i++;
			return `${base} (${i})${ext}`;
		},
		/** 深复制节点到新父级（递归子树、重名后缀、音频 Blob 以新节点 id 重新入库） */
		copyNode(id: string, newParentId: string | null): string | undefined {
			const src = this.nodes[id];
			if (!src) return;
			const node = this.create(
				newParentId,
				this.uniqueNameIn(newParentId, src.name, id),
				src.type
			);
			if (src.size) node.size = src.size;
			if (src.content) this.updateContent(node.id, src.content);
			// 音频文件：二进制以新节点 id 复制入库
			if (src.type === 'file' && isMusicName(src.name)) {
				getMusic(id)
					.then(rec => rec && putMusic({ ...rec, id: node.id }))
					.catch(() => {});
			}
			if (src.type === 'folder') {
				Object.values(this.nodes)
					.filter(n => n.parentId === id)
					.forEach(child => this.copyNode(child.id, node.id));
			}
			return node.id;
		},
		/** 压缩选中项为 .zip 节点（content 记录源节点 id 列表） */
		zipNodes(ids: string[], parentId: string | null) {
			const valid = ids.filter(id => this.nodes[id]);
			if (!valid.length) return;
			const first = this.nodes[valid[0]];
			const base =
				valid.length === 1
					? first.name.replace(/\.[^.]+$/, '')
					: '新建压缩文件';
			const zipName = this.uniqueNameIn(parentId, `${base}.zip`);
			const node = this.create(parentId, zipName, 'file');
			this.updateContent(node.id, JSON.stringify({ zip: valid }));
		},
		/** 解压 .zip 到目标目录：按记录的源 id 深复制（源已删则跳过），返回解压数 */
		unzipNode(id: string, targetId: string | null): number {
			const node = this.nodes[id];
			if (!node) return 0;
			try {
				const parsed = JSON.parse(node.content || '{}');
				const ids: string[] = parsed.zip || [];
				let n = 0;
				ids.forEach(sid => {
					if (this.nodes[sid]) {
						this.copyNode(sid, targetId);
						n++;
						return;
					}
					// 源已删入回收站：从子树快照临时重建 → 深复制 → 移除临时节点（不触发音频 Blob 清理）
					const item = this.trash[sid];
					if (!item) return;
					item.subtree.forEach(sn => {
						this.nodes[sn.id] = { ...sn };
					});
					this.copyNode(sid, targetId);
					n++;
					item.subtree.forEach(sn => {
						delete this.nodes[sn.id];
					});
				});
				return n;
			} catch {
				return 0;
			}
		},
		/** 粘贴剪贴板内容到目标目录，返回粘贴项数（剪切粘贴后自动清空剪贴板） */
		pasteInto(targetId: string | null): number {
			const clip = this.clipboard;
			if (!clip) return 0;
			const ids = clip.ids.filter(id => {
				const node = this.nodes[id];
				if (!node) return false;
				if (clip.mode !== 'cut') return true;
				// 剪切：目标不能是自己或自己的后代
				let p: string | null = targetId;
				while (p) {
					if (p === id) return false;
					p = this.nodes[p]?.parentId ?? null;
				}
				return true;
			});
			ids.forEach(id => {
				if (clip.mode === 'copy') this.copyNode(id, targetId);
				else this.move(id, targetId);
			});
			if (clip.mode === 'cut') this.clipboard = null;
			return ids.length;
		},
	},
});
