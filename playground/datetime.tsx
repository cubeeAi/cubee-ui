import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Sun } from "lucide-react";
import { Calendar, CalendarDay, Countdown, DateField, DateNavigator, DatePicker, DateRangeField, DateWheelPicker,
  DurationPicker, ScheduleRow, TimePicker, WeekdayPicker, WheelColumn, type Weekday } from "../src/react";
import type {Demo, DemoProps} from "./catalog";

const today = "2026-12-22";
const selected = "2026-12-18";
const records = ["01","03","04","06","07","12","14","18","20","21"].map(n => "2026-12-" + n);
const history = {today, max: today, records, recordLabel: "有录像或事件"};

/** 并排展示多个焦点样本时复用键盘态样式，避免抢走读者正在操作的焦点。 */
function Focus({children, variant}: {children: ReactNode; variant: string}) {
  return <div data-cui-focus={variant.includes("焦点") || undefined}>{children}</div>;
}

function DayExample({variant, disabled}: DemoProps) {
  const [active, setActive] = useState(variant.startsWith("选中"));
  const range = variant === "起点" ? "start" : variant === "终点" ? "end" : variant === "区间内" ? "middle" : undefined;
  return <Focus variant={variant}><CalendarDay value={selected} selected={active} range={range} today={variant === "今天"}
    hasRecord={variant.includes("有记录")} adjacent={variant === "相邻月"} disabled={disabled || variant === "未来"}
    onClick={() => setActive(!active)}/></Focus>;
}

/** 面板直接使用正式控件，确认时记录值，取消时保留前一次选择。 */
function PickerExample({name, variant, label, disabled}: DemoProps & {name: string}) {
  const [saved, setSaved] = useState("");
  const [day, setDay] = useState(variant === "选择中" ? "2026-12-20" : selected);
  const [range, setRange] = useState<readonly [string, string]>(["2026-12-10","2026-12-16"]);
  const [time, setTime] = useState(variant === "时分" ? "14:36" : variant === "不可用时刻" ? "02:30:00" : "14:36:08");
  const [duration, setDuration] = useState(variant === "零时长" ? 0 : variant === "超出范围" ? 32400 : 5400);
  const common = {label: label || undefined, disabled, onCancel: () => setSaved("已取消，保留原值")};
  const saveDay = (date: string) => {setDay(date); setSaved(date === "all" ? "全部日期" : date);};
  let panel: ReactNode;
  if (name === "TimePicker") {
    const gap = variant === "不可用时刻";
    panel = <TimePicker {...common} label={label || "定位时间"} date={gap ? "2026-03-08" : selected}
      timeZoneLabel={gap ? "纽约时间" : "北京时间"} value={time} confirmLabel="定位"
      validate={t => gap && t.startsWith("02:") ? "该时刻不存在，请选择其他时间" : undefined}
      onConfirm={value => {setTime(value); setSaved(value);}}/>;
  } else if (name === "DateWheelPicker") {
    panel = <DateWheelPicker {...common} min="2020-01-01" max="2030-12-31"
      style={{width:"min(100%, 288px)"}} value={day} onConfirm={saveDay}/>;
  } else if (name === "DurationPicker") {
    panel = <DurationPicker {...common} value={duration} max={28800}
      onConfirm={value => {setDuration(value); setSaved(value + " 秒");}}/>;
  } else if (variant === "选择区间") {
    panel = <DatePicker today={today} max={today} {...common} mode="range" value={range}
      onConfirm={value => {setRange(value); setSaved(value.join(" 至 "));}}/>;
  } else {
    panel = <DatePicker {...history} {...common} allowAll={variant === "录像管理"} value={day} onConfirm={saveDay}/>;
  }
  return <>{panel}{saved && <p role="status">{saved}</p>}</>;
}

const weeks: Record<string, Weekday[] | "once"> = {
  "每天": [1,2,3,4,5,6,7], "周一至周五": [1,2,3,4,5], "周末": [6,7], "自选": [1,3,5], "仅一次": "once", "未选": []
};

function WeekExample({variant, disabled, label}: DemoProps) {
  const [days, setDays] = useState<readonly Weekday[] | "once">(weeks[variant] ?? []);
  return <WeekdayPicker label={label || "重复"} value={days} disabled={disabled} onChange={setDays}
    error={!days.length ? "请选择至少一天，或切换为仅一次。" : undefined}/>;
}

function ScheduleExample({variant, label, disabled}: DemoProps) {
  const off = variant === "停用";
  const [active, setActive] = useState(!off && variant !== "冲突");
  const [editing, setEditing] = useState(false);
  const once = variant === "仅一次", overnight = variant === "跨日", busy = variant === "同步中", conflict = variant === "冲突";
  const [time, setTime] = useState(once ? "19:20" : overnight || off ? "22:30" : busy ? "07:30" : conflict ? "20:00" : "18:30");
  return <>
    <ScheduleRow label={label || (off ? "睡前关灯" : once ? "关闭风扇" : overnight ? "夜间模式" : busy ? "晨间唤醒" : "定时照明")}
      icon={<Sun/>} value={active} disabled={disabled}
      start={time} end={off || once || busy ? undefined : overnight ? "06:30" : conflict ? "23:30" : "22:30"}
      endsNextDay={overnight} description={once ? "12 月 23 日 · 仅一次" : overnight || off ? "每天" : "周一至周五"}
      status={busy ? "pending" : "idle"} error={conflict ? "与 18:30 – 22:30 的计划重叠" : undefined}
      onChange={setActive} onClick={() => setEditing(true)}/>
    <TimePicker label="开始时间" value={time} open={editing} onOpenChange={setEditing} onConfirm={setTime}/>
  </>;
}

type Phase = ComponentProps<typeof Countdown>["status"];
const phases: Record<string, Phase> = {
  未开始: "idle", 运行中: "running", 暂停: "paused", 待确认: "pending", 已结束: "completed", 离线: "offline"
};

/** 示例在外部模拟上报；时间归零只进入待确认，实际业务由设备回报驱动。 */
function CountdownExample({variant, label, disabled, value, customized}: DemoProps) {
  const [phase, setPhase] = useState<Phase>(phases[variant] ?? "idle");
  const [started, setStarted] = useState(false);
  const start = () => {setStarted(true); setPhase("running");};
  const [seconds, setSeconds] = useState(phase === "pending" || phase === "completed" ? 0 :
    customized ? Math.round(Math.max(0, value)) * 60 : phase === "idle" ? 5400 : 2916);
  useEffect(() => {
    if (!started || phase !== "running") return;
    if (!seconds) {setPhase("pending"); return;}
    const timer = setTimeout(() => setSeconds(n => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, seconds, started]);
  const notes: Record<Phase, string> = {
    idle: customized ? "持续 " + value + " 分钟后关闭" : "持续 1 小时 30 分钟后关闭",
    running: started || customized ? "正在倒计时" : "预计 22:30 关闭", paused: "暂停期间保留剩余时长",
    pending: "倒计时已结束，等待设备上报", completed: "设备已关闭", offline: "上次同步于 21:41，当前剩余时间未知"
  };
  return <Countdown label={label || "定时关闭"} value={seconds} status={phase} description={notes[phase]}
    disabled={disabled} onPause={() => setPhase("paused")} onStart={start} onResume={start}/>;
}

const dateCategory = "日期与时刻";
const scheduleCategory = "周期与定时";
const demos: Demo[] = [
  {name:"CalendarDay", category:dateCategory, title:"日期单元", description:"value 使用 ISO 自然日。今天、记录标记、区间和禁用相互独立。",
    example:'<CalendarDay value="2026-12-18" hasRecord onClick={() => selectDay("2026-12-18")} />',
    render: p => <DayExample key={p.variant} {...p}/>},
  {name:"Calendar", category:dateCategory, title:"月历", description:"传入设备时区的 today 和 max。月历支持方向键、Home / End 和 PageUp / PageDown。范围模式第一击选起点。",
    example:'<Calendar mode="range" defaultValue={["2026-12-10", "2026-12-16"]} onChange={setDraft} />',
    render: ({variant, disabled, label}) => variant === "范围"
      ? <Calendar today={today} max={today} mode="range" defaultValue={["2026-12-10","2026-12-16"]} disabled={disabled}/>
      : <Calendar {...history} defaultValue={selected} loading={variant === "同步中"} loadingLabel="正在读取录像日期…" disabled={disabled} recordLabel={label || "有录像或事件"}/>},
  {name:"DateField", category:dateCategory, title:"日期字段", description:"null 表示空白。允许全部日期时传 allowAll，值为 all。只读和禁用时不打开月历。",
    example:'<DateField label="录像日期" value={day} onChange={setDay} allowAll />',
    render: ({variant, disabled, label}) => <Focus variant={variant}><DateField {...history} key={variant} label={label || "录像日期"}
      disabled={disabled} defaultValue={variant === "空白" ? null : variant === "错误" ? "2026-12-25" : variant === "全部日期" ? "all" : selected}
      allowAll={variant === "全部日期"} readOnly={variant === "只读"}/></Focus>},
  {name:"DateRangeField", category:dateCategory, title:"起止日期", description:"起点和终点分别编辑，保留不完整草稿并提示逆序。",
    example:'<DateRangeField value={range} onChange={setRange} />',
    render: ({variant, disabled, label}) => <DateRangeField {...history} key={variant} startLabel={label || "开始日期"} disabled={disabled}
      defaultValue={["2026-12-10",variant === "待选结束日" ? "" : variant === "顺序错误" ? "2026-12-09" : "2026-12-16"]}/>},
  {name:"DateNavigator", category:dateCategory, title:"逐日导航", description:"点击中间日期进入月历，max 默认取 today，加载时禁止重复操作。",
    example:'<DateNavigator today={deviceToday} value={day} onChange={setDay} />',
    render: ({variant, disabled}) => <DateNavigator {...history} key={variant} defaultValue={variant === "今天" ? today : selected}
      disabled={disabled} loading={variant === "读取中"}/>},
  {name:"DatePicker", category:dateCategory, title:"日期选择器", description:"单日直接应用，区间确认后才回调。传入 open 和 onOpenChange 使用底部弹层，省略则嵌入表单。",
    example:'<DatePicker mode="range" value={range} onConfirm={setRange} open={open} onOpenChange={setOpen} />',
    render: p => <PickerExample name="DatePicker" key={p.variant} {...p}/>},
  {name:"WheelColumn", category:dateCategory, title:"数字列", description:"列复用 NumberWheel 的滚动、点击和键盘交互，format 默认补两位数字。",
    example:'<WheelColumn label="时" values={hours} value={hour} onChange={setHour} />',
    render: ({variant, disabled, label}) => <Focus variant={variant}><WheelColumn label={label || "时"} hideLabel style={{width:"min(100%, 98px)"}}
      values={Array.from({length:24}, (_, i) => i)} defaultValue={14} disabled={disabled || variant === "禁用"}/></Focus>},
  {name:"TimePicker", category:dateCategory, title:"时刻选择器", description:"值使用 HH:mm 或 HH:mm:ss。日期和时区由业务提供，validate 用于检查设备当地不可用时刻。",
    example:'<TimePicker value="14:36:08" timeZoneLabel="北京时间" validate={validateTime} onConfirm={seek} />',
    render: p => <PickerExample name="TimePicker" key={p.variant} {...p}/>},
  {name:"DateWheelPicker", category:dateCategory, title:"日期滚轮", description:"年月日联动，按闰年和 min、max 裁剪可选日。确认前保留草稿。",
    example:'<DateWheelPicker min="2020-01-01" max="2030-12-31" value={day} onConfirm={setDay} />',
    render: p => <PickerExample name="DateWheelPicker" key={p.variant} {...p}/>},
  {name:"WeekdayPicker", category:scheduleCategory, title:"重复周期", description:"ISO 周一为 1，周日为 7。once 表示仅一次，空数组表示尚未选重复日。",
    example:'<WeekdayPicker defaultValue={[1, 3, 5]} onChange={setRepeat} />',
    render: p => <WeekExample key={p.variant} {...p}/>},
  {name:"ScheduleRow", category:scheduleCategory, title:"计划行", description:"开关和编辑相互独立。跨日标记、冲突检测和设备确认状态由业务传入。",
    example:'<ScheduleRow label="夜间模式" start="22:30" end="06:30" endsNextDay description="每天" value={enabled} onChange={requestChange} />',
    render: p => <ScheduleExample key={p.variant} {...p}/>},
  {name:"DurationPicker", category:scheduleCategory, title:"运行时长", description:"时长与时区无关。value、min、max 和 step 均为秒，步长按零点计算，precision 用 hms、hm 或 ms。",
    example:'<DurationPicker value={5400} max={28800} step={60} precision="hm" onConfirm={setSeconds} />',
    render: p => <PickerExample name="DurationPicker" key={p.variant} {...p}/>},
  {name:"Countdown", category:scheduleCategory, title:"设备倒计时", description:"展示传入的剩余秒数，null 保留未上报。只暴露可用操作。设备执行结果由外部传入，预览参数设置起始分钟数。",
    example:'<Countdown label="定时关闭" status={status} value={remainingSeconds} onPause={pause} onResume={resume} />',
    render: p => <CountdownExample key={p.variant + p.value} {...p}/>}
];
export default demos;
