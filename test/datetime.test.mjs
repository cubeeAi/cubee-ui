import test from "node:test";
import assert from "node:assert/strict";
import {JSDOM} from "jsdom";
import {act, createElement as h} from "react";

const window = new JSDOM("<main></main>", {pretendToBeVisual: true}).window;
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "NodeFilter", "Node", "Element",
  "MutationObserver", "Event", "CustomEvent", "getComputedStyle", "DocumentFragment"]) globalThis[key] = window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot} = await import("react-dom/client");
const {Calendar, DateField, DateNavigator, DatePicker, DateRangeField, DateWheelPicker, DurationPicker,
  TimePicker, WeekdayPicker, ScheduleRow, Countdown} = await import("@cubee-slide/cubee-ui/react");

const query = selector => document.querySelector(selector);
const click = selector => act(() => query(selector).click());
const key = (selector, key) => act(() => query(selector).dispatchEvent(new window.KeyboardEvent("keydown", {key, bubbles:true})));
const day = value => '[data-day="' + value + '"]';
const named = name => '[aria-label="' + name + '"]';

function fixture(t) {
  const root = createRoot(query("main"));
  t.after(() => act(() => root.unmount()));
  return (component, props) => act(() => root.render(h(component, props)));
}

test("单日月历以自然日翻月，方向键跨闰日，未来不可选，未标记的日期仍可访问", async t => {
  const render = fixture(t);
  const changes = [];
  await render(Calendar, {defaultValue:"2024-02-28", today:"2024-03-01", records:["2024-02-28"],
    max:"2024-03-01", onChange:d => changes.push(d)});
  assert.equal(document.querySelectorAll("[data-day]").length, 42);
  assert.match(query(day("2024-02-28")).ariaLabel, /有记录/);
  await key(day("2024-02-28"), "ArrowRight");
  assert.equal(document.activeElement.dataset.day, "2024-02-29");
  await key(day("2024-02-29"), "ArrowRight");
  assert.equal(document.activeElement.dataset.day, "2024-03-01");
  await click(day("2024-03-02"));
  await click(day("2024-03-01"));
  assert.deepEqual(changes, ["2024-03-01"]);
  assert.equal(query(day("2024-03-01")).ariaPressed, "true");
});

test("受控月份跨年时仍按周一开始，加载记录标记不阻断点选与按月切换", async t => {
  const render = fixture(t);
  const months = [], values = [];
  const props = {month:"2027-01", value:null, today:"2027-02-15", max:"2027-02-15", loading:true,
    onMonthChange:m => months.push(m), onChange:d => values.push(d)};
  await render(Calendar, props);
  const dates = Array.from(document.querySelectorAll("[data-day]"), n => n.dataset.day);
  assert.equal(dates.length, 42);
  assert.equal(dates[0], "2026-12-28");
  assert.equal(dates.at(-1), "2027-02-07");
  await click(named("下个月"));
  assert.deepEqual(months, ["2027-02"]);
  assert.deepEqual(values, []);
  assert.ok(query(day("2027-01-01")));
  await render(Calendar, {...props, month:"2027-02"});
  assert.ok(query(named("下个月")).disabled);
  await click(day("2027-02-14"));
  assert.deepEqual(values, ["2027-02-14"]);
});

test("区间草稿支持重选起点，确认前不发出有效选择，逆序字段说明原因", async t => {
  const render = fixture(t);
  const values = [];
  await render(DatePicker, {mode:"range", today:"2024-04-18", onConfirm:v => values.push(v)});
  await click(day("2024-04-16"));
  assert.ok(query(".cui-button").disabled);
  await click(day("2024-04-13"));
  await click(day("2024-04-15"));
  assert.equal(query(day("2024-04-14")).dataset.range, "middle");
  assert.deepEqual(values, []);
  await click(".cui-button");
  assert.deepEqual(values, [["2024-04-13","2024-04-15"]]);
  await render(DateRangeField, {value:["2024-05-01","2024-04-30"]});
  assert.match(query('[role="alert"]').textContent, /不能早于/);
});

test("全部日期与空白分开，禁用关闭浮层后不自动重开，逐日切换不改受控值", async t => {
  const render = fixture(t);
  await render(DateField, {label:"日期", defaultValue:null, allowAll:true});
  assert.match(query("main").textContent, /请选择日期/);
  await click("[aria-haspopup]");
  await click(".cui-buttons button:last-child");
  assert.match(query("main").textContent, /全部日期/);
  await click("[aria-haspopup]");
  await render(DateField, {label:"日期", disabled:true});
  await render(DateField, {label:"日期"});
  assert.equal(query('[role="dialog"]'), null);
  const days = [];
  await render(DateNavigator, {value:"2025-01-01", today:"2025-01-01", onChange:d => days.push(d)});
  assert.ok(query(named("后一天")).disabled);
  await click(named("前一天"));
  assert.deepEqual(days, ["2024-12-31"]);
  assert.match(query("main").textContent, /今天/);
});

test("日期滚轮切换闰年会修正月末，取消恢复原值，越界不提交", async t => {
  const render = fixture(t);
  const values = [];
  const props = {value:"2024-02-29", min:"2024-01-15", max:"2025-02-28", onConfirm:v => values.push(v)};
  await render(DateWheelPicker, props);
  await key(named("年"), "ArrowDown");
  assert.equal(query(named("日") + " [aria-selected=true]").textContent, "28");
  await click(".cui-buttons button");
  assert.equal(query(named("日") + " [aria-selected=true]").textContent, "29");
  await key(named("年"), "ArrowDown");
  await click(".cui-buttons button:last-child");
  assert.deepEqual(values, ["2025-02-28"]);
  await render(DateWheelPicker, {...props, value:"2025-02-29"});
  assert.ok(query('[role="alert"]'));
  assert.equal(query(".cui-buttons"), null);
});

test("时区中的不可用时刻禁止确认，调整后只交付当地时间", async t => {
  const render = fixture(t);
  const values = [];
  await render(TimePicker, {value:"02:30", date:"2026-03-08", timeZoneLabel:"纽约时间",
    validate:v => v.startsWith("02") ? "时刻不可用" : undefined, onConfirm:v => values.push(v)});
  assert.ok(query(".cui-button").disabled);
  await key(named("时"), "ArrowDown");
  await click(".cui-button");
  assert.deepEqual(values, ["03:30"]);
});

test("十二月继续滚动进入次年，月份上限仍有效，时刻首尾快捷键不跨界", async t => {
  const render = fixture(t);
  const values = [];
  await render(DateWheelPicker, {value:"2026-12-31", min:"2026-10-01", max:"2027-01-12", onConfirm:v => values.push(v)});
  await key(named("月"), "ArrowDown");
  await key(named("月"), "ArrowDown");
  assert.equal(query(named("年") + " [aria-selected=true]").textContent, "2027");
  await click(".cui-buttons button:last-child");
  await render(TimePicker, {value:"02:30:00", onConfirm:v => values.push(v)});
  await key(named("秒"), "ArrowUp");
  assert.equal(query(named("秒") + " [aria-selected=true]").textContent, "59");
  await key(named("秒"), "Home");
  await key(named("分"), "End");
  await click(".cui-button");
  assert.deepEqual(values, ["2027-01-12", "02:59:00"]);
});

test("时长以秒验证零值、步长和上限，修改草稿不提交", async t => {
  const render = fixture(t);
  const values = [];
  await render(DurationPicker, {value:0, max:120, precision:"ms", step:60, onConfirm:v => values.push(v)});
  assert.ok(query(".cui-button").disabled);
  await key(named("分钟"), "ArrowDown");
  await key(named("秒"), "ArrowDown");
  assert.ok(query(".cui-button").disabled);
  await key(named("分钟"), "ArrowDown");
  assert.match(query('[role="alert"]').textContent, /不能超过/);
  await key(named("秒"), "Home");
  assert.deepEqual(values, []);
  await click(".cui-button");
  assert.deepEqual(values, [120]);
});

test("仅一次与尚未选重复日不同，计划待确认锁定编辑与开关", async t => {
  const render = fixture(t);
  const values = [];
  await render(WeekdayPicker, {defaultValue:"once", onChange:v => values.push(v)});
  assert.match(query("main").textContent, /仅一次/);
  await click(named("周一"));
  await click(named("周一"));
  assert.deepEqual(values, [[1],[]]);
  assert.match(query("main").textContent, /选择重复日/);
  await render(ScheduleRow, {label:"夜间", value:true, start:"22:30", end:"06:30", endsNextDay:true,
    description:"每天", status:"pending", onClick:assert.fail, onChange:assert.fail});
  assert.equal(query('[role="switch"]').ariaChecked, "true");
  assert.match(query("main").textContent, /次日结束/);
  for (const button of document.querySelectorAll("button")) assert.ok(button.disabled);
});

test("倒计时归零不代表完成，离线不提供继续，异常读数不伪装为零", async t => {
  const render = fixture(t);
  const props = {label:"定时关闭", value:0, onResume:assert.fail};
  await render(Countdown, {...props, status:"pending"});
  assert.match(query("main").textContent, /等待确认/);
  assert.match(query("main").textContent, /00:00:00/);
  await render(Countdown, {...props, status:"offline", value:2916});
  assert.equal(query("button"), null);
  assert.match(query("main").textContent, /00:48:36/);
  for (const value of [null, NaN, -1]) {
    await render(Countdown, {...props, status:"offline", value});
    assert.match(query("main").textContent, /未上报/);
  }
});
