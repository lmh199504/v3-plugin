// vite.popup.config.ts
import { defineConfig } from "file:///D:/code/v3-plugin/node_modules/vite/dist/node/index.js";
import vue from "file:///D:/code/v3-plugin/node_modules/@vitejs/plugin-vue/dist/index.mjs";
import path from "path";
import { fileURLToPath, URL } from "node:url";

// globalConfig.js
var CRX_OUTDIR = "build";

// vite.popup.config.ts
import externalGlobals from "file:///D:/code/v3-plugin/node_modules/rollup-plugin-external-globals/index.js";
import { createSvgIconsPlugin } from "file:///D:/code/v3-plugin/node_modules/vite-plugin-svg-icons/dist/index.mjs";
var __vite_injected_original_dirname = "D:\\code\\v3-plugin";
var __vite_injected_original_import_meta_url = "file:///D:/code/v3-plugin/vite.popup.config.ts";
var vite_popup_config_default = defineConfig({
  build: {
    // 输出目录
    outDir: CRX_OUTDIR,
    rollupOptions: {
      input: {
        index: path.resolve(__vite_injected_original_dirname, "./popup.html"),
        newTab: path.resolve(__vite_injected_original_dirname, "./newTab.html")
      },
      output: {
        chunkFileNames: "static/js/[name]-[hash].js",
        entryFileNames: "static/js/[name]-[hash].js",
        assetFileNames: "static/[ext]/[name]-[hash].[ext]"
      },
      external: ["vue", "vue-i18n", "vue-demi"],
      plugins: [
        externalGlobals({
          vue: "Vue",
          "vue-i18n": "VueI18n",
          "vue-demi": "VueDemi"
        })
      ]
    }
  },
  server: {
    // 指定dev sever的端口号，默认为5173
    port: 3e3,
    // 自动打开浏览器运行以下页面
    open: "/",
    // 设置反向代理
    proxy: {
      // 以下示例表示：请求URL中含有"/api"，则反向代理到http://localhost
      // 例如: http://localhost:3000/api/login -> http://localhost/api/login
      // 如果反向代理到localhost报错Error: connect ECONNREFUSED ::1:80，
      // 则将localhost改127.0.0.1
      "/api": {
        target: "http://127.0.0.1/",
        changeOrigin: true
      }
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "src"),
      // PPTist 源码命名空间（与 vite.newTab.config.ts 保持一致，newTab 入口在此构建）
      "@pptist": fileURLToPath(new URL("./src/pptist", __vite_injected_original_import_meta_url))
    }
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `
					@import '@/pptist/assets/styles/variable.scss';
					@import '@/pptist/assets/styles/mixin.scss';
				`
      }
    }
  },
  plugins: [
    vue(),
    createSvgIconsPlugin({
      // 指定需要缓存的图标文件夹
      iconDirs: [path.resolve(process.cwd(), "src/icons")],
      // 指定symbolId格式
      symbolId: "icon-[dir]-[name]"
      /**
       * 自定义插入位置
       * @default: body-last
       */
      // inject?: 'body-last' | 'body-first'
      /**
       * custom dom id
       * @default: __svg__icons__dom__
       */
      // customDomId: '__svg__icons__dom__',
    })
  ]
});
export {
  vite_popup_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5wb3B1cC5jb25maWcudHMiLCAiZ2xvYmFsQ29uZmlnLmpzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxcY29kZVxcXFx2My1wbHVnaW5cIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIkQ6XFxcXGNvZGVcXFxcdjMtcGx1Z2luXFxcXHZpdGUucG9wdXAuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9EOi9jb2RlL3YzLXBsdWdpbi92aXRlLnBvcHVwLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZyB9IGZyb20gJ3ZpdGUnO1xyXG5pbXBvcnQgdnVlIGZyb20gJ0B2aXRlanMvcGx1Z2luLXZ1ZSc7XHJcbmltcG9ydCBwYXRoIGZyb20gJ3BhdGgnO1xyXG5pbXBvcnQgeyBmaWxlVVJMVG9QYXRoLCBVUkwgfSBmcm9tICdub2RlOnVybCc7XHJcbmltcG9ydCB7IENSWF9PVVRESVIgfSBmcm9tICcuL2dsb2JhbENvbmZpZyc7XHJcbmltcG9ydCBleHRlcm5hbEdsb2JhbHMgZnJvbSAncm9sbHVwLXBsdWdpbi1leHRlcm5hbC1nbG9iYWxzJztcclxuXHJcbmltcG9ydCB7IGNyZWF0ZVN2Z0ljb25zUGx1Z2luIH0gZnJvbSAndml0ZS1wbHVnaW4tc3ZnLWljb25zJztcclxuXHJcbi8vIGh0dHBzOi8vdml0ZWpzLmRldi9jb25maWcvXHJcbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZyh7XHJcblx0YnVpbGQ6IHtcclxuXHRcdC8vIFx1OEY5M1x1NTFGQVx1NzZFRVx1NUY1NVxyXG5cdFx0b3V0RGlyOiBDUlhfT1VURElSLFxyXG5cdFx0cm9sbHVwT3B0aW9uczoge1xyXG5cdFx0XHRpbnB1dDoge1xyXG5cdFx0XHRcdGluZGV4OiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnLi9wb3B1cC5odG1sJyksXHJcblx0XHRcdFx0bmV3VGFiOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnLi9uZXdUYWIuaHRtbCcpLFxyXG5cdFx0XHR9LFxyXG5cdFx0XHRvdXRwdXQ6IHtcclxuXHRcdFx0XHRjaHVua0ZpbGVOYW1lczogJ3N0YXRpYy9qcy9bbmFtZV0tW2hhc2hdLmpzJyxcclxuXHRcdFx0XHRlbnRyeUZpbGVOYW1lczogJ3N0YXRpYy9qcy9bbmFtZV0tW2hhc2hdLmpzJyxcclxuXHRcdFx0XHRhc3NldEZpbGVOYW1lczogJ3N0YXRpYy9bZXh0XS9bbmFtZV0tW2hhc2hdLltleHRdJyxcclxuXHRcdFx0fSxcclxuXHRcdFx0ZXh0ZXJuYWw6IFsndnVlJywgJ3Z1ZS1pMThuJywgJ3Z1ZS1kZW1pJ10sXHJcblx0XHRcdHBsdWdpbnM6IFtcclxuXHRcdFx0XHRleHRlcm5hbEdsb2JhbHMoe1xyXG5cdFx0XHRcdFx0dnVlOiAnVnVlJyxcclxuXHRcdFx0XHRcdCd2dWUtaTE4bic6ICdWdWVJMThuJyxcclxuXHRcdFx0XHRcdCd2dWUtZGVtaSc6ICdWdWVEZW1pJyxcclxuXHRcdFx0XHR9KSxcclxuXHRcdFx0XSxcclxuXHRcdH0sXHJcblx0fSxcclxuXHRzZXJ2ZXI6IHtcclxuXHRcdC8vIFx1NjMwN1x1NUI5QWRldiBzZXZlclx1NzY4NFx1N0FFRlx1NTNFM1x1NTNGN1x1RkYwQ1x1OUVEOFx1OEJBNFx1NEUzQTUxNzNcclxuXHRcdHBvcnQ6IDMwMDAsXHJcblx0XHQvLyBcdTgxRUFcdTUyQThcdTYyNTNcdTVGMDBcdTZENEZcdTg5QzhcdTU2NjhcdThGRDBcdTg4NENcdTRFRTVcdTRFMEJcdTk4NzVcdTk3NjJcclxuXHRcdG9wZW46ICcvJyxcclxuXHRcdC8vIFx1OEJCRVx1N0Y2RVx1NTNDRFx1NTQxMVx1NEVFM1x1NzQwNlxyXG5cdFx0cHJveHk6IHtcclxuXHRcdFx0Ly8gXHU0RUU1XHU0RTBCXHU3OTNBXHU0RjhCXHU4ODY4XHU3OTNBXHVGRjFBXHU4QkY3XHU2QzQyVVJMXHU0RTJEXHU1NDJCXHU2NzA5XCIvYXBpXCJcdUZGMENcdTUyMTlcdTUzQ0RcdTU0MTFcdTRFRTNcdTc0MDZcdTUyMzBodHRwOi8vbG9jYWxob3N0XHJcblx0XHRcdC8vIFx1NEY4Qlx1NTk4MjogaHR0cDovL2xvY2FsaG9zdDozMDAwL2FwaS9sb2dpbiAtPiBodHRwOi8vbG9jYWxob3N0L2FwaS9sb2dpblxyXG5cdFx0XHQvLyBcdTU5ODJcdTY3OUNcdTUzQ0RcdTU0MTFcdTRFRTNcdTc0MDZcdTUyMzBsb2NhbGhvc3RcdTYyQTVcdTk1MTlFcnJvcjogY29ubmVjdCBFQ09OTlJFRlVTRUQgOjoxOjgwXHVGRjBDXHJcblx0XHRcdC8vIFx1NTIxOVx1NUMwNmxvY2FsaG9zdFx1NjUzOTEyNy4wLjAuMVxyXG5cdFx0XHQnL2FwaSc6IHtcclxuXHRcdFx0XHR0YXJnZXQ6ICdodHRwOi8vMTI3LjAuMC4xLycsXHJcblx0XHRcdFx0Y2hhbmdlT3JpZ2luOiB0cnVlLFxyXG5cdFx0XHR9LFxyXG5cdFx0fSxcclxuXHR9LFxyXG5cdHJlc29sdmU6IHtcclxuXHRcdGFsaWFzOiB7XHJcblx0XHRcdCdAJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ3NyYycpLFxyXG5cdFx0XHQvLyBQUFRpc3QgXHU2RTkwXHU3ODAxXHU1NDdEXHU1NDBEXHU3QTdBXHU5NUY0XHVGRjA4XHU0RTBFIHZpdGUubmV3VGFiLmNvbmZpZy50cyBcdTRGRERcdTYzMDFcdTRFMDBcdTgxRjRcdUZGMENuZXdUYWIgXHU1MTY1XHU1M0UzXHU1NzI4XHU2QjY0XHU2Nzg0XHU1RUZBXHVGRjA5XHJcblx0XHRcdCdAcHB0aXN0JzogZmlsZVVSTFRvUGF0aChuZXcgVVJMKCcuL3NyYy9wcHRpc3QnLCBpbXBvcnQubWV0YS51cmwpKSxcclxuXHRcdH0sXHJcblx0fSxcclxuXHRjc3M6IHtcclxuXHRcdHByZXByb2Nlc3Nvck9wdGlvbnM6IHtcclxuXHRcdFx0c2Nzczoge1xyXG5cdFx0XHRcdGFkZGl0aW9uYWxEYXRhOiBgXHJcblx0XHRcdFx0XHRAaW1wb3J0ICdAL3BwdGlzdC9hc3NldHMvc3R5bGVzL3ZhcmlhYmxlLnNjc3MnO1xyXG5cdFx0XHRcdFx0QGltcG9ydCAnQC9wcHRpc3QvYXNzZXRzL3N0eWxlcy9taXhpbi5zY3NzJztcclxuXHRcdFx0XHRgLFxyXG5cdFx0XHR9LFxyXG5cdFx0fSxcclxuXHR9LFxyXG5cdHBsdWdpbnM6IFtcclxuXHRcdHZ1ZSgpLFxyXG5cdFx0Y3JlYXRlU3ZnSWNvbnNQbHVnaW4oe1xyXG5cdFx0XHQvLyBcdTYzMDdcdTVCOUFcdTk3MDBcdTg5ODFcdTdGMTNcdTVCNThcdTc2ODRcdTU2RkVcdTY4MDdcdTY1ODdcdTRFRjZcdTU5MzlcclxuXHRcdFx0aWNvbkRpcnM6IFtwYXRoLnJlc29sdmUocHJvY2Vzcy5jd2QoKSwgJ3NyYy9pY29ucycpXSxcclxuXHRcdFx0Ly8gXHU2MzA3XHU1QjlBc3ltYm9sSWRcdTY4M0NcdTVGMEZcclxuXHRcdFx0c3ltYm9sSWQ6ICdpY29uLVtkaXJdLVtuYW1lXScsXHJcblxyXG5cdFx0XHQvKipcclxuXHRcdFx0ICogXHU4MUVBXHU1QjlBXHU0RTQ5XHU2M0QyXHU1MTY1XHU0RjREXHU3RjZFXHJcblx0XHRcdCAqIEBkZWZhdWx0OiBib2R5LWxhc3RcclxuXHRcdFx0ICovXHJcblx0XHRcdC8vIGluamVjdD86ICdib2R5LWxhc3QnIHwgJ2JvZHktZmlyc3QnXHJcblxyXG5cdFx0XHQvKipcclxuXHRcdFx0ICogY3VzdG9tIGRvbSBpZFxyXG5cdFx0XHQgKiBAZGVmYXVsdDogX19zdmdfX2ljb25zX19kb21fX1xyXG5cdFx0XHQgKi9cclxuXHRcdFx0Ly8gY3VzdG9tRG9tSWQ6ICdfX3N2Z19faWNvbnNfX2RvbV9fJyxcclxuXHRcdH0pLFxyXG5cdF0sXHJcbn0pO1xyXG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIkQ6XFxcXGNvZGVcXFxcdjMtcGx1Z2luXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJEOlxcXFxjb2RlXFxcXHYzLXBsdWdpblxcXFxnbG9iYWxDb25maWcuanNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0Q6L2NvZGUvdjMtcGx1Z2luL2dsb2JhbENvbmZpZy5qc1wiOy8vIENocm9tZSBFeHRlbnNpb24gXHU2NzAwXHU3RUM4YnVpbGRcdTc2RUVcdTVGNTVcclxuZXhwb3J0IGNvbnN0IENSWF9PVVRESVIgPSAnYnVpbGQnO1xyXG4vLyBcdTRFMzRcdTY1RjZidWlsZCBjb250ZW50IHNjcmlwdFx1NzY4NFx1NzZFRVx1NUY1NVxyXG5leHBvcnQgY29uc3QgQ1JYX0NPTlRFTlRfT1VURElSID0gJ19idWlsZF9jb250ZW50JztcclxuLy8gXHU0RTM0XHU2NUY2YnVpbGQgYmFja2dyb3VuZCBzY3JpcHRcdTc2ODRcdTc2RUVcdTVGNTVcclxuZXhwb3J0IGNvbnN0IENSWF9CQUNLR1JPVU5EX09VVERJUiA9ICdfYnVpbGRfYmFja2dyb3VuZCc7XHJcbi8vXHJcbmV4cG9ydCBjb25zdCBDUlhfVEFCX09VVERJUiA9ICdfYnVpbGRfdGFiJztcclxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUF1UCxTQUFTLG9CQUFvQjtBQUNwUixPQUFPLFNBQVM7QUFDaEIsT0FBTyxVQUFVO0FBQ2pCLFNBQVMsZUFBZSxXQUFXOzs7QUNGNUIsSUFBTSxhQUFhOzs7QURJMUIsT0FBTyxxQkFBcUI7QUFFNUIsU0FBUyw0QkFBNEI7QUFQckMsSUFBTSxtQ0FBbUM7QUFBNEcsSUFBTSwyQ0FBMkM7QUFVdE0sSUFBTyw0QkFBUSxhQUFhO0FBQUEsRUFDM0IsT0FBTztBQUFBO0FBQUEsSUFFTixRQUFRO0FBQUEsSUFDUixlQUFlO0FBQUEsTUFDZCxPQUFPO0FBQUEsUUFDTixPQUFPLEtBQUssUUFBUSxrQ0FBVyxjQUFjO0FBQUEsUUFDN0MsUUFBUSxLQUFLLFFBQVEsa0NBQVcsZUFBZTtBQUFBLE1BQ2hEO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDUCxnQkFBZ0I7QUFBQSxRQUNoQixnQkFBZ0I7QUFBQSxRQUNoQixnQkFBZ0I7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsVUFBVSxDQUFDLE9BQU8sWUFBWSxVQUFVO0FBQUEsTUFDeEMsU0FBUztBQUFBLFFBQ1IsZ0JBQWdCO0FBQUEsVUFDZixLQUFLO0FBQUEsVUFDTCxZQUFZO0FBQUEsVUFDWixZQUFZO0FBQUEsUUFDYixDQUFDO0FBQUEsTUFDRjtBQUFBLElBQ0Q7QUFBQSxFQUNEO0FBQUEsRUFDQSxRQUFRO0FBQUE7QUFBQSxJQUVQLE1BQU07QUFBQTtBQUFBLElBRU4sTUFBTTtBQUFBO0FBQUEsSUFFTixPQUFPO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxNQUtOLFFBQVE7QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLGNBQWM7QUFBQSxNQUNmO0FBQUEsSUFDRDtBQUFBLEVBQ0Q7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNSLE9BQU87QUFBQSxNQUNOLEtBQUssS0FBSyxRQUFRLGtDQUFXLEtBQUs7QUFBQTtBQUFBLE1BRWxDLFdBQVcsY0FBYyxJQUFJLElBQUksZ0JBQWdCLHdDQUFlLENBQUM7QUFBQSxJQUNsRTtBQUFBLEVBQ0Q7QUFBQSxFQUNBLEtBQUs7QUFBQSxJQUNKLHFCQUFxQjtBQUFBLE1BQ3BCLE1BQU07QUFBQSxRQUNMLGdCQUFnQjtBQUFBO0FBQUE7QUFBQTtBQUFBLE1BSWpCO0FBQUEsSUFDRDtBQUFBLEVBQ0Q7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNSLElBQUk7QUFBQSxJQUNKLHFCQUFxQjtBQUFBO0FBQUEsTUFFcEIsVUFBVSxDQUFDLEtBQUssUUFBUSxRQUFRLElBQUksR0FBRyxXQUFXLENBQUM7QUFBQTtBQUFBLE1BRW5ELFVBQVU7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBYVgsQ0FBQztBQUFBLEVBQ0Y7QUFDRCxDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
