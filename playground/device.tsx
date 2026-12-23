import { useEffect, useRef, useState } from "react";

import { Lamp, Share2, Trash2, SlidersHorizontal, Check } from "lucide-react";
import { defineSettings, type SettingValue, type SliderCommit } from "../src/index";
import { BottomSheet, DeviceIdentityCard, DeviceSettingsPage, SettingsPage, SettingsGroup, SettingRow, SwitchRow,
  ConfirmDialog, TextField, InformationRow, StatusView } from "../src/react";


const scenarios = ["正常", "只读", "离线", "尚未同步", "延迟确认", "设备拒绝", "确认超时"] as const;
const properties = ["auto", "mode", "brightness"];

/** 预览直接使用公开的声明和页面接口，不访问真实设备。 */
export function DeviceExample({variant, label, value, disabled}: import("./catalog").DemoProps) {
  const [commit, setCommit] = useState<SliderCommit>("release");
  const [scenario, setScenario] = useState<typeof scenarios[number]>(variant === "离线" ? "离线" : variant === "未同步" ? "尚未同步" : variant === "接收者" ? "只读" : "正常");
  const [dark, setDark] = useState(false);
  const [options, setOptions] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [info, setInfo] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState(label || "书桌阅读灯");
  const [values, setValues] = useState<Record<string,SettingValue>>({auto:true,mode:"read",brightness:value});
  const writes = useRef(0);
  const session = useRef(0);
  useEffect(() => () => { session.current++; }, [scenario, commit]);
  const settings = defineSettings({groups: [{title:"功能",items:[
    {type:"switch", label:"自动调光", icon:"sun", property:"auto"},
    {type:"select", label:"灯光模式", property:"mode", icon:"palette", options:[
      {label:"阅读",value:"read"}, {label:"夜间",value:"night"}
    ]},
    {type:"slider", label:"亮度", icon:"brightness", property:"brightness", min:0, max:100, unit:"%", commit}
  ]}]});
  async function write(id: string, value: SettingValue) {
    writes.current++;
    const start = session.current;
    await new Promise(resolve => setTimeout(resolve, scenario === "延迟确认" ? 3500 : 750));
    if (session.current !== start) return;
    if (scenario === "设备拒绝") return {status:"failed", message:"设备拒绝了调整，请检查设备状态后重试"};
    if (scenario === "确认超时") return {status:"unknown"};
    setValues(previous => ({...previous, [id]:value}));
    return {status:"confirmed"};
  }
  const online = scenario !== "离线";
  return <div className="demo" data-cui-theme={dark ? "dark" : undefined}>
    {info ? <SettingsPage title="设备信息" onBack={() => setInfo(false)}>
      <SettingsGroup title="设备名称"><div className="demo-field"><TextField value={name} label="名称"
        onChange={e => setName(e.target.value)} error={!name.trim() ? "请输入设备名称" : undefined}/></div></SettingsGroup>
      <SettingsGroup title="基础信息"><InformationRow label="型号" value="CB-LGT-001"/></SettingsGroup>
    </SettingsPage> : <DeviceSettingsPage sessionKey={scenario + commit}
      onBack={() => setMessage("这里是本地预览首页")}
      headerActions={<button className="cui-device-settings-button" aria-label="预览选项" onClick={() => setOptions(true)}><SlidersHorizontal/></button>}
      identity={<DeviceIdentityCard name={name || "未命名"} product="阅读台灯" image={<Lamp/>} online={online}/>}
      fields={{settings, read:properties, write:scenario === "只读" ? [] : properties, offline:!online, disabled:disabled || !online,
        telemetry:scenario === "尚未同步" ? {} : values, onWrite:write}}
      infoSummary="CB-LGT-001" onInfo={() => setInfo(true)}
      management={variant === "接收者" ? <SettingsGroup title="设备管理"><SettingRow label="移除设备" danger icon={<Trash2/>} onClick={() => setMessage("本地预览不发起移除")}/></SettingsGroup> : <SettingsGroup title="设备管理">
        <SettingRow label="分享设备" icon={<Share2/>} onClick={() => setMessage("本地预览不发起分享")}/>
        <ConfirmDialog open={dialog} onOpenChange={setDialog} danger trigger={<SettingRow label="删除设备" danger icon={<Trash2/>}/>}
          title="删除演示设备？" description="预览不会更改你的设备。" confirmLabel="确认删除"
          onConfirm={() => {setDialog(false); setMessage("已完成本地演示");}}/>
      </SettingsGroup>}>
      {message && <StatusView>{message}</StatusView>}
    </DeviceSettingsPage>}
    <BottomSheet open={options} onOpenChange={setOptions} title="预览选项">
      <SettingsGroup title="显示与交互">
        <SwitchRow label="深色模式" value={dark} onChange={setDark}/>
        <SwitchRow label="手动应用亮度" value={commit === "apply"} onChange={v => setCommit(v ? "apply" : "release")}/>
        <InformationRow label="累计写入次数" value={writes.current}/>
      </SettingsGroup>
      <SettingsGroup title="模拟设备">
        {scenarios.map(item => <SettingRow key={item} label={item} aria-pressed={scenario === item}
          trailing={scenario === item ? <Check aria-hidden="true"/> : null}
          onClick={() => { setScenario(item); setOptions(false); }}/>)}
      </SettingsGroup>
    </BottomSheet>
  </div>;
}
