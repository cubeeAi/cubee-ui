import React, { useState } from "react";
import { Button, OtaModuleRow, OtaProgress, OtaProgressRing, OtaStatus, OtaUpdateCard,
  type OtaModule, type OtaStage } from "../src/react";
import type { Demo, DemoProps } from "./catalog";

const stages: Record<string, OtaStage> = {
  检查中: "checking", 待接收: "receiving", 待确认: "pending", 已接受: "accepted", 下载: "downloading", 校验: "verifying",
  安装: "installing", 重启: "rebooting", 确认版本: "confirming", 自动重试: "retrying", 回滚中: "rollingBack",
  多模块: "running", 暂停: "paused", 失败: "failed", 超时: "timeout", 已回滚: "rolledBack", 部分成功: "partial",
  回滚失败: "rollbackFailed", 完成: "success", 最新: "latest", 未上报: "unreported", 发现更新: "available",
  开始下载: "downloading", 未知状态: "unknown", 当前版本: "current", 提交中: "submitting", 离线: "offline",
  等待升级: "queued", 回滚: "rolledBack", 单模块: "installing", 满环待确认: "confirming", 升级成功: "success",
  可更新: "available", 升级中: "installing", 可重试: "failed", 等待重试: "retrying", 已完成: "success",
};
const main: OtaModule = {id:"main", label:"主控", currentVersion:"1.2.1", targetVersion:"1.2.2"};
const dsp: OtaModule = {id:"dsp", label:"dsp", currentVersion:"1.2.0", targetVersion:"1.3.0"};
const installed: OtaModule = {...main, currentVersion:main.targetVersion, status:"success", statusLabel:"升级成功"};

/** 示例中的进度和任务分别更新。进度满环时仍需显式模拟版本确认。 */
function ProgressExample({variant, label, value, customized, disabled}: DemoProps) {
  const [next, setNext] = useState<OtaStage>();
  const stage = next || stages[variant];
  const multi = ["多模块", "部分成功"].includes(variant);
  const final = stage === "success";
  const partial = stage === "partial";
  const progress = stage === "confirming" ? 100 : stage === "installing" ? customized ? value : 63 : undefined;
  const modules: OtaModule[] = multi
    ? [installed, {...dsp, progress: customized ? value : 42, status:partial ? "failed" : "downloading"}]
    : final ? [installed] : [{...main, progress}];
  if (next === "current") return <OtaStatus status="current" description={main.targetVersion}/>;
  return <>
    <OtaProgress status={stage} label={label} modules={modules}
      notice={!partial && !final ? "更新期间请保持设备通电，暂时不要操作设备。" : undefined}
      onComplete={disabled ? undefined : () => setNext("current")}/>
    {!multi && !final && <Button variant="text" disabled={disabled}
      onClick={() => setNext(stage === "confirming" ? "success" : "confirming")}>
      {stage === "confirming" ? "模拟设备确认" : "模拟上报 100%"}
    </Button>}
  </>;
}

/** 只有可更新或已核实的重试场景才提供提交入口。 */
function UpdateExample({variant, value, customized, label, disabled}: DemoProps) {
  const [submitted, setSubmitted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const stage = submitted ? "receiving" : stages[variant];
  const messages: Partial<Record<OtaStage, string>> = {
    receiving:"等待设备接收", failed:"上次升级失败，可重新提交这次更新。",
    retrying:"等待重试，设备会自动继续更新。"
  };
  const multi = ["多模块", "部分成功"].includes(variant);
  const modules: OtaModule[] = multi ? [installed, {...dsp, progress:customized ? value : 42, status:stage === "partial" ? "failed" : "downloading"}]
    : [stage === "success" ? installed : main];
  if (completed) return <OtaStatus status="current" description={main.targetVersion}/>;
  return <OtaUpdateCard modules={modules} status={stage} title={label || undefined} description={messages[stage]}
    onConfirm={stage === "partial" ? undefined : () => setSubmitted(true)} confirmLabel="立即更新"
    onComplete={() => setCompleted(true)} disabled={disabled}/>;
}

const category = "OTA 固件升级";
const demos: Demo[] = [
  {name:"OtaProgressRing", title:"升级进度环", category, description:"value 仅传单个模块真实的 0 至 100 进度。缺测传 null。",
    example:'<OtaProgressRing value={63}/>',
    render:({variant, value, customized, label}) => <OtaProgressRing label={label || undefined}
      value={variant === "未知" ? null : variant === "63%" ? customized ? value : 63 : parseInt(variant, 10)}/>},
  {name:"OtaStatus", title:"升级阶段", category, description:"status 指定任务事实，label 可替换阶段文案。只有执行阶段使用环形进度。",
    variants:["当前版本", "提交中", "离线", "等待升级"],
    example:'<OtaStatus status="confirming" value={100}/>',
    render:({variant, value, customized, label}) => <OtaStatus status={stages[variant]} label={label}
      description={variant === "当前版本" ? main.currentVersion : undefined}
      value={variant === "开始下载" ? 0 : variant === "确认版本" ? 100 : ["下载", "安装"].includes(variant) ? customized ? value : 63 : undefined}/>},
  {name:"OtaModuleRow", title:"固件模块", category, description:"同一版本仅显示一次。模块标签和进度独立，失败保留当前及目标版本。",
    example:'<OtaModuleRow label="主控" currentVersion="1.2.1" targetVersion="1.2.2" status="downloading" progress={42}/>',
    render:({variant, label, value, customized}) => {
      const module = ["版本", "完成", "待确认", "未上报"].includes(variant) ? main : dsp;
      return <OtaModuleRow label={label || module.label} targetVersion={module.targetVersion}
        currentVersion={variant === "完成" ? module.targetVersion : variant === "未上报" ? null : module.currentVersion}
        status={variant === "待确认" ? "confirming" : variant === "未上报" ? undefined : stages[variant]}
        progress={["下载", "安装"].includes(variant) ? customized ? value : variant === "下载" ? 42 : 63 : undefined}/>;
    }},
  {name:"OtaUpdateCard", title:"固件更新卡片", category, description:"每个任务提供一个 onConfirm。自动重试、升级中隐藏入口，离线和提交中禁用。",
    example:'<OtaUpdateCard status="available" modules={[{id:"main", label:"主控", currentVersion:"1.2.1", targetVersion:"1.2.2"}]} onConfirm={submit}/>',
    render:props => <UpdateExample key={props.variant} {...props}/>},
  {name:"OtaProgress", title:"升级流程", category, description:"模块 id 包含制品身份，多模块无总进度。只有 status 为 success 才提供 onComplete。",
    example:'<OtaProgress status="installing" modules={[{id:"main", label:"主控", currentVersion:"1.2.1", targetVersion:"1.2.2", progress:63}]}/>',
    render:props => <ProgressExample key={props.variant} {...props}/>},
];
export default demos;
