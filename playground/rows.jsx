import React from "react";
import { Icon, SelectRow, SettingsGroup, SliderRow, SwitchRow } from "@cubee-slide/cubee-ui/react";

/** 自定义布局时，直接将每一行绑定到同一台灯的快照和写入回调。 */
export function lampRows({ telemetry, write, online, writable, disabled }) {
  const access = { disabled, readOnly: !online || !writable };
  return <SettingsGroup title="灯光">
    <SwitchRow {...access} label="自动调光" icon={<Icon name="sun"/>}
      value={telemetry.auto} onChange={value => write("auto", value)}/>
    <SelectRow {...access} label="灯光模式" icon={<Icon name="palette"/>}
      options={[{ label: "阅读", value: "read" }, { label: "夜间", value: "night" }]}
      value={telemetry.mode} onChange={value => write("mode", value)}/>
    <SliderRow {...access} label="亮度" icon={<Icon name="sun-medium"/>}
      min={0} max={100} step={1} unit="%" commit="release"
      status={online ? undefined : "offline"} value={telemetry.brightness}
      onConfirm={value => write("brightness", value)}/>
  </SettingsGroup>;
}
