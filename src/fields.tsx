import { Bell, Clock, Info, Palette, Power, SlidersHorizontal, Sun, SunMedium, Volume2, Wifi } from "lucide-react";
import type { Settings, SettingsPageSpec, SettingValue } from "./index.js";
import { InformationRow, SelectRow, SettingRow, SettingsGroup, SliderRow, SwitchRow } from "./react.js";

const icons = { sun: Sun, brightness: SunMedium, power: Power, volume: Volume2,
  clock: Clock, palette: Palette, wifi: Wifi, bell: Bell, info: Info, sliders: SlidersHorizontal };

export interface SettingsFieldsProps {
  groups: Settings["groups"];
  telemetry: Record<string, unknown>;
  write: readonly string[];
  disabled?: boolean;
  onWrite: (property: string, value: SettingValue) => void;
  onPage: (page: SettingsPageSpec) => void;
}

/** 将已授权的声明映射到公共控件。未知值不显示为零，写入意图仅回传给宿主。 */
export function SettingsFields({groups, telemetry, write, disabled, onWrite, onPage}: SettingsFieldsProps) {
  return <>{groups.map((group, index) => <SettingsGroup key={index} title={group.title}>
    {group.items.map((item, i) => {
      const icon = item.icon && icons[item.icon];
      if (item.type === "page") return <SettingRow key={item.id} label={item.label} icon={icon} onClick={() => onPage(item)}/>;
      const property = item.property;
      const value = Object.prototype.hasOwnProperty.call(telemetry, property) ? telemetry[property] : undefined;
      const control = {label: item.label, icon, disabled: disabled || !write.includes(property)};
      const key = property + ":" + i;
      const change = (v: SettingValue) => { if (!control.disabled) onWrite(property, v); };
      switch (item.type) {
        case "info": {
          const known = typeof value === "string" || typeof value === "boolean" || Number.isFinite(value);
          return <InformationRow key={key} label={item.label} value={known ? String(value) + (item.unit ?? "") : "尚未同步"}/>;
        }
        case "switch": return <SwitchRow key={key} {...control} checked={typeof value === "boolean" ? value : undefined} onChange={change}/>;
        case "select": return <SelectRow key={key} {...control} options={item.options}
          value={item.options.find(option => option.value === value)?.value} onChange={change}/>;
        case "slider": return <SliderRow key={key} {...control} min={item.min} max={item.max} step={item.step}
          unit={item.unit} value={typeof value === "number" ? value : undefined} onApply={change}/>;
      }
    })}
  </SettingsGroup>)}</>;
}
