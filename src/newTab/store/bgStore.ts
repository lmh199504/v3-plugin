/**

 * 自定义壁纸的 IndexedDB 持久化存储。

 *

 * localStorage 有 ~5MB 配额，存多张高清 DataURL 极易撑爆；

 * IndexedDB 提供数 GB 级可用空间，可支撑「一直添加」的自定义壁纸。

 *

 * 表结构：objectStore `wallpapers`，key = 自增 id，value = { dataUrl, createdAt }。

 */

const DB_NAME = 'win10-plugin-bg';

const DB_VERSION = 1;

const STORE = 'wallpapers';

export interface IBgRecord {
	id?: number;

	dataUrl: string;

	createdAt: number;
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
				db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
			}
		};

		req.onsuccess = () => resolve(req.result);

		req.onerror = () => reject(req.error);
	});

	return dbPromise;
}

/** 读取全部自定义壁纸（按 id 正序） */

export async function getAllBg(): Promise<IBgRecord[]> {
	const db = await openDB();

	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, 'readonly');

		const req = tx.objectStore(STORE).getAll();

		req.onsuccess = () =>
			resolve(
				(req.result as IBgRecord[]).sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
			);

		req.onerror = () => reject(req.error);
	});
}

/** 添加一张自定义壁纸，返回其 id */

export async function addBg(dataUrl: string): Promise<number> {
	const db = await openDB();

	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, 'readwrite');

		const req = tx.objectStore(STORE).add({ dataUrl, createdAt: Date.now() });

		req.onsuccess = () => resolve(req.result as number);

		req.onerror = () => reject(req.error);
	});
}

/** 删除一张自定义壁纸 */

export async function removeBg(id: number): Promise<void> {
	const db = await openDB();

	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE, 'readwrite');

		tx.objectStore(STORE).delete(id);

		tx.oncomplete = () => resolve();

		tx.onerror = () => reject(tx.error);
	});
}

export { openDB };
