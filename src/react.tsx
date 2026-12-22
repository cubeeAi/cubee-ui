import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, Ref, Touch } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Check, X, type LucideIcon } from "lucide-react";
import type { Option, SettingValue } from "./index.js";

export { SettingsFields, type SettingsFieldsProps } from "./fields.js";

export interface SettingsPageProps {
  title: string;
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  backAriaLabel?: string;
  headerActions?: ReactNode;
  className?: string;
  contentClassName?: string;
  scrollRef?: Ref<HTMLDivElement>;
  onRefresh?: () => Promise<unknown>;
}

/** 保持单一滚动区域，只在顶部纵向下拉时触发宿主刷新。 */
export function SettingsPage({title, children, onBack, backLabel = "返回", backAriaLabel,
  headerActions, className = "", contentClassName = "", scrollRef, onRefresh}: SettingsPageProps) {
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
    {trailing != null ? <span className="cui-value">{trailing}</span> : !danger && <ChevronRight className="cui-chevron" aria-hidden="true"/>}
  </button>;
});

/** 只读信息和操作分开，复制按钮不嵌套在另一个按钮里。 */
export function InformationRow({label, value, action}: {label: string; value: ReactNode; action?: ReactNode}) {
  return <div className="cui-row cui-info"><span>{label}</span><span className="cui-value">{value}</span>{action}</div>;
}

/** 未知状态保留文本，避免把尚未上报的值当作关闭。 */
export function SwitchRow({checked, onChange, disabled, ...row}: RowLabel & {
  checked?: boolean; onChange: (value: boolean) => void; disabled?: boolean;
}) {
  if (checked == null) return <SettingRow {...row} disabled trailing="尚未同步"/>;
  return <SettingRow {...row} role="switch" aria-checked={checked} disabled={disabled}
    onClick={() => onChange(!checked)} trailing={<span className="cui-switch" aria-hidden="true"/>}/>;
}

/** 值由调用方确认，选择项只负责展示当前值和提交意图。 */
export function SelectRow({options, value, onChange, disabled, ...row}: RowLabel & {
  options: readonly Option[]; value?: SettingValue; onChange: (value: SettingValue) => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // 暂时禁用也应结束本次选择，重新联网时等待用户再次点击。
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  return <>
    <SettingRow {...row} aria-haspopup="dialog" aria-expanded={open && !disabled} disabled={disabled}
      summary={options.find(option => option.value === value)?.label ?? "尚未同步"} onClick={() => setOpen(true)}/>
    <BottomSheet open={open && !disabled} onOpenChange={setOpen} title={row.label}>
      <div className="cui-card">{options.map((option, index) =>
        <SettingRow key={index} label={option.label} aria-pressed={option.value === value}
          trailing={option.value === value ? <Check aria-hidden="true"/> : null}
          onClick={() => { setOpen(false); if (option.value !== value) onChange(option.value); }}/>)}</div>
    </BottomSheet>
  </>;
}

/** 拖动只修改草稿，点击应用才提交一次。实际值或取值范围变化会丢弃过期草稿。 */
export function SliderRow(props: RowLabel & {
  value?: number; min: number; max: number; step?: number; unit?: string; disabled?: boolean; onApply: (v: number) => void;
}) {
  const { value, min, max, step } = props;
  if (value == null || !Number.isFinite(value) || value < min || value > max)
    return <SettingRow label={props.label} icon={props.icon} disabled trailing="尚未同步"/>;
  return <SliderDraft key={[value,min,max,step].join(":")} {...props} value={value}/>;
}

function SliderDraft({label, value, min, max, step = 1, unit = "", onApply, disabled, icon: Icon}: {
  label: string; icon?: LucideIcon; value: number; min: number; max: number; step?: number;
  unit?: string; disabled?: boolean; onApply: (v: number) => void;
}) {
  const [draft, setDraft] = useState(value);
  const id = useId();
  return <div className="cui-row cui-slider">
    {Icon && <span className="cui-icon"><Icon aria-hidden="true"/></span>}
    <div className="cui-label"><label htmlFor={id}>{label} · {draft}{unit}</label>
      <input id={id} type="range" min={min} max={max} step={step} value={draft} disabled={disabled}
        aria-valuetext={draft + unit} onChange={e => setDraft(e.target.valueAsNumber)}/>
      {draft !== value && <div className="cui-apply"><small>当前 {value}{unit}</small>
        <ActionButton disabled={disabled} onClick={() => onApply(draft)}>应用</ActionButton></div>}
    </div>
  </div>;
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

interface OverlayProps {
  className?: string;
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string;
  trigger?: ReactNode; busy?: boolean; children?: ReactNode;
}

/** 受控弹层保留触发位置，异步提交期间不允许误关闭。 */
function Overlay({open, onOpenChange, title, description, children, trigger, busy, sheet, className}: OverlayProps & {sheet?: boolean}) {
  const previous = useRef<HTMLElement | null>(null);
  return <Dialog.Root open={open} onOpenChange={next => { if (!busy) onOpenChange(next); }}>
    {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
    <Dialog.Portal>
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
    </Dialog.Portal>
  </Dialog.Root>;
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
