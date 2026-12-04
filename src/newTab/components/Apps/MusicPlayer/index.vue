<template>
	<div class="music" :style="accentStyle">
		<aside class="mu-side">
			<div class="mu-brand"><span class="mu-logo">♪</span> Groove 音乐</div>
			<div
				class="mu-nav"
				:class="{ active: tab === 'library' }"
				@click="tab = 'library'"
			>
				<span class="mu-ico">☰</span> {{ $t('我的音乐') }}
			</div>
			<div
				class="mu-nav"
				:class="{ active: tab === 'now' }"
				@click="tab = 'now'"
			>
				<span class="mu-ico">▶</span> {{ $t('正在播放') }}
			</div>
			<button class="mu-import" @click="musicRef?.click()">
				{{ $t('+ 添加音乐') }}
			</button>
			<button class="mu-import mu-import-lrc" @click="lrcRef?.click()">
				{{ $t('+ 添加歌词') }}
			</button>
			<input
				ref="musicRef"
				type="file"
				accept="audio/*"
				multiple
				hidden
				@change="onImportMusic"
			/>
			<input
				ref="lrcRef"
				type="file"
				accept=".lrc,text/plain"
				multiple
				hidden
				@change="onImportLyric"
			/>
			<div class="mu-tip" v-if="tracks.length">
				{{ $t('曲库 {n} 首 · 文件在「音乐」目录', { n: tracks.length }) }}
			</div>
			<!-- 设置：关闭行为 -->
			<div class="mu-setting">
				<div class="mu-set-title">{{ $t('设置') }}</div>
				<label class="mu-set-row" :title="$t('关闭窗口时最小化到托盘')">
					<span>{{ $t('关闭时最小化到托盘') }}</span>
					<span class="mu-switch" :class="{ on: closeToTray }">
						<input
							type="checkbox"
							:checked="closeToTray"
							@change="onToggleCloseToTray"
						/>
						<span class="mu-slider"></span>
					</span>
				</label>
				<div class="mu-set-hint">
					{{
						closeToTray
							? $t('关闭后继续在托盘中播放')
							: $t('关闭后退出并停止播放')
					}}
				</div>
			</div>
		</aside>

		<main class="mu-main">
			<!-- 氛围背景（随当前曲目色相变化） -->
			<div class="mu-amb" :style="ambStyle"></div>
			<!-- 我的音乐：曲目列表 -->
			<template v-if="tab === 'library'">
				<div class="mu-head">
					{{ $t('我的音乐') }}
					<span class="mu-head-sub" v-if="tracks.length">{{
						$t('{n} 首', { n: tracks.length })
					}}</span>
				</div>
				<div class="mu-thead" v-if="tracks.length">
					<span class="c-idx">#</span>
					<span class="c-cover"></span>
					<span class="c-name">{{ $t('标题') }}</span>
					<span class="c-artist">{{ $t('歌手') }}</span>
					<span class="c-lrc">{{ $t('歌词') }}</span>
					<span class="c-dur">{{ $t('时长') }}</span>
					<span class="c-del"></span>
				</div>
				<ul class="mu-list" v-if="tracks.length">
					<li
						v-for="(t, i) in tracks"
						:key="t.id"
						:class="{ playing: i === cur, active: i === activeIdx }"
						@dblclick="playAt(i)"
						@click="activeIdx = i"
					>
						<span class="mu-idx">
							<span class="mu-eq" v-if="i === cur && playing"
								><i></i><i></i><i></i
							></span>
							<template v-else>{{ i + 1 }}</template>
						</span>
						<span
							class="mu-cover-sm"
							@click.stop="playAt(i)"
							:title="$t('播放')"
						>
							<span class="mu-cover-ico">♪</span>
							<span class="mu-cover-play">▶</span>
						</span>
						<span class="mu-name" :title="t.name">{{ t.name }}</span>
						<span class="mu-artist">{{ t.singer }}</span>
						<span
							class="mu-lrc"
							:class="{ has: hasLyric(t) }"
							:title="$t('歌词状态')"
						>
							{{ hasLyric(t) ? $t('词') : '—' }}
						</span>
						<span class="mu-dur">{{ fmt(t.duration) }}</span>
						<span
							class="mu-del"
							:title="$t('移除')"
							@click.stop="removeTrack(t)"
							>✕</span
						>
					</li>
				</ul>
				<div v-else class="mu-empty">
					<div class="mu-empty-ico">♫</div>
					<p>{{ $t('曲库空空如也') }}</p>
					<button class="mu-empty-btn" @click="musicRef?.click()">
						{{ $t('添加本地音乐') }}
					</button>
				</div>
			</template>

			<!-- 正在播放：封面 + 同步歌词 -->
			<template v-else>
				<div class="mu-now" v-if="current">
					<div class="mu-now-left">
						<div class="mu-art-wrap">
							<div class="mu-art-glow" :style="ambStyle"></div>
							<div class="mu-art" :class="{ spin: playing }">♪</div>
						</div>
						<div class="mu-now-name">{{ current.name }}</div>
						<div class="mu-now-artist">{{ current.singer }}</div>
					</div>
					<!-- 歌词滚动区 + 固定中线的包裹层（中线不随内容滚动） -->
					<div
						class="mu-lyric-wrap"
						v-if="lyricLines.length"
						@mouseenter="lyricHover = true"
						@mouseleave="onLyricLeave"
						@mousemove="onLyricMove"
					>
						<div class="mu-lyric" ref="lyricRef">
							<div class="mu-lyric-pad"></div>
							<div
								v-for="(l, i) in lyricLines"
								:key="i"
								class="mu-lyric-line"
								:class="{
									on: i === lyricIdx,
									near: lyricHover && i === centerIdx,
								}"
								@click="seekToLyric(i)"
							>
								<span class="ll-text">{{ l.text || '···' }}</span>
								<span class="ll-time">{{ fmt(l.time) }}</span>
							</div>
							<div class="mu-lyric-pad"></div>
						</div>
						<!-- 悬停中线（网易云风格）：固定在容器中心，播放按钮 + 横线 + 中线行时间 -->
						<div v-if="lyricHover && centerIdx >= 0" class="mu-center-line">
							<button
								class="mu-cl-btn"
								:title="$t('跳转到此处播放')"
								@click.stop="seekToLyric(centerIdx)"
							>
								▶
							</button>
							<div class="mu-cl-line"></div>
							<span class="mu-cl-time">{{
								lyricLines[centerIdx] ? fmt(lyricLines[centerIdx].time) : ''
							}}</span>
						</div>
					</div>
					<div class="mu-lyric mu-lyric-none" v-else>
						<p>{{ $t('暂无歌词') }}</p>
						<p class="mu-lyric-hint">{{ $t('上传同名 .lrc 文件即可显示') }}</p>
					</div>
				</div>
				<div v-else class="mu-empty">
					<div class="mu-empty-ico">▶</div>
					<p>{{ $t('还没有在播放的歌曲') }}</p>
				</div>
			</template>

			<!-- 导入进度浮层（独立于 v-if/v-else 分支，覆盖整个内容区） -->
			<div v-if="importing.active" class="mu-importing">
				<div class="mi-panel">
					<div class="mi-title">{{ $t('正在导入音乐…') }}</div>
					<div class="mi-file" :title="importing.name">
						{{ importing.name }}
					</div>
					<div class="mi-bar">
						<div
							class="mi-bar-fill"
							:style="{ width: importPercent + '%' }"
						></div>
					</div>
					<div class="mi-meta">
						{{
							$t('{done} / {total}（{percent}%）', {
								done: importing.done,
								total: importing.total,
								percent: importPercent,
							})
						}}
					</div>
				</div>
			</div>
		</main>

		<!-- 底部控制条 -->
		<footer class="mu-bar">
			<div class="mu-bar-left">
				<div class="mu-bar-cover" :class="{ pulse: playing }">♪</div>
				<div class="mu-bar-info" v-if="current">
					<div class="mu-bar-name">{{ current.name }}</div>
					<div class="mu-bar-artist">{{ current.singer }}</div>
				</div>
				<span class="mu-eq mu-eq-bar" v-if="playing"
					><i></i><i></i><i></i><i></i
				></span>
			</div>
			<div class="mu-bar-center">
				<div class="mu-ctrl">
					<button
						class="mu-btn"
						:class="{ on: mode !== 'order' }"
						:title="modeTitle"
						@click="cycleMode"
					>
						{{ modeIcon }}
					</button>
					<button class="mu-btn" @click="prev" :title="$t('上一首')">⏮</button>
					<button
						class="mu-btn mu-play"
						@click="toggle"
						:title="playing ? $t('暂停') : $t('播放')"
					>
						{{ playing ? '⏸' : '▶' }}
					</button>
					<button class="mu-btn" @click="next" :title="$t('下一首')">⏭</button>
					<button
						class="mu-btn"
						:title="muted ? $t('取消静音') : $t('静音')"
						@click="muteToggle"
					>
						{{ muted || volume === 0 ? '🔇' : volume < 0.5 ? '🔈' : '🔊' }}
					</button>
					<input
						class="mu-range mu-vol-inline"
						type="range"
						min="0"
						max="1"
						step="0.01"
						:value="muted ? 0 : volume"
						@input="onVolume"
						:style="volFill"
					/>
				</div>
				<div class="mu-seek">
					<span class="mu-time">{{ fmt(currentTime) }}</span>
					<input
						class="mu-range"
						type="range"
						min="0"
						:max="duration || 0"
						step="0.1"
						:value="currentTime"
						@input="onSeek"
						:style="seekFill"
					/>
					<span class="mu-time">{{ fmt(duration) }}</span>
				</div>
			</div>
			<div class="mu-bar-right"></div>
			<audio
				ref="audioRef"
				@ended="onEnded"
				@timeupdate="onTime"
				@loadedmetadata="onMeta"
			></audio>
		</footer>
	</div>
</template>

<script setup lang="ts">
import {
	computed,
	nextTick,
	onBeforeUnmount,
	onMounted,
	reactive,
	ref,
	watch,
} from 'vue';
import { useFsStore, useSystemStore, type IFsNode } from '@/newTab/store';
import { getMusic, putMusic, type IMusicRecord } from '@/newTab/store/musicDB';
import { baseName, isLrcName, isMusicName } from '@/newTab/utils/lnk';
import { useI18n } from 'vue-i18n';

interface Track {
	/** fs 节点 id */
	id: string;
	name: string;
	singer: string;
	/** 会话内播放用的 Object URL（由持久化 Blob 生成） */
	url: string;
	duration: number;
}
type PlayMode = 'order' | 'single' | 'random';

const props = defineProps<{
	/** 窗口载荷：双击歌曲文件打开时携带目标节点 id */
	appItem?: { fsFileId?: string };
}>();

const fsStore = useFsStore();
const systemStore = useSystemStore();
const { t } = useI18n();
const tab = ref<'library' | 'now'>('library');

/* ---------- 关闭行为设置：退出 / 最小化到托盘 ---------- */
const closeToTray = computed(() => systemStore.musicCloseToTray);
const onToggleCloseToTray = (e: Event) => {
	const on = (e.target as HTMLInputElement).checked;
	systemStore.setMusicCloseToTray(on);
	systemStore.pushNotify(
		'Groove 音乐',
		on ? t('已开启：关闭后最小化到托盘') : t('已关闭：关闭后退出')
	);
};
const musicRef = ref<HTMLInputElement>();
const lrcRef = ref<HTMLInputElement>();
const audioRef = ref<HTMLAudioElement>();
const lyricRef = ref<HTMLDivElement>();
const tracks = ref<Track[]>([]);
const cur = ref(-1);
const playing = ref(false);
const currentTime = ref(0);
const duration = ref(0);
const volume = ref(0.8);
const muted = ref(false);
const mode = ref<PlayMode>('order');
const activeIdx = ref(-1);
/** 双击文件打开：待自动播放的曲目 id */
let pendingOpenId: string | null = props.appItem?.fsFileId || null;

const current = computed(() =>
	cur.value >= 0 && cur.value < tracks.value.length
		? tracks.value[cur.value]
		: null
);

/* ---------- 界面氛围：按当前曲目生成稳定主题色 ---------- */
const accentHue = computed(() => {
	const t = current.value;
	if (!t) return 24;
	let h = 0;
	for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) % 360;
	return h;
});
const accentStyle = computed(() => ({ '--mu-h': String(accentHue.value) }));
const ambStyle = computed(() => ({
	background: `radial-gradient(560px 300px at 18% 8%, hsla(${accentHue.value}, 72%, 52%, 0.20), transparent 70%),
    radial-gradient(520px 300px at 82% 92%, hsla(${(accentHue.value + 60) % 360}, 70%, 46%, 0.16), transparent 70%)`,
}));
/** 进度条已播放段填充主题色 */
const seekFill = computed(() => {
	const p = duration.value
		? Math.min(100, (currentTime.value / duration.value) * 100)
		: 0;
	return {
		background: `linear-gradient(to right, hsl(${accentHue.value}, 72%, 55%) ${p}%, rgba(255,255,255,0.18) ${p}%)`,
	};
});
/** 音量条填充 */
const volFill = computed(() => {
	const v = muted.value ? 0 : volume.value;
	const p = v * 100;
	return {
		background: `linear-gradient(to right, hsl(${accentHue.value}, 60%, 62%) ${p}%, rgba(255,255,255,0.18) ${p}%)`,
	};
});
/** 单击封面/双击行播放；当前曲再点 = 暂停切换 */
const playAt = (i: number) => {
	if (i === cur.value) toggle();
	else play(i);
};

/* ---------- 曲库：以文件系统为事实源，扫描音频文件 ---------- */
// 文件名解析：约定「歌手 - 歌名.mp3」，无分隔则歌手未知
const trackInfo = (fileName: string) => {
	const base = baseName(fileName).trim();
	const m = base.split(/\s+-\s+/);
	return m.length >= 2
		? { singer: m[0].trim(), name: m.slice(1).join(' - ').trim() }
		: { singer: t('未知歌手'), name: base };
};

/** 同名歌词匹配：同目录优先，其次全局（「歌名.lrc」↔「歌名.mp3」） */
const findLyric = (node: IFsNode) => {
	const base = baseName(node.name);
	const all = Object.values(fsStore.nodes).filter(
		n => n.type === 'file' && isLrcName(n.name) && baseName(n.name) === base
	);
	const hit = all.find(n => n.parentId === node.parentId) || all[0];
	return hit?.content || '';
};
const hasLyric = (t: Track) => {
	const node = fsStore.nodes[t.id];
	return !!node && !!findLyric(node);
};

/** fs 变化签名：音频/歌词节点的增删、改名、移动、内容变化 */
const fsSig = computed(() =>
	Object.values(fsStore.nodes)
		.filter(
			n => n.type === 'file' && (isMusicName(n.name) || isLrcName(n.name))
		)
		.map(n => `${n.id}:${n.name}:${n.parentId}:${(n.content || '').length}`)
		.join('|')
);

let syncToken = 0;
/** 本次 sync 新建、但尚未提交到 tracks 的 Object URL，被打断时需释放 */
let pendingUrls: string[] = [];
const syncFromFs = async () => {
	const token = ++syncToken;
	pendingUrls = [];
	const nodes = Object.values(fsStore.nodes).filter(
		n => n.type === 'file' && isMusicName(n.name)
	);
	const next: Track[] = [];
	for (const n of nodes) {
		const exist = tracks.value.find(t => t.id === n.id);
		if (exist) {
			const info = trackInfo(n.name);
			next.push({ ...exist, name: info.name, singer: info.singer });
			continue;
		}
		const rec = await getMusic(n.id);
		// 被更新的调用打断：释放本次已创建的 URL，避免泄漏
		if (token !== syncToken) {
			pendingUrls.forEach(u => URL.revokeObjectURL(u));
			pendingUrls = [];
			return;
		}
		// 无二进制的音频节点（历史数据）跳过
		if (!rec) continue;
		const info = trackInfo(n.name);
		const url = URL.createObjectURL(rec.blob);
		pendingUrls.push(url);
		next.push({
			id: n.id,
			name: info.name,
			singer: info.singer,
			url,
			duration: rec.duration || 0,
		});
	}
	if (token !== syncToken) {
		pendingUrls.forEach(u => URL.revokeObjectURL(u));
		pendingUrls = [];
		return;
	}
	// 释放已移除曲目的会话 URL
	const keep = new Set(next.map(t => t.id));
	tracks.value.forEach(t => {
		if (!keep.has(t.id)) URL.revokeObjectURL(t.url);
	});
	tracks.value = next;
	pendingUrls = [];
	if (cur.value >= tracks.value.length) cur.value = -1;
};

watch(fsSig, () => syncFromFs(), { immediate: true });

// 自动播放：双击文件打开 / 曲库加载完成时
watch(tracks, list => {
	if (!pendingOpenId || !list.length) return;
	const idx = list.findIndex(t => t.id === pendingOpenId);
	if (idx >= 0) {
		pendingOpenId = null;
		tab.value = 'now';
		play(idx);
	}
});

// 组件卸载：暂停播放并释放会话内的 Object URL（fs 与 DB 数据保留）
onBeforeUnmount(() => {
	document.removeEventListener('keydown', onKey);
	const audio = audioRef.value;
	if (audio) {
		audio.pause();
		audio.removeAttribute('src');
		audio.load();
	}
	playing.value = false;
	syncToken++; // 使进行中的 syncFromFs 失效
	pendingUrls.forEach(u => URL.revokeObjectURL(u));
	pendingUrls = [];
	tracks.value.forEach(t => URL.revokeObjectURL(t.url));
	document.title = defaultTitle;
});

/* ---------- 导入音乐（fs 节点 + IndexedDB 双写，「音乐」目录可见） ---------- */
/** 临时 Audio 预读时长（入库后回写）；内部自建并释放 Object URL，避免泄漏 */
const probeDuration = (blob: Blob) =>
	new Promise<number>(resolve => {
		const url = URL.createObjectURL(blob);
		const a = new Audio();
		let done = false;
		const finish = (d: number) => {
			if (done) return;
			done = true;
			a.onloadedmetadata = null;
			a.onerror = null;
			a.removeAttribute('src');
			a.load();
			URL.revokeObjectURL(url);
			resolve(d);
		};
		a.preload = 'metadata';
		a.onloadedmetadata = () => finish(isFinite(a.duration) ? a.duration : 0);
		a.onerror = () => finish(0);
		a.src = url;
	});

/** 导入进度状态 */
const importing = reactive({ active: false, done: 0, total: 0, name: '' });
const importPercent = computed(() =>
	importing.total ? Math.round((importing.done / importing.total) * 100) : 0
);

const onImportMusic = async (e: Event) => {
	const input = e.target as HTMLInputElement;
	const files = Array.from(input.files || []).filter(
		f =>
			f.type.startsWith('audio/') ||
			/\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(f.name)
	);
	input.value = '';
	if (!files.length) return;
	importing.active = true;
	importing.done = 0;
	importing.total = files.length;
	for (const f of files) {
		importing.name = f.name;
		// 让出主线程渲染当前进度行
		await nextTick();
		// 文件系统「音乐」目录建节点（资源管理器可见可管理）+ 二进制入库
		const node = fsStore.create(
			fsStore.ensureMusicDir() ?? null,
			f.name,
			'file'
		);
		fsStore.updateContent(node.id, JSON.stringify({ music: 1 }));
		const rec: IMusicRecord = { id: node.id, blob: f, duration: 0 };
		await putMusic(rec);
		probeDuration(f).then(dur => {
			if (dur) putMusic({ ...rec, duration: dur });
		});
		importing.done += 1;
	}
	// 停留片刻展示 100%，再收起浮层
	await new Promise(r => setTimeout(r, 350));
	importing.active = false;
	systemStore.pushNotify(
		'Groove 音乐',
		t('已导入 {n} 首歌曲到「音乐」目录', { n: importing.total })
	);
};

/* ---------- 导入歌词（fs 节点，文本直存 content） ---------- */
const onImportLyric = async (e: Event) => {
	const input = e.target as HTMLInputElement;
	const files = Array.from(input.files || []);
	input.value = '';
	for (const f of files) {
		if (!isLrcName(f.name) && !f.name.endsWith('.txt')) continue;
		const text = await f.text();
		if (!text.trim()) continue;
		const node = fsStore.create(
			fsStore.ensureMusicDir() ?? null,
			f.name,
			'file'
		);
		fsStore.updateContent(node.id, text);
	}
};

const removeTrack = (t: Track) => {
	// fs.remove 联动清理 IndexedDB 二进制，watch 同步刷新列表
	fsStore.remove(t.id);
	if (t.id === current.value?.id) {
		const audio = audioRef.value;
		if (audio) {
			audio.pause();
			audio.removeAttribute('src');
			audio.load();
		}
		playing.value = false;
		cur.value = -1;
		if (tracks.value.length > 1) {
			// 延迟到 watch 同步后播放下一首邻近曲目
			setTimeout(() => {
				if (!current.value && tracks.value.length) play(0);
			}, 300);
		}
	}
};

/* ---------- 歌词解析与同步 ---------- */
interface LyricLine {
	time: number;
	text: string;
}
const parseLyric = (raw: string): LyricLine[] => {
	const lines: LyricLine[] = [];
	for (const line of raw.split(/\r?\n/)) {
		const times = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
		if (!times.length) continue;
		const text = line.replace(/\[[^\]]*\]/g, '').trim();
		for (const t of times) {
			lines.push({ time: Number(t[1]) * 60 + Number(t[2]), text });
		}
	}
	return lines.sort((a, b) => a.time - b.time);
};

const lyricLines = computed(() => {
	const node = current.value ? fsStore.nodes[current.value.id] : null;
	return node ? parseLyric(findLyric(node)) : [];
});
const lyricIdx = computed(() => {
	if (!lyricLines.value.length) return -1;
	let idx = -1;
	for (let i = 0; i < lyricLines.value.length; i++) {
		if (lyricLines.value[i].time <= currentTime.value + 0.2) idx = i;
		else break;
	}
	return idx;
});

// 当前行变化 → 平滑滚动到歌词区中间（用户悬停歌词时不打扰）
const scrollToLyric = (idx: number) => {
	if (idx < 0 || !lyricRef.value) return;
	const box = lyricRef.value;
	const line = box.querySelectorAll('.mu-lyric-line')[idx] as
		HTMLElement | undefined;
	if (!line) return;
	box.scrollTo({
		top: line.offsetTop - box.clientHeight / 2 + line.clientHeight / 2,
		behavior: 'smooth',
	});
};
watch(lyricIdx, idx => {
	if (lyricHover.value) return;
	nextTick(() => scrollToLyric(idx));
});

/* ---------- 页面标题：播放时显示当前歌词 ---------- */
const defaultTitle = document.title;
const pageTitle = computed(() => {
	const t = current.value;
	if (!t) return defaultTitle;
	const line = lyricLines.value[lyricIdx.value]?.text;
	if (playing.value && line) return `♪ ${line} - ${t.name}`;
	if (playing.value) return `♪ ${t.name} - ${t.singer}`;
	return `⏸ ${t.name} - ${t.singer}`;
});
watch(
	pageTitle,
	title => {
		if (document.title !== title) document.title = title;
	},
	{ immediate: true }
);

/* ---------- 歌词悬停：中线 + 时间 + 点击跳转（网易云风格） ---------- */
const lyricHover = ref(false);
/** 中线对齐的歌词行索引 */
const centerIdx = ref(-1);

const onLyricMove = () => {
	if (!lyricHover.value) lyricHover.value = true;
	const box = lyricRef.value;
	if (!box) return;
	const centerY = box.scrollTop + box.clientHeight / 2;
	const lines = [...box.querySelectorAll('.mu-lyric-line')] as HTMLElement[];
	let best = -1;
	let bestDist = Infinity;
	lines.forEach((el, i) => {
		const c = el.offsetTop + el.offsetHeight / 2;
		const d = Math.abs(c - centerY);
		if (d < bestDist) {
			bestDist = d;
			best = i;
		}
	});
	centerIdx.value = best;
};

const onLyricLeave = () => {
	lyricHover.value = false;
	centerIdx.value = -1;
	// 离开后滚回当前播放行
	if (lyricIdx.value >= 0) scrollToLyric(lyricIdx.value);
};

/** 点击歌词行 / 中线按钮：跳转播放进度 */
const seekToLyric = (i: number) => {
	const line = lyricLines.value[i];
	const audio = audioRef.value;
	if (!line || !audio) return;
	audio.currentTime = line.time;
	currentTime.value = line.time;
};

/* ---------- 播放控制 ---------- */
const fmt = (s: number) => {
	if (!isFinite(s) || s < 0) return '0:00';
	const m = Math.floor(s / 60);
	const sec = Math.floor(s % 60);
	return `${m}:${String(sec).padStart(2, '0')}`;
};

const modeIcon = computed(
	() => ({ order: '🔁', single: '🔂', random: '🔀' })[mode.value]
);
const modeTitle = computed(() =>
	t({ order: '顺序播放', single: '单曲循环', random: '随机播放' }[mode.value])
);
const cycleMode = () => {
	mode.value =
		mode.value === 'order'
			? 'single'
			: mode.value === 'single'
				? 'random'
				: 'order';
};

const play = (i: number) => {
	const t = tracks.value[i];
	const audio = audioRef.value;
	if (!t || !audio) return;
	if (i === cur.value) {
		toggle();
		return;
	}
	cur.value = i;
	currentTime.value = 0;
	duration.value = t.duration || 0;
	audio.src = t.url;
	applyAudioVolume();
	audio
		.play()
		.then(() => (playing.value = true))
		.catch(() => (playing.value = false));
};

const toggle = () => {
	const audio = audioRef.value;
	if (!audio || !current.value) {
		if (tracks.value.length) play(0);
		return;
	}
	if (playing.value) {
		audio.pause();
		playing.value = false;
	} else {
		audio
			.play()
			.then(() => (playing.value = true))
			.catch(() => (playing.value = false));
	}
};

const nextIdx = () => {
	const n = tracks.value.length;
	if (!n) return -1;
	if (mode.value === 'random') {
		if (n === 1) return 0;
		let r = Math.floor(Math.random() * n);
		if (r === cur.value) r = (r + 1) % n;
		return r;
	}
	return (cur.value + 1) % n;
};
const prevIdx = () => {
	const n = tracks.value.length;
	if (!n) return -1;
	if (mode.value === 'random') return Math.floor(Math.random() * n);
	return (cur.value - 1 + n) % n;
};
const next = () => {
	const i = nextIdx();
	if (i >= 0) play(i);
};
const prev = () => {
	// 播放超过 3 秒 → 回到本曲开头（常规播放器行为）
	if (currentTime.value > 3) {
		const audio = audioRef.value;
		if (audio) {
			audio.currentTime = 0;
			currentTime.value = 0;
		}
		return;
	}
	const i = prevIdx();
	if (i >= 0) play(i);
};

const onEnded = () => {
	if (mode.value === 'single') {
		const audio = audioRef.value;
		if (audio) {
			audio.currentTime = 0;
			audio.play().catch(() => {});
		}
		return;
	}
	const i = nextIdx();
	if (i >= 0) play(i);
};

const onTime = () => {
	const audio = audioRef.value;
	if (audio) currentTime.value = audio.currentTime;
};
const onMeta = () => {
	const audio = audioRef.value;
	if (!audio) return;
	duration.value = audio.duration || 0;
	const t = current.value;
	if (t && duration.value && duration.value !== t.duration) {
		t.duration = duration.value;
		getMusic(t.id).then(rec => {
			if (rec) putMusic({ ...rec, duration: duration.value });
		});
	}
};
const onSeek = (e: Event) => {
	const v = Number((e.target as HTMLInputElement).value);
	const audio = audioRef.value;
	if (audio && isFinite(v)) {
		audio.currentTime = v;
		currentTime.value = v;
	}
};
const onVolume = (e: Event) => {
	volume.value = Number((e.target as HTMLInputElement).value);
	muted.value = volume.value === 0;
	applyAudioVolume();
};
const muteToggle = () => {
	muted.value = !muted.value;
	applyAudioVolume();
};
/** 最终音量 = 系统托盘音量 × 播放器音量（系统音量为主音量） */
const applyAudioVolume = () => {
	const audio = audioRef.value;
	if (!audio) return;
	const sys = systemStore.muted ? 0 : systemStore.volume / 100;
	audio.volume = muted.value ? 0 : sys * volume.value;
};
// 系统托盘音量 / 静音变化 → 实时联动播放器
watch(
	() => [systemStore.volume, systemStore.muted],
	() => applyAudioVolume()
);

/* ---------- 键盘：空格播放/暂停 ---------- */
const onKey = (e: KeyboardEvent) => {
	const el = e.target as HTMLElement | null;
	if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
	if (e.code === 'Space' && current.value) {
		e.preventDefault();
		toggle();
	}
};
onMounted(() => document.addEventListener('keydown', onKey));
</script>

<style scoped lang="less">
.music {
	height: 100%;
	display: grid;
	grid-template-columns: 180px 1fr;
	grid-template-rows: 1fr 72px;
	grid-template-areas:
		'side main'
		'bar bar';
	background: #1f1f1f;
	color: #fff;
	overflow: hidden;
	user-select: none;

	.mu-side {
		grid-area: side;
		background: #191919;
		padding: 14px 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		.mu-brand {
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 6px 16px 14px;
			font-size: 15px;
			font-weight: 600;
			.mu-logo {
				color: hsl(var(--mu-h), 85%, 62%);
				font-size: 18px;
				transition: color 0.8s ease;
			}
		}
		.mu-nav {
			padding: 9px 16px;
			font-size: 13px;
			color: #ccc;
			cursor: pointer;
			border-left: 3px solid transparent;
			&:hover {
				background: rgba(255, 255, 255, 0.06);
			}
			&.active {
				background: rgba(255, 255, 255, 0.1);
				border-left-color: hsl(var(--mu-h), 80%, 58%);
				color: #fff;
			}
			.mu-ico {
				display: inline-block;
				width: 18px;
				font-size: 11px;
				color: #999;
			}
		}
		.mu-import {
			margin: 14px 16px 0;
			padding: 8px;
			font-size: 12px;
			color: #fff;
			background: linear-gradient(
				135deg,
				hsl(var(--mu-h), 70%, 46%),
				hsl(calc(var(--mu-h) + 40), 65%, 52%)
			);
			border: none;
			border-radius: 3px;
			cursor: pointer;
			transition: filter 0.15s;
			&:hover {
				filter: brightness(1.15);
			}
			&.mu-import-lrc {
				margin-top: 6px;
				background: transparent;
				border: 1px solid hsla(var(--mu-h), 70%, 58%, 0.6);
				color: hsl(var(--mu-h), 85%, 72%);
				&:hover {
					background: hsla(var(--mu-h), 70%, 50%, 0.15);
					filter: none;
				}
			}
		}
		.mu-tip {
			padding: 10px 16px 0;
			font-size: 11px;
			color: #888;
		}
		/* 设置：关闭行为 */
		.mu-setting {
			margin-top: auto;
			padding: 12px 16px 4px;
			border-top: 1px solid rgba(255, 255, 255, 0.07);
			.mu-set-title {
				font-size: 11px;
				color: #888;
				margin-bottom: 8px;
				text-transform: uppercase;
				letter-spacing: 0.5px;
			}
			.mu-set-row {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				font-size: 12px;
				color: #ddd;
				cursor: pointer;
				.mu-switch {
					position: relative;
					flex-shrink: 0;
					width: 36px;
					height: 18px;
					input {
						opacity: 0;
						width: 0;
						height: 0;
					}
					.mu-slider {
						position: absolute;
						inset: 0;
						background: rgba(255, 255, 255, 0.2);
						border-radius: 18px;
						transition: background 0.2s;
						&::before {
							content: '';
							position: absolute;
							width: 14px;
							height: 14px;
							left: 2px;
							top: 2px;
							background: #fff;
							border-radius: 50%;
							transition: transform 0.2s;
						}
					}
					&.on .mu-slider {
						background: hsl(var(--mu-h), 72%, 52%);
						&::before {
							transform: translateX(18px);
						}
					}
				}
			}
			.mu-set-hint {
				margin-top: 6px;
				font-size: 10px;
				color: #777;
				line-height: 1.4;
			}
		}
	}

	.mu-main {
		grid-area: main;
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		/* 氛围光晕层（随曲目变色），置于内容之下 */
		.mu-amb {
			position: absolute;
			inset: 0;
			pointer-events: none;
			transition: background 0.8s ease;
		}
		/* 导入进度浮层 */
		.mu-importing {
			position: absolute;
			inset: 0;
			z-index: 20;
			display: flex;
			align-items: center;
			justify-content: center;
			background: rgba(0, 0, 0, 0.55);
			.mi-panel {
				width: 320px;
				padding: 18px 20px;
				background: #2b2b2b;
				border: 1px solid rgba(255, 255, 255, 0.12);
				border-radius: 8px;
				box-shadow: 0 14px 44px rgba(0, 0, 0, 0.5);
				.mi-title {
					font-size: 14px;
					font-weight: 600;
					margin-bottom: 10px;
				}
				.mi-file {
					font-size: 12px;
					color: #aaa;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
					margin-bottom: 10px;
				}
				.mi-bar {
					height: 6px;
					border-radius: 3px;
					background: rgba(255, 255, 255, 0.14);
					overflow: hidden;
					.mi-bar-fill {
						height: 100%;
						border-radius: 3px;
						background: linear-gradient(
							135deg,
							hsl(var(--mu-h), 72%, 52%),
							hsl(calc(var(--mu-h) + 50), 66%, 56%)
						);
						transition: width 0.25s ease;
					}
				}
				.mi-meta {
					margin-top: 8px;
					font-size: 11px;
					color: #999;
					text-align: right;
					font-variant-numeric: tabular-nums;
				}
			}
		}
		.mu-head {
			position: relative;
			padding: 18px 22px 8px;
			font-size: 20px;
			font-weight: 600;
			flex-shrink: 0;
			display: flex;
			align-items: baseline;
			gap: 10px;
			.mu-head-sub {
				font-size: 12px;
				font-weight: 400;
				color: #999;
			}
		}
		/* 表头 */
		.mu-thead {
			position: relative;
			display: grid;
			grid-template-columns: 26px 34px 1fr 100px 30px 44px 22px;
			gap: 8px;
			padding: 4px 20px 8px;
			font-size: 11px;
			color: #8a8a8a;
			border-bottom: 1px solid rgba(255, 255, 255, 0.07);
			flex-shrink: 0;
			.c-idx,
			.c-dur,
			.c-lrc {
				text-align: center;
			}
		}
		.mu-list {
			position: relative;
			flex: 1;
			overflow-y: auto;
			margin: 0;
			padding: 4px 10px 10px;
			list-style: none;
			li {
				display: grid;
				grid-template-columns: 26px 34px 1fr 100px 30px 44px 22px;
				align-items: center;
				gap: 8px;
				padding: 6px 10px;
				border-radius: 5px;
				cursor: default;
				font-size: 13px;
				transition: background 0.15s;
				&:hover {
					background: rgba(255, 255, 255, 0.07);
					.mu-del {
						visibility: visible;
					}
					/* 封面悬停：出现播放键 */
					.mu-cover-sm {
						.mu-cover-ico {
							opacity: 0;
						}
						.mu-cover-play {
							opacity: 1;
							transform: scale(1);
						}
					}
				}
				&.playing {
					background: hsla(var(--mu-h), 70%, 50%, 0.14);
					.mu-name {
						color: hsl(var(--mu-h), 90%, 72%);
					}
				}
				&.active {
					outline: 1px solid hsla(var(--mu-h), 70%, 55%, 0.55);
				}
				.mu-idx {
					text-align: center;
					color: #888;
					font-size: 12px;
				}
				.mu-cover-sm {
					position: relative;
					width: 30px;
					height: 30px;
					border-radius: 3px;
					background: linear-gradient(
						135deg,
						hsl(var(--mu-h), 72%, 48%),
						hsl(calc(var(--mu-h) + 55), 65%, 52%)
					);
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 14px;
					cursor: pointer;
					.mu-cover-play {
						position: absolute;
						inset: 0;
						display: flex;
						align-items: center;
						justify-content: center;
						font-size: 12px;
						background: rgba(0, 0, 0, 0.42);
						border-radius: 3px;
						opacity: 0;
						transform: scale(0.6);
						transition: all 0.15s;
					}
					.mu-cover-ico {
						transition: opacity 0.15s;
					}
				}
				.mu-name {
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
				.mu-artist,
				.mu-dur {
					color: #999;
					font-size: 12px;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
				.mu-lrc {
					font-size: 11px;
					color: #666;
					text-align: center;
					&.has {
						color: #4caf78;
					}
				}
				.mu-del {
					visibility: hidden;
					color: #999;
					text-align: center;
					cursor: pointer;
					&:hover {
						color: #ff6b6b;
					}
				}
			}
		}
		/* 均衡器动画（播放中标识） */
		.mu-eq {
			display: inline-flex;
			align-items: flex-end;
			gap: 2px;
			height: 12px;
			i {
				width: 3px;
				border-radius: 1px;
				background: hsl(var(--mu-h), 85%, 65%);
				animation: mu-eq 0.9s ease-in-out infinite;
				&:nth-child(1) {
					height: 40%;
					animation-delay: 0s;
				}
				&:nth-child(2) {
					height: 90%;
					animation-delay: 0.25s;
				}
				&:nth-child(3) {
					height: 60%;
					animation-delay: 0.5s;
				}
			}
			&.mu-eq-bar i:nth-child(4) {
				height: 75%;
				animation-delay: 0.35s;
			}
		}
		@keyframes mu-eq {
			0%,
			100% {
				transform: scaleY(0.5);
			}
			50% {
				transform: scaleY(1);
			}
		}
		.mu-now {
			position: relative;
			flex: 1;
			display: grid;
			grid-template-columns: minmax(150px, 220px) 1fr;
			gap: 18px;
			padding: 10px 24px 18px;
			overflow: hidden;
			.mu-now-left {
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				gap: 10px;
				.mu-art-wrap {
					position: relative;
					.mu-art-glow {
						position: absolute;
						inset: -18px;
						border-radius: 50%;
						filter: blur(24px);
						opacity: 0.75;
						transition: background 0.8s ease;
					}
					/* 圆形唱片封面：外圈渐变 + 中心轴孔 */
					.mu-art {
						position: relative;
						width: 116px;
						height: 116px;
						border-radius: 50%;
						background:
							radial-gradient(
								circle at center,
								rgba(0, 0, 0, 0.85) 0 8%,
								transparent 8.5% 15%,
								rgba(0, 0, 0, 0.18) 15% 16%,
								transparent 16%
							),
							linear-gradient(
								135deg,
								hsl(var(--mu-h), 72%, 48%),
								hsl(calc(var(--mu-h) + 55), 66%, 52%) 60%,
								hsl(calc(var(--mu-h) + 110), 60%, 50%)
							);
						display: flex;
						align-items: center;
						justify-content: center;
						font-size: 38px;
						box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
						&.spin {
							animation: mu-spin 8s linear infinite;
						}
					}
				}
				.mu-now-name {
					font-size: 18px;
					font-weight: 600;
					max-width: 100%;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
				.mu-now-artist {
					color: #aaa;
					font-size: 13px;
				}
			}
			@keyframes mu-spin {
				from {
					transform: rotate(0deg);
				}
				to {
					transform: rotate(360deg);
				}
			}
			/* 歌词包裹层：承载固定中线（不随滚动内容移动） */
			.mu-lyric-wrap {
				position: relative;
				overflow: hidden;
				display: flex;
				flex-direction: column;
			}
			/* 悬停中线：固定容器中心（半透明深色按钮 + 细线 + 时间） */
			.mu-center-line {
				position: absolute;
				left: 0;
				right: 0;
				top: 50%;
				transform: translateY(-50%);
				display: flex;
				align-items: center;
				gap: 10px;
				pointer-events: none;
				z-index: 3;
				padding: 0 6px;
				.mu-cl-btn {
					pointer-events: auto;
					width: 28px;
					height: 28px;
					border-radius: 50%;
					border: 1px solid rgba(255, 255, 255, 0.35);
					flex-shrink: 0;
					background: rgba(0, 0, 0, 0.45);
					color: #fff;
					font-size: 10px;
					cursor: pointer;
					display: flex;
					align-items: center;
					justify-content: center;
					transition: all 0.15s;
					&:hover {
						background: hsla(var(--mu-h), 75%, 55%, 0.9);
						border-color: transparent;
					}
				}
				.mu-cl-line {
					flex: 1;
					height: 1px;
					background: rgba(255, 255, 255, 0.35);
				}
				.mu-cl-time {
					font-size: 12px;
					color: rgba(255, 255, 255, 0.85);
					font-variant-numeric: tabular-nums;
				}
			}
			.mu-lyric {
				flex: 1;
				overflow-y: auto;
				padding: 0 6px;
				mask-image: linear-gradient(
					to bottom,
					transparent,
					#000 12%,
					#000 88%,
					transparent
				);
				.mu-lyric-pad {
					height: 46%;
				}
				.mu-lyric-line {
					display: flex;
					align-items: center;
					gap: 8px;
					padding: 7px 10px;
					font-size: 14px;
					line-height: 1.5;
					color: #9a9a9a;
					text-align: center;
					cursor: pointer;
					transition: all 0.25s;
					.ll-text {
						flex: 1;
						text-align: center;
					}
					.ll-time {
						font-size: 11px;
						color: #888;
						min-width: 36px;
						text-align: right;
						font-variant-numeric: tabular-nums;
						opacity: 0;
						transition: opacity 0.2s;
					}
					&:hover {
						color: #e5e5e5;
						.ll-time {
							opacity: 1;
						}
					}
					&.on {
						color: hsl(var(--mu-h), 92%, 74%);
						font-size: 16px;
						font-weight: 600;
						text-shadow: 0 0 18px hsla(var(--mu-h), 80%, 60%, 0.45);
					}
					&.near {
						color: #fff;
					}
				}
				&.mu-lyric-none {
					display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;
					color: #777;
					p {
						margin: 0;
						font-size: 13px;
					}
					.mu-lyric-hint {
						font-size: 11px;
						color: #666;
						margin-top: 6px;
					}
				}
			}
		}
	}

	.mu-empty {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		color: #777;
		.mu-empty-ico {
			font-size: 54px;
			color: #555;
		}
		p {
			margin: 0;
			font-size: 13px;
		}
		.mu-empty-btn {
			margin-top: 6px;
			padding: 8px 20px;
			font-size: 13px;
			color: #fff;
			background: #f7630c;
			border: none;
			border-radius: 3px;
			cursor: pointer;
			&:hover {
				background: #ff8c3a;
			}
		}
	}

	.mu-bar {
		grid-area: bar;
		background: rgba(41, 41, 41, 0.88);
		backdrop-filter: blur(10px);
		border-top: 1px solid hsla(var(--mu-h), 60%, 55%, 0.22);
		display: grid;
		grid-template-columns: 250px 1fr;
		align-items: center;
		padding: 0 14px;
		gap: 10px;
		.mu-bar-left {
			display: flex;
			align-items: center;
			gap: 10px;
			min-width: 0;
			.mu-bar-cover {
				width: 44px;
				height: 44px;
				border-radius: 4px;
				background: linear-gradient(
					135deg,
					hsl(var(--mu-h), 72%, 48%),
					hsl(calc(var(--mu-h) + 55), 65%, 52%)
				);
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 20px;
				flex-shrink: 0;
				transition: background 0.8s ease;
				&.pulse {
					animation: mu-pulse 1.6s ease-in-out infinite;
				}
			}
			.mu-eq-bar {
				margin-left: auto;
				height: 16px;
			}
			.mu-bar-info {
				min-width: 0;
				.mu-bar-name {
					font-size: 13px;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
				.mu-bar-artist {
					font-size: 11px;
					color: #999;
					overflow: hidden;
					white-space: nowrap;
					text-overflow: ellipsis;
				}
			}
		}
		@keyframes mu-pulse {
			0%,
			100% {
				box-shadow: 0 0 0 0 hsla(var(--mu-h), 80%, 60%, 0.45);
			}
			50% {
				box-shadow: 0 0 0 7px hsla(var(--mu-h), 80%, 60%, 0);
			}
		}
		.mu-bar-center {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 4px;
			.mu-ctrl {
				display: flex;
				align-items: center;
				gap: 6px;
				.mu-btn {
					width: 34px;
					height: 30px;
					border: none;
					background: transparent;
					color: #ddd;
					font-size: 15px;
					border-radius: 4px;
					cursor: pointer;
					&:hover {
						background: rgba(255, 255, 255, 0.1);
					}
					&.on {
						color: hsl(var(--mu-h), 90%, 70%);
					}
					&.mu-play {
						width: 42px;
						height: 34px;
						font-size: 16px;
						color: #fff;
						border-radius: 17px;
						background: linear-gradient(
							135deg,
							hsl(var(--mu-h), 75%, 50%),
							hsl(calc(var(--mu-h) + 50), 68%, 54%)
						);
						box-shadow: 0 3px 12px hsla(var(--mu-h), 75%, 50%, 0.4);
						transition:
							background 0.8s ease,
							transform 0.12s;
						&:hover {
							filter: brightness(1.12);
							transform: scale(1.05);
							background: linear-gradient(
								135deg,
								hsl(var(--mu-h), 75%, 50%),
								hsl(calc(var(--mu-h) + 50), 68%, 54%)
							);
						}
						&:active {
							transform: scale(0.96);
						}
					}
				}
				.mu-vol-inline {
					width: 86px;
					margin-left: 4px;
				}
			}
			.mu-seek {
				display: flex;
				align-items: center;
				gap: 8px;
				width: 100%;
				max-width: 560px;
				.mu-time {
					font-size: 11px;
					color: #999;
					width: 34px;
					text-align: center;
					flex-shrink: 0;
					font-variant-numeric: tabular-nums;
				}
			}
		}
		.mu-range {
			-webkit-appearance: none;
			appearance: none;
			flex: 1;
			height: 4px;
			border-radius: 2px;
			background: rgba(255, 255, 255, 0.18);
			outline: none;
			cursor: pointer;
			transition: height 0.12s;
			&::-webkit-slider-thumb {
				-webkit-appearance: none;
				width: 12px;
				height: 12px;
				border-radius: 50%;
				background: #fff;
				box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
				opacity: 0;
				transition: opacity 0.15s;
			}
			&:hover {
				height: 6px;
				&::-webkit-slider-thumb {
					opacity: 1;
				}
			}
		}
	}
}
</style>
