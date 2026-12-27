import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act, createElement as h } from "react";

const win = new JSDOM("<main></main>", {pretendToBeVisual: true}).window;
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "NodeFilter", "Node", "Element",
  "MutationObserver", "Event", "CustomEvent", "getComputedStyle", "DocumentFragment"]) globalThis[key] = win[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot} = await import("react-dom/client");
const {ActionSheet, Button, ConnectionSteps, LoadMore, MediaListItem, MessageRow, Metric, OtaModuleRow, OtaProgress,
  OtaProgressRing, OtaStatus, OtaUpdateCard, ProgressBar, ScopePicker, SearchBar, ShareExpiry, Skeleton, Steps} =
    await import("@cubee-slide/cubee-ui/react");
const find = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const text = () => document.body.textContent;

/** 每个场景卸载 React 根，避免浮层和全局事件影响下个场景。 */
function view(context) {
  const root = createRoot(find("main"));
  context.after(() => act(() => root.unmount()));
  return (component, props) => act(() => root.render(h(component, props)));
}

const main = {id:"main", label:"主控", currentVersion:"1.2.1", targetVersion:"1.2.2"};
const dsp = {id:"dsp", label:"dsp", currentVersion:"1.2.0", targetVersion:"1.3.0"};

test("OTA 环形进度与进度条区分未知、零、有限值和满环", async t => {
  const render = view(t);
  for (const component of [OtaProgressRing, ProgressBar]) {
    for (const value of [null, undefined, NaN, Infinity, "0"]) {
      await render(component, {value, label:"固件更新"});
      assert.equal(find("[role=progressbar]").hasAttribute("aria-valuenow"), false);
      assert.doesNotMatch(text(), /%/);
    }
    for (const [value, expected] of [[-4,0], [0,0], [25.6,26], [100,100], [101,100]]) {
      await render(component, {value, label:"固件更新"});
      assert.equal(find("[role=progressbar]").getAttribute("aria-valuenow"), String(expected));
      assert.ok(text().includes(expected + "%"));
      assert.doesNotMatch(text(), /成功|已完成/);
    }
  }
});

test("单模块进度满环且版本相符仍须等待确认，只有成功可完成", async t => {
  const render = view(t);
  const modules = [{...main, currentVersion:main.targetVersion, progress:100, status:"confirming"}];
  let completed = false;
  const onComplete = () => { completed = true; };
  await render(OtaProgress, {modules, status:"confirming", onComplete});
  assert.match(text(), /100%等待版本确认/);
  assert.equal(text().split("1.2.2").length, 2);
  assert.equal(find("button"), null);
  await render(OtaProgress, {modules:[], status:"success", onComplete});
  assert.match(text(), /更新成功/);
  await act(() => find("button").click());
  assert.equal(completed, true);
});

test("多模块不聚合，未上报保留目标，仅渲染真实模块读数", async t => {
  const render = view(t);
  await render(OtaProgress, {status:"running", modules:[
    {...main, progress:100, status:"success"}, {...dsp, progress:42, status:"downloading"}
  ]});
  assert.equal(find("[role=progressbar]").hasAttribute("aria-valuenow"), false);
  assert.deepEqual(text().match(/\d+%/g), ["42%"]);
  await render(OtaProgress, {status:"partial", modules:[
    {...main, status:"success"}, {...dsp, status:"failed"}
  ]});
  assert.match(text(), /部分模块升级成功.*主控.*成功.*dsp.*失败/);
  await render(OtaModuleRow, {label:"射频", targetVersion:"0.0.3", status:"installing"});
  assert.match(text(), /未上报.*0.0.3/);
  assert.doesNotMatch(text(), /%/);
});

test("OTA 各执行、回滚、异常状态有独立文案，并锁定不可操作的任务", async t => {
  const render = view(t);
  let submissions = 0;
  const props = {modules:[main, dsp], onConfirm:() => { submissions++; }};
  const labels = new Set();
  const stages = ["checking", "current", "latest", "available", "unreported", "offline", "submitting", "queued",
    "receiving", "pending", "accepted", "running", "downloading", "verifying", "installing", "rebooting", "confirming",
    "retrying", "paused", "rollingBack", "rolledBack", "rollbackFailed", "partial", "failed", "timeout", "success", "unknown"];
  for (const status of stages) {
    await render(OtaStatus, {status});
    assert.ok(text().length > 0);
    labels.add(text());
    await render(OtaUpdateCard, {...props, status});
    if (["submitting","offline"].includes(status)) assert.ok(find("button").disabled);
    else if (["available","failed","partial","timeout","rolledBack","rollbackFailed"].includes(status)) {
      assert.equal(all("button").length, 1);
      await act(() => find("button").click());
    } else assert.equal(find("button"), null);
  }
  assert.equal(labels.size, stages.length);
  assert.equal(submissions, 6);
  await render(OtaUpdateCard, {modules:[main], status:"failed"});
  assert.equal(find("button"), null);
});

test("版本列表确认完成与重试分别使用独立入口，自动重试和部分成功不能提前完成", async t => {
  const render = view(t);
  let completions = 0;
  const props = {modules:[{...main, status:"success", currentVersion:main.targetVersion}],
    onComplete:() => { completions++; }};
  for (const status of ["installing","confirming","partial","retrying","rollbackFailed"]) {
    await render(OtaUpdateCard, {...props, status});
    assert.equal(find("button"), null);
  }
  await render(OtaUpdateCard, {...props, status:"success", onConfirm:() => assert.fail("成功后不能再次提交")});
  assert.match(text(), /当前版本.*升级成功.*1\.2\.2.*完成/);
  assert.equal(all("button").length, 1);
  await act(() => find("button").click());
  assert.equal(completions, 1);
});

test("受控搜索清空只通知调用方，非受控搜索保留内部值，中文选词不会触发确认", async t => {
  const render = view(t);
  const changes = [], confirmations = [];
  const props = {label:"搜索", onChange:value => changes.push(value), onConfirm:value => confirmations.push(value)};
  await render(SearchBar, {...props, value:"地区"});
  await act(() => find("button").click());
  assert.deepEqual(changes, [""]);
  assert.equal(find("input").value, "地区");
  assert.equal(document.activeElement, find("input"));
  await render(SearchBar, {...props, key:"local", defaultValue:"Asia/"});
  const enter = isComposing => find("input").dispatchEvent(new win.KeyboardEvent("keydown", {key:"Enter", bubbles:true, isComposing}));
  await act(() => { enter(true); enter(false); });
  assert.deepEqual(confirmations, ["Asia/"]);
  await act(() => find("button").click());
  assert.equal(find("input").value, "");
});

test("操作菜单等待期间无法触发危险动作，关闭后焦点返回", async t => {
  const render = view(t);
  let closed = false, sent = 0;
  const props = {title:"记录操作", onOpenChange:next => { closed = !next; },
    trigger:h(Button, {id:"open"}, "更多"), items:[{label:"删除", danger:true, onClick:() => sent++}]};
  await render(ActionSheet, {...props, open:false});
  find("#open").focus();
  await render(ActionSheet, {...props, open:true, loading:true});
  assert.ok(find("[role=dialog]"));
  assert.ok(all("[role=dialog] button").every(button => button.disabled));
  await act(() => { find("[data-danger]").click(); });
  assert.equal(sent, 0);
  await render(ActionSheet, {...props, open:true});
  await act(() => find("[aria-label=关闭]").click());
  assert.equal(closed, true);
  await act(async () => {
    await render(ActionSheet, {...props, open:false});
  });
  await act(() => new Promise(resolve => setTimeout(resolve, 10)));
  assert.equal(document.activeElement, find("#open"));
});

test("管理范围不会触发筛选，Esc 返回原触发器，关闭后不残留菜单", async t => {
  const render = view(t);
  let managed = false;
  const changes = [];
  await render(ScopePicker, {options:[{value:"all", label:"全部"},{value:"home", label:"家庭"}], defaultValue:"all",
    onManage:() => { managed = true; }, onChange:value => changes.push(value)});
  const trigger = find("[aria-expanded]");
  await act(() => trigger.click());
  await act(() => find(".cui-scope-manage").click());
  assert.ok(managed);
  assert.deepEqual(changes, []);
  await act(() => trigger.click());
  const radio = find("[role=radio]");
  radio.focus();
  await act(() => { radio.dispatchEvent(new win.KeyboardEvent("keydown", {key:"Escape", bubbles:true})); });
  assert.equal(find("[role=radio]"), null);
  assert.equal(document.activeElement, trigger);
});

test("步骤确认独立，失败可重试。分页等待和结束时不会重复加载", async t => {
  const render = view(t);
  let requests = 0;
  const request = () => { requests++; };
  const props = {items:[{label:"发现"}, {label:"确认"}], current:1, label:"进行中"};
  await render(Steps, props);
  assert.equal(find('[aria-current="step"]').textContent, "2确认");
  await render(ConnectionSteps, {...props, status:"error", onRetry:request});
  await act(() => find("button").click());
  await render(LoadMore, {status:"loading", onClick:request});
  await act(() => find("button").click());
  await render(LoadMore, {status:"end", onClick:request});
  assert.equal(find("button"), null);
  assert.equal(requests, 1);
});

test("消息行等待读取确认才移除红点，已读邀请仍可处理", async t => {
  const render = view(t);
  let opens = 0;
  const props = {label:"家庭邀请", description:"加入山茶小屋", unread:true, actionLabel:"去处理", onClick:() => opens++};
  await render(MessageRow, props);
  assert.equal(all("button").length, 1);
  assert.equal(find("button").type, "button");
  await act(() => find("button").click());
  assert.equal(opens, 1);
  assert.ok(find('[role="img"][aria-label="未读"]'));
  assert.doesNotMatch(text(), /已读|未读/);
  await render(MessageRow, {...props, unread:false});
  assert.equal(find('[aria-label="未读"]'), null);
  assert.match(text(), /去处理/);
  await act(() => find("button").click());
  assert.equal(opens, 2);
});

test("附图点击只打开一次，禁用或撤下图片不影响消息内容", async t => {
  const render = view(t);
  let opens = 0;
  const props = {label:"检测到移动", time:"09:32", unread:true, onClick:() => opens++};
  await render(MessageRow, {...props, image:h("img", {alt:"客厅抓拍"})});
  await act(() => find('img[alt="客厅抓拍"]').click());
  assert.equal(opens, 1);
  await render(MessageRow, {...props, disabled:true});
  await act(() => find("button").click());
  assert.equal(opens, 1);
  assert.equal(find("img"), null);
  assert.match(text(), /检测到移动.*09:32/);
  assert.ok(find('[aria-label="未读"]'));
});

test("读数零值不丢失，异常值省略单位，长名称保留，事件不提供播放入口", async t => {
  const render = view(t);
  const label = "设备名称".repeat(100);
  await render(Metric, {label, value:0, unit:"°C"});
  assert.equal(text(), label + "0°C");
  await render(Metric, {label, value:NaN, unit:"°C"});
  assert.equal(text(), label + "尚未同步");
  await render(MediaListItem, {label, status:"loading", duration:"00:32", onClick:() => assert.fail()});
  assert.equal(text(), label);
  assert.ok(find("button").disabled);
  await render(MediaListItem, {label, status:"event", duration:"00:32"});
  assert.equal(text(), label);
  assert.equal(find("button"), null);
  assert.equal(find("[aria-label=播放]"), null);
});

test("分享时间错误和只读状态区分，加载列表和设置组的占位行与图册一致", async t => {
  const render = view(t);
  const props = {options:[{label:"自定义时间", value:"custom"}], value:"custom", children:h("button", {}, "18:30")};
  await render(ShareExpiry, {...props, error:"截止时间需晚于当前时间。"});
  assert.equal(find("fieldset").getAttribute("aria-invalid"), "true");
  assert.equal(find("[role=alert]").textContent, "截止时间需晚于当前时间。");
  await render(ShareExpiry, {...props, readOnly:true, description:"授权已结束。"});
  assert.equal(find("[role=alert]"), null);
  assert.ok(find("fieldset").disabled);
  assert.ok(find("[aria-expanded]").disabled);
  for (const [variant,count] of [["identity",1],["group",3],["list",2]]) {
    await render(Skeleton, {variant});
    assert.equal(all('[role=status] > [aria-hidden=true]').length, count);
  }
});
