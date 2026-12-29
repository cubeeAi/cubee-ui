import { createContext, forwardRef, useContext, useEffect, useId, useRef, useState } from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, Ref, RefObject, Touch } from "react";
import * as Radix from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Check, X, LoaderCircle, Eye, EyeOff, CircleAlert, CloudOff, LockKeyhole, Info, RefreshCw, WifiOff } from "lucide-react";
import type { Option, SettingValue } from "./index.js";

import { controlLabels, isLocked, type ControlStatus } from "./shared.js";
/** 产品画布和全屏媒体等需要自定义布局时共用 Radix 的模态焦点管理。 */
export { Radix as DialogParts };
export * from "./shared.js";
export * from "./controls.js";
export * from "./datetime.js";
export * from "./feedback.js";
export * from "./icons.js";
export * from "./product.js";
export * from "./toast.js";
export * from "./live-player.js";
import { useIntent } from "./intent.js";

export { DeviceInfoGroups, WifiInformationRow } from "./info-groups.js";
export { SliderRow, type SliderRowProps } from "./slider.js";
export { DeviceSettingsPage, type DeviceSettingsPageProps, type ProductPage, type ProductPageProps } from "./device-settings.js";
export { SettingsFields, type SettingsFieldsProps } from "./fields.js";

export interface SettingsPageProps {
  title?: string;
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

/** 页面与设置页使用同一导航栏，左右槽位为长标题保留居中空间。 */
export function Header({title, onBack, backLabel = "返回", backAriaLabel, headerActions}:
  Pick<SettingsPageProps, "title" | "onBack" | "backLabel" | "backAriaLabel" | "headerActions">) {
  return <header className="cui-header">
      {onBack ? <button type="button" className="cui-back" onClick={onBack} aria-label={backAriaLabel}>
        <ChevronLeft aria-hidden="true"/><span>{backLabel}</span></button> : <span/>}
      {title ? <h1>{title}</h1> : <span/>}<div className="cui-actions">{headerActions}</div>
    </header>;
}

/** 保持单一滚动区域，只在顶部纵向下拉时触发宿主刷新。 */
export function SettingsPage({title, children, onBack, backLabel = "返回", backAriaLabel,
  headerActions, bottomActions, className = "", contentClassName = "", scrollRef, onRefresh}: SettingsPageProps) {
  const start = useRef<Touch | undefined>(undefined);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  return <div className={"cui-page " + className}>
    <Header {...{onBack, backLabel, backAriaLabel, title, headerActions}}/>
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
        {refreshing && <StatusView status="loading">正在刷新…</StatusView>}
        {error && <StatusView status="error">刷新失败，请重新下拉</StatusView>}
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
    <div><h2>{name}</h2><p>{product}</p></div>
    <span data-online={online}>{online == null ? "尚未同步" : online ? "在线" : <><WifiOff size={16} aria-hidden/>离线</>}</span>
  </div>;
}

/** 同一组共享卡片，分隔线随行内图标和文字起点变化。 */
export function SettingsGroup({title, children, className = ""}: {title: string; children: ReactNode; className?: string}) {
  return <section className="cui-group"><h2>{title}</h2><div className={"cui-card " + className}>{children}</div></section>;
}

interface RowLabel {
  label: string;
  icon?: ReactNode;
  description?: ReactNode;
}
export interface SettingRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">, RowLabel {
  trailing?: ReactNode;
  danger?: boolean;
}

/** 按钮透传焦点和事件，支持作为其他对话框组件的触发器。 */
export const SettingRow = forwardRef<HTMLButtonElement, SettingRowProps>(function SettingRow(
  {label, icon, description, trailing, danger, className = "", ...rest}, ref
) {
  const hasSummary = description != null && description !== false && description !== "";
  return <button {...rest} type="button" ref={ref} data-danger={danger || undefined}
    data-summary={hasSummary || undefined} className={"cui-row " + className}>
    {icon && <span className="cui-icon" aria-hidden="true">{icon}</span>}
    <span className="cui-label"><span>{label}</span>{hasSummary && <small>{description}</small>}</span>
    {trailing !== undefined ? <span className="cui-value">{trailing}</span> : !danger && <ChevronRight className="cui-chevron" aria-hidden="true"/>}
  </button>;
});

/** 导航入口固定使用进入箭头，选项和直接操作可显式传 null 留空。 */
export function NavigationRow(props: Omit<SettingRowProps, "trailing" | "danger">) {
  return <SettingRow {...props}/>;
}

/** 只读信息和操作分开，复制按钮不嵌套在另一个按钮里。 */
export function InformationRow({label, value, action, missing = value == null}: {label: string; value: ReactNode; action?: ReactNode; missing?: boolean}) {
  return <div className="cui-row cui-info" data-missing={missing || undefined}><span>{label}</span><span className="cui-value">{value ?? "尚未同步"}</span>{action}</div>;
}

interface DeviceRowProps extends RowLabel {
  disabled?: boolean;
  readOnly?: boolean;
  status?: ControlStatus;
  error?: string;
}

/** 未上报时不生成 false。等待和失败保留设备已确认的开关状态。 */
export function SwitchRow({value, onChange, disabled, readOnly, status, error, ...row}: DeviceRowProps & {
  value?: boolean | null; onChange: (value: boolean) => unknown;
}) {
  const intent = useIntent(onChange);
  if (value == null) return <SettingRow {...row} disabled data-missing trailing="尚未同步"/>;
  const loading = intent.pending !== undefined || status === "pending" || status === "submitting" || status === "syncing";
  const reason = error || intent.error;
  return <SettingRow {...row} role="switch" aria-checked={value}
    disabled={disabled || readOnly || loading || isLocked(status)} aria-busy={loading}
    description={reason ? <span role="alert">{reason}</span> :
      (status && controlLabels[status]) || (loading ? controlLabels.pending : readOnly ? "仅可查看" : row.description)}
    onClick={() => intent.send(!value)} trailing={<span className="cui-switch" aria-hidden="true"/>}/>;
}

/** 列表选项保留状态语义与尾部勾选，避免把未选项表示为导航。 */
export function OptionRow({selected, ...row}: Omit<SettingRowProps,"trailing" | "danger"> & {selected: boolean}) {
  return <SettingRow {...row} aria-pressed={selected} trailing={selected ? <Check aria-hidden="true"/> : null}/>;
}

/** 值由调用方确认，面板仅提交选择意图。撤权或断线时关闭，恢复时不自动打开。 */
export function SelectRow({options, value, onChange, disabled, readOnly, status, error, ...row}: DeviceRowProps & {
  options: readonly (Option & {disabled?: boolean})[]; value?: SettingValue | null;
  onChange: (value: SettingValue) => unknown;
}) {
  const [open, setOpen] = useState(false);
  const intent = useIntent(onChange);
  const locked = disabled || readOnly || isLocked(status) || intent.pending !== undefined;
  const reason = error || intent.error;
  const hint = (status && controlLabels[status]) || (intent.pending !== undefined ? controlLabels.pending : readOnly ? "仅可查看" : "");
  useEffect(() => { if (locked) setOpen(false); }, [locked]);
  return <>
    <SettingRow {...row} aria-haspopup="dialog" aria-expanded={open && !locked} disabled={locked}
      aria-busy={intent.pending !== undefined || status === "pending"}
      description={reason ? <span role="alert">{reason}</span> :
        <>{options.find(option => option.value === value)?.label ?? "尚未同步"}{hint && " · " + hint}</>} onClick={() => setOpen(true)}/>
    <BottomSheet open={open && !locked} onOpenChange={setOpen} title={row.label}>
      <div className="cui-card">{options.map((option, index) =>
        <OptionRow key={index} label={option.label} disabled={option.disabled} selected={option.value === value}
          onClick={() => { setOpen(false); if (!locked && option.value !== value) intent.send(option.value); }}/>)}</div>
    </BottomSheet>
  </>;
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  description?: string;
  /** 标签旁的状态说明，例如只读原因。 */
  hint?: ReactNode;
  suffix?: ReactNode;
}

/** 输入保留原生事件、校验及自动填充，说明和错误与字段关联。 */
export function TextField({label, description, hint, error, suffix, id, ...props}: TextFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const state = hint ?? (props.readOnly ? "只读" : undefined);
  const help = [props["aria-describedby"], state && inputId+"-state", description && inputId+"-hint", error && inputId+"-error"].filter(Boolean).join(" ");
  return <div className="cui-field">
    <div className="cui-field-label"><label htmlFor={inputId}>{label}</label>
      {state && <small id={inputId+"-state"}>{state}</small>}</div>
    <div className="cui-input">
      <input {...props} id={inputId} aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={help || undefined}/>
      {suffix}
    </div>
    {description && <span id={inputId+"-hint"}>{description}</span>}
    {error && <small id={inputId+"-error"} role="alert"><CircleAlert size={16} aria-hidden/>{error}</small>}</div>;
}

/** 显隐只改变输入框类型，保留值和浏览器的密码管理能力。 */
export function PasswordField(props: Omit<TextFieldProps, "type" | "suffix">) {
  const [shown, setShown] = useState(false);
  return <TextField {...props} type={shown ? "text" : "password"} suffix={
    <Button variant="text" disabled={props.disabled} aria-label={shown ? "隐藏密码" : "显示密码"}
      icon={shown ? <EyeOff/> : <Eye/>} onClick={() => setShown(v => !v)}/>}/>;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "text" | "outline";
  loading?: boolean;
  icon?: ReactNode;
}

/** 文案由调用方提供，等待期间只显示一枚进度图标，不改写文案。 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {variant = "primary", loading, disabled, className = "", children, icon, ...props}, ref
) {
  return <button type="button" {...props} ref={ref} className={"cui-button " + className} data-variant={variant}
    aria-busy={loading || props["aria-busy"]} disabled={loading || disabled}>
    {loading ? <LoaderCircle className="cui-wait" size={18} aria-hidden/> : icon}{children}
  </button>;
});

/** 由页面提供系统返回订阅；浮层后注册，优先消费当前返回操作。 */
export const SettingsBack = createContext<((handle: () => boolean) => () => void) | undefined>(undefined);

export interface OverlayProps {
  container?: HTMLElement;
  className?: string;
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string;
  trigger?: ReactNode; loading?: boolean; children?: ReactNode;
}

/** 受控弹层保留触发位置，异步提交期间不允许误关闭。 */
function Overlay({open, onOpenChange, title, description, children, trigger, loading, sheet, cancelRef, className, container}:
  OverlayProps & {sheet?: boolean; cancelRef?: RefObject<HTMLButtonElement>}) {
  const previous = useRef<HTMLElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLTemplateElement | null>(null);
  const subscribe = useContext(SettingsBack);
  useEffect(() => {
    if (open) return subscribe?.(() => { if (!loading) onOpenChange(false); return true; });
  }, [open, loading, subscribe, onOpenChange]);
  // 自动选择当前实例的主题根，避免修改 body，在多个控制台并存时仍可独立切换主题。
  const target = container ?? anchor?.closest<HTMLElement>("[data-cui-theme]") ?? anchor?.parentElement;
  return <><template ref={setAnchor}/><Radix.Root open={open} onOpenChange={next => { if (!loading) onOpenChange(next); }}>
    {trigger && <Radix.Trigger asChild>{trigger}</Radix.Trigger>}
    {anchor && <Radix.Portal container={target}>
      <Radix.Overlay className="cui-overlay"/>
      <Radix.Content className={(sheet ? "cui-panel cui-sheet" : "cui-panel") + (className ? " " + className : "")}
        role={cancelRef ? "alertdialog" : "dialog"}
        {...(!description ? {"aria-describedby": undefined} : {})}
        onOpenAutoFocus={e => {
          previous.current = document.activeElement as HTMLElement | null;
          // 确认框优先落在安全操作。其他弹层保留 Radix 的默认焦点顺序。
          if (cancelRef?.current && !cancelRef.current.disabled) {
            e.preventDefault();
            cancelRef.current.focus();
          }
        }}
        onCloseAutoFocus={e => {
          if (!trigger && previous.current?.isConnected) { e.preventDefault(); previous.current.focus(); }
        }}
        onPointerDownOutside={e => { if (loading || !sheet) e.preventDefault(); }}
        onEscapeKeyDown={e => { if (loading) e.preventDefault(); }}>
        <div className="cui-panel-heading"><Radix.Title>{title}</Radix.Title>
          {(!loading || sheet) && <Radix.Close disabled={loading} aria-label="关闭"><X aria-hidden="true"/></Radix.Close>}</div>
        {description && <Radix.Description>{description}</Radix.Description>}
        {children}
      </Radix.Content>
    </Radix.Portal>}
  </Radix.Root></>;
}

/** 自定义正文与操作区，沿用同一模态焦点与返回语义。 */
export function Dialog(props: OverlayProps) {
  return <Overlay {...props}/>;
}

/** 手机使用底部面板，宽屏切换居中布局。 */
export function BottomSheet(props: OverlayProps) {
  return <Overlay {...props} sheet/>;
}

/** 默认聚焦取消，提交中保留双按钮布局。调用方在业务成功后关闭，失败时可展示错误并再次提交。 */
export function ConfirmDialog({confirmLabel, onConfirm, cancelLabel = "取消", danger, confirmDisabled, error, ...props}:
  Omit<OverlayProps, "children"> & {description: string; confirmLabel: string; onConfirm: () => void;
    cancelLabel?: string; danger?: boolean; confirmDisabled?: boolean; error?: string}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return <Overlay {...props} cancelRef={cancelRef}>
    {error && <small role="alert">{error}</small>}
    <div className="cui-buttons">
      <Button ref={cancelRef} variant="secondary" disabled={props.loading} onClick={() => props.onOpenChange(false)}>{cancelLabel}</Button>
      <Button variant={danger ? "danger" : "primary"} loading={props.loading} disabled={confirmDisabled}
        onClick={props.open ? onConfirm : undefined}>{confirmLabel}</Button>
    </div>
  </Overlay>;
}

/** 区分加载、空内容、离线、无权限和失败。是否允许重试由调用方决定。 */
export function StatusView({children, status = "empty", onRetry, action}: {
  children: ReactNode; status?: "loading" | "empty" | "error" | "offline" | "denied" | "syncing"; onRetry?: () => void; action?: ReactNode;
}) {
  const Glyph = {loading: LoaderCircle, empty: Info, error: CircleAlert, offline: CloudOff, denied: LockKeyhole, syncing: RefreshCw}[status];
  return <div className="cui-status" role={status === "error" ? "alert" : "status"}>
    <Glyph size={28} className={Glyph === LoaderCircle || Glyph === RefreshCw ? "cui-wait" : undefined} aria-hidden/>{children}
    {onRetry && <Button variant="secondary" onClick={onRetry}>重试</Button>}{action}</div>;
}

/** 数值输入允许清空草稿，提交时由表单使用原生值域和步长校验。 */
export function NumberField({unit, ...props}: Omit<TextFieldProps, "type" | "suffix"> & {unit?: string}) {
  return <TextField inputMode="decimal" {...props} suffix={unit && <span>{unit}</span>} type="number"/>;
}

/** 时间使用本地时刻字符串，不隐式转换时区。 */
export function TimeField(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {label: string; error?: string}) {
  return <TextField {...props} type="time"/>;
}

/** 起止顺序与跨日规则交由产品判定。 */
export function TimeRangeField({label, value, onChange, disabled, error}: {
  label: string; value: readonly [string, string]; onChange: (value: [string, string]) => void; disabled?: boolean; error?: string;
}) {
  const errorId = useId();
  return <fieldset className="cui-time-range" disabled={disabled} aria-describedby={error ? errorId : undefined}>
    <legend>{label}</legend>
    <TimeField label="开始时间" value={value[0]} onChange={e => onChange([e.target.value, value[1]])}/>
    <TimeField label="结束时间" value={value[1]} onChange={e => onChange([value[0], e.target.value])}/>
    {error && <small id={errorId} role="alert">{error}</small>}
  </fieldset>;
}

/** 置于滚动区域之后，避免按钮遮挡最后一行或系统安全区。 */
export function BottomActions({children}: {children: ReactNode}) {
  return <div className="cui-buttons cui-bottom-actions">{children}</div>;
}
