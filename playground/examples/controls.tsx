import { useState } from "react";
import { SegmentedControl, Tabs, CheckboxRow, FilterChip, FilterSheet, SelectionBar,
  Stepper, ModeTile, ModeGrid, ActionToolbar, SelectMenu, CommandButton, TrendCard,
  LevelGauge, RangeSlider, BatteryStatus, ColorControl, Setpoint, LevelSelector,
  DirectionPad, CoverControl, Icon, Button, type FilterValues, type ControlStatus,
  type Thresholds, type Direction, type CoverState } from "@cubee-slide/cubee-ui/react";

/** 用数字编码灵敏度。点击“高”后下方显示 3，键盘方向键也能切换，业务逻辑只需保存编码。 */
export function SegmentedControlExample() {
  const [level, setLevel] = useState(1);
  return <>
    <SegmentedControl label="灵敏度" value={level} onChange={setLevel}
      options={[{label:"低", value:1}, {label:"高", value:3}]}/>
    <output>当前编码 {level}</output>
  </>;
}

/** 不需要在外层记录页签时用 defaultValue。切换后 panel 收到当前页签的标识，只渲染对应内容。 */
export function TabsExample() {
  return <Tabs label="消息分类" defaultValue="all"
    options={[{value:"all", label:"全部"}, {value:"alarm", label:"告警"}]}
    panel={key => key === "all" ? "共有 6 条消息" : "有 2 条告警"}/>;
}

/** 初始选中一台，汇总行显示部分选中。第一次点击全选两台，再点一次清空。子项和汇总行使用同一份选中列表。 */
export function CheckboxRowExample() {
  const rooms = ["书房", "卧室"];
  const [checked, setChecked] = useState(["书房"]);
  return <>
    <CheckboxRow label="全选" value={checked.length === rooms.length}
      indeterminate={checked.length > 0 && checked.length < rooms.length}
      onChange={all => setChecked(all ? rooms : [])}/>
    {rooms.map(room => <CheckboxRow key={room} label={room}
      value={checked.includes(room)} onChange={next => setChecked(next
        ? [...checked, room] : checked.filter(r => r !== room))}/>)}
  </>;
}

/** 标签只管理一个条件。选中后仅显示告警，取消后恢复全部事件。多个独立条件可以分别保存布尔值。 */
export function FilterChipExample() {
  const [onlyAlarm, setOnlyAlarm] = useState(false);
  return <>
    <FilterChip label="仅告警" value={onlyAlarm} onChange={setOnlyAlarm}/>
    <p>{onlyAlarm ? "温度过高" : "启动、温度过高、关闭"}</p>
  </>;
}

/** 勾选事件类型后点“查看结果”才更新已应用条件。试试重置后直接关掉面板，摘要仍保留上一次确认的选择。 */
export function FilterSheetExample() {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  return <>
    <Button onClick={() => setOpen(true)}>
      筛选（{filters.kind?.length ?? 0}）
    </Button>
    <FilterSheet title="事件类型" open={open} onOpenChange={setOpen}
      groups={[{id:"kind", label:"类型", multiple:true, options:[
        {label:"移动", value:"motion"}, {label:"声音", value:"sound"}
      ]}]} value={filters}
      onConfirm={next => { setFilters(next); setOpen(false); }}/>
  </>;
}

/** 全选时把所有可选记录的标识存入数组，取消全选时清空。点“标为已读”可看到本次处理数量，未选择时操作禁用。 */
export function SelectionBarExample() {
  const ids = ["a", "b", "c"];
  const [selected, setSelected] = useState(["a"]);
  const [read, setRead] = useState(0);
  return <>
    <SelectionBar label={"已选 " + selected.length + " 条"}
      count={selected.length} total={ids.length}
      onChange={all => setSelected(all ? ids : [])}
      actions={[{label:"标为已读", onClick:() => {
        setRead(selected.length);
        setSelected([]);
      }}]}/>
    <output>本次处理 {read} 条</output>
  </>;
}

/** 用加减按钮调整本地次数。上限为 8，达到边界时对应按钮禁用。回调可直接用于计算总时长。 */
export function StepperExample() {
  const [count, setCount] = useState(3);
  return <>
    <Stepper label="循环次数" min={1} max={8} value={count}
      unit="次" onChange={setCount}/>
    <output>共 {count * 5} 分钟</output>
  </>;
}

/** 单块按钮用布尔值标记是否选中。点击切换本地夜间预览，多种互斥模式可改用 ModeGrid。 */
export function ModeTileExample() {
  const [night, setNight] = useState(false);
  return <ModeTile label="夜间预览" icon={<Icon name="moon"/>}
    value={night} onClick={() => setNight(!night)}/>;
}

/** 模拟异步切换。点另一模式后原选项仍代表已确认值，延迟结束再更新。接设备时以真实回执替换计时器。 */
export function ModeGridExample() {
  const [mode, setMode] = useState("day");
  const [target, setTarget] = useState<string>();
  return <ModeGrid label="灯光模式" value={mode} target={target}
    status={target ? "pending" : "idle"} options={[
      {label:"日间", value:"day", icon:<Icon name="sun"/>},
      {label:"夜间", value:"night", icon:<Icon name="moon"/>}
    ]} onChange={next => {
      setTarget(next);
      setTimeout(() => { setMode(next); setTarget(undefined); }, 800);
    }}/>;
}

/** 用每个操作自己的 onClick 更新选中状态。本例把两个模式设为互斥，工具栏不会替业务决定哪些动作能同时开启。 */
export function ActionToolbarExample() {
  const [night, setNight] = useState(false);
  return <ActionToolbar label="预览模式" actions={[
    {label:"日间", icon:<Icon name="sun"/>, active:!night, onClick:() => setNight(false)},
    {label:"夜间", icon:<Icon name="moon"/>, active:night, onClick:() => setNight(true)}
  ]}/>;
}

/** 展开菜单后选画质，onChange 只处理画质标识。按 Escape 可收起菜单而不改变画质，显隐状态由 onOpenChange 单独管理。 */
export function SelectMenuExample() {
  const [open, setOpen] = useState(false);
  const [quality, setQuality] = useState("hd");
  return <SelectMenu label="画质" open={open} onOpenChange={setOpen}
    options={[{label:"高清", value:"hd"}, {label:"流畅", value:"sd"}]}
    value={quality} onChange={setQuality}/>;
}

/** 点击后先进入等待状态，期间阻止重复点击。示例延迟模拟确认，真实调用应按设备结果切换到 confirmed、error 或 timeout。 */
export function CommandButtonExample() {
  const [status, setStatus] = useState<ControlStatus>("idle");
  return <CommandButton label="播放提示音" loadingLabel="等待设备响应"
    status={status} onClick={() => {
      setStatus("pending");
      setTimeout(() => setStatus("confirmed"), 800);
    }}/>;
}

/** 拖到中间的采样点可看到缺测。通过回传的下标从原数组取时间，别把下标当温度，也不要用零填补断点。 */
export function TrendCardExample() {
  const samples = [
    {label:"08:00", value:20}, {label:"09:00", value:21},
    {label:"10:00", value:null}, {label:"11:00", value:23},
    {label:"12:00", value:24}
  ];
  const [index, setIndex] = useState(samples.length - 1);
  return <>
    <TrendCard label="温度" unit="℃" samples={samples}
      value={index} onChange={setIndex}/>
    <output>已选 {samples[index].label}</output>
  </>;
}

/** 把水位读数映射到 0 至 100 的表盘。低于 20 时由业务指定警告色，传 null 可检查缺测展示。 */
export function LevelGaugeExample() {
  const level = 16.5;
  return <LevelGauge label="水位" value={level} min={0} max={100}
    unit="%" format={n => n.toFixed(1)} tone={level < 20 ? "warning" : "info"}/>;
}

/** 拖动两端或直接输入阈值。将下限调高至超过上限时会提示错误，下方摘要只显示最近一次合法区间。 */
export function RangeSliderExample() {
  const [range, setRange] = useState<Thresholds>([35, 70]);
  return <>
    <RangeSlider label="湿度提醒" min={0} max={100} step={5}
      unit="%" value={range} onChange={setRange}/>
    <output>已保存 {range[0]}% 至 {range[1]}%</output>
  </>;
}

/** 电量和供电方式分别传入。第一台上报 42% 并正在充电，第二台只有外接电源信息，无需虚构百分比。 */
export function BatteryStatusExample() {
  return <>
    <BatteryStatus status="charging" value={42}/>
    <BatteryStatus status="external" value={null}/>
  </>;
}

/** 用设备支持的开尔文范围调色温。拖动中预览读数，松手更新本地值。若设备使用其他协议单位，应在调用侧换算。 */
export function ColorControlExample() {
  const [kelvin, setKelvin] = useState(4000);
  return <ColorControl variant="temperature" label="色温"
    min={2700} max={6500} step={100} unit=" K"
    minLabel="暖光" maxLabel="冷光" value={kelvin} onChange={setKelvin}/>;
}

/** 设定温度和实测室温分开显示。点击加减每次调整 0.5 ℃，室温摘要保持不变。 */
export function SetpointExample() {
  const [temperature, setTemperature] = useState(24);
  return <Setpoint label="设定温度" description="室温 26 ℃"
    min={16} max={30} step={0.5} unit="℃" value={temperature}
    format={n => n.toFixed(1)} onChange={setTemperature}/>;
}

/** 档位按数组顺序排列。点击“自动”得到 auto，点击“强风”得到 high，保存设备识别的值即可。 */
export function LevelSelectorExample() {
  const [level, setLevel] = useState("auto");
  return <LevelSelector label="风速" value={level} onChange={setLevel}
    options={[{label:"自动", value:"auto"}, {label:"微风", value:"low"},
      {label:"强风", value:"high"}]}/>;
}

/** 仅在支持连续运动和停止指令时使用 hold。长按一个可用方向，松手观察收到 stop。示例只显示意图，未连接电机。 */
export function DirectionPadExample() {
  const [direction, setDirection] = useState<Direction>("stop");
  return <>
    <DirectionPad label="云台" variant="hold" blocked={["up"]}
      value={direction} onChange={setDirection}/>
    <output>最近指令 {direction}</output>
  </>;
}

/** 点开或关后模拟运动状态，此时可以停止。接入窗帘时从上报更新状态和开合度，发送动作本身不能证明已到达终点。 */
export function CoverControlExample() {
  const [state, setState] = useState<CoverState>("paused");
  return <CoverControl label="窗帘" value={state} position={null}
    onChange={action => setState(action === "open" ? "opening"
      : action === "close" ? "closing" : "paused")}/>;
}
