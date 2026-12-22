import { createContext, forwardRef, useContext, useEffect, useId, useRef, useState } from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, Ref, Touch } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Check, X, type LucideIcon } from "lucide-react";
import type { Option, SettingValue } from "./index.js";

import { useIntent } from "./intent.js";

export { DeviceInfoGroups, WifiInformationRow } from "./info-groups.js";
export { SliderRow, type SliderRowProps } from "./slider.js";
export { DeviceSettingsPage, type DeviceSettingsPageProps, type ProductPage, type ProductPageProps } from "./device-settings.js";
export { SettingsFields, type SettingsFieldsProps } from "./fields.js";

export interface SettingsPageProps {
  title: string;
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  backAriaLabel?: string;
  headerActions?: ReactNode;
  bottomActions?: ReactNode;
  className?: string;
  contentClassName?: string;
  scrollRef?: Ref<HTMLDivElement>;
  onRefresh?: () => Promise<unknown>;
}

/** 保持单一滚动区域，只在顶部纵向下拉时触发宿主刷新。 */
export function SettingsPage({title, children, onBack, backLabel = "返回", backAriaLabel,
  headerActions, bottomActions, className = "", contentClassName = "", scrollRef, onRefresh}: SettingsPageProps) {
  const start = useRef<Touch | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  return <div className={"cui-page " + className}>
    <header className="cui-header">
      {onBack ? <button type="button" className="cui-back" onClick={onBack} aria-label={backAriaLabel}>
        <ChevronLeft aria-hidden="true"/>{backLabel}</button> : <span/>}
      <h1>{title}</h1><div className="cui-actions">{headerActions}</div>
    </header>
    <div className="cui-scroll" ref={scrollRef} aria-busy={refreshing || undefined}
      onTouchStart={e => {
        start.current = onRefresh && !refreshing && e.touches.length === 1 && e.currentTarget.scrollTop <= 0 &&
          !(e.target as Element).closest("input, textarea, [role=slider]") ? e.touches[0] : undefined;
      }}
      onTouchCancel={() => { start.current = undefined; }}
      onTouchEnd={e => {
        const from = start.current, to = e.changedTouches[0];
        start.current = undefined;
        if (!onRefresh || refreshing || !from || !to || e.currentTarget.scrollTop > 0) return;
        const dy = to.clientY - from.clientY;
        if (dy < 64 || dy < Math.abs(to.clientX - from.clientX) * 1.5) return;
        setRefreshing(true);
        setError(false);
        void Promise.resolve().then(onRefresh).catch(() => setError(true)).finally(() => setRefreshing(false));
      }}>
      <div className={"cui-content " + contentClassName}>
        {refreshing && <StatusView>正在刷新…</StatusView>}
        {error && <StatusView error>刷新失败，请重新下拉</StatusView>}
        {children}
      </div>
    </div>
    {bottomActions && <BottomActions>{bottomActions}</BottomActions>}
  </div>;
}

/** 图片由使用方提供，沿用各端的产品图缓存与回退策略。 */
export function DeviceIdentityCard({name, product, image, online}: {
  name: string; product: string; image: ReactNode; online?: boolean;
}) {
  return <div className="cui-card cui-identity">
    <div className="cui-avatar">{image}</div>
    <div><h2>{name}</h2><p>{product}</p>
      <span data-online={online}>{online == null ? "尚未同步" : online ? "在线" : "离线"}</span>
    </div>
  </div>;
}

/** 同一组共享卡片，分隔线随行内图标和文字起点变化。 */
export function SettingsGroup({title, children, className = ""}: {title: string; children: ReactNode; className?: string}) {
  return <section className="cui-group"><h2>{title}</h2><div className={"cui-card " + className}>{children}</div></section>;
}

interface RowLabel {
  label: string;
  icon?: LucideIcon;
  iconElement?: ReactNode;
  summary?: ReactNode;
}
export interface SettingRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">, RowLabel {
  trailing?: ReactNode;
  danger?: boolean;
}

/** 按钮透传焦点和事件，支持作为其他对话框组件的触发器。 */
export const SettingRow = forwardRef<HTMLButtonElement, SettingRowProps>(function SettingRow(
  {label, icon: Icon, iconElement, summary, trailing, danger, className = "", ...rest}, ref
) {
  const hasSummary = summary != null && summary !== false && summary !== "";
  return <button {...rest} type="button" ref={ref} data-danger={danger || undefined}
    data-summary={hasSummary || undefined} className={"cui-row " + className}>
    {(Icon || iconElement != null) && <span className="cui-icon" aria-hidden="true">{iconElement ?? (Icon && <Icon/>)}</span>}
    <span className="cui-label">{label}{hasSummary && <small>{summary}</small>}</span>
    {trailing !== undefined ? <span className="cui-value">{trailing}</span> : !danger && <ChevronRight className="cui-chevron" aria-hidden="true"/>}
  </button>;
});

/** 导航入口固定使用进入箭头，选项和直接操作可显式传 null 留空。 */
export function NavigationRow(props: Omit<SettingRowProps, "trailing" | "danger">) {
  return <SettingRow {...props}/>;
}

/** 只读信息和操作分开，复制按钮不嵌套在另一个按钮里。 */
export function InformationRow({label, value, action}: {label: string; value: ReactNode; action?: ReactNode}) {
  return <div className="cui-row cui-info"><span>{label}</span><span className="cui-value">{value}</span>{action}</div>;
}

/** 未知状态保留文本，避免把尚未上报的值当作关闭。 */
export function SwitchRow({checked, onChange, disabled, ...row}: RowLabel & {
  checked?: boolean; onChange: (value: boolean) => unknown; disabled?: boolean;
}) {
  const {pending, error, send} = useIntent(onChange);
  if (checked == null) return <SettingRow {...row} disabled trailing="尚未同步"/>;
  return <SettingRow {...row} role="switch" aria-checked={checked} disabled={disabled || pending !== undefined}
    aria-busy={pending !== undefined} summary={error ? <span role="alert">{error}</span> : pending !== undefined ? "等待设备确认…" : row.summary}
    onClick={() => send(!checked)} trailing={<span className="cui-switch" aria-hidden="true"/>}/>;
}

/** 值由调用方确认，选择项只负责展示当前值和提交意图。 */
export function SelectRow({options, value, onChange, disabled, ...row}: RowLabel & {
  options: readonly Option[]; value?: SettingValue; onChange: (value: SettingValue) => unknown; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const {pending, error, send} = useIntent(onChange);
  // 暂时禁用也应结束本次选择，重新联网时等待用户再次点击。
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  return <>
    <SettingRow {...row} aria-haspopup="dialog" aria-expanded={open && !disabled} disabled={disabled} aria-disabled={disabled || pending !== undefined}
      aria-busy={pending !== undefined}
      summary={<>{options.find(option => option.value === value)?.label ?? "尚未同步"}
        {pending !== undefined && " · 等待设备确认…"}{error && <span role="alert">{error}</span>}</>} onClick={() => { if (pending === undefined) setOpen(true); }}/>
    <BottomSheet open={open && !disabled} onOpenChange={setOpen} title={row.label}>
      <div className="cui-card">{options.map((option, index) =>
        <SettingRow key={index} label={option.label} aria-pressed={option.value === value}
          trailing={option.value === value ? <Check aria-hidden="true"/> : null}
          onClick={() => { setOpen(false); if (!disabled && option.value !== value) send(option.value); }}/>)}</div>
    </BottomSheet>
  </>;
}

/** 输入框与标签、错误说明一一对应，保留业务侧原有输入约束。 */
export function TextField({label, error, id, ...props}: InputHTMLAttributes<HTMLInputElement> & {label: string; error?: string}) {
  const generated = useId();
  const inputId = id ?? generated;
  return <div className="cui-field"><label htmlFor={inputId}>{label}</label>
    <input {...props} id={inputId} aria-invalid={!!error} aria-describedby={error ? inputId+"-error" : props["aria-describedby"]}/>
    {error && <small id={inputId+"-error"} role="alert">{error}</small>}</div>;
}

export function ActionButton({variant = "primary", busy, disabled, className = "", ...props}:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger"; busy?: boolean }) {
  return <button type="button" {...props} className={"cui-button " + className} data-variant={variant}
    aria-busy={busy || undefined} disabled={busy || disabled}/>;
}

/** 由页面提供系统返回订阅；浮层后注册，优先消费当前返回操作。 */
export const SettingsBack = createContext<((handle: () => boolean) => () => void) | undefined>(undefined);

interface OverlayProps {
  container?: HTMLElement;
  className?: string;
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string;
  trigger?: ReactNode; busy?: boolean; children?: ReactNode;
}

/** 受控弹层保留触发位置，异步提交期间不允许误关闭。 */
function Overlay({open, onOpenChange, title, description, children, trigger, busy, sheet, className, container}: OverlayProps & {sheet?: boolean}) {
  const previous = useRef<HTMLElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLTemplateElement | null>(null);
  const subscribe = useContext(SettingsBack);
  useEffect(() => {
    if (open) return subscribe?.(() => { if (!busy) onOpenChange(false); return true; });
  }, [open, busy, subscribe, onOpenChange]);
  // 自动选择当前实例的主题根，避免修改 body，在多个控制台并存时仍可独立切换主题。
  const target = container ?? anchor?.closest<HTMLElement>("[data-cui-theme]") ?? anchor?.parentElement;
  return <><template ref={setAnchor}/><Dialog.Root open={open} onOpenChange={next => { if (!busy) onOpenChange(next); }}>
    {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
    {anchor && <Dialog.Portal container={target}>
      <Dialog.Overlay className="cui-overlay"/>
      <Dialog.Content className={(sheet ? "cui-panel cui-sheet" : "cui-panel") + (className ? " " + className : "")}
        role={sheet ? "dialog" : "alertdialog"}
        {...(!description ? {"aria-describedby": undefined} : {})}
        onOpenAutoFocus={() => { previous.current = document.activeElement as HTMLElement | null; }}
        onCloseAutoFocus={e => {
          if (!trigger && previous.current?.isConnected) { e.preventDefault(); previous.current.focus(); }
        }}
        onPointerDownOutside={e => { if (busy || !sheet) e.preventDefault(); }}
        onEscapeKeyDown={e => { if (busy) e.preventDefault(); }}>
        <div className="cui-panel-heading"><Dialog.Title>{title}</Dialog.Title>
          {sheet && <Dialog.Close disabled={busy} aria-label="关闭"><X aria-hidden="true"/></Dialog.Close>}</div>
        {description && <Dialog.Description>{description}</Dialog.Description>}
        {children}
      </Dialog.Content>
    </Dialog.Portal>}
  </Dialog.Root></>;
}

export function BottomSheet(props: OverlayProps) {
  return <Overlay {...props} sheet/>;
}

/** 不自动关闭。调用方在业务成功后关闭，失败时可展示错误并再次提交。 */
export function ConfirmDialog({confirmLabel, onConfirm, cancelLabel = "取消", danger, confirmDisabled, error, ...props}:
  Omit<OverlayProps, "children"> & {description: string; confirmLabel: string; onConfirm: () => void;
    cancelLabel?: string; danger?: boolean; confirmDisabled?: boolean; error?: string}) {
  return <Overlay {...props}>
    {error && <StatusView error>{error}</StatusView>}
    <div className="cui-buttons">
      <ActionButton variant="secondary" disabled={props.busy} onClick={() => props.onOpenChange(false)}>{cancelLabel}</ActionButton>
      <ActionButton variant={danger ? "danger" : "primary"} busy={props.busy} disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</ActionButton>
    </div>
  </Overlay>;
}

export function StatusView({children, error, onRetry}: {children: ReactNode; error?: boolean; onRetry?: () => void}) {
  return <div className="cui-status" role={error ? "alert" : "status"}>{children}
    {onRetry && <ActionButton variant="secondary" onClick={onRetry}>重试</ActionButton>}</div>;
}

/** 数值输入允许清空草稿，提交时由表单使用原生值域和步长校验。 */
export function NumberField(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {label: string; error?: string}) {
  return <TextField inputMode="decimal" {...props} type="number"/>;
}

/** 时间使用本地时刻字符串，不隐式转换时区。 */
export function TimeField(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {label: string; error?: string}) {
  return <TextField {...props} type="time"/>;
}

/** 起止顺序与跨日规则交由产品判定。 */
export function TimeRangeField({label, value, onChange, disabled, error}: {
  label: string; value: readonly [string, string]; onChange: (value: [string, string]) => void; disabled?: boolean; error?: string;
}) {
  return <fieldset className="cui-time-range" disabled={disabled}>
    <legend>{label}</legend>
    <TimeField label="开始时间" value={value[0]} onChange={e => onChange([e.target.value, value[1]])}/>
    <TimeField label="结束时间" value={value[1]} onChange={e => onChange([value[0], e.target.value])}/>
    {error && <StatusView error>{error}</StatusView>}
  </fieldset>;
}

/** 置于滚动区域之后，避免按钮遮挡最后一行或系统安全区。 */
export function BottomActions({children}: {children: ReactNode}) {
  return <div className="cui-buttons cui-bottom-actions">{children}</div>;
}
