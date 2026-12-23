import {useEffect, useState, cloneElement, isValidElement} from "react";
import {Bell, Clock3, Copy, Cpu, Info, Lamp, Palette, Power, RefreshCw, Share2, SlidersHorizontal, Sun, SunMedium, Trash2, Volume2} from "lucide-react";
import {createConsoleHost} from "@cubee-slide/cubee-console-sdk";
import {CubeeProvider} from "@cubee-slide/cubee-console-sdk/react";
import {ConsoleSettingsPage, DeviceDeleteRow, DeviceSharingSettingsGroup, type DeviceResponse} from "../src/console";
import {Button, DeviceSettingsButton, DeviceIdentityCard, ProductImage, WifiSignal, SettingRow, NavigationRow,
  InformationRow, WifiInformationRow, SwitchRow, SelectRow, OptionRow, SliderRow, NumberWheel, TextField,
  NumberField, PasswordField, TimeField, TimeRangeField, BottomActions, StatusView, useToast, Dialog, BottomSheet,
  ConfirmDialog, SettingsGroup, SettingsFields, DeviceInfoGroups, Header, SettingsPage, type ControlStatus} from "../src/react";
import {defineSettings, defineDeviceInfo} from "../src/index";
import type {Demo, DemoProps} from "./catalog";
import {DeviceExample} from "./device";

const modes = [{label:"阅读",value:"read"},{label:"夜间",value:"night"}];
const deviceInfo = defineDeviceInfo({groups:[{title:"基础信息",items:[
  {type:"info",label:"设备型号",property:"model"}, {type:"info",label:"序列号",property:"sn"}, {type:"wifi"}
]}]});
const partialInfo = defineDeviceInfo({groups:deviceInfo.groups.map(g=>({...g,items:[...g.items,{type:"info",label:"固件版本",property:"version"}]}))});
const info = {model:"CB-LGT-001",sn:"CBL9K2A074",rssi:-63};
const settings = defineSettings({groups:[{title:"功能",items:[
  {type:"switch",label:"自动调光",property:"auto",icon:"sun"},
  {type:"select",label:"灯光模式",property:"mode",options:modes,icon:"palette"},
  {type:"slider",label:"亮度",property:"level",min:0,max:100,commit:"release",unit:"%",icon:"brightness"}
]}]});

const consoleSettings = defineSettings({groups:[{title:"灯光",items:[
  {type:"select",label:"灯光模式",property:"mode",options:modes,icon:"palette"},
  {type:"productPage",label:"光效编辑",pageId:"effects",icon:"palette"}
]}]});
/** 预览通过 img 实际解码 Lucide Lamp，跟随画布的主题色。 */
function lampImage() {
  const color = getComputedStyle(document.documentElement).getPropertyValue("--cui-accent").trim();
  return "data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 48 48" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2h8l4 10H4L8 2Z M12 12v6 M8 22v-2c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v2H8Z"/></svg>`);
}

/** 只使用 SDK 自带的本地宿主，所有系统导航在示例内结束。 */
function Management({name, variant, disabled}: DemoProps & {name:string}) {
  const [mode,selectMode]=useState("read");
  const [action,setAction] = useState("");
  const removing = variant === "处理中" || variant === "机主忙碌";
  const owner = variant !== "直接分享接收者";
  const [host] = useState(() => {
    const permissions = {read:["auto","mode","level"], write:[],services:[],events:[]};
    const capability = {supported:true,authorized:true,available:true};
    return createConsoleHost({deviceId:"preview",name:"书桌阅读灯",permissions,
      snapshot:{online:true,telemetry:{auto:true,mode:"read",level:65}},
      capabilities:{"system.navigate":capability,"system.openSettings":capability},
      system:{navigate:async path=>{setAction(path);},openSettings:async()=>{setAction("settings");}},
      async submit(){throw new Error("本地宿主只读");},close(){},reportError(){setAction("本地演示操作失败");}}, permissions, {required:["system.navigate","system.openSettings"],optional:[]});
  });
  const device:DeviceResponse = {name:"书桌阅读灯",deviceId:"preview",online:true,model:"阅读台灯",productIcon:lampImage(),
    access:{owner,bound:owner,sources:owner?[]:["DIRECT"],scopes:[]},telemetry:{auto:true,mode:"read",level:65},
    canWrite:()=>false,canInvoke:()=>false};
  return <CubeeProvider sdk={host.sdk}>
    {name === "ConsoleSettingsPage" ? <ConsoleSettingsPage device={device} settings={consoleSettings} infoSummary={info.model}
      onBack={()=>setAction("返回")} headerActions={<DeviceSettingsButton icon={<SlidersHorizontal/>} onClick={()=>setAction("设置")}/>}
      pages={[{id:"effects",canOpen:()=>true,component:({onBack})=><SettingsPage title="光效编辑" onBack={onBack}><StatusView>暂无可用光效</StatusView></SettingsPage>}]}
      renderField={(field,control)=>field.type==="select"?<SelectRow icon={<Palette/>} label={field.label} options={modes} value={mode} onChange={value=>selectMode(String(value))} disabled={disabled}/>:control}/> :
      name === "DeviceDeleteRow" ? <DeviceDeleteRow device={device} loading={removing}/> :
      <DeviceSharingSettingsGroup device={device} removalDisabled={disabled}>
        <DeviceDeleteRow loading={removing}/>
      </DeviceSharingSettingsGroup>}
    {action && <output>本地导航 · {action}</output>}
  </CubeeProvider>;
}

/** 通过值和事件模拟用户编辑及设备回执，不模拟控件。 */
function Sample({name, ...props}: DemoProps & {name:string}) {
  const {label, variant:v, disabled, value, customized} = props;
  const {pushToast} = useToast();
  const [open, setOpen] = useState(false);
  const [settled,settle] = useState(false);
  const [level, change] = useState(name==="NumberWheel"?(v==="当前值"?46:50):v==="已确认"&&!customized?66:v==="下限"?0:v==="上限"?100:v==="小数"?42.5:value);
  const [power,toggle] = useState(v!=="关");
  const [mode,select] = useState(v.endsWith("夜间")?"night":"read");
  const [range,setRange] = useState<[string,string]>([v==="跨日"?"22:30":"18:30",v==="跨日"?"06:30":v==="校验失败"?"18:30":"22:30"]);
  const [checked,check] = useState(v==="选中");
  const [notice,setNotice] = useState("");
  const [draft,setDraft] = useState("书桌阅读灯");
  const blocked = disabled || v.includes("禁用");
  const loading = v.includes("等待") || v==="保存中" || v==="处理中";
  const manual = v.startsWith("手动");
  const status: ControlStatus = settled?"idle":["预览","手动草稿","手动失败"].includes(v)?"editing":v==="离线"?"offline":v==="同步中"?"syncing":v==="发送中"?"submitting":
    loading?"pending":v==="已确认"?"confirmed":v==="结果未知"?"timeout":"idle";
  const error = settled?undefined:v==="拒绝"?"设备拒绝了调整":v==="失败"?"模式未切换，请重试":
    v==="手动失败"?"应用失败，已保留目标值。":v==="结果未知"?"暂未确认结果，请先同步设备状态。":
    /设备拒绝|提交失败/.test(v)?"设备拒绝了调整，请检查后重试。":undefined;
  const click = () => pushToast("已触发本地操作。","info");
  useEffect(() => {
    if (name !== "ConfirmDialog" || !loading || !open) return;
    const timer = setTimeout(() => setNotice("结束"), 2000);
    return () => clearTimeout(timer);
  }, [open, loading, name]);
  useEffect(()=>{
    if(name!=="SettingsFields" || v!=="延迟确认" || location.search.includes("gallery")) return;
    // 只模拟初始目标的设备回执，不向宿主发送写入。
    const timer=setTimeout(()=>{settle(true);change(current=>Math.min(100,current+1));},2500);
    return ()=>clearTimeout(timer);
  },[name,v]);
  const action = <Button disabled={blocked || v==="未修改"} loading={loading} onClick={click}>{loading?"正在保存…":"保存修改"}</Button>;
  const copy = (property:string, text:string) => property==="sn" && <Button variant="text" aria-label="复制序列号" icon={<Copy/>}
    disabled={blocked} onClick={async()=>{try{await navigator.clipboard.writeText(text);pushToast("序列号已复制。");}catch{pushToast("复制失败。","error");}}}/>;
  const identity = <DeviceIdentityCard name={label || (v==="缺图"?"书房设备":"书桌阅读灯")} product={v==="缺图"?"通用设备":"阅读台灯"} online={v!=="离线"}
    image={v==="缺图"?<Cpu/>:<Lamp/>}/>;
  const field = {disabled:blocked,readOnly:v==="只读",autoFocus:v==="聚焦" && !location.search.includes("gallery"),error:v==="校验失败"?(name==="NumberField"?"请输入 0 至 100 之间的数值":name==="TextField"?"请输入设备名称":"请检查输入内容"):undefined};
  const sheet = {title:label || "灯光模式", open, onOpenChange:(next:boolean)=>{if(next)setNotice("");setOpen(next);}, trigger:<Button disabled={blocked}>打开面板</Button>};
  switch(name) {
    case "ActionButton": return <Button variant={v.startsWith("危险")?"danger":v.startsWith("次要")?"secondary":"primary"}
      autoFocus={v.endsWith("焦点") && !location.search.includes("gallery")} loading={loading} disabled={blocked} onClick={click}>
      {label || (loading?(v.startsWith("次要")?"正在恢复…":v.startsWith("危险")?"正在删除…":"正在保存…"):v.startsWith("危险")?"删除设备":v.startsWith("次要")?"恢复原值":"保存修改")}</Button>;
    case "Button": return <Button variant={v==="图文"?"primary":"text"} disabled={blocked} aria-label={v==="仅图标"?label||"打开灯光":undefined}
      icon={v==="文字"?undefined:<Power/>} onClick={click}>{v!=="仅图标" && (label || (v==="文字"?"取消":"打开灯光"))}</Button>;
    case "DeviceSettingsButton":return <DeviceSettingsButton disabled={blocked} onClick={click}/>;
    case "ProductImage":return <div className="cui-avatar"><ProductImage src={v==="加载失败"?"data:image/png;base64,AA==":lampImage()} alt="产品示例" fallback={v==="加载失败"?<Cpu/>:<Lamp/>}/></div>;
    case "DeviceIdentityCard":return identity;
    case "WifiSignal":return <WifiSignal showValue online={v!=="断连"} rssi={[-91,-81,-71,-63,-48][parseInt(v)-1]} size={24}/>;
    case "SettingRow":return <SettingRow label={label || (v==="双行"?"扬声器":v==="自定义尾部"?"通知提醒":v==="禁用"?"灯光模式":v==="危险操作"?"移除设备":v==="无尾部"?"同步状态":"定时关闭")}
      icon={v==="双行"?<Volume2/>:v==="自定义尾部"?<Bell/>:v==="禁用"?<Palette/>:v==="危险操作"?<Trash2/>:v==="无尾部"?<RefreshCw/>:<Clock3/>}
      description={v==="双行"?"音量 46%":undefined} disabled={blocked} danger={v==="危险操作"} onClick={click}
      trailing={v==="自定义尾部"?"已开启":v==="无尾部"?null:undefined}/>;
    case "NavigationRow":return <NavigationRow label={label || (v==="产品子页"?"光效编辑":v==="单行"?"分享设备":"设备信息")}
      description={v==="有摘要"?info.model:undefined} icon={v==="产品子页"?<Palette/>:v==="单行"?<Share2/>:<Info/>} disabled={blocked} onClick={click}/>;
    case "InformationRow":return <InformationRow label={label || (v==="文本"?"设备型号":v==="缺测"?"固件版本":"序列号")}
      value={v==="文本"?info.model:v==="缺测"?null:info.sn} action={v==="可复制" && copy("sn",info.sn)}/>;
    case "WifiInformationRow":return <WifiInformationRow read={["rssi"]} online={v!=="设备离线"}
      telemetry={{wifiConnected:v!=="未连接",rssi:v==="未上报"?null:-63}}/>;
    case "SwitchRow":return <SwitchRow label={label || "自动调光"} icon={<Sun/>} value={v==="未知"?null:power}
      onChange={val=>{toggle(val);settle(true);}} disabled={blocked} readOnly={v==="只读"} status={status} error={error}/>;
    case "SelectRow":return <SelectRow label={label || "灯光模式"} icon={<Palette/>} options={modes} value={v==="未知"?null:mode}
      onChange={val=>{select(String(val));settle(true);}} disabled={blocked} readOnly={v==="禁用"} status={status} error={error}/>;
    case "OptionRow":return <OptionRow label={label || (v==="未选"?"夜间":v==="不可选"?"自动":"阅读")} selected={checked} onClick={()=>check(!checked)} disabled={blocked || v==="不可选"}/>;
    case "SliderRow":return <SliderRow label={label || (v==="长标题"?"夜间自动调光亮度上限":"亮度")} icon={<SunMedium/>}
      min={0} max={100} step={v==="小数"?0.5:1} unit="%" value={v==="未上报"?undefined:level} commit={manual?"apply":"release"}
      disabled={blocked} readOnly={v==="只读"} status={status} target={settled?undefined:Math.min(100,level+1)} error={error} onConfirm={next=>{change(next);settle(true);}}/>;
    case "NumberWheel":return <NumberWheel label={label || "音量"} disabled={blocked} values={v==="当前值"?[30,40,46,50,60,70,80]:[30,40,50,60,70,80]}
      value={level} onChange={change} format={n=>n+"%"}/>;
    case "TextField":return <TextField label={label || "设备名称"} placeholder="请输入设备名称" hint={v==="禁用"?"设备离线":undefined} defaultValue={v==="聚焦"?"书桌阅":/已填写|禁用|只读/.test(v)?draft:""} {...field}/>;
    case "PasswordField":return <PasswordField label={label || "密码"} autoComplete="current-password" {...field}/>;
    case "NumberField":return <NumberField label={label || "亮度上限"} min={0} max={100} unit="%" defaultValue={v==="零值"?0:v==="校验失败"?128:customized?value:85} {...field}/>;
    case "TimeField":return <TimeField label={label || "关闭时间"} defaultValue={v==="未设置"?"":"22:30"} {...field}/>;
    case "TimeRangeField":return <TimeRangeField label={label || "定时照明"} value={range} onChange={setRange} disabled={blocked} error={range[0]===range[1]?"开始时间和结束时间不能相同":undefined}/>;
    case "BottomActions":return <BottomActions>{v==="双操作" && <Button variant="secondary" disabled={blocked || loading} onClick={click}>取消</Button>}{action}</BottomActions>;
    case "StatusView":return <StatusView status={v==="加载"?"loading":v==="读取失败"?"error":v==="离线"?"offline":v==="无权访问"?"denied":v==="同步中"?"syncing":"empty"}
      onRetry={v==="读取失败"?click:undefined} action={v==="无权访问" && <Button variant="secondary" onClick={click}>返回设备列表</Button>}>
      {label || (v==="加载"?"正在读取设备信息…":v==="读取失败"?"暂时无法读取设备信息":v==="无权访问"?"当前账号无权访问此设备":v==="空内容"?"暂无可用设置":v==="同步中"?"正在同步最新状态…":"设备离线，显示最近同步的状态")}</StatusView>;
    case "Toast":return <Button disabled={blocked} onClick={()=>pushToast(label || (v==="成功"?"序列号已复制。":v==="说明"?"设备已重新连接。":v==="警告"?"操作过于频繁，请稍后重试。":v==="多行错误"?"网络连接异常，暂时无法保存设置。请检查网络后重试。" :v==="错误"?"设备拒绝了本次操作。":"暂未确认操作结果，请先同步设备状态。"),v==="成功"?"success":v==="说明"?"info":v==="警告"?"warning":"error")}>显示{v}提示</Button>;
    case "BottomSheet":return <BottomSheet {...sheet}><div className="cui-card">{modes.map(m=><OptionRow key={m.value} selected={m.value===mode} label={m.label} onClick={()=>{select(m.value);setOpen(false);}}/>)}</div></BottomSheet>;
    case "Dialog":return <Dialog {...sheet} title={label || "应用灯光设置？"} description="亮度将从 65% 调整到 66%。">
      <div className="cui-buttons"><Button variant="secondary" onClick={()=>setOpen(false)}>取消</Button><Button onClick={()=>setOpen(false)}>确认应用</Button></div></Dialog>;
    case "ConfirmDialog": {
      const waiting=loading && !notice;
      const [title,description,confirm,cancel,danger] =
        v==="机主删除"?["删除书桌阅读灯？","删除后将解除设备绑定，其他共享用户也将无法使用这台设备。","确认删除","取消",true] as const:
        v==="接收者移除"?["移除书桌阅读灯？","你将失去对此设备的访问权限。机主和其他用户不受影响。","确认移除","取消",true] as const:
        v==="放弃修改"?["放弃未保存的修改？","返回后将丢弃本页的修改。","放弃修改","继续编辑",true] as const:
        waiting?["正在应用设置","请求已受理，正在等待设备确认。","等待设备确认…","取消",false] as const:
        ["应用灯光设置？","亮度将从 65% 调整到 66%。",error?"重试":"确认应用","取消",false] as const;
      return <ConfirmDialog {...sheet} title={label || title} description={description} danger={danger} cancelLabel={cancel} confirmLabel={confirm}
        loading={open && waiting} error={error} onConfirm={()=>{setOpen(false);click();}}/>;
    }
    case "SettingsGroup":return <SettingsGroup title={label || (v==="产品扩展"?"灯光":v)}>
      {v==="常用设置"?<>
        <SettingRow icon={<Clock3/>} label="定时关闭" onClick={click}/>
        <SettingRow icon={<Volume2/>} label="扬声器" description="音量 46%" onClick={click}/>
        <SettingRow icon={<Bell/>} label="通知提醒" trailing="已开启" onClick={click}/>
      </>:v==="产品扩展"?<>
        <SelectRow label="灯光模式" icon={<Palette/>} options={modes} value={mode} onChange={n=>select(String(n))}/>
        <NavigationRow label="光效编辑" icon={<Palette/>} onClick={click}/>
      </>:<NavigationRow label="设备信息" icon={<Info/>} description={info.model} onClick={click}/>}
    </SettingsGroup>;
    case "SettingsFields":return <SettingsFields groups={settings.groups.map(g=>({...g,items:g.items.map(f=>f.type==="slider"?{...f,commit:v==="手动应用"?"apply" as const:"release" as const}:f)}))}
      telemetry={v==="未同步"?{}:{level,mode,auto:power}} write={v==="只读"?[]:["auto","level","mode"]} disabled={blocked} offline={v==="设备离线"} onPage={click}
      renderField={(field,control)=>!settled && field.type==="slider" && (v==="手动应用"||v==="延迟确认") && isValidElement<React.ComponentProps<typeof SliderRow>>(control)
        ? cloneElement(control,{status:v==="手动应用"?"editing":"pending",target:Math.min(100,level+1)}) : control}
      onWrite={async (key,val)=>{if(v==="延迟确认") await new Promise(r=>setTimeout(r,2000));if(key==="level"){change(Number(val));settle(true);}if(key==="mode")select(String(val));if(key==="auto")toggle(Boolean(val));}}/>;
    case "DeviceInfoGroups":return <DeviceInfoGroups spec={v==="数据不全"?partialInfo:deviceInfo} online={v!=="离线"}
      read={[...Object.keys(info),"version"]} telemetry={v==="数据不全"?{...info,rssi:null}:info} renderAction={copy}/>;
    case "Header":return <Header title={label || (v==="产品设置"?"光效编辑":v)} onBack={click}
      headerActions={v==="设置"?<DeviceSettingsButton onClick={click}/>:v==="产品设置"?<Button variant="text" onClick={click}>保存</Button>:null}/>;
    case "SettingsPage":return <SettingsPage title="设备信息" onBack={click} bottomActions={v!=="局部失败" && action}>
      {v==="局部失败"?<StatusView status="error" onRetry={click}>暂时无法读取设备信息</StatusView>:<>
        <TextField label={label || "设备名称"} value={draft} onChange={e=>setDraft(e.target.value)}/>
        <DeviceInfoGroups spec={deviceInfo} read={Object.keys(info)} online telemetry={info} renderAction={copy}/>
      </>}</SettingsPage>;
    case "DeviceSettingsPage":return <DeviceExample {...props}/>;
    default:return <Management name={name} {...props}/>;
  }
}

const entries = [
  ["ActionButton","主要操作","Button","variant 选择操作层级，loading 锁定按钮并保留文案。",'<Button loading={saving} onClick={save}>保存修改</Button>'],
  ["Button","文字与图标按钮","Button","仅图标操作应提供 aria-label。",'<Button variant="text" icon={<Power/>} aria-label="电源" onClick={toggle}/>'],
  ["DeviceSettingsButton","设备设置入口","","只负责通知调用方进入设置页。",'<DeviceSettingsButton onClick={openSettings}/>'],
  ["ProductImage","产品图片","","加载失败时展示调用方提供的回退内容。",'<ProductImage src={url} alt={name} fallback={<Cpu/>}/>'],
  ["DeviceIdentityCard","设备摘要","","以宿主提供的图片、名称及在线事实为准。",'<DeviceIdentityCard name={name} product={model} image={<Lamp/>} online={online}/>'],
  ["WifiSignal","信号强度","","五级强度，未上报和明确断连分开。",'<WifiSignal rssi={rssi} showValue/>'],
  ["SettingRow","设置行","","主文案、说明和自定义尾部。",'<SettingRow label="通知提醒" description={summary} onClick={open}/>'],
  ["NavigationRow","子页入口","","保留进入箭头，交给业务路由。",'<NavigationRow label="设备信息" onClick={open}/>'],
  ["InformationRow","只读信息","","复制等操作使用独立按钮。",'<InformationRow label="设备型号" value={model}/>'],
  ["WifiInformationRow","网络信息","","结合读取范围和连接类型判断是否显示。",'<WifiInformationRow read={read} telemetry={data} online={online}/>'],
  ["SwitchRow","设备开关","","值由上报确认，缺测时不可切换。",'<SwitchRow label="电源" value={power} onChange={requestPower}/>'],
  ["SelectRow","设备单选","","打开选择面板，回传目标值。",'<SelectRow label="模式" options={modes} value={mode} onChange={send}/>'],
  ["OptionRow","选项","","用于可操作的单选列表。",'<OptionRow label="阅读" selected={active} onClick={select}/>'],
  ["DeviceDeleteRow","删除入口","","只在允许机主删除时请求宿主确认。",'<DeviceDeleteRow device={device}/>'],
  ["SliderRow","设备滑杆","","release 松手提交，apply 保留草稿直至手动应用。",'<SliderRow label="亮度" min={0} max={100} value={actual} onConfirm={send}/>'],
  ["NumberWheel","数值滚轮","","保留当前精确值，滚动和键盘只修改草稿。",'<NumberWheel label="音量" values={levels} value={volume} onChange={change} format={String}/>'],
  ["TextField","文本输入","","支持原生表单约束与自动填充。",'<TextField label="名称" defaultValue={name}/>'],
  ["NumberField","数字输入","","保留空草稿，提交时核实范围与步长。",'<NumberField label="亮度" unit="%" min={0} max={100}/>'],
  ["TimeField","本地时刻","","输入按当地时刻解释。",'<TimeField label="关灯时间" defaultValue="22:30"/>'],
  ["TimeRangeField","时刻区间","","跨日规则由设备能力决定。",'<TimeRangeField label="定时" value={range} onChange={setRange}/>'],
  ["BottomActions","底部操作","","放在正文滚动区域之后。",'<BottomActions><Button onClick={save}>保存</Button></BottomActions>'],
  ["StatusView","页面状态","","失败时按需传入重试操作。",'<StatusView status="error" onRetry={reload}>读取失败</StatusView>'],
  ["Toast","轻提示","","应用内使用 ToastProvider 和 useToast。错误优先，焦点和悬停时暂停。",'const {pushToast} = useToast();\npushToast("已复制。", "success");'],
  ["BottomSheet","底部面板","","通过 open 控制显隐。",'<BottomSheet title="模式" open={open} onOpenChange={setOpen}>{items}</BottomSheet>'],
  ["ConfirmDialog","操作确认","","确认不会自动关闭，等待时锁定关闭入口。",'<ConfirmDialog title="删除设备？" description="将解除绑定" open={open} onOpenChange={setOpen} confirmLabel="删除" danger onConfirm={remove}/>'],
  ["SettingsGroup","设置分组","","同组内容共用表面。",'<SettingsGroup title="设备">{rows}</SettingsGroup>'],
  ["SettingsFields","声明式控件","","传入已授权的分组和设备快照。",'<SettingsFields groups={groups} write={write} telemetry={data} onWrite={send} onPage={navigate}/>'],
  ["DeviceInfoGroups","设备信息分组","","只展示授权字段，空组自动隐藏。",'<DeviceInfoGroups spec={infoSpec} read={read} telemetry={data} online={online}/>'],
  ["DeviceSharingSettingsGroup","设备管理","","根据当前 SDK 会话呈现机主或接收者操作。",'<DeviceSharingSettingsGroup device={device}><DeviceDeleteRow/></DeviceSharingSettingsGroup>'],
  ["Header","导航栏","","返回操作和右侧工具使用对称槽位。",'<Header title="设置" onBack={goBack}/>'],
  ["SettingsPage","设置页面","","内容独立滚动，保留底部动作与返回。",'<SettingsPage title="设置" onBack={goBack}>{groups}</SettingsPage>'],
  ["DeviceSettingsPage","设备设置示例","","点击右上角调节图标，切换离线、延迟确认、拒绝或超时。",'<DeviceSettingsPage sessionKey={deviceId} identity={identity} fields={fields}/>'],
  ["ConsoleSettingsPage","产品控制台","","通过 SDK 本地宿主展示授权范围、设置声明及管理入口。",'<ConsoleSettingsPage device={device} settings={settings}/>'],
  ["Dialog","自定义对话框","","自定义正文与操作，保留模态焦点。",'<Dialog title="应用设置" open={open} onOpenChange={setOpen}>{body}</Dialog>'],
  ["PasswordField","密码输入","","保留密码管理器能力，提供显隐切换。",'<PasswordField label="登录密码" autoComplete="current-password"/>']
];
export default entries.map(([name,title,,description,example],i):Demo=>({
  name,title,description,example, category:i<2 || i>=16&&i<=20 || i===34?"操作与表单":i<14?"设置与设备":i<16?"数值调节":i<25||i===33?"状态与浮层":"组合示例",
  variants:i===34?["默认","校验失败","只读","禁用"]:undefined,
  render: props=><Sample {...props} name={name}/>
}));
