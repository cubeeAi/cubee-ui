import { useState } from "react";
import { defineDeviceInfo, defineSettings, visibleGroups } from "@cubee-slide/cubee-ui";
import { SettingsFields, DeviceInfoGroups, DeviceSettingsPage, WifiInformationRow,
  InformationRow, Button } from "@cubee-slide/cubee-ui/react";

/** 传入已经过滤过的网络快照。把 connectionType 改成 ethernet 后整行隐藏，把 online 改为 false 则显示 Wi-Fi 设备离线。 */
export function WifiInformationRowExample() {
  return <WifiInformationRow online read={["networkInfo", "rssi"]}
    telemetry={{networkInfo:{connectionType:"wifi"}, rssi:-63}}/>;
}

/** 型号和序列号都获准读取，但只给序列号加“显示末四位”操作。从 read 去掉 sn 后，序列号和操作会同时消失。 */
export function DeviceInfoGroupsExample() {
  const [suffix, setSuffix] = useState("");
  const spec = defineDeviceInfo({groups:[{title:"基本信息", items:[
    {type:"info", label:"型号", property:"model"},
    {type:"info", label:"序列号", property:"sn"}
  ]}]});
  return <>
    <DeviceInfoGroups spec={spec} online read={["model", "sn"]}
      telemetry={{model:"CB-LGT", sn:"CB100029"}}
      renderAction={(key, text) => key === "sn" &&
        <Button onClick={() => setSuffix(text.slice(-4))}>显示末四位</Button>}/>
    <output>{suffix}</output>
  </>;
}

/** 先按可读属性筛掉不可见项，再用 write 限制编辑。示例用本地开关模拟确认，接宿主时把 onWrite 的两个实参传给写入接口。 */
export function SettingsFieldsExample() {
  const [auto, setAuto] = useState(false);
  const [page, setPage] = useState("");
  const settings = defineSettings({groups:[{title:"灯光", items:[
    {type:"switch", property:"auto", label:"自动调光"},
    {type:"page", id:"info", label:"详情", groups:[
      {title:"设备", items:[{type:"info", property:"model", label:"型号"}]}
    ]}
  ]}]});
  const data = {auto, model:"CB-LGT"};
  if (page === "info") return <>
    <InformationRow label="型号" value={data.model}/>
    <Button onClick={() => setPage("")}>返回</Button>
  </>;
  return <SettingsFields groups={visibleGroups(settings, ["auto", "model"])}
    write={["auto"]} telemetry={data} onPage={item => setPage(item.id)}
    onWrite={(key, next) => {
      if (key === "auto" && typeof next === "boolean") setAuto(next);
    }}/>;
}

/** 直接把声明、快照和读写范围交给整页组件。清空 write 可观察只读效果，切换设备时同步更换 sessionKey 和快照。 */
export function DeviceSettingsPageExample() {
  const [power, setPower] = useState(true);
  const settings = defineSettings({groups:[{title:"灯光", items:[
    {type:"switch", label:"电源", property:"power"}
  ]}]});
  return <DeviceSettingsPage sessionKey="lamp-1"
    identity={<InformationRow label="名称" value="书桌灯"/>}
    fields={{settings, read:["power"], write:["power"], telemetry:{power},
      onWrite:(key, next) => {
        if (key === "power" && typeof next === "boolean") setPower(next);
      }
    }}/>;
}
