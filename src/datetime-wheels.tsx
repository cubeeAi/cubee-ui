import { useState } from "react";
import { CircleAlert, Timer } from "lucide-react";
import { NumberWheel } from "./product.js";
import { Button } from "./react.js";
import { useValue, type Appearance, type ValueProps } from "./shared.js";
import { PickerPanel, date, dateLabel, pad, validDate, type PickerProps } from "./datetime-shared.js";

interface WheelColumnProps extends ValueProps<number>, Appearance {
  label: string;
  values: readonly number[];
  format?: (value: number) => string;
  disabled?: boolean;
  hideLabel?: boolean;
}

/** 滚轮交互由 NumberWheel 统一实现，列负责单位和补零。 */
export function WheelColumn({label, values, format = pad, disabled, hideLabel, className = "", style, ...props}: WheelColumnProps) {
  const [value, change] = useValue(props, values[0]);
  return <div className={"cui-wheel-column " + className} style={style}>
    {values.length ? <NumberWheel label={label} value={value} values={values} format={format}
      disabled={disabled} onChange={change} optionLabel={n => format(n) + label}/>
      : <span role="status">无选项</span>}
    {!hideLabel && <span aria-hidden="true">{label}</span>}
  </div>;
}

/** 上级单位超出滚轮合理长度时使用原生数值输入，避免按设备上限分配无界数组。 */
function Unit({label, min, max, value, onChange, disabled, previous, next}: {
  label: string; min: number; max: number; value: number; onChange: (v: number) => void; disabled?: boolean;
  previous?: number; next?: number;
}) {
  if (max - min > 365) {
    return <label className="cui-wheel-column cui-field">
      <input aria-label={label} type="number" min={min} max={max} disabled={disabled}
        value={value} onChange={e => {
          const number = e.target.valueAsNumber;
          if (Number.isSafeInteger(number) && number >= min && number <= max) onChange(number);
        }}/>
      {label}
    </label>;
  }
  // 仅在可跨界时展示首尾相邻项。使用独立索引，避免与同列已有的数字重复。
  const values = Array.from({length: max - min + 1}, (_, index) => min + index);
  if (previous === undefined && next === undefined) {
    return <WheelColumn label={label} values={values} value={value} disabled={disabled} onChange={onChange}/>;
  }
  if (previous !== undefined) values.unshift(-1);
  if (next !== undefined) values.push(max + 1);
  const format = (n: number) => pad(n < min ? previous! : n > max ? next! : n);
  return <div className="cui-wheel-unit" onKeyDownCapture={event => {
    // 首尾快捷键始终指向本周期内的值。只有继续滚动或方向键才跨界。
    if (disabled || (event.key !== "Home" && event.key !== "End")) return;
    event.preventDefault();
    event.stopPropagation();
    onChange(event.key === "Home" ? min : max);
  }}>
    <WheelColumn label={label} values={values} value={value} disabled={disabled} format={format} onChange={onChange}/>
  </div>;
}

interface WheelPickerProps<T> extends PickerProps {
  value: T;
  onConfirm: (value: T) => void;
}

/** 由业务传入年、月、日上下限，切换闰年或月份时同步调整有效日期。 */
export function DateWheelPicker(props: WheelPickerProps<string> & {min: string; max: string}) {
  const {label = "选择日期", min, max, value, disabled, confirmLabel = "确定"} = props;
  const [draft, setDraft] = useState<string>();
  const day = draft ?? value;
  const cancel = () => {setDraft(undefined); props.onCancel?.();};
  const close = () => {setDraft(undefined); props.onOpenChange?.(false);};
  if (!validDate(day) || !validDate(min) || !validDate(max) || min > max || day < min || day > max) {
    return <PickerPanel {...props} label={label} onOpenChange={close}>
      <small role="alert">日期无效或超出可选范围</small>
    </PickerPanel>;
  }
  const [year, month, current] = day.split("-").map(Number);
  const [minY, minM, minD] = min.split("-").map(Number);
  const [maxY, maxM, maxD] = max.split("-").map(Number);
  const changeMonth = (y: number, m: number, d: number) => {
    const key = String(y).padStart(4, "0") + "-" + pad(m) + "-";
    const end = date(key + "01");
    end.setUTCMonth(m, 0);
    const candidate = key + pad(Math.min(d, end.getUTCDate()));
    setDraft(candidate < min ? min : candidate > max ? max : candidate);
  };
  const last = date(day);
  last.setUTCMonth(month, 0);
  return <PickerPanel {...props} label={label} onCancel={props.onCancel && cancel} onOpenChange={close}>
    <div className="cui-wheel-set cui-wheel-date">
      <Unit label="年" min={minY} max={maxY} value={year} disabled={disabled} onChange={y => changeMonth(y, month, current)}/>
      <Unit label="月" min={year === minY ? minM : 1} max={year === maxY ? maxM : 12} value={month}
        previous={year > minY ? 12 : undefined} next={year < maxY ? 1 : undefined}
        disabled={disabled} onChange={m => m === 13 ? changeMonth(year + 1, 1, current) :
          m === -1 ? changeMonth(year - 1, 12, current) : changeMonth(year, m, current)}/>
      <Unit label="日" min={year === minY && month === minM ? minD : 1}
        max={year === maxY && month === maxM ? maxD : last.getUTCDate()} value={current}
        disabled={disabled} onChange={d => changeMonth(year, month, d)}/>
    </div>
    <div className="cui-buttons">
      <Button variant="secondary" onClick={() => {cancel(); close();}}>取消</Button>
      <Button disabled={disabled} onClick={() => {props.onConfirm(day); close();}}>{confirmLabel}</Button>
    </div>
  </PickerPanel>;
}

/** 仅处理本地时刻字符串；业务按目标时区验证不存在、重复或不可定位的时刻。 */
export function TimePicker(props: WheelPickerProps<string> & {
  date?: string; timeZoneLabel?: string; validate?: (time: string) => string | undefined;
}) {
  const {label = "选择时间", value, disabled, confirmLabel = "确认", timeZoneLabel, validate} = props;
  const [draft, setDraft] = useState<string>();
  const time = draft ?? value;
  const valid = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time);
  const error = !valid ? "时刻无效" : props.date && !validDate(props.date) ? "日期无效" : validate?.(time);
  const close = () => {setDraft(undefined); props.onOpenChange?.(false);};
  const parts = time.split(":");
  return <PickerPanel {...props} label={label} onOpenChange={close}>
    {(props.date || timeZoneLabel) && <div className="cui-date-line">
      {validDate(props.date) && <span>{dateLabel(props.date)}</span>}<small>{timeZoneLabel}</small>
    </div>}
    {valid && <div className="cui-wheel-set">
      {parts.map((part, i) => <Unit key={i} label={["时", "分", "秒"][i]} disabled={disabled}
        min={0} max={i === 0 ? 23 : 59} previous={i === 0 ? 23 : 59} next={0} value={Number(part)}
        onChange={n => {
          const count = i === 0 ? 24 : 60;
          setDraft(parts.map((p, k) => i === k ? pad((count + n) % count) : p).join(":"));
        }}/>)}
    </div>}
    {error && <small role="alert"><CircleAlert aria-hidden="true"/>{error}</small>}
    <Button disabled={disabled || !!error} onClick={() => {props.onConfirm(time); close();}}>{confirmLabel}</Button>
  </PickerPanel>;
}

const units = [
  {label: "小时", factor: 3600},
  {label: "分钟", factor: 60},
  {label: "秒", factor: 1}
];

/** 时长、最小值、最大值和步长均以整秒传入；滚动只更新草稿。 */
export function DurationPicker(props: WheelPickerProps<number> & {
  min?: number; max: number; step?: number; precision?: "hms" | "hm" | "ms";
}) {
  const {label = "运行时长", value, min = 1, max, step = 1, precision = "hms", disabled, confirmLabel = "确认时长"} = props;
  const [draft, setDraft] = useState<number>();
  const total = draft ?? value;
  const close = () => {setDraft(undefined); props.onOpenChange?.(false);};
  const valid = [min, max, step, total].every(Number.isSafeInteger) && min >= 0 && min <= max && total >= 0 && step > 0;
  const columns = precision === "hm" ? units.slice(0, 2) : precision === "ms" ? units.slice(1) : units;
  const error = !valid ? "时长或可选范围无效" :
    total < min ? min === 1 ? "时长应大于 0 秒" : "时长不能小于 " + min + " 秒" :
    total > max ? max % 3600 === 0 ? "当前模式最长可运行 " + max / 3600 + " 小时" : "时长不能超过 " + max + " 秒" :
    total % step ? "时长须为 " + step + " 秒的整数倍" :
    precision === "hm" && total % 60 ? "当前时长包含秒，请选择完整分钟" : "";
  const values = columns.map(({factor}, i) => Math.floor(total / factor) % (i ? 60 : Infinity));
  const summary = columns.map(({label}, i) => values[i] ? values[i] + " " + label : "").filter(Boolean).join(" ");
  return <PickerPanel {...props} label={label} onOpenChange={close}>
    {valid && <div className="cui-wheel-set cui-wheel-duration">
      {columns.map(({label, factor}, i) => <Unit key={factor} label={label} disabled={disabled}
        min={0} max={i ? 59 : Math.floor(Math.max(max, value) / factor) + (value > max ? 1 : 0)} value={values[i]}
        onChange={n => setDraft(total + (n - values[i]) * factor - (precision === "hm" ? total % 60 : 0))}/>)}
    </div>}
    {error ? <small role="alert" className="cui-date-line"><CircleAlert aria-hidden="true"/>{error}</small> :
      <small className="cui-date-line"><Timer aria-hidden="true"/>共 {summary || "0 秒"}</small>}
    <Button disabled={disabled || !!error} onClick={() => {props.onConfirm(total); close();}}>{confirmLabel}</Button>
  </PickerPanel>;
}
