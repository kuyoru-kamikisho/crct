/**
 * 运行时前端配置文件（位于 public/ 下，构建后原样复制到 dist/config.js，可直接修改无需重新打包）
 *
 * apiBaseUrl: 后端接口根地址
 * - 留空 ""：使用当前站点同源地址（本地开发走 vite.config.ts 的 /api 代理）
 * - 示例："http://127.0.0.1:8000" 或 "https://api.example.com"
 */
window.__APP_CONFIG__ = {
  apiBaseUrl: "",
};
