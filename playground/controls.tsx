import { useEffect, useRef, useState } from "react";
import { Camera, Clock3, CloudSun, Droplet, Fan, Flame, Globe, Lightbulb, LogOut, Mic, Moon,
  Power, RefreshCw, Smile, Sun, Thermometer, Video, Wind } from "lucide-react";
import { ActionToolbar, BatteryStatus, Button, CheckboxRow, ColorControl, CommandButton, CoverControl,
  DirectionPad, FilterChip, FilterSheet, LevelGauge, LevelSelector, ModeGrid, ModeTile, RangeSlider,
  SegmentedControl, SelectionBar, SelectMenu, Setpoint, Stepper, Tabs, TrendCard,
  type ControlStatus, type CoverState, type Direction, type FilterValues } from "../src/react";
import type {Demo, DemoProps} from "./catalog";

const choice = "选择与筛选";
const mode = "模式与控制";
const data = "传感器与阈值";
const device = "跨产品设备控制";
const choices = (labels: string[]) => labels.map((label, value) => ({label, value}));
const filters = [
  {id:"mode", label:"录像类型", options:["全时录像","事件录像"].map(label => ({label, value:label}))},
  {id:"media", label:"记录内容", options:["可播放","仅事件记录"].map(label => ({label, value:label}))},
  {id:"target", label:"检测目标", multiple:true, options:["移动","人形","宠物","车辆"].map(label => ({label, value:label}))},
  {id:"event", label:"检测行为", multiple:true, options:["哭声","禁区闯入","越线"].map(label => ({label, value:label}))}
];

/** 图册的草稿为预选示例，关闭不会应用到筛选结果。 */
function Filters({label, disabled, variant}: DemoProps) {
  const [open, setOpen] = useState(true);
  const [inline, setInline] = useState(true);
  const [value, apply] = useState<FilterValues>(variant === "不限" ? {} : {mode:["事件录像"], target:["人形","宠物"]});
  return <>
    {!open && <><Button onClick={() => {setInline(false); setOpen(true);}} disabled={disabled}>{label || "筛选事件与片段"}</Button>
    <p>{Object.values(value).flat().join("、") || "不限"}</p></>}
    <FilterSheet variant={inline ? "inline" : "sheet"} disabled={disabled} title={label || "筛选事件与片段"} open={open} groups={filters} value={value}
      onOpenChange={setOpen} onConfirm={next => {apply(next); setOpen(false);}}/>
  </>;
}

function Batch({variant, label, disabled, bar}: DemoProps & {bar?: boolean}) {
  const [count, setCount] = useState(variant.includes("全选") ? 8 : ["部分选中","部分选择","核实中"].includes(variant) ? 3 : 0);
  const [message, setMessage] = useState("");
  const select = (all: boolean) => setCount(all ? 8 : 0);
  return bar ? <>
    <SelectionBar label={label || "已选 " + count + " 段"} count={count} total={8} onChange={select}
      disabled={disabled} loading={variant === "核实中"} actions={[
        {label:"保存录像", onClick:() => setMessage("已请求保存 " + count + " 段")},
        {label:variant === "核实中" ? "正在核实…" : "删除", loading:variant === "核实中", variant:"danger", onClick:() => {setMessage("已移除本地示例"); setCount(0);}}
      ]}/>
    {message && <output>{message}</output>}
  </> : <CheckboxRow label={label || "全选当日"} description={variant === "禁用" ? "不可选" : count + " / 8"} onChange={select}
    value={count === 8} indeterminate={count > 0 && count < 8} disabled={disabled || variant === "禁用"}/>;
}

function Chip({variant, label, disabled}: DemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (variant === "焦点" && !ref.current?.closest(".gallery")) ref.current?.querySelector("button")?.focus({preventScroll:true});
  }, [variant]);
  return <div ref={ref}><FilterChip style={{width:116, maxWidth:"100%"}} label={label || "人形"} defaultValue={variant === "选中"}
    disabled={disabled || variant === "禁用"}/></div>;
}

const lampModes = [<Moon/>,<Lightbulb/>,<Flame/>,<Sun/>];
const displays = [<Smile/>,<Clock3/>,<Sun/>,<Globe/>,<CloudSun/>];

/** 等待示例通过明确操作模拟上报或失败，便于核对当前模式与目标项。 */
function Modes({variant, label, disabled}: DemoProps) {
  const display = ["桌宠","切换显示","只读"].includes(variant);
  const pending = variant.startsWith("切换");
  const [value, update] = useState<number | null>(variant === "尚未同步" ? null : 2);
  const [target, setTarget] = useState<number | undefined>(pending ? display ? 1 : 3 : undefined);
  const [error, fail] = useState("");
  const options = choices(display ? ["表情","时钟","天气","世界时钟","天气预报"] : ["关灯","白光","暖光","混合"]);
  return <>
    <ModeGrid label={label || "工作模式"} disabled={disabled} readOnly={variant === "只读"}
      options={options.map(o => ({...o, icon:(display ? displays : lampModes)[o.value]}))}
      value={value} target={target} status={target != null ? "pending" : error ? "error" : "idle"}
      description={target === 1 && display && variant === "切换显示" ? "正在切换到时钟，等待设备确认" :
        target === 3 && value === 2 && variant === "切换灯光" ? "混合光正在同步，当前为暖光" :
        variant === "只读" ? "仅可查看当前显示模式" : value === null && target == null ? "尚未同步，请选择灯光档位" : undefined}
      error={error} onChange={next => {fail(""); setTarget(next);}}/>
    {target != null && !pending && <div className="cui-buttons">
      <Button disabled={disabled} onClick={() => {update(target); setTarget(undefined);}}>模拟确认</Button>
      <Button disabled={disabled} variant="secondary" onClick={() => {fail("设备拒绝了模式切换"); setTarget(undefined);}}>模拟拒绝</Button>
    </div>}
  </>;
}

function Tile({variant, label, disabled}: DemoProps) {
  const [selected, setSelected] = useState(variant === "当前");
  return <ModeTile label={label || "天气"} icon={<Sun/>} value={selected} status={variant === "待确认" ? "pending" : "idle"}
    disabled={disabled || variant === "禁用"} onClick={() => setSelected(!selected)}/>;
}

function Toolbar({variant, label, disabled}: DemoProps) {
  const [audio, toggleAudio] = useState(variant === "对讲中");
  const [record, toggleRecord] = useState(variant === "录像中");
  const [saved, save] = useState(false);
  const bad = variant === "保存失败" && !saved;
  return <ActionToolbar label={label || "播放控制"} disabled={disabled || variant === "待播放"} actions={[
    {label:audio ? "结束对讲" : "对讲", icon:<Mic/>, active:audio, onClick:() => toggleAudio(!audio)},
    {label:bad ? "重试保存" : variant === "正在保存" ? "正在保存" : saved ? "已保存" : "截图", icon:bad ? <RefreshCw/> : <Camera/>,
      loading:variant === "正在保存", variant:bad ? "danger" : "default", onClick:() => save(!saved)},
    {label:record ? "停止录像" : "录像", icon:<Video/>, active:record,
      variant:record ? "danger" : "default", onClick:() => toggleRecord(!record)}
  ]}/>;
}

function Command({variant, label, disabled}: DemoProps) {
  const [sent, send] = useState(false);
  const waiting = ["正在入房","正在退房","等待确认","同步中"].includes(variant);
  const status: ControlStatus = sent ? "pending" : variant === "同步中" ? "syncing" : waiting ? "pending" : "idle";
  const refresh = variant === "刷新状态";
  return <>
    <CommandButton label={label || (variant === "唤醒" ? "唤醒 Cubee" : variant === "等待上报" ? "等待设备上报" :
        variant === "切换灯光" ? "切换到暖光" : variant)}
      shape={["切换灯光","等待确认","同步中"].includes(variant) ? "pill" : "rounded"} variant={refresh ? "secondary" : "primary"}
      icon={variant === "等待上报" ? undefined : refresh ? <RefreshCw/> : variant === "退出语音" ? <LogOut/> : variant === "切换灯光" ? <Lightbulb/> : <Power/>}
      disabled={disabled || variant === "等待上报"} status={status}
      loadingLabel={waiting && !["等待确认","同步中"].includes(variant) ? variant + "…" : undefined}
      onClick={() => send(true)}/>
    {sent && <Button variant="text" onClick={() => send(false)}>重置本次演示</Button>}
  </>;
}

function Trend({variant, label, disabled, value}: DemoProps) {
  const hot = variant === "超出上限";
  const sequence = [22,21.8,22.4,21,21.6,22.2,22.9,22.8,23.6,24.2,24.6,25.4,26,25.6,25.4,26,27.1,27,26.4,25.6,24.8,24.5,24.2,24.9,24.6];
  const samples = sequence.map((v, i) => ({
    label:String(i).padStart(2,"0") + ":00",
    description:"今天 " + String(i).padStart(2,"0") + ":00",
    value:variant === "中断" && i >= 9 && i <= 15 ? null : hot && i > 15 ? [26.3,26.4,26.7,27,28.2,28.4,28.6,28.8,29][i-16] : v
  }));
  return <TrendCard icon={<Thermometer/>} label={label || "室内温度"} samples={variant === "暂无记录" ? [] : samples}
    key={value} min={20} max={30} unit="°C" emptyLabel="暂无温度记录" format={v => v.toFixed(1)} disabled={disabled}
    tone={hot ? "error" : variant === "离线" ? "neutral" : "info"}
    description={hot ? "高于 28 °C" : variant === "暂无记录" ? "今天" : variant === "离线" ? "离线 · 昨日 24:00" : variant === "中断" ? "部分时段缺测" : "刚刚更新"}
    defaultValue={variant === "选中时刻" ? 12 : undefined}/>;
}

function Range({variant, label, disabled}: DemoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pending = variant === "等待确认";
  const bad = variant === "校验失败";
  const [initial, setInitial] = useState(true);
  useEffect(() => {
    if (ref.current?.closest(".gallery")) return;
    const index = variant === "调节下限" ? 0 : variant === "调节上限" ? 1 : -1;
    ref.current?.querySelectorAll<HTMLInputElement>("input[type=number]")[index]?.focus({preventScroll:true});
  }, [variant]);
  return <div ref={ref} onBlur={() => setInitial(false)}><RangeSlider label={label || "湿度提醒范围"} description={initial && variant.startsWith("调节") ? variant : "相对湿度"}
    defaultValue={bad ? [80,70] : [35,70]} min={0} max={100} unit="%" readOnly={variant === "只读"}
    status={pending ? "pending" : "idle"} disabled={disabled}/></div>;
}

/** 边界文案跟随用户校正后的温度。 */
function Temperature({variant:v,label,disabled}:DemoProps) {
  const [temperature, change] = useState(v === "最小值" ? 16 : v === "最大值" ? 30 : 26);
  return <Setpoint icon={<Thermometer/>} label={label || "目标温度"} min={16} max={30}
      step={0.5} unit=" °C" format={n => n.toFixed(1)} value={temperature} onChange={change}
      disabled={disabled} readOnly={v === "已锁定"} target={26.5} status={v === "调整中" ? "pending" : v === "离线" ? "offline" : "idle"}
      description={v === "离线" ? "设备离线" : "室温 24.6 °C"}
      hint={v === "已锁定" ? "童锁已开启" : v === "离线" ? "上次同步于 14:30" : temperature === 16 ? "已到最低温度" :
        temperature === 30 ? "已到最高温度" : undefined}/>;
}

function Directions({variant, label, disabled}: DemoProps) {
  const [direction, change] = useState<Direction | null>(variant === "向上" ? "up" : null);
  const boundary = variant === "到达边界";
  const offline = variant === "离线";
  return <DirectionPad label={label || "方向调节"} variant="hold" disabled={disabled} value={direction}
    status={offline ? "offline" : "idle"} description={boundary ? "已到上限" : direction === "up" ? "向上移动" : !direction && !offline ? "已连接" : undefined}
    blocked={boundary ? ["up"] : []} onChange={change}/>;
}

function Cover({variant, label, disabled, value, customized}: DemoProps) {
  const [state, update] = useState<CoverState | null>(variant === "已关闭" ? "closed" : variant === "开启中" ? "opening"
    : variant === "已暂停" ? "paused" : variant === "已打开" ? "open" : null);
  return <CoverControl label={label || "客厅窗帘"} value={state} status={variant === "离线" ? "offline" : "idle"}
    disabled={disabled} position={state && !["open","closed"].includes(state) ? customized ? value : 46 : null}
    onChange={action => update(action === "open" ? "opening" : action === "close" ? "closing" : "paused")}/>;
}

const demos: Demo[] = [
  {name:"SegmentedControl", category:choice, title:"分段选择", description:"options 传入互斥选项。value 代表已确认项，target 与 status 表示正在切换的目标。",
    example:'<SegmentedControl label="灵敏度" value={level} options={levels} onChange={setLevel} />',
    render: ({variant, label, disabled}) => <SegmentedControl key={variant} label={label || variant}
      options={choices(variant === "录像模式" ? ["事件录像","全时录像"] : ["低","中","高"])}
      defaultValue={variant === "未同步" ? null : variant === "录像模式" ? 0 : 1} target={2}
      disabled={disabled} status={variant === "调整中" ? "pending" : undefined} readOnly={variant === "只读"}/>},
  {name:"Tabs", category:choice, title:"标签页", description:"方向键、Home、End 在可用标签间移动。panel 可返回当前项关联的内容。",
    example:'<Tabs label="分类" options={tabs} defaultValue="all" panel={showTab} />',
    render: ({variant, label, disabled}) => <Tabs key={variant} label={label || variant} disabled={disabled}
      options={choices(variant === "商店" ? ["鱼苗","鱼食","摆件","造景"] : variant === "仓库" ? ["成鱼","鱼苗","道具"] : ["全部","已解锁"])}
      defaultValue={variant === "仓库" ? 0 : 1}/>},
  {name:"CheckboxRow", category:choice, title:"复选行", description:"部分选择传入 indeterminate，点击后通过 onChange(true) 请求全选。",
    example:'<CheckboxRow label="全选" value={all} indeterminate={partial} onChange={toggleAll} />',
    render:p => <Batch key={p.variant} {...p}/>},
  {name:"FilterChip", category:choice, title:"筛选项", description:"二态筛选。受控使用 value，非受控使用 defaultValue。",
    example:'<FilterChip label="人形" defaultValue={false} onChange={togglePerson} />', render:p => <Chip key={p.variant} {...p}/>},
  {name:"FilterSheet", category:choice, title:"筛选面板", description:"groups 描述单选和多选组。onConfirm 返回新筛选条件，关闭后丢弃未应用的草稿。",
    example:'<FilterSheet title="筛选" groups={groups} value={filters} open={open} onOpenChange={setOpen} onConfirm={apply} />',
    render:p => <Filters key={p.variant} {...p}/>},
  {name:"SelectionBar", category:choice, title:"批量操作", description:"count 和 total 表示当前范围数量。loading 锁定核实中的操作，actions 决定可见入口。",
    example:'<SelectionBar label={summary} count={count} total={total} actions={actions} onChange={selectAll} />',
    render:p => <Batch key={p.variant} bar {...p}/>},
  {name:"Stepper", category:choice, title:"步进器", description:"min、max 和 step 决定下一档。上下界相等时保留值并禁用双键。",
    example:'<Stepper label="数量" min={1} max={8} defaultValue={3} />',
    render:({variant,label,disabled}) => <Stepper style={{width:202, maxWidth:"100%"}} key={variant} label={label || "数量"} min={1} max={variant === "单一可选值" ? 1 : 8}
      disabled={disabled || variant === "禁用"} defaultValue={variant === "最大值" ? 8 : ["增减","禁用"].includes(variant) ? 3 : 1}/>},
  {name:"ModeTile", category:mode, title:"模式项", description:"value 标记当前模式，status 为 pending 时展示待确认提示。",
    example:'<ModeTile label="天气" icon={<Sun/>} value={isWeather} onClick={chooseWeather} />',
    render:p => <Tile key={p.variant} {...p}/>},
  {name:"ModeGrid", category:mode, title:"模式选择", description:"点击后可模拟确认或拒绝。勾选保留在已上报的模式，目标值不覆盖当前值。",
    example:'<ModeGrid label="模式" options={modes} value={actual} target={target} status={status} onChange={requestMode} />',
    render:p => <Modes key={p.variant} {...p}/>},
  {name:"ActionToolbar", category:mode, title:"快捷操作", description:"actions 中每个操作有独立 active、loading、disabled 与 onClick。",
    example:'<ActionToolbar label="播放控制" actions={controls} />', render:p => <Toolbar key={p.variant} {...p}/>},
  {name:"SelectMenu", category:mode, title:"展开选择", description:"可传 description 说明选项，方向键移动，Enter 选择，Esc 返回。compact 省略触发器标签。",
    example:'<SelectMenu label="画质" options={qualities} value={quality} onChange={requestQuality} />',
    render:({variant,label,disabled}) => <SelectMenu style={{width:248, maxWidth:"100%"}} key={variant} label={label || "画质"} defaultOpen={variant !== "折叠"} disabled={disabled}
      defaultValue={2} options={choices(["省流","标准","高清","超高清"]).map(o => ({...o, description:["360p","720p","1080p","1440p"][o.value]}))}
      status={variant === "等待切换" ? "pending" : "idle"} target={3}/>},
  {name:"CommandButton", category:mode, title:"命令按钮", description:"onClick 只发起操作。提交、等待、同步期间禁用，超时后应先由外层校准状态。",
    example:'<CommandButton label="入房" status={status} onClick={join} />', render:p => <Command key={p.variant} {...p}/>},
  {name:"TrendCard", category:data, title:"读数趋势", description:"按等距 samples 绘图，null 断开曲线。拖动或用方向键查看对应采样，value 为采样索引。",
    example:'<TrendCard label="温度" samples={samples} unit="℃" onChange={setSampleIndex} />', render:p => <Trend key={p.variant} {...p}/>},
  {name:"LevelGauge", category:data, title:"量程读数", description:"已知量程用 min 和 max，状态由 tone 和 description 给出。未知值不显示填充。",
    example:'<LevelGauge label="水位" min={0} max={100} value={reading} unit="%" />',
    render:({variant:v, label, value, customized}) => <LevelGauge label={label || (v === "滤芯余量" ? v : "水位")} min={0} max={100} unit="%"
      value={v === "未知" ? null : v === "空" ? 0 : v === "偏低" ? 12 : v === "偏高" ? 95 : customized ? value : v === "滤芯余量" ? 37 : 68}
      icon={v === "滤芯余量" ? <Wind/> : <Droplet/>} tone={v === "空" ? "error" : v.startsWith("偏") ? "warning" : "info"}
      description={v === "滤芯余量" ? "预计可用 18 天" : v === "未知" ? null : v === "水位" ? "正常" : v === "空" ? "水箱已空" : "水位" + v}/>},
  {name:"RangeSlider", category:data, title:"阈值区间", description:"两端可输入、拖动或按键修改。超出范围或次序错误不提交。onChange 只在有效手势结束或输入框失焦时触发。",
    example:'<RangeSlider label="湿度提醒" min={0} max={100} defaultValue={[35,70]} unit="%" onChange={setRange} />',
    render:p => <Range key={p.variant} {...p}/>},
  {name:"BatteryStatus", category:data, title:"电池与供电", description:"百分比和供电状态独立。低电、已充满等状态由业务传入。",
    example:'<BatteryStatus status="charging" value={charge} />',
    render:({variant:v,label,value,customized}) => <BatteryStatus style={{width:172, maxWidth:"100%"}} label={label || "电池状态"} value={v === "未上报" ? null : v === "电量低" ? 12 : v === "已充满" ? 100 : customized ? value : v === "充电中" ? 45 : 62}
      status={v === "未上报" ? "unknown" : v === "外接电源" ? "external" : v === "已充满" ? "full" : v === "电量低" ? "low" : v === "充电中" ? "charging" : "battery"}/>},
  {name:"ColorControl", category:device, title:"色温与色相", description:"variant 决定光谱，范围、步长、单位由设备提供。一次滑动结束时才触发 onChange。",
    example:'<ColorControl variant="hue" label="色相" min={0} max={360} value={hue} onChange={requestHue} unit="°" />',
    render:({variant:v,label,disabled}) => v === "色相" ? <ColorControl key={v} variant="hue" label={label || "色相"} unit="°" min={0} max={360} defaultValue={180} disabled={disabled}/>
      : <ColorControl key={v} variant="temperature" label={label || "色温"} unit=" K" min={2700} max={6500} minLabel="2700 K · 暖" maxLabel="冷 · 6500 K"
        defaultValue={v === "未同步" ? null : v === "冷光" ? 5500 : v === "只读" || v === "待确认" ? 4000 : 3000} disabled={disabled} step={100}
        readOnly={v === "只读"} status={v === "待确认" ? "pending" : undefined}/>},
  {name:"Setpoint", category:device, title:"目标设定", description:"description 展示实测值，value 是已确认的设定值，target 仅表示待确认的目标。",
    example:'<Setpoint label="目标温度" min={16} max={30} step={0.5} value={reported} onChange={adjust} unit="℃" />',
    render:p => <Temperature key={p.variant} {...p}/>},
  {name:"LevelSelector", category:device, title:"档位选择", description:"选项顺序由 options 决定。自动档是单独的值。限制项传入 disabled。",
    example:'<LevelSelector label="风速" options={levels} value={level} onChange={adjust} />',
    render:({variant:v,label,disabled}) => <LevelSelector key={v} label={label || "风速"} icon={<Fan/>}
      options={choices(["自动","1","2","3","4","5"]).map(o => ({...o, description:o.value ? o.label + " 档" : o.label, disabled:v === "受限" && o.value > 2}))}
      disabled={disabled || v === "未知"} readOnly={v === "只读"} defaultValue={v === "未知" ? null : v === "自动" ? 0 : v === "受限" ? 2 : 3}
      target={4} status={v === "待确认" ? "pending" : "idle"} description={v === "受限" ? "睡眠模式 · 最高 2 档" :
        v === "待确认" ? "正在切换到 4 档" : v === "只读" ? "只读 · 3 档" : undefined}/>},
  {name:"DirectionPad", category:device, title:"方向调节", description:"默认点击一步。hold 仅用于支持长按的设备，释放、失焦或撤权会发出停止意图。blocked 标明已到达的边界。",
    example:'<DirectionPad label="方向" variant="hold" blocked={limits} onChange={move} />',
    render:p => <Directions key={p.variant} {...p}/>},
  {name:"CoverControl", category:device, title:"开合控制", description:"动作由 actions 决定。value 指示运动状态，已上报位置才传入 position。运动中突出停止。",
    example:'<CoverControl label="窗帘" value={state} position={percent} onChange={request} />',
    render:p => <Cover key={p.variant} {...p}/>}
];
export default demos;
