import { useEffect, useId, useRef, type ReactNode, type Ref } from "react";
import { ChevronDown, ChevronUp, LoaderCircle, Info, LockKeyhole } from "lucide-react";
import { Button } from "./react.js";
import { useValue, controlLabels, type Appearance, type ControlStatus } from "./shared.js";
import { ControlHint, Mark, locked, moveChoice, showTarget, useControlValue, waiting,
  type ChoiceKey, type ChoiceProps, type ControlState } from "./controls-common.js";

interface ModeTileProps extends ControlState {
  icon?: ReactNode;
  value?: boolean;
  onClick?: () => void;
}

/** 当前模式由已上报事实决定，目标模式只显示等待标记。 */
export function ModeTile({label, icon, value, status, onClick, disabled, readOnly, className = "", style, error}: ModeTileProps) {
  return <button type="button" className={"cui-mode-tile " + className} style={style} aria-pressed={value}
    aria-busy={waiting(status) || undefined} disabled={locked({disabled, readOnly, status})} onClick={onClick}>
    {icon}{label}
    {(waiting(status) || value) && <span><Mark pending={waiting(status)} selected={value}/></span>}
    {error && <small role="alert">{error}</small>}
  </button>;
}

/** 设备未上报时不预选默认项，离线或等待期间禁用整组。 */
export function ModeGrid<T extends ChoiceKey>(props: ChoiceProps<T> & {description?: string}) {
  const {label, options, target, status, error, className = "", style} = props;
  const [value, change] = useControlValue(props);
  const pending = showTarget(status) && options.find(o => o.value === target);
  return <div className={"cui-mode-grid " + className} role="group" aria-label={label} style={style}>
    <div aria-busy={!!pending}>{options.map(o => <ModeTile key={o.value} label={o.label} value={o.value === value}
      icon={o.icon} disabled={locked(props) || o.disabled}
      status={pending && pending.value === o.value ? status : undefined}
      onClick={() => {if (o.value !== value) change(o.value);}}/>)}</div>
    {props.description && !error ?
      <div role="status" className="cui-control-hint">
        {pending ? <LoaderCircle size={16} className="cui-wait" aria-hidden/> :
          props.readOnly ? <LockKeyhole size={16} aria-hidden/> : <Info size={16} aria-hidden/>}
        {props.description}
      </div> :
      <ControlHint status={status} error={error}>
        {pending ? "目标 " + pending.label : value === null ? "尚未同步" : null}
      </ControlHint>}
  </div>;
}

export interface ToolbarAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  active?: boolean;
  variant?: "default" | "danger";
  loading?: boolean;
  disabled?: boolean;
  error?: string;
}

/** 操作可独立禁用，录制、播放等互斥规则由产品传入。 */
export function ActionToolbar({label, actions, className = "", style, disabled}:
  Appearance & {label: string; actions: readonly ToolbarAction[]; disabled?: boolean}) {
  return <div className={"cui-toolbar " + className} role="group" aria-label={label} style={style}>
    {actions.map((item, index) =>
      <button type="button" key={index} onClick={item.onClick} disabled={disabled || item.disabled || item.loading}
        data-danger={item.variant === "danger" || !!item.error || undefined} aria-pressed={item.active}
        aria-busy={item.loading || undefined}>
        {item.loading ? <LoaderCircle aria-hidden="true"/> : item.icon}{item.label}
        {item.error && <small role="alert">{item.error}</small>}
      </button>)}
  </div>;
}

export interface SelectMenuProps<T extends ChoiceKey> extends ChoiceProps<T> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  footer?: ReactNode;
  variant?: "default" | "compact";
  triggerRef?: Ref<HTMLButtonElement>;
}

/** 内联菜单随正文滚动，避免被卡片裁剪。键盘导航不触发设备请求。 */
export function SelectMenu<T extends ChoiceKey>(props: SelectMenuProps<T>) {
  const {label, options, target, status, error, footer, className = "", style, triggerRef, variant = "default"} = props;
  const [value, change] = useControlValue(props);
  const [open, setOpen] = useValue({value: props.open, defaultValue: props.defaultOpen, onChange: props.onOpenChange}, false);
  const container = useRef<HTMLDivElement>(null);
  const id = useId();
  const blocked = locked(props);
  const visible = open && (!blocked || waiting(status));
  const selected = options.find(o => o.value === value);
  const Arrow = visible ? ChevronUp : ChevronDown;
  function close() {
    if (!visible) return;
    if (container.current?.contains(document.activeElement)) container.current.querySelector("button")?.focus();
    setOpen(false);
  }
  useEffect(() => {
    if (!visible) return;
    const outside = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [visible, setOpen]);
  useEffect(() => {
    if (open && !visible) setOpen(false);
  }, [open, visible]);
  return <div className={"cui-select-menu " + className} style={style} data-variant={variant} ref={container}
    onBlur={e => {if (visible && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);}}
    onKeyDown={e => {
      if (e.key === "Escape" && visible) {e.preventDefault(); e.stopPropagation(); close();}
    }}>
    <button type="button" ref={triggerRef} aria-expanded={visible} aria-busy={waiting(status) || undefined} aria-controls={visible ? id : undefined}
      aria-label={variant === "compact" ? label + "，" + (selected?.label ?? "尚未同步") : undefined}
      disabled={blocked} onClick={() => setOpen(!visible)}
      onKeyDown={e => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        if (!visible) setOpen(true);
        requestAnimationFrame(() => {
          const items = container.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)');
          if (!items?.length) return;
          (Array.from(items).find(o => o.getAttribute("aria-checked") === "true") ??
            items[e.key === "ArrowDown" ? 0 : items.length - 1]).focus();
        });
      }}>
      {variant === "compact" ? selected?.icon : label}
      <span>{selected?.label ?? "尚未同步"}</span>
      {waiting(status) ? <LoaderCircle aria-label={controlLabels[status!]} size={18}/> : <Arrow aria-hidden="true" size={18}/>}
    </button>
    {visible && <div id={id} className="cui-menu-options" aria-busy={waiting(status)}>
      <div role="radiogroup" aria-label={label} onKeyDown={e => moveChoice(e, false)}>
        {options.map(o => <button type="button" role="radio" key={o.value} aria-checked={o.value === value}
          disabled={blocked || o.disabled} onClick={() => {close(); if (o.value !== value) change(o.value);}}>
          {o.icon}{o.label}{o.description != null && <small>{o.description}</small>}
          <Mark pending={showTarget(status) && o.value === target} selected={o.value === value}/>
        </button>)}
      </div>
      {footer}
    </div>}
    <ControlHint status={waiting(status) ? undefined : status} error={error}/>
  </div>;
}

interface CommandButtonProps extends ControlState {
  icon?: ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger";
  loadingLabel?: string;
  shape?: "rounded" | "pill";
}

/** 只展示调用方明确提供的阶段，不把点击或命令受理标为执行成功。 */
export function CommandButton({label, shape, status = "idle", loadingLabel, icon, onClick, variant, error, ...rest}: CommandButtonProps) {
  const loading = waiting(status);
  return <>
    <Button variant={variant} data-shape={shape} icon={loading ? undefined : icon} loading={loading}
      className={"cui-command " + (rest.className ?? "")} style={rest.style}
      disabled={locked({...rest, status})} onClick={onClick}>
      {loading ? loadingLabel || controlLabels[status] : label}
    </Button>
    <ControlHint status={loading ? undefined : status} error={error}/>
  </>;
}
