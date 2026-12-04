/** 常用网站磁贴（chrome.topSites）：数据读取、dev 环境降级与图标兜底 */
export interface ISiteItem {
	/** 展示名（浏览器记录的页面标题） */
	title: string;
	/** 页面地址 */
	url: string;
	/** favicon 图片地址；dev 环境无插件 API 时为空，用首字母圆块兜底 */
	favicon: string;
	/** 兜底首字母 */
	letter: string;
	/** 兜底圆块颜色（按域名 hash 取色，同一站点颜色稳定） */
	color: string;
}

// 开发环境（dev server 直开、无插件 API）下的演示数据，便于界面与自动化验证
const MOCK_SITES: Array<{ title: string; url: string }> = [
	{ title: '百度', url: 'https://www.baidu.com/' },
	{ title: 'GitHub', url: 'https://github.com/' },
	{ title: '知乎', url: 'https://www.zhihu.com/' },
	{ title: '哔哩哔哩', url: 'https://www.bilibili.com/' },
	{ title: '淘宝', url: 'https://www.taobao.com/' },
	{ title: '京东', url: 'https://www.jd.com/' },
	{ title: '微博', url: 'https://weibo.com/' },
	{ title: '豆包', url: 'https://www.doubao.com/' },
];

// 兜底圆块调色板
const COLORS = [
	'#0078d7',
	'#107c10',
	'#d83b01',
	'#5c2d91',
	'#c239b3',
	'#008272',
	'#498205',
	'#8764b8',
];

const hashStr = (s: string) => {
	let h = 0;
	for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
	return Math.abs(h);
};

const hostOf = (url: string) => {
	try {
		return new URL(url).hostname.replace(/^www\./, '');
	} catch {
		return url;
	}
};

/** favicon 地址：插件环境用 Chrome 内置 _favicon 服务（需 favicon 权限）；dev 无插件 API 返回空 */
const faviconOf = (url: string): string => {
	const ch = (window as any).chrome;
	if (ch?.runtime?.getURL) {
		return (
			ch.runtime.getURL('/_favicon/') +
			'?pageUrl=' +
			encodeURIComponent(url) +
			'&size=32'
		);
	}
	return '';
};

const buildSite = (title: string, url: string): ISiteItem => {
	const host = hostOf(url);
	return {
		title,
		url,
		favicon: faviconOf(url),
		letter: (host[0] || title[0] || '?').toUpperCase(),
		color: COLORS[hashStr(host) % COLORS.length],
	};
};

/** 读取最常访问网站：插件环境走 chrome.topSites，异常或 dev 环境回退演示数据 */
export const loadTopSites = async (limit = 8): Promise<ISiteItem[]> => {
	const ch = (window as any).chrome;
	if (ch?.topSites?.get) {
		try {
			const list: Array<{ title?: string; url: string }> = await new Promise(
				resolve =>
					ch.topSites.get((r: Array<{ title?: string; url: string }>) =>
						resolve(r || [])
					)
			);
			if (list.length) {
				return list
					.slice(0, limit)
					.map(s => buildSite(s.title || hostOf(s.url), s.url));
			}
		} catch {
			/* 读取失败走演示数据 */
		}
	}
	return MOCK_SITES.slice(0, limit).map(s => buildSite(s.title, s.url));
};
