import { useRef, type ReactNode } from "react";
import { CalendarClock, ChevronRight, History, LoaderCircle, Play, Search, Settings, ShieldCheck, ShieldX, Video, VideoOff, Volume2, X, CircleCheck } from "lucide-react";
import { BottomSheet, Button, SettingRow } from "./react.js";
import { SelectMenu, type SelectMenuProps } from "./controls-mode.js";
import { InlineNotice } from "./feedback-progress.js";
import { useValue, type Appearance, type Tone, type ValueProps } from "./shared.js";

interface SearchProps extends Appearance, ValueProps<string> {
  label: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  onConfirm?: (query: string) => void;
}

/** 受控关键词在查询中保留，中文输入法选词时不触发回车搜索。 */
export function SearchBar(props: SearchProps) {
  const {label, placeholder, disabled, readOnly, loading, onConfirm, className = "", style} = props;
  const [value, change] = useValue(props, "");
  const input = useRef<HTMLInputElement>(null);
  const Icon = loading ? LoaderCircle : Search;
  return <div className={"cui-search " + className} style={style} aria-busy={loading} data-disabled={disabled || undefined}>
    <Icon aria-hidden="true" className={loading ? "cui-wait" : undefined}/>
    <input ref={input} type="search" enterKeyHint="search" aria-label={label} placeholder={placeholder ?? label}
      disabled={disabled} readOnly={readOnly} value={value} onChange={event => change(event.currentTarget.value)}
      onKeyDown={event => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing || !onConfirm) return;
        event.preventDefault();
        if (!loading && !readOnly) onConfirm(value);
      }}/>
    {value !== "" && !readOnly && <button type="button" aria-label="清空搜索" disabled={disabled} onClick={() => {
      change(""); input.current?.focus();
    }}><X aria-hidden="true"/></button>}
  </div>;
}

interface ActionSheetProps extends Appearance {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly {label: string; icon?: ReactNode; danger?: boolean; disabled?: boolean; onClick: () => void}[];
  loading?: boolean;
  loadingLabel?: string;
  cancelLabel?: string;
  trigger?: ReactNode;
}

/** 选择后由业务决定是否进入确认、请求或关闭，避免处理失败时丢失现场。 */
export function ActionSheet({title, open, onOpenChange, items, loading, trigger, cancelLabel = "取消",
  loadingLabel = "正在处理…", className = "", style}: ActionSheetProps) {
  return <BottomSheet open={open} onOpenChange={onOpenChange} title={title} trigger={trigger} loading={loading}>
    <div className={"cui-sheet-actions " + className} style={style} aria-busy={loading}>
      {items.map(({label, danger, icon, disabled, onClick}, index) =>
        <SettingRow key={index} label={label} icon={icon} danger={danger} disabled={loading || disabled}
          trailing={null} onClick={onClick}/>)}
      {loading && loadingLabel && <InlineNotice status="loading">{loadingLabel}</InlineNotice>}
      <Button variant="secondary" disabled={loading} onClick={() => onOpenChange(false)}>{cancelLabel}</Button>
    </div>
  </BottomSheet>;
}

export interface MessageRowProps extends Appearance {
  label: string;
  description?: string;
  icon?: ReactNode;
  time?: string;
  actionLabel?: string;
  image?: ReactNode;
  unread: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** 收件箱整行打开。红点只跟随已确认的阅读状态，处理入口与阅读状态相互独立。 */
export function MessageRow({label, description, icon, time, actionLabel, image, unread, disabled, onClick,
  className = "", style}: MessageRowProps) {
  return <button type="button" className={"cui-row cui-message " + className} style={style}
    disabled={disabled} onClick={onClick}>
    {icon && <span className="cui-icon" aria-hidden="true">{icon}</span>}
    <span className="cui-label">
      <span className="cui-message-heading">
        <span>{label}{unread && <span className="cui-message-dot" role="img" aria-label="未读"/>}</span>
        {time && <span className="cui-message-time">{time}</span>}
        {actionLabel && <span className="cui-message-action">{actionLabel}</span>}
      </span>
      {description && <small>{description}</small>}
    </span>
    {image && <span className="cui-message-image">{image}</span>}
  </button>;
}

interface MediaProps extends Appearance {
  label: string;
  description?: ReactNode;
  thumbnail?: ReactNode;
  duration?: string;
  status?: "ready" | "playing" | "event" | "loading";
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** 事件可点开详情但无播放标识。视频是否可操作由回调和状态共同决定，与缩略图无关。 */
export function MediaListItem({label, description, thumbnail, duration, status = "ready", selected,
  disabled, onClick, className = "", style}: MediaProps) {
  const Tag = onClick ? "button" : "div";
  const event = status === "event", loading = status === "loading";
  const Icon = loading ? LoaderCircle : event ? VideoOff : Video;
  const Marker = selected ? CircleCheck : status === "playing" ? Volume2 : Play;
  return <Tag className={"cui-media-item " + className} style={style}
    {...(onClick ? {type: "button" as const, disabled: disabled || loading, onClick, "aria-pressed": selected} : {})}
    aria-current={status === "playing" ? "true" : undefined} aria-busy={loading} data-selected={selected || undefined}>
    <span className="cui-media-thumb">
      {thumbnail ?? <Icon aria-hidden="true" className={loading ? "cui-wait" : undefined}/>}
      {!event && !loading && duration && <span>{duration}</span>}
    </span>
    <span className="cui-fb-copy"><strong>{label}</strong>{description != null && <small>{description}</small>}</span>
    {!loading && (selected || (!event && (onClick || status === "playing"))) &&
      <Marker aria-label={selected ? "已选" : status === "playing" ? "正在播放" : "播放"}/>}
  </Tag>;
}

interface MetricProps extends Appearance {
  label: string;
  value?: number | string | null;
  unit?: string;
  description?: ReactNode;
  icon?: ReactNode;
  missing?: string;
}

/** 缺测时不附带单位，零和已格式化的小数保持原样。过期时间由调用方传入。 */
export function Metric({label, value, unit, description, icon, missing = "尚未同步", className = "", style}: MetricProps) {
  const known = typeof value === "string" ? !!value.trim() : Number.isFinite(value);
  return <div className={"cui-metric " + className} style={style}>
    <span>{icon}{label}</span>
    {known ? <span><strong>{value}</strong>{unit}</span> : <span>{missing}</span>}
    {description != null && <small>{description}</small>}
  </div>;
}

type PickerProps = Pick<SelectMenuProps<string>, "options" | "value" | "defaultValue" | "onChange" | "readOnly" |
  "disabled" | "className" | "style"> & {label?: string};

interface ScopeProps extends PickerProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onManage?: () => void;
  manageLabel?: string;
}

/** 选择范围仅影响筛选。管理操作走独立回调，避免误改设备归属。 */
export function ScopePicker({label = "设备范围", onManage, manageLabel = "家庭管理", open, defaultOpen,
  onOpenChange, ...props}: ScopeProps) {
  const [visible, show] = useValue({value: open, defaultValue: defaultOpen, onChange: onOpenChange}, false);
  const trigger = useRef<HTMLButtonElement>(null);
  return <SelectMenu {...props} className={"cui-scope " + (props.className ?? "")} variant="compact" label={label} open={visible} onOpenChange={show} triggerRef={trigger}
    footer={onManage && <button type="button" className="cui-scope-manage" onClick={() => {
      show(false); trigger.current?.focus(); onManage();
    }}><Settings aria-hidden="true"/>{manageLabel}<ChevronRight aria-hidden="true"/></button>}/>;
}

/** 日期和时刻编辑器通过插槽组合。有效期预设、到期校验和设备时区由分享业务提供。 */
export function ShareExpiry({label = "访问截止", children, error, description, className = "", style, ...props}:
  PickerProps & {children?: ReactNode; error?: string; description?: ReactNode}) {
  return <div className={"cui-expiry " + className} style={style} data-readonly={props.readOnly || undefined}>
    <SelectMenu {...props} label={label}/>
    {children && <fieldset aria-invalid={!!error} disabled={props.disabled || props.readOnly} aria-label={label}><CalendarClock aria-hidden="true"/>{children}</fieldset>}
    {error ? <small role="alert">{error}</small> : description && <small>{description}</small>}
  </div>;
}

interface AccessProps extends Appearance {
  label: string;
  description?: ReactNode;
  status: "allowed" | "denied" | "expired" | "checking" | "revoked";
  statusLabel?: string;
}

/** 只展示一个能力的核实结果，不根据查看权限推断控制权限。 */
export function AccessRow({label, description, status, statusLabel, className = "", style}: AccessProps) {
  const labels = {allowed: "已授权", denied: "未授权", expired: "已失效", checking: "核实中", revoked: "已撤销"};
  const Icon = status === "allowed" ? ShieldCheck : status === "checking" ? LoaderCircle : ShieldX;
  return <div className={"cui-access " + className} style={style}
    data-cui-tone={status === "allowed" ? "success" : status === "checking" ? "info" : "neutral"}>
    <span className="cui-event-icon"><Icon aria-hidden="true" className={status === "checking" ? "cui-wait" : undefined}/></span>
    <span className="cui-fb-copy">{label}{description != null && <small>{description}</small>}</span>
    <small>{statusLabel || labels[status]}</small>
  </div>;
}

interface TimelineProps extends Appearance {
  items: readonly {id: string; label: string; time: string; description?: ReactNode; icon?: ReactNode; status?: Tone}[];
  empty?: ReactNode;
}

/** 按传入顺序渲染已获准的记录。分组和时区由上层列表统一处理，告警与恢复均保留。 */
export function EventTimeline({items, empty = "这个时段暂无事件", className = "", style}: TimelineProps) {
  if (!items.length) return <div role="status" className={"cui-events-empty " + className} style={style}><History aria-hidden="true"/>{empty}</div>;
  return <ol className={"cui-events " + className} style={style}>
    {items.map(({id, label, description, status = "info", icon, time}) =>
      <li key={id} data-cui-tone={status}>
        <span className="cui-event-icon" aria-hidden="true">{icon ?? <History/>}</span>
        <span className="cui-fb-copy">{label}{description != null && <small>{description}</small>}</span>
        <span>{time}</span>
      </li>)}
  </ol>;
}
