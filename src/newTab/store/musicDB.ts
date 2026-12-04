/**
 * 音乐文件的 IndexedDB 二进制存储。
 *
 * 歌曲 = 虚拟文件系统中的音频文件节点（可被资源管理器管理），
 * 大体积音频 Blob 存 IndexedDB，主键 = fs 节点 id（content 存标记）。
 * 歌词（.lrc）为小体积文本，直接存 fs 节点 content，不入本库。
 */

const DB_NAME = 'win10-plugin-music';
const DB_VERSION = 1;
const STORE = 'tracks';

export interface IMusicRecord {
	/** fs 节点 id（主键） */
	id: string;
	/** 音频二进制 */
	blob: Blob;
	/** 时长（秒），预读 metadata 后回写 */
	duration: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
	if (dbPromise) return dbPromise;

	dbPromise = new Promise((resolve, reject) => {
		if (typeof indexedDB === 'undefined') {
			reject(new Error('indexedDB 不可用'));

			return;
		}

		const req = indexedDB.open(DB_NAME, DB_VERSION);

		req.onupgradeneeded = () => {
			const db = req.result;

			if (!db.objectStoreNames.contains(STORE)) {
				db.createObjectStore(STORE, { keyPath: 'id' });
			}
		};

		req.onsuccess = () => resolve(req.result);

		req.onerror = () => reject(req.error);
	});

	return dbPromise;
}

/** 读取一首歌曲的二进制记录 */
export async function getMusic(id: string): Promise<IMusicRecord | undefined> {
	const db = await openDB();

	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, 'readonly');

		const req = tx.objectStore(STORE).get(id);

		req.onsuccess = () => resolve(req.result as IMusicRecord | undefined);

		req.onerror = () => reject(req.error);
	});
}

/** 写入/更新一首歌曲（put 幂等） */
export async function putMusic(rec: IMusicRecord): Promise<void> {
	const db = await openDB();

	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, 'readwrite');

		tx.objectStore(STORE).put(rec);

		tx.oncomplete = () => resolve();

		tx.onerror = () => reject(tx.error);
	});
}

/** 删除一首歌曲（fs 节点删除时联动） */
export async function removeMusic(id: string): Promise<void> {
	const db = await openDB();

	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, 'readwrite');

		tx.objectStore(STORE).delete(id);

		tx.oncomplete = () => resolve();

		tx.onerror = () => reject(tx.error);
	});
}
