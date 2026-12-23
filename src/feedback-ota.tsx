import type { ReactNode } from "react";
import { ArrowRight, Check, CircleCheck, CircleHelp, CircleX, Clock3, CloudOff, Cpu, Download, Info,
  LoaderCircle, Pause, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "./react.js";
import { InlineNotice, percentValue } from "./feedback-progress.js";
import type { Appearance, Tone } from "./shared.js";

/** 阶段描述由入口根据任务和版本事实选择。网络响应、百分比和版本字符串都不能自行触发成功。 */
const stageLabels = {
  checking: "正在检查更新…", current: "当前版本", latest: "设备已是最新版本", available: "发现新版本",
  unreported: "设备尚未上报版本", offline: "设备离线", submitting: "正在提交…", queued: "等待升级",
  receiving: "等待设备接收", pending: "等待设备确认", accepted: "设备已接受升级", running: "正在升级",
  downloading: "正在下载固件", verifying: "正在校验固件", installing: "正在安装固件", rebooting: "设备正在重启",
  confirming: "等待版本确认", retrying: "等待重试", paused: "升级已暂停", rollingBack: "正在回滚",
  rolledBack: "已回滚", rollbackFailed: "回滚失败", partial: "部分模块升级成功", failed: "升级失败",
  timeout: "升级超时", success: "更新成功", unknown: "升级状态更新中"
};
export type OtaStage = keyof typeof stageLabels;

const progressStages: readonly OtaStage[] = [
  "queued", "receiving", "pending", "accepted", "running", "downloading", "verifying", "installing",
  "rebooting", "confirming", "rollingBack"
];

/** 结果和进度相互独立。回滚或部分成功均需保持可辨认的提示。 */
function stageTone(status: OtaStage): Tone {
  switch (status) {
    case "success": case "latest": return "success";
    case "failed": case "rollbackFailed": return "error";
    case "timeout": case "partial": case "rolledBack": case "paused": return "warning";
    case "offline": case "unreported": return "neutral";
    default: return "info";
  }
}

interface RingProps extends Appearance {
  value?: number | null;
  label?: string;
}

/** 未知进度没有 aria-valuenow。零值保留空轨道，满环仍由外部阶段决定结果。 */
export function OtaProgressRing({value, label = "固件更新进度", className = "", style}: RingProps) {
  const percent = percentValue(value);
  return <div className={"cui-ota-ring " + className} style={style} role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
    {percent == null ? <LoaderCircle aria-hidden="true" className="cui-wait"/> : <>
      <svg viewBox="0 0 104 104" aria-hidden="true">
        <circle cx="52" cy="52" r="48"/>
        {percent > 0 && <circle cx="52" cy="52" r="48" pathLength="100" strokeDasharray={percent + " 100"}/>}
      </svg>
      <span>{percent}%</span>
    </>}
  </div>;
}

interface StageProps extends Appearance {
  status: OtaStage;
  label?: string;
  description?: ReactNode;
}

/** 独立展示单个阶段，只有执行中的模块使用进度环。 */
export function OtaStatus({status, label, description, value, className = "", style}: StageProps & RingProps) {
  const tone = stageTone(status);
  const spinning = ["checking", "submitting", "retrying", "unknown"].includes(status);
  const icons: Partial<Record<OtaStage, typeof Check>> = {
    paused:Pause, offline:CloudOff, success:Check, latest:CircleCheck, failed:CircleX, rollbackFailed:CircleX,
    timeout:Clock3, rolledBack:RotateCcw, partial:TriangleAlert, unreported:CircleHelp, available:Download
  };
  const Icon = spinning ? LoaderCircle : icons[status] ?? Info;
  return <section className={"cui-ota-status " + className} style={style} role="status">
    {progressStages.includes(status) ? <OtaProgressRing value={value}/> :
      <span className="cui-ota-icon" data-cui-tone={tone}>
        <Icon className={spinning ? "cui-wait" : undefined} aria-hidden="true"/>
      </span>}
    <h2>{label || stageLabels[status]}</h2>
    {description != null && <div>{description}</div>}
  </section>;
}

/** id 由调用方按模块和制品身份生成，不能仅按展示名合并。 */
export interface OtaModule {
  id: string;
  label: string;
  currentVersion?: string | null;
  targetVersion?: string | null;
  status?: OtaStage;
  statusLabel?: string;
  progress?: number | null;
}

/** 当前值为空时标明未上报，版本相同只显示一次。无进度的模块不会占用其他模块的百分比。 */
export function OtaModuleRow({label, currentVersion, targetVersion, status, statusLabel, progress,
  className = "", style}: Omit<OtaModule, "id"> & Appearance) {
  const current = currentVersion?.trim();
  const target = targetVersion?.trim();
  const percent = status && progressStages.includes(status) ? percentValue(progress) : undefined;
  return <div className={"cui-ota-row " + className} style={style}>
    <div className="cui-fb-line">
      <span>{label}</span>
      {status && <small data-cui-tone={stageTone(status)}>
        {status === "success" && <CircleCheck aria-hidden="true"/>}
        {status === "failed" && <CircleX aria-hidden="true"/>}
        {statusLabel || (status === "success" ? "升级成功" : stageLabels[status])}{percent != null && <b> {percent}%</b>}
      </small>}
    </div>
    <div className="cui-ota-versions">
      {current && current === target ? <strong>{current}</strong> : <span>{current || "未上报"}</span>}
      {target && current !== target && <><ArrowRight aria-label="目标版本"/><strong>{target}</strong></>}
    </div>
    {percent != null && <div className="cui-fb-track" aria-hidden="true"><div style={{width: percent + "%"}}/></div>}
  </div>;
}

interface UpdateProps extends Appearance {
  modules: readonly OtaModule[];
  title?: string;
  status: OtaStage;
  description?: ReactNode;
  onConfirm?: () => void;
  confirmLabel?: string;
  onComplete?: () => void;
  disabled?: boolean;
}

/** 任务内所有版本共用一张卡片；外层流程或提交区分别负责阶段提示。 */
function ModuleList({modules, title = "固件更新"}: Pick<UpdateProps, "modules" | "title">) {
  return <div className="cui-ota-card">
    <h3><Cpu aria-hidden="true"/>{title}</h3>
    {modules.map(({id, ...module}) => <OtaModuleRow key={id} {...module}/>)}
    {!modules.length && <span>未上报</span>}
  </div>;
}

/** 一个任务共用一个入口。失败后是否可重试由调用方核实候选更新及执行身份后传入 onConfirm。 */
export function OtaUpdateCard({modules, title, status, description, onConfirm, confirmLabel, onComplete,
  disabled, className = "", style}: UpdateProps) {
  const loading = status === "submitting";
  const offline = status === "offline";
  const retryable = ["failed", "timeout", "rolledBack", "partial", "rollbackFailed"].includes(status);
  const showAction = onConfirm && modules.length > 0 && (status === "available" || retryable || loading || offline);
  // 聚合视图已列出各模块结果时避免重复播报，未提供模块详情时保留失败与回滚提示。
  const hasDetails = modules.length > 0 && modules.every(module => module.status);
  const inModuleList = ["running", "installing"].includes(status)
    || (hasDetails && ["partial", "success"].includes(status)) || modules.some(module => module.status === status);
  const hint = description ?? (!showAction && !inModuleList ? stageLabels[status] : undefined);
  return <section className={"cui-ota-stack " + className} style={style}>
    <ModuleList title={title ?? (status === "success" ? "当前版本" : undefined)} modules={modules}/>
    {showAction && <Button aria-busy={loading} disabled={disabled || offline || loading} onClick={onConfirm}>
      {offline ? "设备上线后可更新" : loading ? stageLabels.submitting : confirmLabel || (retryable ? "重新更新" : "立即更新")}
    </Button>}
    {status === "success" && onComplete && <Button disabled={disabled} onClick={onComplete}>完成</Button>}
    {hint != null && <InlineNotice className="cui-ota-hint" status={stageTone(status)}
      icon={status === "retrying" ? <Clock3/> : undefined}>{hint}</InlineNotice>}
  </section>;
}

interface OtaProgressProps extends StageProps {
  modules: readonly OtaModule[];
  notice?: ReactNode;
  title?: string;
  onComplete?: () => void;
  completeLabel?: string;
}

/** 多模块仅显示各自进度；单模块进度集中到状态环，等待确认期间不出现完成按钮。 */
export function OtaProgress({modules, status, label, description, notice, title, onComplete,
  completeLabel = "完成", className = "", style}: OtaProgressProps) {
  const single = modules.length === 1 ? modules[0] : undefined;
  const inProgress = progressStages.includes(status);
  return <div className={"cui-ota-stack " + className} style={style}>
    {notice != null && <InlineNotice status="warning">{notice}</InlineNotice>}
    <OtaStatus status={status} label={label} description={description} value={single?.progress}/>
    {modules.length > 0 && <ModuleList title={title ?? (status === "success" ? "当前版本" : undefined)}
      modules={single && inProgress && (!single.status || progressStages.includes(single.status))
        ? [{...single, status: undefined}] : modules}/>}
    {status === "success" && onComplete && <Button onClick={onComplete}>{completeLabel}</Button>}
  </div>;
}
