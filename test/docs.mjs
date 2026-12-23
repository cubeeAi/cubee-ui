import assert from "node:assert/strict";

/** 传入 ego-browser 预览页与含末尾斜线的站点地址，覆盖两种台灯写法。 */
export async function checkDocs(page, origin) {
  const button = label => page.click('loc=role:button[name="'+label+'"]');
  const slider = ".phone input[type=range]";
  try {
    for (const width of [1366,390]) {
      await page.cdp("Emulation.setDeviceMetricsOverride", {width,height:844,deviceScaleFactor:1,mobile:width===390});
      await page.goto(origin);
      await page.snapshot({scope:"full_page"});
      await button("灯光模式 阅读");
      await page.waitForSelector("[role=dialog]");
      await page.keyboard.press("Escape");
      await page.waitForFunction(()=>!document.querySelector("[role=dialog]"));
      assert.ok(await page.evaluate(()=>document.activeElement.innerText.includes("灯光模式")));
      for (const [initial, state] of [["在线","离线"],["可写","只读"],["已上报","未同步"]]) {
        await button(initial);
        const snapshot = await page.evaluate(()=>({
          disabled:[...document.querySelectorAll(".phone button,.phone input")].map(el=>el.disabled),
          text:document.querySelector(".phone").innerText
        }));
        assert.deepEqual(snapshot.disabled,[true,true,true]);
        if (state==="未同步") assert.equal(snapshot.text.split("尚未同步").length-1,3);
        await button(state);
      }
      await page.goto(new URL("#lamp",origin).href);
      await page.waitForSelector(".tutorial");
      await page.snapshot();
      if (width===390) {
        await button("预览");
        await button("React");
      }
      await page.snapshot({scope:"full_page"});
      await button("写入成功");
      await page.press(slider,"ArrowRight");
      await page.waitForSelector(".phone [role=alert]");
      assert.equal(await page.evaluate(()=>document.querySelector(".phone input").value),"65");
      await button("写入失败");
      await button("重试亮度 66%");
      assert.equal(await page.evaluate(()=>document.querySelector(".phone input").value),"65");
      await page.waitForFunction(()=>document.querySelector(".phone input").value==="66" && !document.querySelector(".phone [role=alert]"));

      // 等待回执期间断开连接，恢复后也不能覆盖最近一次已确认值。
      await page.press(slider,"ArrowRight");
      await page.waitForSelector(".phone .cui-slider[aria-busy=true]");
      await button("在线");
      await button("离线");
      await page.press(slider,"PageDown");
      await page.waitForFunction(()=>document.querySelector(".phone .cui-slider[aria-busy=true]"));
      await page.waitForFunction(()=>!document.querySelector(".phone .cui-slider[aria-busy=true]"));
      assert.equal(await page.evaluate(()=>document.querySelector(".phone input").value),"56");
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));
    }
  } finally {
    await page.cdp("Emulation.clearDeviceMetricsOverride");
  }
}
