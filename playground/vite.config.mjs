import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

// 示例安装在仓库外时使用发布包。文档站将相同导入映射到图册使用的源入口。
export default defineConfig({
  resolve: {
    alias: {
      "@cubee-slide/cubee-ui/console": fileURLToPath(new URL("../src/console.tsx", import.meta.url)),
      "@cubee-slide/cubee-ui/react": fileURLToPath(new URL("../src/react.tsx", import.meta.url)),
      "@cubee-slide/cubee-ui": fileURLToPath(new URL("../src/index.ts", import.meta.url))
    }
  },
  build: {sourcemap: false}
});
