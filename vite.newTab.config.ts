import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { fileURLToPath, URL } from 'node:url';
import { CRX_OUTDIR } from './globalConfig';
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons';
import Icons from 'unplugin-icons/vite';
import { FileSystemIconLoader } from 'unplugin-icons/loaders';
import IconsResolver from 'unplugin-icons/resolver';
import Components from 'unplugin-vue-components/vite';

// https://vitejs.dev/config/
export default defineConfig({
	build: {
		// 输出目录
		outDir: CRX_OUTDIR,
		rollupOptions: {
			input: {
				index: path.resolve(__dirname, './popup.html'),
				newTab: path.resolve(__dirname, './newTab.html'),
			},
			output: {
				chunkFileNames: 'static/js/[name]-[hash].js',
				entryFileNames: 'static/js/[name]-[hash].js',
				assetFileNames: 'static/[ext]/[name]-[hash].[ext]',
			},
		},
	},

	server: {
		// 指定dev sever的端口号，默认为5173
		port: 3001,
		// 端口被占用时直接报错退出（避免静默跳到其他端口）
		strictPort: true,
		// 自动打开浏览器运行以下页面
		open: '/newTab.html',
		// 设置反向代理
		proxy: {
			// 以下示例表示：请求URL中含有"/api"，则反向代理到http://localhost
			// 例如: http://localhost:3000/api/login -> http://localhost/api/login
			// 如果反向代理到localhost报错Error: connect ECONNREFUSED ::1:80，
			// 则将localhost改127.0.0.1
			'/api': {
				target: 'http://127.0.0.1/',
				changeOrigin: true,
			},
		},
	},
	resolve: {
		alias: {
			'@': path.resolve(__dirname, 'src'),
			// PPTist 源码命名空间（src/pptist，源码内 @/ 已批量替换为 @pptist/）
			'@pptist': fileURLToPath(new URL('./src/pptist', import.meta.url)),
		},
	},
	css: {
		preprocessorOptions: {
			scss: {
				// PPTist 样式变量/混入注入
				additionalData: `
					@import '@/pptist/assets/styles/variable.scss';
					@import '@/pptist/assets/styles/mixin.scss';
				`,
			},
		},
	},
	plugins: [
		vue(),
		// PPTist 图标自动解析（i-xxx 组件），不影响主项目其余代码
		Components({
			dirs: [],
			resolvers: [
				IconsResolver({
					prefix: 'i',
					customCollections: ['custom'],
				}),
			],
		}),
		Icons({
			compiler: 'vue3',
			autoInstall: false,
			customCollections: {
				custom: FileSystemIconLoader('src/pptist/assets/icons'),
			},
			scale: 1,
			defaultClass: 'i-icon',
		}),
		createSvgIconsPlugin({
			// 指定需要缓存的图标文件夹
			iconDirs: [path.resolve(process.cwd(), 'src/icons')],
			// 指定symbolId格式
			symbolId: 'icon-[dir]-[name]',
			// customDomId: '__svg__icons__dom__',
		}),
	],
});
