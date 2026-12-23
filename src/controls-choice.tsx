import { useId, useState, type ReactNode } from "react";
import { Check, Minus, X } from "lucide-react";
import { Button, BottomSheet } from "./react.js";
import { useValue, type Appearance, type ValueProps } from "./shared.js";
import { Adjustment, ControlHint, Mark, locked, moveChoice, showTarget, useControlValue,
  type AdjustmentProps, type ChoiceKey, type ChoiceProps, type ControlOption } from "./controls-common.js";

/** 分段选择用于互斥值，标签页则对应同页内容分区。 */
function ChoiceStrip<T extends ChoiceKey>(props: ChoiceProps<T> & {panel?: (value: T) => ReactNode; tabs?: boolean}) {
  const {label, options, tabs, panel, target, status, error, className = "", style} = props;
  const id = useId();
  const first = options.findIndex(o => !o.disabled);
  const [value, change] = useControlValue(props, tabs ? options[first]?.value : null);
  const active = options.findIndex(o => o.value === value);
  const tabbable = active >= 0 && !options[active].disabled ? active : first;
  return <>
    <div className={"cui-strip " + className} style={style} role={tabs ? "tablist" : "radiogroup"}
      aria-label={label} data-muted={props.readOnly || (!tabs && value == null) || undefined}
      aria-busy={showTarget(status) || undefined} onKeyDown={e => moveChoice(e, true)}>
      {options.map((option, index) => {
        const selected = value === option.value;
        const pending = showTarget(status) && target === option.value;
        return <button type="button" key={option.value} id={id + index} tabIndex={tabbable === index ? 0 : -1}
          role={tabs ? "tab" : "radio"} aria-checked={tabs ? undefined : selected}
          aria-selected={tabs ? selected : undefined} aria-controls={tabs && panel && selected ? id + "-panel" : undefined}
          disabled={option.disabled || locked(props)} onClick={() => {if (!selected) change(option.value);}}>
          {!tabs && <Mark pending={pending} selected={selected}/>}{option.icon}{option.label}
        </button>;
      })}
    </div>
    <ControlHint status={showTarget(status) && target != null ? undefined : status} error={error}/>
    {panel && active >= 0 && <div role="tabpanel" id={id + "-panel"} aria-labelledby={id + active} tabIndex={0}>
      {panel(options[active].value)}
    </div>}
  </>;
}

/** 受控模式始终勾选已确认值，目标项单独标明等待。 */
export function SegmentedControl<T extends ChoiceKey>(props: ChoiceProps<T>) {
  return <ChoiceStrip {...props}/>;
}

/** 可通过 panel 渲染当前内容，也可以由调用方自行切换已挂载的内容。 */
export function Tabs<T extends ChoiceKey>(props: ChoiceProps<T> & {panel?: (value: T) => ReactNode}) {
  return <ChoiceStrip {...props} tabs/>;
}

interface CheckProps extends Appearance, ValueProps<boolean> {
  label: string;
  disabled?: boolean;
  readOnly?: boolean;
}

/** 部分选中来自上层汇总，只发出全选和取消全选两种意图。 */
export function CheckboxRow({label, description, indeterminate, disabled, readOnly, className = "", style, ...props}:
  CheckProps & {description?: ReactNode; indeterminate?: boolean}) {
  const [checked, change] = useValue(props, false);
  return <button type="button" role="checkbox" className={"cui-check-row " + className} style={style}
    disabled={disabled || readOnly} aria-checked={indeterminate ? "mixed" : checked}
    onClick={() => change(indeterminate || !checked)}>
    <span aria-hidden="true">{indeterminate ? <Minus size={18}/> : checked && <Check size={18}/>}</span>
    {label}{description != null && <small>{description}</small>}
  </button>;
}

/** 可撤销的二态筛选项，允许同组所有项都不选。 */
export function FilterChip({label, disabled, readOnly, className = "", style, ...props}: CheckProps) {
  const [checked, change] = useValue(props, false);
  return <button type="button" className={"cui-chip " + className} style={style} disabled={disabled || readOnly}
    aria-pressed={checked} onClick={() => change(!checked)}><Mark selected={checked}/>{label}</button>;
}

export interface FilterGroup {
  id: string;
  label: string;
  options: readonly ControlOption<string>[];
  multiple?: boolean;
}
export type FilterValues = Readonly<Record<string, readonly string[]>>;
interface FilterSheetProps extends Appearance {
  /** inline 用于在表单中嵌入相同的可确认、可取消筛选内容。 */
  variant?: "sheet" | "inline";
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: readonly FilterGroup[];
  value: FilterValues;
  onConfirm: (next: FilterValues) => void;
  onCancel?: () => void;
  confirmLabel?: string;
  loading?: boolean;
  disabled?: boolean;
}

/** 仅在弹层打开期间保存草稿。清空不立即影响已应用条件。 */
function FilterDraft({groups, value, onConfirm, confirmLabel = "查看结果", loading, disabled, style}: FilterSheetProps) {
  const [draft, update] = useState(value);
  function confirm() {
    const next: Record<string, string[]> = {};
    for (const group of groups) {
      const allowed = group.options.filter(o => !o.disabled && draft[group.id]?.includes(o.value)).map(o => o.value);
      if (allowed.length) next[group.id] = group.multiple ? allowed : allowed.slice(0, 1);
    }
    onConfirm(next);
  }
  return <div className="cui-filter-groups" style={style}>
    {groups.map(group => {
      const selected = draft[group.id] ?? [];
      return <fieldset key={group.id} disabled={loading || disabled}>
        <legend>{group.label}</legend>
        <div>{group.options.map(o => <FilterChip key={o.value} label={o.label} disabled={o.disabled}
          value={selected.includes(o.value)} onChange={checked => {
            const others = group.multiple ? selected.filter(key => key !== o.value) : [];
            update({...draft, [group.id]: checked ? [...others, o.value] : others});
          }}/>)}</div>
      </fieldset>;
    })}
    <div className="cui-buttons">
      <Button variant="secondary" disabled={loading || disabled} onClick={() => update({})}>重置</Button>
      <Button loading={loading} disabled={disabled} onClick={confirm}>{confirmLabel}</Button>
    </div>
  </div>;
}

/** 点击取消、遮罩或返回丢弃草稿，确认后的关闭时机由调用方决定。 */
export function FilterSheet(props: FilterSheetProps) {
  const {open, onOpenChange, title, loading, className, onCancel} = props;
  function toggle(next: boolean) {
    if (!next) onCancel?.();
    onOpenChange(next);
  }
  if (props.variant === "inline") return open ? <section className={"cui-filter-inline " + (className ?? "")}>
    <header><h2>{title}</h2><Button variant="text" aria-label="关闭" disabled={loading} onClick={() => toggle(false)} icon={<X/>}/></header>
    <FilterDraft {...props}/>
  </section> : null;
  return <BottomSheet open={open} title={title} className={className} loading={loading} onOpenChange={toggle}>
    {open && <FilterDraft {...props}/>}
  </BottomSheet>;
}

interface SelectionBarProps extends Appearance {
  label: string;
  count: number;
  total: number;
  onChange: (selectAll: boolean) => void;
  actions: readonly {label: string; variant?: "primary" | "secondary" | "danger"; disabled?: boolean; loading?: boolean; onClick: () => void}[];
  loading?: boolean;
  disabled?: boolean;
}

/** 数量和可执行操作由调用方给出，权限核实时锁定所有操作。 */
export function SelectionBar({label, count, total, onChange, actions, loading, disabled, className = "", style}: SelectionBarProps) {
  const all = total > 0 && count === total;
  const busy = loading || actions.some(action => action.loading);
  const blocked = disabled || busy || !Number.isSafeInteger(total) || total <= 0 ||
    !Number.isSafeInteger(count) || count < 0 || count > total;
  return <div className={"cui-selection-bar " + className} style={style} aria-busy={busy || undefined}>
    <div><strong role="status">{label}</strong>
      <Button variant="text" disabled={blocked} onClick={() => onChange(!all)}>{all ? "取消全选" : "全选"}</Button>
    </div>
    <div className="cui-buttons">{actions.map(action =>
      <Button key={action.label} variant={action.variant} disabled={blocked || count === 0 || action.disabled}
        loading={action.loading} onClick={action.onClick}>
        {action.label}
      </Button>)}</div>
  </div>;
}

/** 本地计数默认从最小值开始，远程未上报显式传 null。 */
export function Stepper(props: AdjustmentProps) {
  return <>
    <Adjustment {...props}/>
    <ControlHint status={props.status} error={props.error}/>
  </>;
}
