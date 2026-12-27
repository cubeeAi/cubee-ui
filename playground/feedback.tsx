import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Bluetooth, CircleCheck, Cpu, Download, House, LayoutGrid, LoaderCircle, Monitor, Play, Power, Search,
  Cctv, Share2, Thermometer, Trash2, TriangleAlert, Video, VideoOff, WifiOff } from "lucide-react";
import { AccessRow, ActionSheet, Button, ConnectionSteps, DateField, EventTimeline, InlineNotice, LoadMore,
  LivePlayer, useLiveFullscreen, MediaListItem, MessageRow, Metric, ProgressBar, ScopePicker, SearchBar, ShareExpiry, Skeleton, StatusBadge, Steps, TimeField } from "../src/react";
import type { Demo, DemoProps } from "./catalog";
import ota from "./feedback-ota";

const feedback = "进度与反馈", lists = "查找与列表", sharing = "连接、共享与记录";
const notices = {
  提示:["info", "请确认设备位置与时区。"], 离线:["offline","设备离线，恢复在线后可调整音量。"],
  警告:["warning","亮度为 0%，屏幕可能看不清。"], 失败:["error","保存失败，请检查网络后重试。"],
  等待:["loading","正在同步设备状态…"], 完成:["success","录像已保存到选定的文件夹。"]
} as const;
const badges = {在线:"success", 离线:"offline", 同步中:"loading", 未上报:"neutral", 需处理:"warning", 失败:"error"} as const;
const moreStates = {可加载:"idle", 正在加载:"loading", 加载失败:"error", 已到底:"end"} as const;
const searchSeeds: Record<string,string> = {输入中:"Asia/", 查询中:"Asia/Shanghai", 保留关键词:"Asia/Shanghai"};
const scopes = [
  {value:"全部", icon:<LayoutGrid/>}, {value:"我的设备", icon:<Monitor/>}, {value:"我的家", icon:<House/>},
  {value:"父母家", icon:<House/>}, {value:"分享设备", icon:<Share2/>}
].map(option => ({...option, label:option.value}));
const expiryOptions = ["不限期", "7 天后", "9 天后", "自定义时间"].map(label => ({value:label, label}));
const access = {
  可查看:["设备信息", "可查看设备状态", "allowed"], 可控制:["设备控制", "可调整设备参数", "allowed"],
  未授权:["录像下载", "未开通下载权限", "denied"], 已失效:["分享访问", "已超过访问截止时间", "expired"],
  核实中:["设备设置", "正在核实访问权限", "checking"], 已撤销:["语音对讲", "分享人已收回权限", "revoked"]
} as const;
const events = [
  {id:"运行", label:"定时照明已开启", description:"书房灯 · 按计划执行", icon:<Power/>, time:"18:30"},
  {id:"恢复", label:"水位恢复正常", description:"水箱 · 剩余 68%", icon:<CircleCheck/>, status:"success", time:"14:48"},
  {id:"告警", label:"水位过低", description:"水箱 · 剩余 12%", icon:<TriangleAlert/>, status:"error", time:"14:26"},
  {id:"升级", label:"固件已更新", description:"主控 · 1.2.1 → 1.2.2", icon:<Cpu/>, time:"12:05"},
  {id:"分享", label:"分享已到期", description:"客厅摄像头 · 访问结束", icon:<Share2/>, status:"neutral", time:"09:00"}
] as const;

/** 演示中断与恢复，不创建真实下载任务。 */
function ProgressDemo({variant, value, customized, label, disabled}: DemoProps) {
  const [paused, pause] = useState(variant === "中断");
  const finished = variant === "已完成";
  const percent = finished ? 100 : variant === "等待上报" ? null : variant === "开始下载" ? 0 :
    customized ? value : variant === "保存录像" ? 38 : 63;
  const text = paused ? "保存已中断" : finished ? "录像下载完成" : percent == null ? "正在准备保存" :
    variant === "保存录像" || variant === "中断" ? "正在保存录像" : "正在下载资源";
  return <ProgressBar label={label || text} value={percent} status={paused ? "error" : finished ? "success" : "active"}
    action={!finished && ["中断", "保存录像"].includes(variant) &&
      <Button variant="text" disabled={disabled} onClick={() => pause(!paused)}>{paused ? "继续保存" : "取消保存"}</Button>}/>;
}

/** 焦点变体使用真实输入焦点，切换其他变体会重建非受控示例。 */
function SearchDemo({variant, disabled, label}: DemoProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (variant === "焦点" || variant === "输入中") host.current?.querySelector("input")?.focus({preventScroll:true});
  }, [variant]);
  return <div ref={host}><SearchBar label={label || "搜索时区"} defaultValue={searchSeeds[variant]}
    disabled={disabled || variant === "禁用"} loading={variant === "查询中"}/></div>;
}

/** 弹层只提交操作意图。示例显示选择结果，不执行设备动作。 */
function ActionsDemo({label, variant, disabled}: DemoProps) {
  const [open, show] = useState(false);
  const [selection, choose] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setBusy(false), 1600);
    return () => clearTimeout(timer);
  }, [busy]);
  const select = (name: string) => { choose(name); show(false); };
  return <>
    <ActionSheet title={label || "录像操作"} trigger={<Button disabled={disabled}>打开录像操作</Button>}
      open={open} onOpenChange={next => {
        show(next);
        setBusy(variant === "处理中" && next);
      }} loading={busy} loadingLabel=""
      items={[
        {label:"查看录像", icon:<Play/>, onClick:() => select("查看录像")},
        {label:busy ? "正在保存…" : "保存录像", icon:busy ? <LoaderCircle className="cui-wait"/> : <Download/>, onClick:() => select("保存录像")},
        ...(variant !== "一般操作" ? [{label:"删除录像", icon:<Trash2/>, danger:true, onClick:() => select("等待确认删除")}] : [])
      ]}/>
    {selection && <InlineNotice>{selection}</InlineNotice>}
  </>;
}

/** 可回放与播放中状态由列表持有，缺图不影响播放入口。 */
/** 图册只模拟播放状态，操作和画质选择使用正式播放器。 */
function LiveDemo({variant}: DemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const view = useLiveFullscreen(ref);
  const [playing, play] = useState(true);
  const [quality, select] = useState("standard");
  const [listen, toggle] = useState(false);
  const card = variant === "卡片";
  return <LivePlayer containerRef={ref} view={view} scene={card ? "card" : "detail"} state={playing ? "playing" : "idle"}
    onPause={playing ? () => play(false) : undefined} onResume={() => play(true)}
    audio={{listenPhase:listen ? "listening" : "off", listenRequested:listen, availability:"ready", capabilities:{listen:true}, device:{microphoneEnabled:true}}}
    onListen={() => toggle(!listen)} quality={card ? undefined : {value:quality, onChange:select, options:[
      {value:"standard", badge:"720P", label:"720P 标准"}, {value:"hd", badge:"1080P", label:"1080P 高清"}]}}>
    <div style={{background:"linear-gradient(150deg,#326877,#13212e)",height:"100%",display:"grid",placeItems:"center"}}>{playing ? "实时预览" : "已暂停"}</div>
  </LivePlayer>;
}

// 抓拍示意图只在带图示例中加载，避免所有文档页都下载图片。
const CameraPreview = lazy(async () => {
  const {default: src} = await import("./message-camera.png?inline");
  return {default: () => <img src={src} alt="客厅抓拍示意图"/>};
});

/** 模拟阅读回执。打开邀请后保留处理入口，只有收到处理结果才会改变邀请状态。 */
function MessageDemo({variant, label, disabled}: DemoProps) {
  const [unread, setUnread] = useState(variant !== "已读");
  const messages = {
    待处理: {label:"家庭邀请", description:"林夏邀请你加入「山茶小屋」", icon:<House/>, actionLabel:"去处理"},
    带图未读: {label:"检测到移动", description:"客厅 · 小瞳摄像头", icon:<Cctv/>, time:"09:32",
      image:<Suspense fallback={null}><CameraPreview/></Suspense>},
    未读: {label:"设备已离线", description:"书房 · 桌面小夜灯", icon:<WifiOff color="var(--cui-warning)"/>, time:"08:15"},
    已读: {label:"设备分享已接受", description:"陈宇接受了卧室阅读灯的分享", icon:<Share2/>, time:"20:46"}
  };
  const item = messages[variant as keyof typeof messages] ?? messages.待处理;
  return <MessageRow {...item} label={label || item.label} disabled={disabled} unread={unread} onClick={() => setUnread(false)}/>;
}

function MediaDemo({variant, label, disabled}: DemoProps) {
  const [active, setActive] = useState(variant === "当前片段" || variant === "已选");
  const event = variant === "仅事件", loading = variant === "加载中", selectable = variant === "已选";
  const missing = variant === "缩略图缺失";
  return <MediaListItem label={label || (loading ? "正在读取片段…" : event ? "14:18:52" : missing ? "13:26:28" : "14:36:08")}
    description={loading ? "等待同步" : event ? "仅事件记录 · 移动" : missing ? "全时录像" : active && !selectable ? "正在播放 · 人形" : "事件录像 · 人形"}
    duration="00:28" disabled={disabled} selected={selectable ? active : undefined}
    status={loading ? "loading" : event ? "event" : active && !selectable ? "playing" : "ready"}
    thumbnail={missing ? <VideoOff aria-hidden/> : !event && !loading ? <Video aria-hidden/> : undefined}
    onClick={event ? undefined : () => setActive(!active)}/>;
}

/** 示例以固定的本地日历时刻做表单校验，真实的过期规则由后端决定。 */
function ExpiryDemo({variant, label, disabled}: DemoProps) {
  const expired = variant === "已到期";
  const past = expired || variant === "时间错误";
  const [value, setValue] = useState(expired || expiryOptions.some(o => o.value === variant) ? variant : "自定义时间");
  const [editing, edit] = useState(false);
  const [date, setDate] = useState<string | null>(past ? "2026-12-20" : "2026-12-27");
  const [time, setTime] = useState(past ? "22:00" : "18:30");
  const custom = value === "自定义时间";
  const error = custom && (!date || !time || date + "T" + time <= "2026-12-22T12:00");
  const stamp = <><span>{value === "7 天后" ? "2026-12-29" : value === "9 天后" ? "2026-12-31" : date || "日期"}</span>
    <span>{custom ? time || "时刻" : "22:00"}</span></>;
  return <ShareExpiry label={label || undefined} value={value} options={expired ? [{value, label:value}] : expiryOptions}
    onChange={next => {setValue(next); edit(false);}} disabled={disabled} readOnly={expired}
    error={error ? "截止时间需晚于当前时间。" : undefined} description={expired ? "授权已结束。" : undefined}>
    {value !== "不限期" && (!custom ? <span>{stamp}</span> : editing ? <>
      <DateField label="日期" value={date} onChange={setDate} disabled={disabled}/>
      <TimeField label="时刻" value={time} onChange={event => setTime(event.currentTarget.value)} disabled={disabled}/>
      <Button variant="text" disabled={disabled || error} onClick={() => edit(false)}>完成</Button>
    </> : <button type="button" aria-label="编辑截止时间" onClick={() => edit(true)}>{stamp}</button>)}
  </ShareExpiry>;
}

/** 核实设备之前不自动进入下一步。 */
function ConnectDemo({variant, label, disabled}: DemoProps) {
  const [retrying, retry] = useState(false);
  const current = ["发现","未找到"].includes(variant) ? 0 : ["连接中","连接失败"].includes(variant) ? 1 : 2;
  const failed = !retrying && ["未找到","连接失败"].includes(variant);
  const complete = variant === "已连接";
  const text = complete ? "设备已连接" : failed ? current === 0 ? "未找到设备" : "连接未完成" : ["正在搜索设备","正在连接设备","等待设备确认"][current];
  return <ConnectionSteps current={current} label={label || text} status={complete ? "success" : failed ? "error" : "active"}
    description={failed ? current === 0 ? "请检查设备是否开启，再重新搜索。" : "请检查蓝牙和设备状态后重试。" :
      complete ? "设备已确认连接，可以继续。" : current === 0 ? "请将设备置于可发现状态。" :
      current === 2 ? "请在设备上确认本次连接。" : "请保持手机与设备靠近。"}
    items={[{label:"发现设备", icon:<Search/>}, {label:"建立连接", icon:<Bluetooth/>}, {label:"设备确认", icon:<Cpu/>}]}
    onRetry={disabled ? undefined : () => retry(true)} retryLabel={current === 0 ? "重新搜索" : "重新连接"}/>;
}

function MoreDemo({variant, label, disabled}: DemoProps) {
  const [end, done] = useState(false);
  return <LoadMore status={end ? "end" : moreStates[variant as keyof typeof moreStates]} label={label}
    disabled={disabled} onClick={() => done(true)}/>;
}

function ScopeDemo({label, disabled, variant}: DemoProps) {
  const [manage, setManage] = useState(false);
  return <>
    <ScopePicker options={scopes} defaultOpen={variant !== "收起"} disabled={disabled} label={label || undefined}
      defaultValue={variant === "分享设备" ? variant : "我的家"} onChange={() => setManage(false)} onManage={() => setManage(true)}/>
    {manage && <InlineNotice>已选择家庭管理，筛选范围保持不变。</InlineNotice>}
  </>;
}

const demos: Demo[] = [
  {name:"ProgressBar", title:"进度条", category:feedback, description:"value 为真实百分比，缺失显示等待。action 承接取消、继续等入口。",
    render:props => <ProgressDemo key={props.variant} {...props}/>},
  {name:"Steps", title:"执行步骤", category:feedback, description:"current 从 0 开始。进入最后一步后仍需等待成功回执。",
    render:({variant, label, value, customized}) => {
      const stages = {
        下载中:[0, "正在下载资源", "下载完成后，鱼缸会自动安装。"],
        安装中:[1, "正在安装资源", "安装期间，鱼缸继续使用当前造景。"],
        等待确认:[2, "等待设备确认", "等鱼缸确认后，画面会自动更新。"],
        已应用:[2, "造景已应用", "新造景已在客厅鱼缸生效。"]
      } as const;
      const [current, title, description] = stages[variant as keyof typeof stages];
      return <Steps label={label || title} current={current} description={description}
        items={[{label:"下载资源"},{label:"安装资源"},{label:"设备确认"}]} status={variant === "已应用" ? "success" : "active"}
        value={variant === "下载中" ? customized ? value : 63 : undefined}/>;
    }},
  {name:"InlineNotice", title:"行内提示", category:feedback, description:"持续信息跟随所在操作。错误使用 alert，其余提示使用 status。",
    render:({variant, label}) => {
      const [status, message] = notices[variant as keyof typeof notices];
      return <InlineNotice status={status}>{label || message}</InlineNotice>;
    }},
  {name:"StatusBadge", title:"状态标记", category:feedback, description:"状态由文字和图标共同表达。",
    render:({variant, label}) => <StatusBadge status={badges[variant as keyof typeof badges]}>{label || variant}</StatusBadge>},
  {name:"LoadMore", title:"加载更多", category:feedback, description:"点击加载下一页，失败后重试保留已有列表。",
    render:props => <MoreDemo key={props.variant} {...props}/>},
  {name:"Skeleton", title:"骨架占位", category:feedback, description:"仅用于首次加载，刷新中保留已获取的数据。",
    render:({variant, label}) => <Skeleton label={label || undefined} variant={variant === "设备摘要" ? "identity" : variant === "设置组" ? "group" : "list"}/>},
  {name:"SearchBar", title:"搜索框", category:lists, description:"支持 value 或 defaultValue，onChange 接收关键词，回车时触发 onConfirm。",
    render:props => <SearchDemo key={props.variant} {...props}/>},
  {name:"ActionSheet", title:"操作菜单", category:lists, description:"调用方在 onClick 中决定下一步。删除等危险操作仍须业务确认。",
    render:props => <ActionsDemo key={props.variant} {...props}/>},
  {name:"LivePlayer", title:"直播播放器", category:lists, description:"卡片提供快速预览，详情可选择画质。点击画面切换控件，进入全屏保留原媒体节点。",
    variants:["卡片","详情"], render:props => <LiveDemo key={props.variant} {...props}/>},
  {name:"MessageRow", title:"消息行", category:lists, description:"点击整行模拟已读，红点消失。待处理邀请保留处理入口，设备消息可带抓拍图。",
    render:props => <MessageDemo key={props.variant} {...props}/>},
  {name:"MediaListItem", title:"媒体记录", category:lists, description:"缩略图与可播放状态独立。仅事件不显示播放标识。",
    render:props => <MediaDemo key={props.variant} {...props}/>},
  {name:"Metric", title:"设备读数", category:lists, description:"传 null 展示缺测，0 保持原样。最近值用 description 标注时间。",
    render:({variant, value, customized, label}) => <Metric style={{width:166, maxWidth:"100%"}} label={label || "温度"} unit="°C" icon={<Thermometer aria-hidden/>}
      value={variant === "零值" ? 0 : variant === "未上报" ? null : customized ? value : 23.6} description={variant === "最近值" ? "最近一次同步" : undefined}/>},
  ...ota,
  {name:"ScopePicker", title:"访问范围", category:sharing, description:"传入当前账号可见的选项。筛选变化和进入管理是两个独立事件。",
    render:props => <ScopeDemo key={props.variant} {...props}/>},
  {name:"AccessRow", title:"设备访问权限", category:sharing, description:"每个能力分别展示授权状态。核实中、未授权或撤销时不生成操作。",
    render:({variant, label}) => {
      const [name, description, status] = access[variant as keyof typeof access];
      return <AccessRow label={label || name} status={status} description={description} statusLabel={variant}/>;
    }},
  {name:"ShareExpiry", title:"分享有效期", category:sharing, description:"预设由业务提供，子项插入日期和时刻。示例基准为 2026 年 12 月 22 日 12 时。",
    render:props => <ExpiryDemo key={props.variant} {...props}/>},
  {name:"ConnectionSteps", title:"设备连接步骤", category:sharing, description:"发现、连接、确认各自响应设备事件。失败后由调用方提供重试。",
    render:props => <ConnectDemo key={props.variant} {...props}/>},
  {name:"EventTimeline", title:"事件记录", category:sharing, description:"按调用方传入的时间顺序展示。业务侧先过滤未获授权的条目。",
    render:({variant, label}) => <EventTimeline items={variant === "无记录" ? [] : events.filter(event => event.id === variant)
      .map(event => ({...event,label:label || event.label}))}/>},
];
export default demos;
