import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { settingsError, defineSettings, isSettings, visibleGroups } from "@cubee-slide/cubee-ui";
import { SettingsFields, SettingsPage, SettingRow, DeviceIdentityCard } from "@cubee-slide/cubee-ui/react";

const field = {type: "switch", property: "light", label: "灯光", icon: "power"};
const spec = item => defineSettings({version: 1, groups: [{title: "功能", items: [item]}]});
const page = {type: "page", id: "more", label: "其他", groups: spec(field).groups};

test("只接收 v1 设置声明，非法子页和模糊选项不装配", () => {
  assert.ok(isSettings(spec(page)));
  assert.ok(!isSettings({...spec(field),version: 2}));
  assert.ok(!isSettings(spec({...page,groups: spec(page).groups})));
  assert.ok(!isSettings({version: 1, groups: [...spec(page).groups,...spec(page).groups]}));
  for (const invalid of [
    {type: "slider", min: 0, max: 0}, {type: "slider", min: 0, max: 10, step: -1},
    {type: "select", options: [{value: 0,label: "暗"},{value: 0,label: "亮"}]}, {icon: "untrusted"}, {type:"script"}
  ]) assert.ok(!isSettings(spec({...field,...invalid})));
});
test("未授权属性、空组和空子页不展示，保留有权限的只读信息", () => {
  const s = {version: 1,groups: [...spec(page).groups, ...spec({type:"info", label:"温度",property:"temp"}).groups]};
  assert.deepEqual(visibleGroups(s,[]),[]);
  assert.deepEqual(visibleGroups(s,["temp"]),[s.groups[1]]);
  assert.deepEqual(visibleGroups(s,["light"]),[s.groups[0]]);
});
test("缺测、关灯和只读正确区分，危险操作和普通操作共用语义化按钮", () => {
  const render = (telemetry,write) => renderToStaticMarkup(createElement(SettingsFields, {
    groups: spec(field).groups, telemetry, write, onPage(){}, onWrite(){}
  }));
  assert.match(render({},["light"]),/尚未同步/);
  assert.match(render({light:false},["light"]),/aria-checked="false"/);
  assert.match(render({light:true},[]),/disabled/);
  const html = renderToStaticMarkup(createElement(SettingsPage,{title:"设置"},
    createElement(DeviceIdentityCard,{name:"A < B", product:"小夜灯", online:false}),
    createElement(SettingRow,{label:"删除设备",danger:true})));
  assert.match(html,/A &lt; B/);
  assert.match(html,/离线/);
  assert.match(html,/data-danger="true"/);
});
test("数值零和枚举 false 不丢失", () => {
  const settings = spec({type:"select",label:"声音",property:"sound",options:[{value:false,label:"静音"}]});
  settings.groups[0].items.push({type:"slider",property:"level",label:"亮度",min:0,max:100,unit:"%"});
  assert.ok(isSettings(settings));
  const html = renderToStaticMarkup(createElement(SettingsFields,{groups:settings.groups,telemetry:{sound:false,level:0},write:[]}));
  assert.match(html,/静音/);
  assert.match(html,/0%/);
});

test("产品页按注册表和授权过滤，纯数据校验能定位误配", () => {
  const entry = {type:"productPage",pageId:"effects",label:"光效"};
  const settings = defineSettings({groups:[{title:"灯光",items:[entry,
    {type:"slider",label:"亮度",property:"level",min:0,max:1,step:0.1,commit:"release"}]}]});
  assert.equal(settings.version,1);
  assert.equal(settingsError(settings,{pageIds:["effects"],properties:["level"]}),undefined);
  assert.match(settingsError(settings,{pageIds:[]}),/groups\[0\].items\[0\].pageId/);
  assert.match(settingsError(settings,{properties:[]}),/items\[1\].property/);
  assert.match(settingsError(settings,{pageIds:["effects","effects"]}),/pageIds\[1\]/);
  assert.equal(visibleGroups(settings,[]).length,0);
  assert.deepEqual(visibleGroups(settings,[],["effects"])[0].items,[entry]);
  assert.equal(visibleGroups(settings,["level"])[0].items.length,1);
  for (const extra of [{url:"https://example.com"},{html:"<div/>"},{onClick(){}},{pageId:"../bad"},{pageId:""}])
    assert.ok(!isSettings(spec({...entry,...extra})));
  assert.ok(!isSettings(spec({...settings.groups[0].items[1],commit:"move"})));
  assert.ok(!isSettings({version:1,groups:[...spec(entry).groups,...spec(entry).groups]}));
});
