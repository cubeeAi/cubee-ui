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

test("机主分享和删除行共用禁用状态，删除只打开宿主确认，非机主无删除入口", async () => {
  const {mountProduct, DeviceSharingSettingsGroup, DeviceDeleteRow} = await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost} = await import("@cubee-slide/cubee-console-sdk");
  const permissions = {read:[],write:[],services:[],events:[]};
  const routes = [];
  for (const [owner, bound, busy] of [[true,true,false],[true,true,true],[false,true,false],[false,false,false],[true,false,false]]) {
    const host = createConsoleHost({deviceId:"a", name:"A", permissions, snapshot:{online:true,telemetry:{}},
      deviceInfo:{access:{owner,bound,scopes:[]}}, capabilities:{"system.navigate":{supported:true,authorized:true,available:true}},
      system:{navigate:async path=>routes.push(path)}, close(){}, reportError(){assert.fail();}},
      permissions, {required:["system.navigate"],optional:[]});
    const mount = mountProduct(({device}) => h("div",null,
      h(DeviceSharingSettingsGroup,{device,removalDisabled:busy},h(DeviceDeleteRow)),
      !owner && h(DeviceDeleteRow,{device})));
    let stop;
    await act(() => {stop=mount(query("main"),host.sdk);});
    const rows = [...document.querySelectorAll(".cui-group > .cui-card > button")];
    if (owner && bound) {
      assert.equal(query(".cui-group h2").textContent,"设备管理");
      assert.deepEqual(rows.map(row=>row.textContent),["分享设备","删除设备"]);
      assert.ok(rows[0].querySelector(".lucide-share-2"));
      assert.ok(rows[1].querySelector(".lucide-trash-2"));
      assert.equal(rows[1].dataset.danger,"true");
      assert.ok(!rows[1].querySelector(".cui-chevron"));
      for (const row of rows) {
        assert.equal(row.disabled,busy);
        await act(() => row.click());
      }
    } else assert.equal(query("main button"),null);
    await act(() => {stop();host.dispose();});
  }
  assert.deepEqual(routes,["sharing","settings/remove"]);
});

test("设备图缺失时保留通用图标，加载失败时使用产品自定义回退", async () => {
  const {DeviceIdentityCard} = await import("@cubee-slide/cubee-ui/console");
  const root = createRoot(query("main"));
  const device = {name:"A",online:true,productKey:"demo"};
  await act(()=>root.render(h(DeviceIdentityCard,{device})));
  assert.equal(query(".cui-avatar svg").getAttribute("width"),"24");
  await act(()=>root.render(h(DeviceIdentityCard,{device:{...device,productIcon:"broken.png"},fallback:h("i",null,"备用")})));
  await act(()=>query(".cui-avatar img").dispatchEvent(new Event("error")));
  assert.equal(query(".cui-avatar").textContent,"备用");
  await act(()=>root.unmount());
});
