import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Lamp, Share2, Trash2, Info } from "lucide-react";
import { defineSettings, visibleGroups, type SettingsPageSpec, type SettingValue } from "@cubee-slide/cubee-ui";
import { DeviceIdentityCard, SettingsPage, SettingsGroup, SettingRow, SettingsFields,
  ConfirmDialog, TextField, InformationRow, StatusView } from "@cubee-slide/cubee-ui/react";
import "@cubee-slide/cubee-ui/styles.css";

const settings = defineSettings({version: 1,groups: [{title:"功能",items:[
  {type:"switch",label:"自动调光",icon:"sun",property:"auto"},
  {type:"select",label:"灯光模式",property:"mode",icon:"palette",options:[
    {label:"阅读",value:"read"}, {label:"夜间",value:"night"}
  ]},
  {type:"page",id:"brightness",label:"亮度调节",icon:"brightness",groups:[
    { title:"灯光",items:[{type:"slider",label:"亮度",property:"brightness",min:0,max:100,unit:"%"}]}
  ]}
]}]});

/** 纯本地状态，所有操作仅用于说明受控组件和产品声明的配合。 */
function Preview() {
  const [page, setPage] = useState<SettingsPageSpec>();
  const [dialog, setDialog] = useState(false);
  const [info, setInfo] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("书桌阅读灯");
  const [values, setValues] = useState<Record<string,SettingValue>>({auto:true,mode:"read",brightness:65});
  const properties = Object.keys(values);
  const back = () => {setInfo(false); setPage(undefined); setMessage("");};
  if (info) return <SettingsPage title="设备信息" onBack={back}>
    <SettingsGroup title="设备名称"><div className="demo-field"><TextField value={name} label="名称"
      onChange={e => setName(e.target.value)} error={!name.trim() ? "请输入设备名称" : undefined}/></div></SettingsGroup>
    <SettingsGroup title="基础信息"><InformationRow label="型号" value="CB-LGT-001"/></SettingsGroup>
  </SettingsPage>;
  return <SettingsPage key={page?.id} title={page?.label ?? "设置"} onBack={page ? back : () => setMessage("这里是本地预览首页")}>
    {!page && <DeviceIdentityCard name={name || "未命名"} product="阅读台灯" image={<Lamp/>} online/>}
    <SettingsFields groups={page?.groups ?? visibleGroups(settings,properties)} telemetry={values} write={properties}
      onWrite={(id,value) => setValues({...values,[id]:value})} onPage={setPage}/>
    {!page && <>
      <SettingsGroup title="设备"><SettingRow label="设备信息" summary="CB-LGT-001" icon={Info} onClick={() => setInfo(true)}/></SettingsGroup>
      <SettingsGroup title="共享与权限">
        <SettingRow label="设备分享" icon={Share2} onClick={() => setMessage("本地预览不发起分享")}/>
        <ConfirmDialog open={dialog} onOpenChange={setDialog} danger trigger={<SettingRow label="删除设备" danger icon={Trash2}/>}
          title="删除演示设备？" description="预览不会更改你的设备。" confirmLabel="确认删除"
          onConfirm={() => {setDialog(false); setMessage("已完成本地演示");}}/>
      </SettingsGroup>
      {message && <StatusView>{message}</StatusView>}
    </>}
  </SettingsPage>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
