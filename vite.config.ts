import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
/** 每次构建/启动生成一个版本指纹；GitHub Actions 使用提交 SHA，方便核对页面是不是最新版。 */
const buildId = process.env.VITE_BUILD_ID || process.env.GITHUB_SHA || `dev-${Date.now().toString(36)}`;
const manifest = {
  version: pkg.version,
  build: buildId,
  builtAt: new Date().toISOString(),
  notes: process.env.VITE_BUILD_NOTES || '',
};

function versionManifestPlugin(info: typeof manifest): Plugin {
  return {
    name: 'jianmu-version-manifest',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0];
        if (path === '/version.json' || path === './version.json') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(info));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify(info, null, 2)}\n` });
    },
  };
}

export default defineConfig({
  // 相对路径：GitHub Pages 子路径、Android WebView 远程页面都能找到资源。
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(manifest.version),
    __BUILD_ID__: JSON.stringify(manifest.build),
    __BUILD_TIME__: JSON.stringify(manifest.builtAt),
  },
  plugins: [versionManifestPlugin(manifest)],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    // 自动验收/临时文件、Android 与发布工具目录不进入热更新监听。
    watch: {
      ignored: [
        '**/.tmp/**', '**/dist/**', '**/.*.tmpdir/**', '**/.*.tmp/**', '**/*.tmp',
        '**/.tools/**', '**/android/**', '**/release/**',
      ],
    },
  },
  build: {
    target: 'es2022',
  },
});
