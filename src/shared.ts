import { useState, type CSSProperties } from "react";

/** 仅外观扩展，避免把业务属性透传到 DOM。 */
export interface Appearance {
  className?: string;
  style?: CSSProperties;
}

/** undefined 表示非受控。设备未知值显式传 null，避免意外切到内部状态。 */
export interface ValueProps<T> {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
}

/** 草稿只由非受控实例保存，受控值始终以调用方传入的数据为准。 */
export function useValue<T>({ value, defaultValue, onChange }: ValueProps<T>, initial: T) {
  const [local, setLocal] = useState<T>(() => defaultValue === undefined ? initial : defaultValue);
  function change(next: T) {
    if (value === undefined) setLocal(next);
    onChange?.(next);
  }
  return [value === undefined ? local : value, change] as const;
}

/** 设备回报和意图分开。目标值不作为已确认值，也不由组件发起重试。 */
export type ControlStatus = "idle" | "loading" | "offline" | "denied" | "editing" | "submitting" |
  "pending" | "syncing" | "confirmed" | "error" | "timeout" | "stale";

export const controlLabels: Record<ControlStatus, string> = {
  idle: "", loading: "正在读取…", offline: "设备离线", denied: "无操作权限", editing: "尚未应用",
  submitting: "正在发送…", pending: "等待设备确认…", syncing: "正在同步最新状态…",
  confirmed: "设备已确认", error: "操作失败", timeout: "暂未确认执行结果", stale: "数据已过期"
};

/** 进行中的命令与不可用状态统一拦截，明确失败后可由调用方决定是否重试。 */
export function isLocked(status: ControlStatus = "idle") {
  return ["loading", "offline", "denied", "submitting", "pending", "syncing", "timeout", "stale"].includes(status);
}

export type Tone = "info" | "success" | "warning" | "error" | "neutral";
