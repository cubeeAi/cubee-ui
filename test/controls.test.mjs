import test from "node:test";
import assert from "node:assert/strict";
import {JSDOM} from "jsdom";
import {act, createElement as h} from "react";

const window = new JSDOM("<main></main>", {pretendToBeVisual:true}).window;
for (const key of ["window","document","HTMLElement","HTMLInputElement","NodeFilter","Node","Element",
  "MutationObserver","Event","CustomEvent","getComputedStyle","DocumentFragment","requestAnimationFrame"]) {
  globalThis[key] = window[key];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot} = await import("react-dom/client");
const {ModeGrid, CommandButton, SegmentedControl, Tabs, FilterSheet, SelectMenu, DirectionPad, CoverControl,
  LevelGauge, TrendCard, Stepper, Setpoint, RangeSlider, ColorControl, BatteryStatus} = await import("@cubee-slide/cubee-ui/react");
const query = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const options = [{label:"低",value:0},{label:"中",value:1,disabled:true},{label:"高",value:2}];

/** 使用 DOM 事件验证实际受控行为，避免绕过浏览器对禁用和焦点的处理。 */
function mount(t, component, initial) {
  const root = createRoot(query("main"));
  t.after(async () => {await act(() => root.unmount());});
  return (props = {}) => act(() => root.render(h(component, {...initial,...props})));
}
const click = button => act(() => {button.click();});
const key = (button, key, type="keydown") => act(() => {
  button.dispatchEvent(new window.KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
});
const pointer = (element,type) => act(() => {
  const event = new window.MouseEvent("pointer" + type,{bubbles:true,cancelable:true});
  Object.defineProperty(event, "pointerId", {value:3});
  element.dispatchEvent(event);
});
const enter = (input,value) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,String(value));
  input.dispatchEvent(new Event("input",{bubbles:true}));
});

test("分段和标签键盘导航跳过禁用项，非受控默认值仅生效一次",async t => {
  const render = mount(t, SegmentedControl, {options, label:"风速"});
  await render({defaultValue:0});
  await key(query("button"), "ArrowRight");
  await render({defaultValue:0});
  assert.equal(query("[aria-checked=true]").textContent,"高");
  assert.equal(document.activeElement, all("button")[2]);
});
test("标签页与内容建立关联并支持回到首项",async t => {
  const render = mount(t,Tabs,{options,label:"区域",defaultValue:2,panel:i=>"内容"+i});
  await render();
  await key(query("[aria-selected=true]"),"Home");
  const panel = query("[role=tabpanel]");
  assert.equal(panel.textContent,"内容0");
  assert.equal(panel.getAttribute("aria-labelledby"),query("[aria-selected=true]").id);
});
test("受控模式未上报、等待和拒绝均不提前勾选目标",async t => {
  const sent = [];
  const render = mount(t, ModeGrid, {label:"模式", options, onChange:n=>sent.push(n)});
  await render({value:null});
  assert.equal(query("[aria-pressed=true]"),null);
  await render({value:0});
  await click(all("button")[2]);
  assert.equal(query("[aria-pressed=true]").textContent,"低");
  await render({value:0,target:2,status:"pending"});
  await click(all("button")[2]);
  assert.equal(query("[aria-pressed=true]").textContent,"低");
  assert.match(query("[role=status]").textContent,/目标 高.*等待设备确认/);
  await render({value:0,target:2,status:"error",error:"拒绝切换"});
  assert.equal(query("[aria-pressed=true]").textContent,"低");
  assert.equal(query("[role=alert]").textContent,"拒绝切换");
  assert.deepEqual(sent,[2]);
});
test("命令等待、同步、超时与无权状态禁止重复发送",async t => {
  let calls = 0;
  const render = mount(t, CommandButton, {label:"唤醒", onClick:()=>calls++});
  for (const status of ["loading","offline","denied","pending","submitting","syncing","timeout","stale","idle"]) {
    await render({status});
    await click(query("button"));
  }
  assert.equal(calls,1);
});
test("菜单方向键只移动焦点，Esc 关闭并回到触发器",async t => {
  const sent = [];
  const render = mount(t, SelectMenu, {options,label:"风速",value:0,onChange:n=>sent.push(n)});
  await render();
  const trigger = query("button");
  await click(trigger);
  query("[role=radio]").focus();
  await key(document.activeElement, "ArrowDown");
  assert.equal(document.activeElement.textContent,"高");
  await key(document.activeElement,"Escape");
  assert.equal(document.activeElement,trigger);
  assert.equal(query("[role=radio]"),null);
  assert.deepEqual(sent,[]);
  await click(trigger);
  await click(all("[role=radio]")[2]);
  assert.deepEqual(sent,[2]);
});
test("筛选草稿可取消，重置后确认才发出空筛选",async t => {
  const changes = [];
  const render = mount(t,FilterSheet,{title:"筛选",groups:[{id:"q",label:"内容",options:[{label:"人形",value:"p"}]}],
    value:{q:["p"]}, onOpenChange(){}, onConfirm:v=>changes.push(v)});
  await render({open:true});
  await click(query("[aria-pressed=true]"));
  await render({open:false});
  assert.deepEqual(changes,[]);
  await render({open:true});
  assert.ok(query("[aria-pressed=true]"));
  await click(all("button").find(b=>b.textContent==="重置"));
  assert.deepEqual(changes,[]);
  await click(all("button").find(b=>b.textContent==="查看结果"));
  assert.deepEqual(changes,[{}]);
});
test("步进器小数无尾差，边界及单一可选值不可越界",async t => {
  const render = mount(t,Stepper,{label:"档位",min:0,max:0.3,step:0.1,defaultValue:0.2});
  await render();
  await click(all("button")[1]);
  assert.equal(query("output").textContent,"0.3");
  assert.equal(all("button")[1].disabled,true);
  await render({min:0.3});
  assert.ok(all("button").every(b=>b.disabled));
});
test("受控目标设定保留当前值，超时后恢复原读数",async t => {
  const render = mount(t,Setpoint,{label:"温度",min:0,max:100,value:22,target:23});
  await render({status:"pending"});
  assert.equal(query("output").textContent,"23");
  assert.match(query("main").textContent,/当前 22/);
  await render({status:"timeout"});
  assert.equal(query("output").textContent,"22");
  assert.ok(all("button").every(b=>b.disabled));
});
test("范围精确输入拒绝逆序、非法步长和空值，合法值失焦后提交",async t => {
  const sent = [];
  const render = mount(t,RangeSlider,{label:"范围",min:0,max:100,step:5,value:[10,80],onChange:v=>sent.push(v)});
  await render();
  const input = query("[type=number]");
  for (const value of [90,44,"",50]) {
    await act(() => {input.focus();});
    await enter(input,value);
    await act(() => {input.blur();});
    assert.equal(!!query("[role=alert]"),value !== 50);
  }
  assert.deepEqual(sent,[[50,80]]);
  assert.equal(input.value,"10");
});
test("区间保留逆序原值供纠正，重合时仍不可提交",async t => {
  const sent = [];
  const render = mount(t,RangeSlider,{label:"范围",min:0,max:100,defaultValue:[80,70],onChange:v=>sent.push(v)});
  await render();
  assert.deepEqual(all("[type=number]").map(i => i.value),["80","70"]);
  assert.equal(query("[type=range]"),null);
  const input = query("[type=number]");
  for (const value of [70,35]) {
    await act(() => {input.focus();});
    await enter(input,value);
    await act(() => {input.blur();});
    assert.equal(!!query("[role=alert]"),value === 70);
  }
  assert.deepEqual(sent,[[35,70]]);
  assert.equal(all("[type=range]").length,2);
});
test("色温连续拖动只在结束发出一次，取消和离线不提交",async t => {
  const sent = [];
  const render = mount(t,ColorControl,{variant:"temperature",label:"色温", min:2000,max:6000,step:100,
    value:3000,onChange:n=>sent.push(n)});
  await render();
  const input = query("input");
  await pointer(input,"down");
  await enter(input,3100);
  await enter(input,3200);
  assert.deepEqual(sent,[]);
  await pointer(input,"up");
  assert.equal(input.value,"3000");
  await pointer(input,"down");
  await enter(input,3500);
  await pointer(input,"cancel");
  assert.equal(input.value,"3000");
  await pointer(input,"down");
  await enter(input,4000);
  await render({status:"offline"});
  await pointer(input,"up");
  assert.deepEqual(sent,[3200]);
});
test("长按方向发生失焦、撤权和取消均只通知一次停止",async t => {
  const sent = [];
  const render = mount(t,DirectionPad,{variant:"hold",label:"方向",onChange:d=>sent.push(d)});
  await render();
  const input = query("[aria-label=向上]");
  await pointer(input,"down");
  await act(() => {window.dispatchEvent(new Event("blur"));});
  await pointer(input,"up");
  await pointer(input,"down");
  await render({readOnly:true});
  await render();
  await pointer(input,"down");
  await pointer(input,"cancel");
  await key(input,"Enter");
  await key(input,"Enter","keyup");
  assert.deepEqual(sent,["up","stop","up","stop","up","stop","up","stop"]);
});
test("窗帘动作依已上报状态启用，不推测开度",async t => {
  const render = mount(t,CoverControl,{label:"客厅",onChange(){}});
  await render({value:null});
  assert.ok(all("button").every(b=>b.disabled));
  await render({value:"opening"});
  assert.deepEqual(all("button").map(b=>b.disabled),[true,false,false]);
  assert.doesNotMatch(query("main").textContent,/%/);
});
test("传感器保留零值、未知和断点，电量无效不展示百分比",async t => {
  const render = mount(t,() => h("div",null,
    h(TrendCard,{label:"趋势",samples:[{label:"a",value:4},{label:"b",value:null},{label:"c",value:0}]}),
    h(LevelGauge,{label:"水位",min:0,max:100,value:0}),
    h(LevelGauge,{label:"余量",min:0,max:100,value:null}),
    h(BatteryStatus,{status:"charging",value:NaN})));
  await render();
  assert.equal(query("[role=meter]").getAttribute("aria-valuenow"),"0");
  assert.equal(all("[role=meter]").length,1);
  assert.equal((query("svg path:last-child").getAttribute("d").match(/M/g) ?? []).length,2);
  assert.match(query("[type=range]").getAttribute("aria-valuetext"),/c，0/);
  assert.doesNotMatch(query("main").textContent,/NaN/);
});
