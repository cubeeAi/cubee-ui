import React, { useState } from "react";
import { createConsoleHost } from "@cubee-slide/cubee-console-sdk";
import { defineSettings } from "@cubee-slide/cubee-ui";
import { ActionButton, InformationRow, SettingsPage } from "@cubee-slide/cubee-ui/react";
import { ConsoleSettingsPage, mountProduct } from "@cubee-slide/cubee-ui/console";
import "@cubee-slide/cubee-ui/styles.css";

export const settings = defineSettings({groups:[{title:"检测",items:[
  {type:"info",label:"检测状态",property:"enabled"},
  {type:"productPage",label:"检测区域",pageId:"zones"}
]}]});

/** 编辑页单独挂载，未保存的修改在返回时确认。预览不连接摄像机。 */
const Region = React.createContext(null);
function Zones({onBack,setDirty}) {
  const [saved, save] = React.useContext(Region);
  const [cells, change] = useState(saved);
  return <SettingsPage title="检测区域" onBack={onBack}
    bottomActions={<ActionButton onClick={() => {save(cells);setDirty(false);}}>保存区域</ActionButton>}>
    <div className="zones">{Array.from({length:12},(_,i) =>
      <button key={i} aria-label={"区域 " + (i+1)} aria-pressed={cells.includes(i)}
        onClick={() => {
          const next=cells.includes(i) ? cells.filter(x => x!==i) : [...cells,i];
          change(next);
          setDirty(next.length!==saved.length || next.some(n => !saved.includes(n)));
        }}>{i+1}</button>)}</div>
  </SettingsPage>;
}


export const mount=mountProduct(({device}) => {
  const state=useState([1,2,5,6]);
  const pages=[{id:"zones",component:Zones,canOpen:()=>Object.hasOwn(device.telemetry,"enabled")}];
  return <Region.Provider value={state}>
    <ConsoleSettingsPage device={device} settings={settings} pages={pages}
      renderField={(field,control) => field.property==="enabled"
        ? <InformationRow label={field.label} value={typeof device.telemetry.enabled === "boolean" ? (device.telemetry.enabled ? "已开启" : "已关闭") : "尚未同步"}/>
        : control}/>
  </Region.Provider>;
});

// 独立运行的本地宿主，真实 SDK 和设备状态由平台提供。
const permissions={read:["enabled"],write:[]};
const host=createConsoleHost({deviceId:"camera-demo",name:"庭院摄像机",deviceInfo:{model:"演示摄像机"},
  permissions,snapshot:{online:true,telemetry:{enabled:true}},close(){},reportError(){throw new Error("预览失败");}},permissions);
const stop=mount(document.getElementById("root"),host.sdk);
window.addEventListener("pagehide",() => {stop();host.dispose();},{once:true});
