import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import * as ui from "@cubee-slide/cubee-ui/react";
import * as consoleUi from "@cubee-slide/cubee-ui/console";

/** 图册组与变体作为预览输入。更名或合并时必须能从公开入口找到实现。 */
test("雾青图册完整映射到可用导出，节点与组名无重复", async () => {
  const catalog = JSON.parse(await readFile(new URL("../playground/figma.json", import.meta.url), "utf8"));
  assert.equal(catalog.length, 89);
  // 主图册与消息设计稿各自分配节点编号，跨文件只比较完整引用。
  const ref = (row, id) => (row.fileKey ?? "3LZqhiWg0ftFcmZXhzCHNA") + "/" + id;
  assert.equal(new Set(catalog.map(row => ref(row, row.id))).size, catalog.length);
  assert.equal(new Set(catalog.map(row => row.name)).size, catalog.length);
  assert.equal(catalog.reduce((count, row) => count + row.variants.length, 0), 456);
  assert.equal(new Set(catalog.flatMap(row => row.variantIds.map(id => ref(row, id)))).size, 456);
  const consoleNames = new Set(["DeviceDeleteRow", "DeviceSharingSettingsGroup", "ConsoleSettingsPage"]);
  for (const {name, variants, variantIds} of catalog) {
    assert.equal(variantIds.length, variants.length, name);
    assert.ok(variantIds.every(id => /^\d+:\d+$/.test(id)), name);
    const entry = consoleNames.has(name) ? consoleUi : ui;
    assert.ok(entry[name === "ActionButton" ? "Button" : name], name);
    assert.ok(variants.length && new Set(variants).size === variants.length, name);
  }
  assert.equal(Object.keys(ui.icons).length, 96);
});
