import assert from "node:assert/strict";
import {readFile, readdir} from "node:fs/promises";

// 仅允许发布 Vite 输出的页面和静态资源，避免带入映射、开发链接或原始配置。
const dir = new URL("../playground/dist/", import.meta.url);
const names = await readdir(dir, {recursive:true, withFileTypes:true});
const assets = new Set();
for(const file of names){
  const path = file.parentPath + "/" + file.name;
  const name = file.name;
  if(file.isDirectory()){
    assert.equal(name,"assets","意外的发布目录");
    continue;
  }
  assert.ok(file.isFile() && (name==="index.html" || /\.(js|css|svg)$/.test(name)), "异常发布文件 "+name);
  const content = await readFile(path, "utf8");
  assert.doesNotMatch(content, /sourceMappingURL|figma\.com|localhost:\d+|127\.0\.0\.1:\d+|github_pat_|gh[pousr]_[\w]{28,}|BEGIN [A-Z ]*PRIVATE KEY|[A-Z]:[\\/]+Users[\\/]/i,
    "请检查公开内容 "+name);
  assets.add(name);
}
const html = await readFile(new URL("index.html", dir), "utf8");
const links = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), m=>m[1]);
assert.ok(links.some(link=>link.endsWith(".js")) && links.some(link=>link.endsWith(".css")));
for(const link of links){
  assert.ok(link.startsWith("/cubee-ui/assets/") && assets.has(link.slice("/cubee-ui/assets/".length)),link);
}
console.log("文档站发布检查通过，静态文件数",assets.size);
