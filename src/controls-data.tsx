import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { Battery, BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, PlugZap } from "lucide-react";
import { useValue, type Appearance, type Tone, type ValueProps } from "./shared.js";
import { ControlHint, locked, showTarget, useControlValue, useRangeGesture, type ChangeProps, type ControlState } from "./controls-common.js";
import { useBrowserLayoutEffect } from "./intent.js";

interface ReadingProps extends Appearance {
  label: string;
  icon?: ReactNode;
  unit?: string;
  description?: ReactNode;
  tone?: Tone;
  format?: (value: number) => string;
}

/** 横向按采样顺序等距显示。缺失时间段应传入空读数以中断连线。 */
export interface TrendSample {
  label: string;
  description?: string;
  value: number | null;
}

interface TrendCardProps extends ReadingProps, ValueProps<number> {
  samples: readonly TrendSample[];
  disabled?: boolean;
  min?: number;
  max?: number;
  emptyLabel?: string;
}

/** value 为选中采样的索引，默认展示最新时刻，不用前一条数据填补缺测。 */
export function TrendCard({samples, label, icon, unit, description, tone = "info", format = String,
  disabled, min, max, emptyLabel = "暂无记录", style, className = "", ...selection}: TrendCardProps) {
  const last = samples.length - 1;
  const [position, change] = useValue(selection, -1);
  const index = Number.isInteger(position) && position >= 0 && position <= last ? position : last;
  const sample = samples[index];
  const current = sample?.value;
  let low = Infinity, high = -Infinity;
  for (const {value} of samples) {
    if (value !== null && Number.isFinite(value)) {
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
  }
  const hasData = high >= low;
  if (min != null && Number.isFinite(min)) low = Math.min(min, low);
  if (max != null && Number.isFinite(max)) high = Math.max(max, high);
  if (high === low) {low -= 1; high += 1;}
  const x = (i: number) => last > 0 ? 100 * i / last : 50;
  const y = (value: number) => 100 * (high - value) / (high - low);
  const reading = current == null || !Number.isFinite(current) ? null : current;
  let gap = true;
  const path = samples.map(({value}, i) => {
    if (value === null || !Number.isFinite(value)) {gap = true; return "";}
    const point = (gap ? "M" : "L") + x(i) + " " + y(value);
    gap = false;
    return point;
  }).join(" ");
  // 保留首尾刻度，避免短序列重复标注。
  const ticks = Array.from(new Set([0,1,2,3,4].map(i => Math.round(last*i/4))));
  return <section className={"cui-sensor cui-trend " + className} style={style} data-tone={tone}>
    <div className="cui-control-title">{icon}{label}<small>{position >= 0 ? sample?.description ?? sample?.label : description}</small></div>
    {!hasData ? <>
      <div className="cui-measurement">—<small>{unit}</small></div>
      <div className="cui-trend-empty" role="status">{emptyLabel}</div>
    </> : <>
      <div className="cui-measurement">
        {reading === null ? "未上报" : <>{format(reading)}<small>{unit}</small></>}
      </div>
      <div className="cui-trend-plot">
        <div aria-hidden="true">{[high,(low+high)/2,low].map((n,i) => <span key={i}>{Number(n.toPrecision(5))}</span>)}</div>
        <div className="cui-trend-chart">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H100 M0 50H100 M0 100H100" stroke="var(--cui-rule)" vectorEffect="non-scaling-stroke"/>
            <path d={path} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke"/>
          </svg>
          {samples.map(({value}, i) => {
            const isolated = !Number.isFinite(samples[i-1]?.value) && !Number.isFinite(samples[i+1]?.value);
            return value !== null && Number.isFinite(value) && (i === index || isolated) ?
              <i key={i} style={{left: x(i) + "%", top: y(value) + "%"}}/> : null;
          })}
          {position >= 0 && <span aria-hidden="true" style={{left: x(index) + "%"}}/>}
          <input type="range" min={0} max={last} value={index} disabled={disabled || last === 0}
            aria-label={label + "采样时刻"} aria-valuetext={sample.label + "，" + (reading === null ? "未上报" : format(reading) + (unit ?? ""))}
            onChange={event => change(event.currentTarget.valueAsNumber)}/>
        </div>
        <div className="cui-trend-ticks">{ticks.map(i => <span key={i}>{samples[i].label}</span>)}</div>
      </div>
    </>}
  </section>;
}

/** 越界时保留实际读数，表盘仅显示到量程边界，告警语义由调用方给出。 */
export function LevelGauge({label, icon, min, max, unit = "", description, tone = "info", value,
  format = String, className = "", style}: ReadingProps & {value?: number | null; min: number; max: number}) {
  const valid = value != null && [value,min,max].every(Number.isFinite) && max > min;
  const clamped = valid ? Math.max(min, Math.min(max, value)) : undefined;
  const text = valid ? format(value) + unit : "未上报";
  return <div className={"cui-sensor cui-gauge " + className} style={style} data-tone={tone}>
    <div className="cui-control-title">{icon}{label}{valid ? <output>{text}</output> : <small>{text}</small>}</div>
    {valid && <>
    <div className="cui-gauge-track" role="meter" aria-label={label}
      aria-valuemin={valid ? min : undefined} aria-valuemax={valid ? max : undefined}
      aria-valuenow={clamped} aria-valuetext={valid ? text : undefined}>
      {clamped != null && <div style={{width: 100 * (clamped - min) / (max - min) + "%"}}/>}
    </div>
    <div className="cui-control-ends"><span>{Number.isFinite(min) && min + unit}</span>{description}
      <span>{max + unit}</span></div>
    </>}
  </div>;
}

export type Thresholds = readonly [number, number];
interface RangeSliderProps extends ControlState, ChangeProps<Thresholds> {
  min: number;
  max: number;
  unit?: string;
  step?: number;
  description?: string;
}

/** 上下限共享草稿和校验结果。离开精确输入框或结束拖动时只提交有效区间。 */
export function RangeSlider(props: RangeSliderProps) {
  const {label, min, max, step = 1, unit = "", description, target, status, error, style, className = ""} = props;
  const [actual, change] = useControlValue(props);
  const current = showTarget(status) && target ? target : actual;
  const bounds = [min,max,step].every(Number.isFinite) && max > min && step > 0;
  const known = current && current.every(Number.isFinite);
  const disabled = locked(props) || !bounds || !known;
  const [draft, setDraft] = useState<[string,string]>();
  const resetKey = JSON.stringify([min, max, step, actual, status, target]);
  const id = useId();
  useBrowserLayoutEffect(() => setDraft(undefined), [disabled, resetKey]);
  function validStep(value: number) {
    const units = (value - min) / step;
    return Math.abs(units - Math.round(units)) < 1e-7;
  }
  function validate([start, end]: Thresholds) {
    if (!Number.isFinite(start) || !Number.isFinite(end)) return "请输入上下限";
    if (start >= end) return "下限应低于上限，当前范围尚未保存。";
    if (start < min || end > max) return "超出可调范围";
    if (!validStep(start) || !validStep(end)) return "请按步长 " + step + unit + " 调整";
  }
  function commit(next: Thresholds) {
    if (disabled || validate(next)) return;
    setDraft(undefined);
    if (next[0] !== actual?.[0] || next[1] !== actual?.[1]) change(next);
  }
  const pair: Thresholds = draft ? [parseFloat(draft[0]), parseFloat(draft[1])] : current ?? [NaN,NaN];
  const issue = !bounds ? "量程无效" : known && validate(pair);
  const start = useRangeGesture(disabled || !!issue, resetKey, next => commit([Math.min(next, pair[1]), pair[1]]));
  const end = useRangeGesture(disabled || !!issue, resetKey, next => commit([pair[0], Math.max(next, pair[0])]));
  const values = [start.draft ?? pair[0], end.draft ?? pair[1]];
  const percentage = (v: number) => Math.max(0, Math.min(100, 100 * (v - min) / (max - min)));
  const labels = ["下限","上限"];
  const [focus, setFocus] = useState<number>();
  const hint = issue ? "请检查范围" : props.readOnly ? "只读" : status === "pending" ? "等待设备确认" :
    focus !== undefined ? "调节" + labels[focus] : description;
  return <div className={"cui-sensor cui-thresholds " + className} role="group" aria-label={label} style={style}>
    <div className="cui-control-title" data-invalid={!!issue || undefined} data-readonly={props.readOnly}>
      {label}<small>{hint}</small></div>
    {bounds && known ? <>
      <div className="cui-range-fields" data-readonly={props.readOnly}>{labels.map((name, i) =>
        <label key={name} data-active={focus === i || undefined} data-invalid={!!issue || undefined}>{name}
          <input type="number" min={min} max={max} step={step} value={draft?.[i] ?? values[i]}
            inputMode="decimal" aria-label={label + name} disabled={disabled} aria-invalid={!!issue}
            aria-describedby={issue ? id : undefined}
            onChange={e => {
              const raw: [string,string] = draft ? [...draft] : [String(values[0]),String(values[1])];
              raw[i] = e.currentTarget.value;
              setDraft(raw);
            }}
            onFocus={() => setFocus(i)} onBlur={() => {setFocus(undefined); if (draft) commit(pair);}}
            onKeyDown={e => {
              if (e.key === "Enter") {e.preventDefault(); e.currentTarget.blur();}
              if (e.key === "Escape") {e.stopPropagation(); setDraft(undefined);}
            }}/>
          {unit}
        </label>)}</div>
      {!issue && <div className="cui-range-rail" data-readonly={props.readOnly} style={{
        "--cui-lower": percentage(values[0]) + "%", "--cui-upper": percentage(values[1]) + "%"
      } as CSSProperties}>
        {[start,end].map(({handlers}, i) => <input type="range" min={min} max={max} step={step}
          key={i} aria-label={label + labels[i] + "滑杆"} aria-valuetext={values[i] + unit}
          value={values[i]} data-active={focus === i || undefined} {...handlers}
          onFocus={() => setFocus(i)} onBlur={e => {setFocus(undefined); handlers.onBlur?.(e);}}/>)}
      </div>}
      {issue ? <span role="alert" id={id}>{issue}</span> :
        <div className="cui-control-ends"><span>{min}{unit}</span><span>{max}{unit}</span></div>}
    </> : <span role="status">{bounds ? "尚未同步" : "量程无效"}</span>}
    <ControlHint status={status === "pending" ? undefined : status} error={error}>{showTarget(status) && target && actual?.every(Number.isFinite)
      ? "当前 " + actual[0] + unit + " 至 " + actual[1] + unit : null}</ControlHint>
  </div>;
}

const batteryStates = {
  battery: [BatteryMedium, "电池供电", "info"],
  low: [BatteryLow, "电量低", "warning"],
  charging: [BatteryCharging, "充电中", "success"],
  full: [BatteryFull, "已充满", "info"],
  unknown: [Battery, "未上报", "neutral"],
  external: [PlugZap, "持续供电", "info"]
} as const;

/** 电量和供电方式独立传入，低电阈值和充满判断留在设备侧。 */
export function BatteryStatus({label = "电量", value, description, status = "unknown", className = "", style}:
  Appearance & {label?: string; value?: number | null; description?: ReactNode; status?: keyof typeof batteryStates}) {
  const [Icon, caption, tone] = batteryStates[status];
  const known = value != null && Number.isFinite(value) && value >= 0 && value <= 100;
  return <div className={"cui-sensor cui-battery " + className} role="group" aria-label={label} data-tone={tone} style={style}>
    <Icon size={30} aria-hidden="true"/>
    <div>{status === "external" ? "外接电源" : known ? value + "%" : "未上报"}
      <small>{description ?? (status === "unknown" ? label : caption)}</small>
    </div>
  </div>;
}
