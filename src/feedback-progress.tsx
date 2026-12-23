import type { ReactNode } from "react";
import { Check, ChevronDown, CircleAlert, CircleCheck, CircleHelp, CloudOff, Info, LoaderCircle, RefreshCw, TriangleAlert, WifiOff, X } from "lucide-react";
import { Button } from "./react.js";
import type { Appearance, Tone } from "./shared.js";

/** 只处理明确的有限数值。设备报告缺失时不能假设刚刚开始。 */
export function percentValue(value?: number | null) {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(100, Math.max(0, Math.round(value)));
}

interface MessageProps extends Appearance {
  children: ReactNode;
  status?: Tone | "offline" | "loading";
  icon?: ReactNode;
}

const messageIcons = {
  info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert,
  offline: CloudOff, loading: LoaderCircle, neutral: CircleHelp
};

/** 状态使用图标和文本双重提示，避免纯颜色传达含义。 */
function Message({compact, children, icon, status = "info", className = "", style}: MessageProps & {compact?: boolean}) {
  const Icon = compact && status === "offline" ? WifiOff : messageIcons[status];
  const Tag = compact ? "span" : "div";
  return <Tag className={(compact ? "cui-badge " : "cui-notice ") + className} style={style}
    data-cui-tone={status === "offline" ? "neutral" : status === "loading" ? "info" : status}
    role={compact ? undefined : status === "error" ? "alert" : "status"}>
    <span aria-hidden="true">{icon ?? <Icon className={status === "loading" ? "cui-wait" : undefined}/>}</span>
    <span>{children}</span>
  </Tag>;
}

/** 持续性提示留在对应操作附近，由调用方管理恢复或移除时机。 */
export function InlineNotice(props: MessageProps) {
  return <Message {...props}/>;
}

/** 短状态不抢占读屏焦点，适用于卡片和多行列表。 */
export function StatusBadge(props: MessageProps) {
  return <Message {...props} compact/>;
}

interface ProgressProps extends Appearance {
  label: string;
  value?: number | null;
  status?: "active" | "error" | "success";
  action?: ReactNode;
}

/** 值表示阶段内的进度，完成由 status 单独指定。 */
function ProgressValue({value, status}: Pick<ProgressProps, "value" | "status">) {
  if (status === "error") return <CircleAlert aria-label="失败"/>;
  if (value != null) return <b>{value}%</b>;
  if (status === "success") return <CircleCheck aria-label="已完成"/>;
  return <LoaderCircle className="cui-wait" aria-label="进行中"/>;
}

/** 取消、继续等入口由能力决定，保持在进度条的可访问树之外。 */
export function ProgressBar({label, value, status = "active", action, className = "", style}: ProgressProps) {
  const percent = percentValue(value);
  const active = status === "active";
  return <section className={"cui-progress " + className} style={style} data-cui-tone={active ? "info" : status}>
    <div role={active ? "progressbar" : "status"} aria-label={active ? label : undefined}
      aria-valuenow={active ? percent : undefined} aria-valuetext={active && percent == null ? "进度未知" : undefined}>
      <div className="cui-fb-line"><span>{label}</span><ProgressValue value={percent} status={status}/></div>
      {percent != null && status !== "error" && <div className="cui-fb-track">
        <div style={{width: percent + "%"}}/>
      </div>}
    </div>
    {action && <div className="cui-fb-action">{action}</div>}
  </section>;
}

interface StepsProps extends ProgressProps {
  items: readonly {label: string; icon?: ReactNode}[];
  /** 从 0 起；进入最后一步只代表当前阶段，不能推断完成。 */
  current: number;
  description?: ReactNode;
}

/** 步骤索引错误时不点亮任何阶段，避免把缺失的任务进度误报为完成。 */
export function Steps({label, value, items, current, status = "active", description, action,
  className = "", style}: StepsProps) {
  const valid = Number.isInteger(current) && current >= 0 && current < items.length;
  return <section className={"cui-steps " + className} style={style} data-cui-tone={status === "active" ? "info" : status}>
    <div className="cui-fb-line" role="status">
      <strong>{label}</strong>
      <ProgressValue value={percentValue(value)} status={status}/>
    </div>
    <ol>{items.map(({label: name, icon}, index) => {
      const done = status === "success" || (valid && index < current);
      const selected = !done && index === current;
      const failed = selected && status === "error";
      return <li key={index} aria-current={selected ? "step" : undefined}
        data-cui-tone={done ? "success" : failed ? "error" : selected ? "info" : "neutral"}>
        <span>{done ? <Check aria-label="已完成"/> : failed ? <X aria-label="失败"/> :
          <span aria-hidden="true">{icon ?? index + 1}</span>}</span>
        {name}
      </li>;
    })}</ol>
    {description && <div className="cui-fb-detail">{description}</div>}
    {action}
  </section>;
}

/** 发现、连接、确认由上层事件驱动。重试入口仅在上层明确允许且步骤失败时提供。 */
export function ConnectionSteps({onRetry, retryLabel = "重试", className = "", ...props}:
  Omit<StepsProps, "action" | "value"> & {onRetry?: () => void; retryLabel?: string}) {
  return <Steps {...props} className={"cui-connect " + className}
    action={props.status === "error" && onRetry && <Button variant="secondary" onClick={onRetry}>{retryLabel}</Button>}/>;
}

/** 显式翻页，失败后入口可重试，加载中和到底后均不会重复请求。 */
export function LoadMore({status = "idle", label, onClick, disabled, className = "", style}: Appearance & {
  status?: "idle" | "loading" | "error" | "end";
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const labels = {idle: "加载更多", loading: "正在加载…", error: "加载失败，点击重试", end: "已显示全部记录"};
  if (status === "end") return <div role="status" className={"cui-load-more " + className} style={style}>{label || labels.end}</div>;
  const Icon = status === "error" ? RefreshCw : ChevronDown;
  return <Button variant="text" loading={status === "loading"} disabled={disabled || !onClick} onClick={onClick}
    icon={status === "loading" ? undefined : <Icon aria-hidden="true"/>}
    className={"cui-load-more " + className} style={style}>{label || labels[status]}</Button>;
}

/** 首次读取占位；刷新时应保留实际内容和原滚动位置。 */
export function Skeleton({variant = "identity", label = "正在加载", className = "", style}: Appearance & {
  variant?: "identity" | "group" | "list"; label?: string;
}) {
  return <div className={"cui-skeleton " + className} data-variant={variant} style={style} role="status" aria-label={label}>
    {Array.from({length: variant === "identity" ? 1 : variant === "list" ? 2 : 3}, (_, index) =>
      <div key={index} aria-hidden="true"><span/><span/></div>)}
  </div>;
}
