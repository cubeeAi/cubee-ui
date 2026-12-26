import {readFile, writeFile} from "node:fs/promises";

// 单个 CSS 入口同时服务 Vite、设备产品打包器与隔离预览宿主。
const sheets = ["tokens", "styles", "datetime", "controls", "feedback", "live-player"];
const css = await Promise.all(sheets.map(name => readFile("src/" + name + ".css", "utf8")));
await writeFile("dist/styles.css", css.join("\n"));
