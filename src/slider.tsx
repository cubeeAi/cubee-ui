import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CircleAlert, CircleHelp, LoaderCircle } from "lucide-react";
import { isLocked, controlLabels, type ControlStatus } from "./shared.js";
import { isSliderRange, type SliderCommit } from "./index.js";
import { Button, SettingRow } from "./react.js";
import { useBrowserLayoutEffect, useIntent } from "./intent.js";

export interface SliderRowProps {
  label: string;
  icon?: ReactNode;
  status?: ControlStatus;
  target?: number;
  error?: string;
  value?: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  commit?: SliderCommit;
  disabled?: boolean;
  readOnly?: boolean;
  sessionKey?: string;
  onConfirm: (value: number) => unknown;
}

const adjustKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

/** 只在身份、权限和控件定义改变时重建。收到新遥测时保留原来的焦点节点。 */
export function SliderRow(props: SliderRowProps) {
  const { value, min, max, step = 1, commit = "apply", readOnly, sessionKey } = props;
  if (!isSliderRange(min, max, step) || value == null || !Number.isFinite(value) || value < min || value > max)
    return <SettingRow label={props.label} icon={props.icon} disabled data-missing trailing="尚未同步"/>;
  return <SliderDraft key={JSON.stringify([sessionKey, readOnly, min, max, step, commit])} {...props} value={value}/>;
}

/** 一次手势只在结束时提交。键盘等待连续按键结束，取消和失焦均不补发。 */
function SliderDraft({label, value, min, max, step = 1, unit = "", onConfirm, disabled, readOnly,
  commit = "apply", icon, status, target, error: reason}: SliderRowProps & {value: number}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const gesture = useRef<{source: number | "keyboard"; start: number}>();
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const [draft, setDraft] = useState(value);
  const {pending, error: failure, clearError, send} = useIntent(onConfirm);
  const busy = pending !== undefined || status === "pending" || status === "syncing" || status === "submitting";
  const locked = disabled || readOnly || busy || isLocked(status);
  const error = reason || failure || (status === "error" || status === "timeout" ? controlLabels[status] : undefined);
  const knownTarget = target != null && Number.isFinite(target) && target >= min && target <= max;
  // 允许上层在再次进入编辑页时恢复未提交的目标，后续手势仍由本地维护。
  const initialDraft = status === "editing" && knownTarget ? target : value;
  const current = busy && knownTarget ? target : pending ?? draft;
  const phase = status === "submitting" ? "发送中" : status === "syncing" ? "同步中" : "等待确认";
  const hint = busy ? phase : status === "offline" ? "离线 · 最近值" : readOnly ? "只读" :
    status && !["idle","confirmed","editing","error","timeout"].includes(status) ? controlLabels[status] : "";
  const changed = current !== value;

  function stop() {
    clearTimeout(timer.current);
    gesture.current = undefined;
  }
  function cancel() {
    if (gesture.current) setDraft(gesture.current.start);
    stop();
  }
  useBrowserLayoutEffect(() => {
    stop();
    setDraft(initialDraft);
    clearError();
    return stop;
  }, [value, initialDraft]);
  useBrowserLayoutEffect(() => { if (locked) cancel(); }, [locked]);

  function apply(target: number) {
    if (locked || target === value || target < min || target > max || !Number.isFinite(target) ||
        input.current?.validity.stepMismatch) return;
    // 同步事件由宿主控制等待期，保留手动草稿直到收到上报。异步回调以 pending 展示目标。
    send(target);
    if (commit === "release") setDraft(value);
  }
  function finish() {
    const target = input.current?.valueAsNumber;
    stop();
    if (commit === "release" && target != null) apply(target);
  }
  const suffix = (n: number) => n + unit;
  // 最长读数参与排版，窄屏和大字体换行时也不会因开始等待而推开相邻行。
  const widest = [min, max, value, min + step].map(n => suffix(Number(n.toPrecision(12))))
    .reduce((a, b) => a.length >= b.length ? a : b);
  const from = (n: string) => busy ? phase + " · " + n + " →" : "当前 " + n + (commit === "apply" ? " → 目标" : " →");
  const description = changed ? "当前 " + suffix(value) + "，目标 " + suffix(current) : suffix(value);
  return <div className="cui-row cui-slider" aria-busy={busy || undefined}>
    <div className="cui-slider-heading">
      <label htmlFor={id}>
        {icon && <span className="cui-icon" aria-hidden="true">{icon}</span>}
        {label}
      </label>
      <div className="cui-readout">
        <span className="cui-reading cui-measure" aria-hidden="true">
          <span className="cui-wait"/><small data-text={from(widest)}/><strong data-text={widest}/>
        </span>
        <span className="cui-reading" data-changed={changed || undefined} role="status">
          {busy && <LoaderCircle className="cui-wait" aria-label="等待设备确认" role="img"/>}
          {hint && !(busy && changed) && <small>{hint}</small>}
          {changed && <small>{from(suffix(value))}</small>}
          <strong>{suffix(current)}</strong>
        </span>
      </div>
    </div>
    <input ref={input} id={id} type="range" min={min} max={max} step={step} value={current}
      style={{"--cui-progress": ((current - min) / (max - min) * 100) + "%"} as CSSProperties}
      disabled={locked && !busy} aria-disabled={locked || undefined}
      aria-valuetext={description} aria-describedby={error ? id + "-error" : undefined}
      onPointerDown={e => {
        if (locked || e.button !== 0 || e.isPrimary === false) { e.preventDefault(); return; }
        cancel();
        gesture.current = {source:e.pointerId, start:draft};
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerUp={e => { if (gesture.current?.source === e.pointerId) finish(); }}
      onPointerCancel={cancel} onLostPointerCapture={e => { if (gesture.current?.source === e.pointerId) cancel(); }}
      onKeyDown={e => {
        if (e.key === "Escape") { cancel(); return; }
        if (!adjustKeys.has(e.key)) return;
        if (locked || typeof gesture.current?.source === "number") { e.preventDefault(); return; }
        clearTimeout(timer.current);
        gesture.current ??= {source:"keyboard", start:draft};
      }}
      onKeyUp={e => {
        if (gesture.current?.source !== "keyboard" || !adjustKeys.has(e.key)) return;
        if (commit === "apply") stop();
        else {
          clearTimeout(timer.current);
          timer.current = setTimeout(finish, 250);
        }
      }}
      onBlur={cancel}
      onChange={e => {
        if (locked) return;
        const next = e.currentTarget.valueAsNumber;
        clearError();
        setDraft(next);
        if (!gesture.current && commit === "release" && e.nativeEvent.type === "change") apply(next);
      }}/>
    {commit === "apply" && <div className="cui-apply">
      <Button disabled={locked || !changed} onClick={() => { input.current?.focus(); apply(draft); }}>应用</Button>
      <Button variant="secondary" disabled={locked || !changed}
        onClick={() => { setDraft(value); clearError(); input.current?.focus(); }}>恢复原值</Button>
    </div>}
    {error && <small id={id + "-error"} data-timeout={status === "timeout" || undefined} role="alert">
      {status === "timeout" ? <CircleHelp aria-hidden/> : <CircleAlert aria-hidden/>}{error}
    </small>}
  </div>;
}
