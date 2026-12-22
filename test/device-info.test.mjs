import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {defineDeviceInfo, isDeviceInfo} from "../dist/index.js";
import {DeviceInfoGroups, WifiInformationRow} from "../dist/react.js";

const signal = (telemetry, read = [], online = true) =>
  renderToStaticMarkup(React.createElement(WifiInformationRow,{telemetry,read,online}));
test("无网络能力不占位，有线优先，断连、离线和缺测分开", () => {
  assert.equal(signal({brightness:50}), "");
  assert.equal(signal({},[],false), "");
  assert.equal(signal({rssi:1}), "");
  assert.equal(signal({networkInfo:{connectionType:"ethernet"},rssi:-60},["rssi"]), "");
  assert.match(signal({},["rssi"]), /未上报/);
  assert.match(signal({wifiConnected:true}), /未上报/);
  assert.match(signal({wifiInfo:{rssi:-64}}), /-64 dBm/);
  assert.match(signal({rssi:0}), /0 dBm/);
  assert.match(signal({rssi:-56},[],false), /设备离线/);
  assert.match(signal({wifiConnected:false,rssi:-50}), /未连接/);
  assert.doesNotMatch(signal({wifiConnected:false,rssi:-50}), /-50 dBm/);
});

test("产品信息不显示未授权字段和空组，保留零值、布尔、枚举与自定义缺测", () => {
  const spec = defineDeviceInfo({groups:[
    {title:"产品",items:[{type:"text",label:"类型",text:"模拟台灯"},
      {type:"info",property:"brightness",label:"亮度",unit:"%"},
      {type:"info",property:"network",field:"link",label:"网线",values:{false:"已断开"}},
      {type:"info",property:"tone",label:"色温",missing:"暂无读数"}]},
    {title:"私有",items:[{type:"info",property:"secret",label:"私密"},{type:"wifi"}]}
  ]});
  assert.ok(isDeviceInfo(spec));
  assert.ok(!isDeviceInfo({...spec,version:2}));
  assert.ok(!isDeviceInfo({...spec,groups:[{title:"非法",items:[{type:"wifi",html:"x"}]}]}));
  const html = renderToStaticMarkup(React.createElement(DeviceInfoGroups,{spec,online:true,
    telemetry:{brightness:0,network:{link:false},secret:1,rssi:-55},read:["brightness","network","tone"]}));
  for(const value of ["模拟台灯","0%","已断开","暂无读数"]) assert.ok(html.includes(value));
  assert.doesNotMatch(html,/私有|私密|Wi-Fi/);
});
