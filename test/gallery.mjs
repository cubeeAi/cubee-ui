import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

/** 由 ego-browser 传入专用预览页。逐节点检查手机宽度，另用键盘验证组合输入框焦点。 */
export async function checkGallery(page, origin) {
  const catalog = JSON.parse(await readFile(new URL("../playground/figma.json", import.meta.url), "utf8"));
  const ids = catalog.flatMap(row => row.variantIds).sort();
  try {
    for (const theme of ["light", "dark"]) {
      await page.goto(new URL("/?gallery=1&variants=all&theme=" + theme, origin).href);
      await page.waitForSelector(".sample[data-node-id]");
      for (const width of [320, 360, 375, 390, 430]) {
        await page.cdp("Emulation.setDeviceMetricsOverride", {width, height:844, deviceScaleFactor:1, mobile:true});
        const result = await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const nodes = [...document.querySelectorAll(".sample[data-node-id]")];
          const issues = nodes.filter(el => el.scrollWidth > el.clientWidth + 1 ||
            !el.innerText.trim() && !el.querySelector("input,svg,img,[role]") ||
            /NaN|undefined%/.test(el.innerText)).map(el => [el.dataset.nodeId, el.dataset.name, el.dataset.variant]);
          return {width:innerWidth, doc:document.documentElement.scrollWidth,
            ids:nodes.map(el => el.dataset.nodeId).sort(), issues};
        });
        assert.equal(result.width, width);
        assert.equal(result.doc, width);
        assert.deepEqual(result.ids, ids);
        assert.deepEqual(result.issues, [], theme + " " + width);
      }
      // 键盘 Tab 能触发 :focus-visible，单用鼠标截图可能漏掉内层直角描边。
      await page.goto(new URL("/?sample=TextField&theme=" + theme, origin).href);
      await page.waitForSelector(".cui-input input");
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const input = document.querySelector(".cui-input input");
        const box = input.parentElement;
        const outer = getComputedStyle(box);
        const inner = getComputedStyle(input);
        return [input.matches(":focus-visible"), inner.outlineStyle, inner.boxShadow,
          outer.boxShadow.includes(outer.borderColor), parseFloat(outer.borderRadius), box.offsetHeight];
      });
      assert.deepEqual(focus, [true, "none", "none", true, 12, 52], theme);
    }
    return ids.length;
  } finally {
    await page.cdp("Emulation.clearDeviceMetricsOverride");
  }
}
