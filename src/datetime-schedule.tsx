import { ChevronRight, CircleCheck, Clock3, LoaderCircle, Pause, Play, Timer, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { Button, SwitchRow } from "./react.js";
import { pad } from "./datetime-shared.js";
import { isLocked, useValue, type Appearance, type ControlStatus, type ValueProps } from "./shared.js";

export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
const days: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];
const names = ["一", "二", "三", "四", "五", "六", "日"];

/** ISO 周一为 1。once 表示单次执行，空数组表示尚未选重复日。 */
export function WeekdayPicker({label = "重复", disabled, readOnly, error, className = "", style, ...props}:
  Appearance & ValueProps<readonly Weekday[] | "once"> & {
    label?: string; disabled?: boolean; readOnly?: boolean; error?: string;
  }) {
  const [value, change] = useValue<readonly Weekday[] | "once">(props, []);
  const selected = value === "once" ? [] : days.filter(day => value.includes(day));
  const key = selected.join("");
  const description = value === "once" ? "仅一次" : !key ? "选择重复日" :
    key === "1234567" ? "每天" : key === "12345" ? "周一至周五" : key === "67" ? "周末" :
      "周" + selected.map(day => names[day - 1]).join("、");
  return <div role="group" aria-label={label} data-once={value === "once" || undefined} className={"cui-weekdays " + className} style={style}>
    <div className="cui-date-line"><span>{label}</span>
      <small data-invalid={!!error}>{description}</small>
    </div>
    <div>
      {days.map(day => <button key={day} type="button" aria-pressed={selected.includes(day)} aria-label={"周" + names[day - 1]}
        disabled={disabled || readOnly} onClick={() => change(days.filter(n => selected.includes(n) !== (n === day)))}>
        <span>{names[day - 1]}</span>
      </button>)}
    </div>
    {error && <small role="alert">{error}</small>}
  </div>;
}

interface ScheduleRowProps extends Appearance {
  label: string;
  icon?: ReactNode;
  start: string;
  end?: string;
  endsNextDay?: boolean;
  description: ReactNode;
  value?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  status?: ControlStatus;
  error?: string;
  onChange: (value: boolean) => unknown;
  onClick?: () => void;
}

/** 开关仅发出启用意图，冲突及跨日由设备规则判定，编辑入口与开关分离。 */
export function ScheduleRow({label, icon = <Clock3/>, start, end, endsNextDay, description, value, disabled,
  readOnly, status, error, onChange, onClick, className = "", style}: ScheduleRowProps) {
  const body = <>
    <span className="cui-date-line">
      <strong>{start || "未上报"}{end && " – " + end}</strong>
      {endsNextDay && <small>次日结束</small>}
      {onClick && !endsNextDay && <ChevronRight aria-hidden="true"/>}
    </span>
    {error ? <small role="alert">{error}</small> : <small>{description}</small>}
  </>;
  return <div className={"cui-schedule " + className} style={style}>
    <SwitchRow label={label} icon={icon} value={value} disabled={disabled} readOnly={readOnly} status={status} onChange={onChange}/>
    {onClick
      ? <button type="button" disabled={disabled || readOnly || isLocked(status)} onClick={onClick}>{body}</button>
      : <div>{body}</div>}
  </div>;
}

const countdownLabels = {
  idle: "待启动", running: "运行中", paused: "已暂停", pending: "等待确认", completed: "已结束", offline: "设备离线"
};

/** 剩余秒数以调用方为准，不启动独立计时器，不把归零推断为设备已完成。 */
export function Countdown({label, value, status, description, disabled, onStart, onPause, onResume, className = "", style}:
  Appearance & {
    label: string; value: number | null; status: keyof typeof countdownLabels; description?: ReactNode;
    disabled?: boolean; onStart?: () => void; onPause?: () => void; onResume?: () => void;
  }) {
  const valid = value !== null && Number.isSafeInteger(value) && value >= 0;
  const time = valid ? [Math.floor(value / 3600), Math.floor(value / 60) % 60, value % 60].map(pad).join(":") : "未上报";
  const action = status === "idle" ? onStart : status === "running" ? onPause : status === "paused" ? onResume : undefined;
  return <div className={"cui-countdown " + className} style={style} data-status={status}>
    <div className="cui-date-line">
      <Timer aria-hidden="true"/><span>{label}</span><small role="status">{countdownLabels[status]}</small>
    </div>
    <div className="cui-date-line">
      <strong role="timer" aria-label={status === "offline" ? "最近上报剩余时长" : "剩余时长"}>{time}</strong>
      {status === "offline" && <WifiOff aria-hidden="true"/>}
      {status === "completed" && <CircleCheck aria-hidden="true"/>}
      {status === "pending" && <LoaderCircle aria-hidden="true"/>}
      {action && <Button variant="secondary" disabled={disabled || !valid} onClick={action}>
        {status === "running" ? <Pause aria-hidden="true"/> : <Play aria-hidden="true"/>}
        {status === "idle" ? "启动" : status === "running" ? "暂停" : "继续"}
      </Button>}
    </div>
    {description && <small>{description}</small>}
  </div>;
}
