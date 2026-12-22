import assert from "node:assert/strict";

/** 在 ego-browser 中打开默认 Playground 后调用。使用真实键盘事件，检查布局、焦点与写入次数。 */
export async function checkBrightness(page) {
  const measure = () => page.evaluate(() => {
    const slider = document.querySelector(".cui-slider");
    const input = slider.querySelector("input");
    return {
      height:slider.offsetHeight, hit:input.offsetHeight,
      next:slider.closest("section").nextElementSibling.getBoundingClientRect().top,
      focus:document.activeElement === input,
      value:input.valueAsNumber, busy:slider.ariaBusy === "true"
    };
  });
  const options = 'button[aria-label="预览选项"]';
  const results = [];
  for (const manual of [false,true]) {
    await page.reload();
    if (manual) {
      await page.click(options);
      await page.click('loc=role:switch[name="手动应用亮度"]');
      await page.click('button[aria-label="关闭"]');
    }
    const initial = await measure();
    assert.equal(initial.value,65);
    assert.ok(initial.hit >= 48);
    await page.press('input[type="range"]',"ArrowRight");
    const draft = await measure();
    assert.equal(draft.value,66);
    assert.equal(draft.busy,false);
    if (manual) await page.click('loc=role:button[name="应用"]');
    await page.waitForFunction(() => document.querySelector(".cui-slider").ariaBusy === "true");
    const pending = await measure();
    await page.waitForFunction(() => !document.querySelector(".cui-slider").ariaBusy);
    const confirmed = await measure();
    for(const state of [draft,pending,confirmed]){
      assert.equal(state.height,initial.height);
      assert.equal(state.next,initial.next);
      assert.equal(state.focus,true);
      assert.equal(state.value,66);
    }
    await page.click(options);
    assert.equal(await page.evaluate(() => document.querySelector(".cui-panel .cui-info .cui-value").textContent),"1");
    await page.keyboard.press("Escape");
    results.push({mode:manual?"apply":"release",height:initial.height});
  }
  return results;
}
