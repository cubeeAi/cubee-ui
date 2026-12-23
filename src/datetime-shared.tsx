import type { ReactNode } from "react";
import { X } from "lucide-react";
import { BottomSheet } from "./react.js";
import type { Appearance } from "./shared.js";

/** 日期只表示日历上的一天，UTC 仅用作公历运算坐标，绝不隐式转换设备时区。 */
export const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const date = (day: string) => new Date(day + "T00:00:00Z");
export function validDate(day?: string | null): day is string {
  return !!day && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(+date(day)) && iso(date(day)) === day;
}
export function localToday() {
  const d = new Date();
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}
export function dateLabel(day: string, year = true) {
  const [y, m, d] = day.split("-");
  return (year ? y + " 年 " : "") + Number(m) + " 月 " + Number(d) + " 日";
}

export interface PickerProps extends Appearance {
  label?: string;
  disabled?: boolean;
  confirmLabel?: string;
  onCancel?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** 有 open 时使用库内焦点受限的弹层，省略时可直接放进表单或页面。 */
export function PickerPanel({label, children, open, onOpenChange, onCancel, className = "", style}:
  PickerProps & {label: string; children: ReactNode}) {
  const close = () => { onCancel?.(); onOpenChange?.(false); };
  const content = <div className={"cui-picker " + className} style={style}>
    {open === undefined && <div className="cui-date-line cui-picker-header"><strong>{label}</strong>
      {onCancel && <button type="button" aria-label="关闭" onClick={close}><X aria-hidden="true"/></button>}
    </div>}
    {children}
  </div>;
  return open === undefined ? content : <BottomSheet title={label} open={open} onOpenChange={close}>{content}</BottomSheet>;
}
