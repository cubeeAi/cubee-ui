import { useEffect, useState } from "react";
import { CalendarDay, Calendar, DatePicker, DateField, DateRangeField, DateNavigator,
  DateWheelPicker, DurationPicker, TimePicker, WheelColumn, Countdown, ScheduleRow,
  WeekdayPicker, Button, type Weekday } from "@cubee-slide/cubee-ui/react";

/** 日期单元只负责展示和响应点击。下方用闭包记录点中的日期，有记录的标记与选中状态可以同时存在。 */
export function CalendarDayExample() {
  const day = "2026-12-18";
  const [selected, setSelected] = useState("");
  return <CalendarDay value={day} hasRecord selected={selected === day}
    onClick={() => setSelected(day)}/>;
}

/** 选一次得到起点和空终点，再选不早于起点的一天补齐范围。试着选择更早的日期，观察下方起点重置。 */
export function CalendarExample() {
  const [range, setRange] = useState<readonly [string, string]>(["", ""]);
  return <>
    <Calendar mode="range" today="2026-12-18" max="2026-12-18"
      value={range} onChange={setRange} records={["2026-12-12"]}/>
    <output>{range[0] || "请选择起点"} 至 {range[1] || "待选"}</output>
  </>;
}

/** 以弹层方式编辑查询范围，日期先存在面板内。只有点确认才更新按钮上的日期，直接关闭会放弃本次修改。 */
export function DatePickerExample() {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<readonly [string, string]>(
    ["2026-12-10", "2026-12-16"]
  );
  return <>
    <Button onClick={() => setOpen(true)}>{range.join(" 至 ")}</Button>
    <DatePicker mode="range" open={open} onOpenChange={setOpen}
      value={range} onConfirm={setRange} confirmLabel="应用范围"/>
  </>;
}

/** 从空字段打开月历，可选一天或“全部日期”。查询前区分 null、all 和具体日期，避免把 all 传给日期解析函数。 */
export function DateFieldExample() {
  const [day, setDay] = useState<string | null>(null);
  return <>
    <DateField label="录像日期" value={day} allowAll onChange={setDay}/>
    <output>{day === "all" ? "不限日期" : day ?? "未选择"}</output>
  </>;
}

/** 单独修改起点或终点就会得到一对日期。在表单底部检查两端是否填写且顺序正确，再允许确认。 */
export function DateRangeFieldExample() {
  const [range, setRange] = useState<readonly [string, string]>(["", ""]);
  const [start, end] = range;
  return <>
    <DateRangeField value={range} onChange={setRange}/>
    <output>{start && end && start <= end ? "可查询" : "请检查起止日期"}</output>
  </>;
}

/** 假设设备当地是 12 月 18 日。可以前往前一天或点中间打开月历，默认不能翻到明天。 */
export function DateNavigatorExample() {
  const [day, setDay] = useState("2026-12-18");
  return <>
    <DateNavigator today="2026-12-18" min="2026-12-01"
      records={["2026-12-17"]} value={day} onChange={setDay}/>
    <output>查询日期 {day}</output>
  </>;
}

/** 从闰年二月末开始，改到 2025 年后有效日期会调整。点确定后下方才显示新日期。 */
export function DateWheelPickerExample() {
  const [day, setDay] = useState("2024-02-29");
  return <>
    <DateWheelPicker value={day} min="2024-01-01" max="2028-12-31"
      onConfirm={setDay}/>
    <output>已保存 {day}</output>
  </>;
}

/** 5400 秒显示为 1 小时 30 分。这里使用时分两列，最多 8 小时，只允许按 5 分钟的整数倍确认。 */
export function DurationPickerExample() {
  const [seconds, setSeconds] = useState(5400);
  return <>
    <DurationPicker value={seconds} min={300} max={28800}
      step={300} precision="hm" onConfirm={setSeconds}/>
    <output>已保存 {seconds} 秒</output>
  </>;
}

/** 输入精度到秒就会出现秒列。示例限制从 08:00:00 起可选，早于此时返回校验提示，确认按钮随之禁用。 */
export function TimePickerExample() {
  const [time, setTime] = useState("09:30:00");
  return <>
    <TimePicker date="2026-12-18" timeZoneLabel="北京时间"
      value={time} onConfirm={setTime} validate={next =>
        next < "08:00:00" ? "请从早上八点开始选择" : undefined}/>
    <output>预约时刻 {time}</output>
  </>;
}

/** 只显示每隔 15 分钟的四个刻度。选中 00 后回传数字 0，展示补零不会改变数据类型。 */
export function WheelColumnExample() {
  const [minute, setMinute] = useState(15);
  return <>
    <WheelColumn label="分" values={[0, 15, 30, 45]}
      value={minute} onChange={setMinute}/>
    <output>第 {minute} 分钟</output>
  </>;
}

/** 本地示例每秒更新一次，暂停后停止计时。接入设备时直接传入上报的剩余秒数和运行状态，避免两个时钟互相覆盖。 */
export function CountdownExample() {
  const [left, setLeft] = useState(60);
  const [phase, setPhase] = useState<"idle" | "running" | "paused">("idle");
  useEffect(() => {
    if (phase !== "running" || left === 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, phase]);
  return <Countdown label="定时关闭" value={left}
    status={left === 0 ? "completed" : phase}
    onStart={() => setPhase("running")} onPause={() => setPhase("paused")}
    onResume={() => setPhase("running")}/>;
}

/** 开关改变计划是否启用，点击时间摘要单独进入编辑。跨夜由业务显式标记，组件不会自行比较两个时刻。 */
export function ScheduleRowExample() {
  const [enabled, setEnabled] = useState(true);
  const [edit, setEdit] = useState(false);
  const [start, setStart] = useState("22:30");
  return <>
    <ScheduleRow label="夜间模式" start={start} end="06:30"
      endsNextDay={start > "06:30"} description="每天" value={enabled}
      onChange={setEnabled} onClick={() => setEdit(true)}/>
    <TimePicker label="开始时刻" value={start} open={edit}
      onOpenChange={setEdit} onConfirm={setStart}/>
  </>;
}

/** 初始选择周一、三、五。用独立按钮切到 once，重新点星期即可恢复重复计划。取消所有星期得到空数组。 */
export function WeekdayPickerExample() {
  const [days, setDays] = useState<readonly Weekday[] | "once">([1, 3, 5]);
  return <>
    <WeekdayPicker value={days} onChange={setDays}/>
    <Button onClick={() => setDays("once")}>仅一次</Button>
    <output>{days === "once" ? "单次计划" : days.length
      ? "每周执行 " + days.length + " 天" : "请选择重复日"}</output>
  </>;
}
