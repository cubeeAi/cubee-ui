import test from "node:test";
import assert from "node:assert/strict";
import {JSDOM} from "jsdom";
import {act, createElement as h} from "react";

const window = new JSDOM('<main></main>', {pretendToBeVisual: true}).window;
for (const key of ["window","document","HTMLElement","HTMLInputElement","NodeFilter","Node","Element",
  "MutationObserver","Event","CustomEvent","getComputedStyle","DocumentFragment"]) globalThis[key] = window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot} = await import("react-dom/client");
const {SliderRow, SwitchRow, SelectRow} = await import("@cubee-slide/cubee-ui/react");
const query = (s) => document.querySelector(s);

/** 触发浏览器原生输入路径，不直接调用组件内部回调。 */
async function drag(value) {
  const input = query("input");
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,String(value));
    input.dispatchEvent(new Event("input",{bubbles:true}));
  });
}

test("电源成功或失败均保留亮度草稿，值或身份改变才清除",async()=>{
  const root = createRoot(query("main"));
  const sent = [];
  const render = (disabled=false, power=false, value=30, device="device-1") => act(() => root.render(h("div",{key:device},
    h(SliderRow,{label:"亮度",value,min:0,max:100,disabled,onApply:v=>sent.push(v)}),
    h(SwitchRow,{label:"电源",checked:power,disabled,onChange:v=>sent.push(v)}))));
  await render();
  await drag(31);
  for (const power of [false,true]) {
    await act(()=>query('[role="switch"]').click());
    await render(true);
    assert.ok(query("input").disabled);
    await render(false,power);
    assert.equal(query("input").value,"31");
  }
  assert.deepEqual(sent,[true,true]);
  await act(()=>query(".cui-apply button").click());
  assert.deepEqual(sent,[true,true,31]);
  await render(true);
  await render();
  assert.equal(query("input").value,"31");
  await render(false,true,28);
  assert.equal(query("input").value,"28");
  await drag(40);
  await render(false,true,28,"device-2");
  assert.equal(query("input").value,"28");
  await act(()=>root.unmount());
});

test("恢复在线不会重开色温弹层，只有用户重新选择才写入",async()=>{
  const root = createRoot(query("main"));
  const sent=[];
  const render = disabled => act(()=>root.render(h(SelectRow,{label:"色温",disabled,
    options:[{label:"暖白",value:1},{label:"冷白",value:2}],value:1,onChange:v=>sent.push(v)})));
  const trigger = () => query('[aria-haspopup="dialog"]');
  await render(false);
  await act(()=>trigger().click());
  assert.ok(query('[role="dialog"]'));
  await render(true);
  await render(false);
  assert.equal(trigger().getAttribute("aria-expanded"),"false");
  assert.equal(query('[role="dialog"]'),null);
  assert.deepEqual(sent,[]);
  await act(()=>trigger().click());
  await act(()=>query('[aria-pressed="false"]').click());
  assert.deepEqual(sent,[2]);
  await act(()=>root.unmount());
});

test("独立产品页只读取获权遥测，卸载后停止渲染", async () => {
  const {mountProduct} = await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost} = await import("@cubee-slide/cubee-console-sdk");
  const permissions = {read:["power"],write:[],services:[],events:[]};
  const host = createConsoleHost({deviceId:"a",name:"A",permissions,
    snapshot:{online:true,telemetry:{power:0,hidden:1}},close(){},reportError(){assert.fail();}},permissions);
  const mount = mountProduct(({device}) => h("span",null,JSON.stringify(device.telemetry)));
  let stop;
  await act(() => {stop=mount(query("main"),host.sdk);});
  assert.equal(query("main").textContent,'{"power":0}');
  await act(() => host.update({online:true,telemetry:{power:1,hidden:2}}));
  assert.equal(query("main").textContent,'{"power":1}');
  await act(() => {stop();host.dispose();});
  assert.equal(query("main").textContent,"");
});
