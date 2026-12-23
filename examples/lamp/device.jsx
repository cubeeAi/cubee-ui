import React, { useLayoutEffect, useRef, useState } from "react";
import { Button, DeviceIdentityCard, DeviceSettingsPage, Icon } from "@cubee-slide/cubee-ui/react";

const allowed = ["auto", "mode", "brightness"];

/** 本地台灯宿主。传入设置声明或自行组合 React 行，共用同一份上报和回执。 */
export function Lamp({ settings, children, online = true, writable = true, synced = true, fail = false }) {
  const [actual, report] = useState({ auto: true, mode: "read", brightness: 65 });
  const [failed, setFailed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const request = useRef(null);
  const sessionKey = [online, writable, synced].join("-");
  const locked = !online || !writable || !synced;
  const telemetry = synced ? actual : {};

  // 离线、撤权、取消同步或退出时，忽略旧会话的迟到回执。
  useLayoutEffect(() => {
    setFailed(null);
    setBusy(false);
    return () => { request.current = null; };
  }, [sessionKey]);

  async function write(id, value) {
    if (locked || request.current || !allowed.includes(id)) return;
    const pending = { id, value };
    request.current = pending;
    setBusy(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    if (request.current !== pending) return;
    request.current = null;
    setBusy(false);
    if (fail) {
      setFailed(pending);
      return { status: "failed", message: "写入失败，已保留设备原值" };
    }
    // 从页头重试不会再次触发行内回调，成功后重置控件保留的失败提示。
    if (failed) {
      setFailed(null);
      refresh(n => n + 1);
    }
    report(previous => ({ ...previous, [id]: value }));
    return { status: "confirmed" };
  }

  return <DeviceSettingsPage title="台灯设置" sessionKey={sessionKey + revision}
    headerActions={failed && !locked && <Button variant="text" loading={busy}
      aria-label={failed.id === "brightness" ? "重试亮度 " + failed.value + "%" : "重试写入"}
      onClick={() => write(failed.id, failed.value)}>
      重试{failed.id === "brightness" && " " + failed.value + "%"}
    </Button>}
    identity={<DeviceIdentityCard name="书桌阅读灯" product="智能台灯" online={online}
      image={<Icon name="lamp-desk" size={32}/>}/>}
    fields={settings && { settings, read: allowed, write: writable ? allowed : [],
      offline: !online, disabled: busy || !synced, telemetry, onWrite: write }}>
    {children?.({ telemetry, write, online, writable, disabled: busy || !synced })}
  </DeviceSettingsPage>;
}
