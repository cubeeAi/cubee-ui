import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, LoaderCircle, Minus, Plus } from "lucide-react";
import { controlLabels, isLocked, useValue, type Appearance, type ControlStatus } from "./shared.js";
import { useBrowserLayoutEffect } from "./intent.js";

export type ChoiceKey = string | number;

/** 值是稳定标识，展示文本和图标允许随语言或设备状态更新。 */
export interface ControlOption<T extends ChoiceKey> {
  value: T;
  label: string;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface ControlState extends Appearance {
  label: string;
  disabled?: boolean;
  readOnly?: boolean;
  status?: ControlStatus;
  error?: string;
}

export interface ChangeProps<T> {
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (value: T) => void;
  target?: T;
}

export interface ChoiceProps<T extends ChoiceKey> extends ControlState, ChangeProps<T> {
  options: readonly ControlOption<T>[];
}

/** null 是未上报，选择操作只能发出有效值。 */
export function useControlValue<T>({value, defaultValue, onChange}: ChangeProps<T>, initial: T | null = null) {
  return useValue<T | null>({value, defaultValue, onChange: next => {
    if (next !== null) onChange?.(next);
  }}, initial);
}

export function locked({disabled, readOnly, status}: Pick<ControlState, "disabled" | "readOnly" | "status">) {
  return !!disabled || !!readOnly || isLocked(status);
}

export function waiting(status?: ControlStatus) {
  return status === "submitting" || status === "pending" || status === "syncing" || status === "loading";
}

/** 失败和超时不再用旧的目标覆盖实际上报值。 */
export function showTarget(status?: ControlStatus) {
  return status === "editing" || waiting(status);
}

/** 明确展示提交期和恢复原因，不通过颜色或旋转图标单独表达。 */
export function ControlHint({status = "idle", error, children}: Pick<ControlState, "status" | "error"> & {children?: ReactNode}) {
  const message = error || controlLabels[status];
  const failed = error || status === "error" || status === "timeout";
  if (!message && !children) return null;
  return <span className="cui-control-hint" role={failed ? "alert" : "status"}>
    {waiting(status) && <LoaderCircle aria-hidden="true" size={16}/>}
    {children}{children && message ? " · " : null}{message}
  </span>;
}

export function Mark({pending, selected}: {pending?: boolean; selected?: boolean}) {
  if (pending) return <LoaderCircle aria-label="等待确认" role="img" size={18}/>;
  if (selected) return <Check aria-hidden="true" size={18}/>;
  return null;
}

/** 方向键移动到可用项，菜单只移动焦点，分段和标签页即刻选择。 */
export function moveChoice(event: KeyboardEvent<HTMLDivElement>, activate: boolean) {
  const {key, currentTarget, target} = event;
  if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(key)) return;
  const items = Array.from(currentTarget.querySelectorAll<HTMLButtonElement>(":scope > button:not(:disabled)"));
  const index = items.indexOf(target as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const delta = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
  const next = key === "Home" ? 0 : key === "End" ? items.length-1 : (index+items.length+delta)%items.length;
  items[next].focus();
  if (activate) items[next].click();
}

export interface AdjustmentProps extends ControlState, ChangeProps<number> {
  min: number;
  max: number;
  step?: number;
  unit?: string;
  format?: (value: number) => string;
}

/** 兼容单一可选值。超出范围的设备值保留展示且禁止写入。 */
export function Adjustment(props: AdjustmentProps) {
  const {label, min, max, step = 1, unit = "", format = String, status, target, className = "", style} = props;
  const [value, change] = useControlValue(props, min);
  const actual = value !== null && Number.isFinite(value) ? value : null;
  const display = showTarget(status) && Number.isFinite(target) ? target! : actual;
  const disabled = locked(props) || actual === null || actual < min || actual > max ||
    ![min,max,step].every(Number.isFinite) || step <= 0;
  function button(direction: -1 | 1) {
    const plus = direction > 0;
    const Icon = plus ? Plus : Minus;
    // 去掉二进制小数运算的尾差，不修正设备当前值，不越界补值。
    const next = Number(((actual ?? 0) + direction * step).toPrecision(14));
    return <button type="button" aria-label={(plus ? "增加" : "减少") + label}
      disabled={disabled || next < min || next > max || next === actual}
      onClick={() => change(next)}><Icon aria-hidden="true" size={20}/></button>;
  }
  return <div className={"cui-adjust " + className} style={style} role="group" aria-label={label}>
    {button(-1)}
    <output aria-label={label}>{display === null ? "尚未同步" : <>{format(display)}{unit && <small>{unit}</small>}</>}</output>
    {button(1)}
  </div>;
}

/**
 * 滑动中的值仅在本地预览。每次指针或按键手势结束后才发出一次变更。
 * 取消、失焦、上报更新和撤权均放弃未提交的拖动。
 */
export function useRangeGesture(disabled: boolean, resetKey: string, onCommit: (next: number) => void) {
  const [draft, setDraft] = useState<number>();
  const owner = useRef<number | "keyboard">();
  function cancel() {
    owner.current = undefined;
    setDraft(undefined);
  }
  useBrowserLayoutEffect(cancel, [disabled, resetKey]);
  function commit(next: number | undefined) {
    cancel();
    if (!disabled && next !== undefined && Number.isFinite(next)) onCommit(next);
  }
  const handlers: React.InputHTMLAttributes<HTMLInputElement> = {
    disabled,
    onPointerDown(e) {
      if (disabled || e.button !== 0 || e.isPrimary === false || owner.current != null) {
        e.preventDefault(); return;
      }
      owner.current = e.pointerId;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerUp(e) {
      if (owner.current === e.pointerId) commit(draft);
    },
    onLostPointerCapture(e) { if (owner.current === e.pointerId) cancel(); },
    onPointerCancel: cancel,
    onBlur: cancel,
    onKeyDown(e) {
      if (e.key === "Escape") { cancel(); return; }
      if (!/^(Arrow(Left|Right|Down|Up)|Home|End|PageUp|PageDown)$/.test(e.key)) return;
      if (typeof owner.current === "number") e.preventDefault();
      else owner.current = "keyboard";
    },
    onKeyUp() {
      if (owner.current === "keyboard") commit(draft);
    },
    onChange(e) {
      if (disabled) return;
      const next = e.currentTarget.valueAsNumber;
      if (owner.current != null) setDraft(next);
      else if (e.nativeEvent.type === "change") commit(next);
    }
  };
  return {draft, handlers};
}
