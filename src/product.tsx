import { Cpu, MoreVertical, WifiOff } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type ImgHTMLAttributes } from "react";

/** 只显示宿主提供的产品资源；加载失败后保留可访问的默认图。 */
export function ProductImage({fallback, ...props}: ImgHTMLAttributes<HTMLImageElement> & {
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState<string>();
  return props.src && failed !== props.src ? <img {...props} onError={event => {
    setFailed(props.src);
    props.onError?.(event);
  }}/> : <>{fallback ?? <Cpu size={24} aria-hidden="true"/>}</>;
}

export type WifiSignalLevel = 1 | 2 | 3 | 4 | 5;

/** 五档 RSSI 显示统一以 -85、-75、-65、-55 dBm 分界；无效值保留未知状态。 */
export function getWifiSignal(value: unknown): {rssi: number | null; level: WifiSignalLevel | null} {
    const rssi = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(rssi) || rssi < -127 || rssi > 0) return {rssi: null, level: null};
    const level: WifiSignalLevel = rssi >= -55 ? 5 : rssi >= -65 ? 4 : rssi >= -75 ? 3 : rssi >= -85 ? 2 : 1;
    return {rssi, level};
}

/** 圆点加四段弧线表达五级强度；离线和明确断连优先，缺失 RSSI 不显示满格。 */
export function WifiSignal({rssi, online = true, connected, size = 18, showValue = false, hideUnknown = false, className = ""}: {
    rssi: unknown;
    online?: boolean;
    connected?: unknown;
    size?: number;
    showValue?: boolean;
    hideUnknown?: boolean;
    className?: string;
}) {
    const signal = getWifiSignal(rssi);
    const disconnected = !online || connected === false;
    const level = disconnected ? 0 : signal.level;
    // 产品主页可隐藏缺测读数，0 级仍保留明确断连提示。
    if (hideUnknown && level === null) return null;
    const value = signal.rssi === null ? "未上报" : `${signal.rssi} dBm`;
    const label = disconnected ? `Wi-Fi 未连接，最近信号${value}` : signal.level === null ? "Wi-Fi 信号未上报" : `Wi-Fi 信号 ${signal.level}/5，${value}`;
    const arcs = ["M9.8 16.8a3.1 3.1 0 0 1 4.4 0", "M7 13.5a7.1 7.1 0 0 1 10 0", "M4 10a11.3 11.3 0 0 1 16 0", "M1 6.5a15.5 15.5 0 0 1 22 0"];
    return <span className={`cui-wifi-signal ${className}`} data-strength={level ?? "unknown"} data-connected={!disconnected}>
        {disconnected ? <WifiOff size={size} className="cui-wifi-signal-icon cui-wifi-signal-disconnected" role="img" aria-label={label}/> : <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="cui-wifi-signal-icon" role="img" aria-label={label}>
            {arcs.map((d, index) => <path key={d} d={d} opacity={level !== null && level >= index + 2 ? 1 : .18}/>)}
            {level === null ? <text x="12" y="22" textAnchor="middle" stroke="none" fill="currentColor" fontSize="12" fontWeight="500">?</text> : <circle cx="12" cy="20.5" r="1.3" stroke="none" fill="currentColor"/>}
        </svg>}
        {showValue && <span className="cui-wifi-signal-value">{disconnected ? "未连接" : value.replace("-", "−")}</span>}
    </span>;
}

/** 产品首页共用的设置入口，统一触控尺寸及辅助名称，允许产品设计提供对应图标。 */
export function DeviceSettingsButton({ onClick, icon, disabled }: { onClick: () => void; icon?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" className="cui-device-settings-button" aria-label="打开设备设置" disabled={disabled} onClick={onClick}>
      {icon ?? <MoreVertical size={24} aria-hidden="true" />}
    </button>
  );
}

/** 数字滚轮共用同一选中项。滚动、点选与键盘只更新上层草稿。 */
export function NumberWheel({ label, values, value, onChange, format, disabled = false, optionLabel }: {
  label: string; values: readonly number[]; value: number; onChange: (value: number) => void;
  format: (value: number) => string; disabled?: boolean; optionLabel?: (value: number) => string;
}) {
  const wheel = useRef<HTMLDivElement>(null), id = useId();
  const typed = useRef({ digit: "", at: 0 });
  const selected = values.indexOf(value);
  useLayoutEffect(() => {
    const element = wheel.current;
    if (!element || selected < 0) return;
    const height = element.children[0].getBoundingClientRect().height;
    if (height && Math.round(element.scrollTop / height) !== selected) element.scrollTop = selected * height;
  }, [selected]);

  const choose = (index: number) => {
    const element = wheel.current;
    if (disabled || !element || !values.length) return;
    const target = Math.max(0, Math.min(index, values.length - 1));
    element.scrollTop = target * element.children[0].getBoundingClientRect().height;
    if (target !== selected) onChange(values[target]);
  };
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (/^\d$/.test(event.key)) {
      const now = performance.now(), prefix = now - typed.current.at < 900 ? typed.current.digit : "";
      const pair = prefix ? values.indexOf(Number(prefix + event.key)) : -1;
      const index = pair >= 0 ? pair : values.indexOf(Number(event.key));
      typed.current = { digit: prefix ? "" : event.key, at: now };
      event.preventDefault(); if (index >= 0) choose(index); return;
    }
    const indices: Record<string, number> = { Home: 0, End: values.length - 1, ArrowDown: selected + 1, ArrowRight: selected + 1, ArrowUp: selected - 1, ArrowLeft: selected - 1 };
    if (event.key in indices) { typed.current.digit = ""; event.preventDefault(); choose(indices[event.key]); }
  };
  return <div className="cui-number-wheel-frame"><div ref={wheel} className="cui-number-wheel" role="listbox" tabIndex={disabled ? -1 : 0}
    aria-label={label} aria-disabled={disabled} aria-activedescendant={selected >= 0 ? id + "-" + selected : undefined}
    onKeyDown={keyDown} onScroll={event => {
      if (disabled || !values.length) return;
      const element = event.currentTarget, height = element.children[0].getBoundingClientRect().height;
      if (!height) return;
      const index = Math.max(0, Math.min(values.length - 1, Math.round(element.scrollTop / height)));
      if (index !== selected) onChange(values[index]);
    }}>
    {values.map((n, index) => <div key={n} id={id + "-" + index} role="option" aria-selected={index === selected}
      aria-label={optionLabel?.(n)} onClick={() => choose(index)}>{format(n)}</div>)}
  </div></div>;
}
