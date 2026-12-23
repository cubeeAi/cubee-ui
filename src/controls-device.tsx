import { useEffect, useRef, useState, type ReactNode } from "react";
import { Blinds, LockKeyhole, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Palette, Square, Sun } from "lucide-react";
import { Button } from "./react.js";
import { useBrowserLayoutEffect } from "./intent.js";
import { controlLabels } from "./shared.js";
import { Adjustment, ControlHint, Mark, locked, moveChoice, showTarget, useControlValue, useRangeGesture,
  type AdjustmentProps, type ChoiceKey, type ChoiceProps, type ControlState } from "./controls-common.js";

interface ColorProps extends AdjustmentProps {
  variant: "temperature" | "hue";
  minLabel?: string;
  maxLabel?: string;
}

/** 色温和色相共用手势。色谱仅作选色提示，不在组件内转换设备协议值。 */
export function ColorControl(props: ColorProps) {
  const {label, min, max, step = 1, unit = "", format = String, target, status, error, variant, minLabel, maxLabel,
    className = "", style} = props;
  const [value, change] = useControlValue(props);
  const shown = showTarget(status) && target != null ? target : value;
  const known = shown != null && [shown, min, max, step].every(Number.isFinite) &&
    min < max && shown >= min && shown <= max && step > 0;
  const {draft, handlers} = useRangeGesture(locked(props) || !known, JSON.stringify([value, min, max, step, target, status]),
    next => {if (next >= min && next <= max && next !== value) change(next);});
  const color = draft ?? shown;
  const Light = variant === "hue" ? Palette : Sun;
  return <div className={"cui-sensor cui-color " + className} data-variant={variant} data-muted={props.readOnly || !known || undefined} style={style}>
    <div className="cui-control-title"><Light aria-hidden="true" size={20}/>{label}
      {known && color !== null ? <output>{format(color) + unit}</output> : <small>尚未同步</small>}
    </div>
    {known && color !== null ?
      <input type="range" min={min} max={max} step={step} aria-label={label}
        aria-valuetext={format(color) + unit} value={color} {...handlers}/> : <div className="cui-spectrum" aria-hidden/>}
      <div className="cui-control-ends">
        <span>{minLabel ?? format(min) + unit}</span>
        {!known ? <span>等待设备上报</span> : props.readOnly ? <span>仅可查看</span> :
          status === "pending" ? <strong role="status">等待确认</strong> : null}
        <span>{maxLabel ?? format(max) + unit}</span>
      </div>
    <ControlHint status={status === "pending" ? undefined : status} error={error}>
      {value != null && Number.isFinite(value) && color !== value ? "当前 " + format(value) + unit : null}
    </ControlHint>
  </div>;
}

/** 独立展示实测摘要和目标设定值，等待时仍提供已上报的目标。 */
export function Setpoint(props: AdjustmentProps & {icon?: ReactNode; description?: ReactNode; hint?: ReactNode}) {
  const {icon, description, label, status, error, unit = "", min, max, step = 1, format = String, className = "", style} = props;
  const [value, change] = useControlValue(props);
  const waitingTarget = showTarget(status) && props.target != null;
  return <div className={"cui-sensor cui-setpoint " + className} data-muted={props.readOnly || status === "offline" || undefined}
    aria-busy={waitingTarget} style={style}>
    <div className="cui-control-title">{icon}{label}<small>{description}</small></div>
    <Adjustment {...props} value={value} onChange={change} className="" style={undefined}/>
    {props.hint && !error ? <small>{props.readOnly && <LockKeyhole size={16} aria-hidden/>}{props.hint}</small> :
      status === "pending" && waitingTarget && value !== null && Number.isFinite(value) ?
      <span role="status" className="cui-control-hint">当前 {format(value)}{unit} · 等待确认</span> :
      status && status !== "idle" || error ?
      <ControlHint status={status} error={error}>{waitingTarget && value != null && Number.isFinite(value)
        ? "当前 " + format(value) + unit : null}</ControlHint> :
      <small>{[min,max,step].every(Number.isFinite) && max >= min && step > 0
        ? min + " – " + max + unit + " · 每次 " + step + unit : "范围无效"}</small>}
  </div>;
}

/** 有序档位可以含自动档，不依据索引推断当前值或可用范围。 */
export function LevelSelector<T extends ChoiceKey>(props: ChoiceProps<T> & {icon?: ReactNode; description?: ReactNode}) {
  const {icon, description, options, label, status, error, target, className = "", style} = props;
  const [value, change] = useControlValue(props);
  const active = options.find(o => o.value === value);
  const pending = showTarget(status) && options.find(o => o.value === target);
  const current = active && !active.disabled ? active : options.find(o => !o.disabled);
  return <div className={"cui-sensor cui-levels " + className} data-muted={!active || props.readOnly || undefined} aria-busy={!!pending} style={style}>
    <div className="cui-control-title">{icon}{label}<small>{description ?? active?.description ?? active?.label ?? "未上报"}</small></div>
    <div className="cui-strip" role="radiogroup" aria-label={label} onKeyDown={e => moveChoice(e, true)}>
      {options.map(o => <button type="button" key={o.value} role="radio" aria-checked={o === active}
        tabIndex={current === o ? 0 : -1} disabled={locked(props) || o.disabled}
        onClick={() => {if (o !== active) change(o.value);}}>
        {pending === o ? <Mark pending/> : o.label}
      </button>)}
    </div>
    {(!pending || !description || error) &&
      <ControlHint status={status} error={error}>{pending ? "目标 " + pending.label : null}</ControlHint>}
  </div>;
}

const directions = {
  up: [ChevronUp, "向上"],
  left: [ChevronLeft, "向左"],
  stop: [Square, "停止"],
  right: [ChevronRight, "向右"],
  down: [ChevronDown, "向下"]
} as const;

export type Direction = keyof typeof directions;
interface DirectionProps extends ControlState {
  value?: Direction | null;
  description?: string;
  variant?: "step" | "hold";
  blocked?: readonly Direction[];
  onChange: (direction: Direction) => void;
}

/**
 * 默认点击步进，只有明确支持连续移动的设备才用 hold。
 * 持续动作在松手、失焦、取消、撤权或卸载时通知原调用方一次停止意图。
 */
export function DirectionPad(props: DirectionProps) {
  const {label, value, description, variant = "step", blocked = [], onChange, status, error, className = "", style} = props;
  const active = useRef<{source: number | string; direction: Direction; stop: () => void}>();
  const [pressed, setPressed] = useState<Direction>();
  const disabled = locked(props);
  function end(source?: number | string) {
    const previous = active.current;
    if (!previous || (source !== undefined && previous.source !== source)) return;
    active.current = undefined;
    setPressed(undefined);
    previous.stop();
  }
  function start(direction: Direction, source: string | number) {
    if (active.current || disabled || blocked.includes(direction) || direction === "stop") return;
    active.current = {source, direction, stop: () => onChange("stop")};
    setPressed(direction);
    onChange(direction);
  }
  useBrowserLayoutEffect(() => {
    if (active.current && (disabled || variant !== "hold" || blocked.includes(active.current.direction))) end();
  }, [disabled, variant, blocked]);
  useEffect(() => {
    if (variant !== "hold") return;
    const stop = () => end();
    const hide = () => {if (document.hidden) end();};
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [variant]);
  return <div className={"cui-sensor cui-direction " + className} style={style}>
    <div className="cui-control-title">{label}<small data-active={!!value && !disabled}>{status === "offline" ? controlLabels.offline :
      description || (value ? directions[value][1] : "")}</small></div>
    <div className="cui-direction-pad" role="group" aria-label={label}>
      {(Object.keys(directions) as Direction[]).map(direction => {
        const [Icon, name] = directions[direction];
        const continuous = variant === "hold" && direction !== "stop";
        return <button type="button" key={direction} aria-label={name} data-direction={direction}
          data-active={pressed === direction || value === direction || undefined}
          disabled={disabled || blocked.includes(direction)}
          onClick={e => {
            if (!continuous) {
              if (active.current) end();
              else onChange(direction);
            } else if (e.detail === 0 && !active.current) {
              // 读屏器的激活事件没有按住与松开阶段，只触发一次短动作。
              start(direction, "assistive"); end("assistive");
            }
          }}
          onPointerDown={e => {
            if (!continuous || e.button !== 0 || e.isPrimary === false) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            start(direction, e.pointerId);
          }}
          onPointerUp={e => end(e.pointerId)} onPointerCancel={e => end(e.pointerId)}
          onLostPointerCapture={e => end(e.pointerId)} onBlur={() => end()}
          onKeyDown={e => {
            if (!continuous || (e.key !== " " && e.key !== "Enter")) return;
            e.preventDefault();
            if (!e.repeat) start(direction, e.key);
          }}
          onKeyUp={e => {if (continuous && (e.key === " " || e.key === "Enter")) {e.preventDefault(); end(e.key);}}}>
          <Icon aria-hidden="true" size={direction === "stop" ? 20 : 24}/>
        </button>;
      })}
    </div>
    <ControlHint status={status === "offline" ? undefined : status} error={error}/>
  </div>;
}

const coverActions = {
  open: [ChevronUp, "打开"],
  stop: [Square, "停止"],
  close: [ChevronDown, "关闭"]
} as const;
export type CoverAction = keyof typeof coverActions;
export type CoverState = "open" | "closed" | "opening" | "closing" | "paused";
const states = {open: "已打开", closed: "已关闭", opening: "开启中", closing: "关闭中", paused: "已暂停"};

/** 位置和动作状态独立上报。缺少开合度时不推断 0% 或 100%。 */
export function CoverControl(props: ControlState & {value?: CoverState | null; position?: number | null;
  actions?: readonly CoverAction[]; onChange: (action: CoverAction) => void; icon?: ReactNode}) {
  const {label, value, position, status, icon, actions = ["open","stop","close"], onChange, error, className = "", style} = props;
  const moving = value === "opening" || value === "closing";
  const known = position != null && Number.isFinite(position) && position >= 0 && position <= 100;
  return <div className={"cui-sensor cui-cover " + className} style={style}>
    <div className="cui-control-title">{icon ?? <Blinds size={20} aria-hidden="true"/>}{label}
      <small data-active={!!moving && status !== "offline"}>{status === "offline" ? controlLabels.offline : value ? states[value] : "位置未知"}
        {known && " · " + position + "%"}</small></div>
    <div role="group" aria-label={label}>{actions.map(action => {
      const [Icon, name] = coverActions[action];
      const unavailable = action === "stop" ? !moving : action === "open" ?
        value === "open" || value === "opening" : value === "closed" || value === "closing";
      return <Button key={action} icon={<Icon size={18} aria-hidden="true"/>} variant={action === "stop" && moving ? "primary" : "secondary"}
        disabled={locked(props) || unavailable || !value} onClick={() => onChange(action)}>{name}</Button>;
    })}</div>
    <ControlHint status={status === "offline" ? undefined : status} error={error}/>
  </div>;
}
