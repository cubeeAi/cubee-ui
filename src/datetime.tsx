import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, CalendarRange, ChevronDown, ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { PickerPanel, date, iso, validDate, localToday, dateLabel, type PickerProps } from "./datetime-shared.js";
import { Button } from "./react.js";
import { useValue, type Appearance, type ValueProps } from "./shared.js";

export { DateWheelPicker, DurationPicker, TimePicker, WheelColumn } from "./datetime-wheels.js";
export { Countdown, ScheduleRow, WeekdayPicker, type Weekday } from "./datetime-schedule.js";

const weekdays = ["一", "二", "三", "四", "五", "六", "日"];

function addDays(day: string, delta: number) {
  const next = date(day);
  next.setUTCDate(next.getUTCDate() + delta);
  return iso(next);
}

function addMonths(day: string, delta: number) {
  const next = date(day);
  const original = next.getUTCDate();
  next.setUTCMonth(next.getUTCMonth() + delta + 1, 0);
  next.setUTCDate(Math.min(original, next.getUTCDate()));
  return iso(next);
}

const weekday = (day: string) => (date(day).getUTCDay() + 6) % 7;

interface DateOptions {
  today?: string;
  min?: string;
  max?: string;
  records?: readonly string[];
  recordLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
}

function available(day: string, {min, max}: DateOptions) {
  return validDate(day) && (min === undefined || (validDate(min) && day >= min))
    && (max === undefined || (validDate(max) && day <= max));
}

interface CalendarDayProps extends Appearance {
  value: string;
  selected?: boolean;
  today?: boolean;
  hasRecord?: boolean;
  adjacent?: boolean;
  disabled?: boolean;
  range?: "start" | "middle" | "end";
  onClick?: () => void;
  tabIndex?: number;
}

/** 月历标记独立于可选性，无记录的历史日期仍可选择。 */
export function CalendarDay({value, selected, today, hasRecord, adjacent, disabled, range,
  onClick, tabIndex, className = "", style}: CalendarDayProps) {
  const valid = validDate(value);
  return <button className={"cui-calendar-day " + className} type="button" style={style}
    data-day={value} data-adjacent={adjacent} data-range={range} tabIndex={tabIndex}
    aria-label={valid ? dateLabel(value) + " 周" + weekdays[weekday(value)] + (hasRecord ? " 有记录" : "") : "无效日期"}
    aria-current={today ? "date" : undefined} aria-pressed={!!selected || !!range}
    disabled={disabled || !valid} onClick={onClick}>
    <span>{valid ? Number(value.slice(-2)) : "—"}{hasRecord && <i/>}</span>
  </button>;
}

type Range = readonly [string, string];
type SingleCalendar = {mode?: "single"} & ValueProps<string | null>;
type RangeCalendar = {mode: "range"} & ValueProps<Range>;
type CalendarProps = Appearance & DateOptions & (SingleCalendar | RangeCalendar) & {
  /** 当前显示月份 YYYY-MM。翻月只通知月份，不改变已选日期。 */
  month?: string;
  onMonthChange?: (month: string) => void;
};

/** 周一开头，固定六周。方向键移动日期，翻月保留尽可能接近的日号。 */
export function Calendar(props: CalendarProps) {
  const {records, recordLabel = "有记录", className = "", style, loading, disabled, min, max} = props;
  const today = validDate(props.today) ? props.today : localToday();
  const [day, chooseDay] = useValue<string | null>(props.mode === "range" ? {} : props, null);
  const [[start, end], chooseRange] = useValue<Range>(props.mode === "range" ? props : {}, ["", ""]);
  const anchor = props.mode === "range" ? start : day;
  const initial = validDate(anchor) ? anchor : today;
  const [position, setPosition] = useState({anchor, focus: initial});
  const proposed = position.anchor === anchor ? position.focus : initial;
  const cursor = props.month && validDate(props.month + "-01") && !proposed.startsWith(props.month + "-")
    ? props.month + "-01" : proposed;
  const focus = validDate(min) && cursor < min ? min : validDate(max) && cursor > max ? max : cursor;
  const first = focus.slice(0, 8) + "01";
  const firstOffset = weekday(first);
  const grid = useRef<HTMLDivElement>(null);
  const keyboardMove = useRef(false);
  useEffect(() => {
    if (keyboardMove.current) grid.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
    keyboardMove.current = false;
  }, [position]);
  const marks = new Set(records);
  // 读取记录标记时日历仍可导航；禁止选择由调用方显式设置 disabled。
  const select = (next: string) => {
    setPosition({anchor, focus: next});
    if (props.mode !== "range") chooseDay(next);
    else if (!start || end || next < start) chooseRange([next, ""]);
    else chooseRange([start, next]);
  };
  const move = (next: string, keyboard = false) => {
    if (!available(next, props) || disabled) return;
    setPosition({anchor, focus: next});
    keyboardMove.current = keyboard;
    if (next.slice(0, 7) !== focus.slice(0, 7)) props.onMonthChange?.(next.slice(0, 7));
  };
  const keyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = (e.target as HTMLButtonElement).dataset.day;
    if (!current) return;
    const steps: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowDown: 7, ArrowUp: -7, Home: -weekday(current), End: 6 - weekday(current)
    };
    const delta = steps[e.key];
    if (typeof delta !== "number" && e.key !== "PageUp" && e.key !== "PageDown") return;
    e.preventDefault();
    move(typeof delta === "number" ? addDays(current, delta) : addMonths(current, e.key === "PageUp" ? -1 : 1), true);
  };
  const previous = addDays(first, -1), next = addMonths(first, 1);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return <div className={"cui-calendar " + className} style={style} aria-busy={loading}>
    <div className="cui-date-line">
      <strong aria-live="polite">{focus.slice(0, 4)} 年 {Number(focus.slice(5, 7))} 月</strong>
      <button type="button" aria-label="上个月" disabled={disabled || !available(previous, props)}
        onClick={() => move(previous)}><ChevronLeft aria-hidden="true"/></button>
      <button type="button" aria-label="下个月" disabled={disabled || !available(next, props)}
        onClick={() => move(next)}><ChevronRight aria-hidden="true"/></button>
    </div>
    <div className="cui-calendar-grid" ref={grid} role="group" aria-label="选择日期" onKeyDown={keyDown}>
      {weekdays.map(d => <span key={d} aria-hidden="true">{d}</span>)}
      {Array.from({length: 42}, (_, i) => {
        const current = addDays(first, i - firstOffset);
        const range = props.mode !== "range" || !end || start >= end ? undefined :
          current === start ? "start" : current === end ? "end" : start < current && current < end ? "middle" : undefined;
        return <CalendarDay key={current} value={current} disabled={disabled || !available(current, props)}
          tabIndex={current === focus ? 0 : -1} today={current === today} adjacent={current.slice(0, 7) !== focus.slice(0, 7)}
          selected={props.mode === "range" ? current === start : current === day}
          hasRecord={marks.has(current)} range={range} onClick={() => select(current)}/>;
      })}
    </div>
    <div className="cui-calendar-note" role="status" data-range={!loading && props.mode === "range"}>
      {loading ? <><LoaderCircle aria-hidden="true"/>{props.loadingLabel ?? "正在读取日期…"}</> : props.mode === "range" ?
        <><CalendarRange aria-hidden="true"/>{validDate(start) && validDate(end) ? dateLabel(start, !sameYear) + " 至 " + dateLabel(end, !sameYear)
          : start ? "请选择结束日期" : "请选择开始日期"}</>
        : records && <><i/>{recordLabel}</>}
    </div>
  </div>;
}

type DatePickerProps = PickerProps & DateOptions & (
  {mode?: "single"; value?: string | null; allowAll?: boolean; onConfirm: (day: string) => void} |
  {mode: "range"; value?: Range; onConfirm: (range: Range) => void}
);

/** 单日直接应用，区间只在两端有效且主动确认后应用。全部日期使用明确的 all。 */
export function DatePicker(props: DatePickerProps) {
  const {label = props.mode === "range" ? "选择日期范围" : "选择日期", onOpenChange, onCancel, disabled, loading} = props;
  const today = validDate(props.today) ? props.today : localToday();
  const [draft, setDraft] = useState<Range>();
  const range: Range = draft ?? (props.mode === "range" && props.value ? props.value : ["", ""]);
  const close = () => { setDraft(undefined); onOpenChange?.(false); };
  const cancel = () => { setDraft(undefined); onCancel?.(); };
  const apply = (day: string) => {
    if (props.mode !== "range" && !disabled && !loading) { props.onConfirm(day); close(); }
  };
  const options: DateOptions = {today, min: props.min, max: props.max, records: props.records,
    recordLabel: props.recordLabel, disabled: disabled || loading, loading, loadingLabel: props.loadingLabel};
  const valid = available(range[0], props) && available(range[1], props) && range[0] <= range[1];
  return <PickerPanel {...props} label={label} onCancel={onCancel ? cancel : undefined}
    onOpenChange={close}>
    {props.mode === "range"
      ? <Calendar {...options} mode="range" value={range} onChange={setDraft}/>
      : <Calendar {...options} value={props.value ?? null} onChange={day => day && apply(day)}/>}
    <div className="cui-buttons">
      {(props.mode === "range" || props.allowAll) && (onCancel || onOpenChange) &&
        <Button variant="secondary" onClick={() => {cancel(); close();}}>取消</Button>}
      {props.mode === "range"
        ? <Button disabled={disabled || loading || !valid} onClick={() => {props.onConfirm(range); close();}}>
          {props.confirmLabel ?? "确认范围"}</Button>
        : <Button variant={props.allowAll ? "primary" : "secondary"} disabled={disabled || loading || (!props.allowAll && !available(today, props))}
          onClick={() => apply(props.allowAll ? "all" : today)}>
          {props.confirmLabel ?? (props.allowAll ? "全部日期" : "回到今天")}</Button>}
    </div>
  </PickerPanel>;
}

interface FieldProps extends DateOptions, Appearance {
  label: string;
  readOnly?: boolean;
  error?: string;
}

/** 字段仅展示自然日字符串，选择交给日历；只读场景仍保留完整日期和错误。 */
export function DateField({label, error, readOnly, allowAll, placeholder = "请选择日期", format = dateLabel, className = "", style, ...props}:
  FieldProps & ValueProps<string | null> & {allowAll?: boolean; placeholder?: string; format?: (day: string) => string}) {
  const id = useId();
  const [value, setValue] = useValue<string | null>(props, null);
  const [open, setOpen] = useState(false);
  const all = allowAll && value === "all";
  const invalid = error || (!all && value && !available(value, props)
    ? validDate(value) && validDate(props.max) && props.today === props.max && value > props.max
      ? "请选择今天或之前的日期" : "日期无效或超出可选范围"
    : "");
  const locked = readOnly || props.disabled || props.loading;
  useEffect(() => {if (locked) setOpen(false);}, [locked]);
  return <div className={"cui-date-field " + className} style={style}>
    <label htmlFor={id}>{label}</label>
    <button id={id} type="button" disabled={locked} aria-haspopup="dialog" aria-expanded={open && !locked}
      aria-invalid={!!invalid} aria-describedby={invalid ? id + "-error" : undefined} onClick={() => setOpen(true)}>
      <CalendarDays aria-hidden="true"/><span data-empty={!value}>{all ? "全部日期" :
        validDate(value) ? format(value) : value || placeholder}</span>
      {!readOnly && <ChevronDown aria-hidden="true"/>}
    </button>
    {invalid && <small id={id + "-error"} role="alert">{invalid}</small>}
    <DatePicker {...props} label={label} value={value} open={open && !locked} onOpenChange={setOpen}
      allowAll={allowAll} onConfirm={setValue}/>
  </div>;
}

/** 两个日期可单独修改。保留未完成及逆序草稿，交由调用方决定何时应用。 */
export function DateRangeField({startLabel = "开始日期", endLabel = "结束日期", error, className = "", style,
  value, defaultValue, onChange, ...props}:
  Omit<FieldProps, "label"> & ValueProps<Range> & {startLabel?: string; endLabel?: string}) {
  const [[start, end], change] = useValue<Range>({value, defaultValue, onChange}, ["", ""]);
  return <div className={"cui-date-range " + className} style={style} data-pending={!!start && !end && !props.disabled && !props.readOnly}>
    <DateField {...props} label={startLabel} format={day => day} value={start} placeholder="选择日期" onChange={day => change([day ?? "", end])}/>
    <DateField {...props} label={endLabel} format={day => day} value={end} placeholder="选择日期" onChange={day => change([start, day ?? ""])}
      error={error || (start && end && end < start ? "结束日期不能早于开始日期" : undefined)}/>
  </div>;
}

/** 直接逐日移动或打开月历。默认上限是调用方传入的今天，也可显式允许未来日期。 */
export function DateNavigator({className = "", style, ...props}: DateOptions & Appearance & ValueProps<string>) {
  const today = validDate(props.today) ? props.today : localToday();
  const [day, change] = useValue(props, today);
  const [open, setOpen] = useState(false);
  const options = {...props, max: props.max ?? today};
  const locked = props.disabled || props.loading;
  useEffect(() => {if (locked) setOpen(false);}, [locked]);
  const step = (amount: number) => {
    const next = validDate(day) ? addDays(day, amount) : "";
    return <button type="button" aria-label={amount < 0 ? "前一天" : "后一天"} disabled={locked || !available(next, options)}
      onClick={() => change(next)}>{amount < 0 ? <ChevronLeft aria-hidden="true"/> : <ChevronRight aria-hidden="true"/>}</button>;
  };
  return <div className={"cui-date-line cui-date-nav " + className} style={style}>
    {step(-1)}
    <button type="button" disabled={locked} aria-haspopup="dialog" aria-expanded={open && !locked} onClick={() => setOpen(true)}>
      {props.loading ? <LoaderCircle aria-hidden="true"/> : <CalendarDays aria-hidden="true"/>}
      {props.loading ? "正在读取…" : !validDate(day) ? "选择日期" :
        day === today ? "今天  " + dateLabel(day, false) : dateLabel(day, day.slice(0,4) !== today.slice(0,4)) + "  周" + weekdays[weekday(day)]}
    </button>
    {step(1)}
    <DatePicker {...options} value={day} open={open && !locked} onOpenChange={setOpen} onConfirm={change}/>
  </div>;
}
