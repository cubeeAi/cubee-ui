import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { DeviceSettingsPage, DeviceIdentityCard } from "@cubee-slide/cubee-ui/react";
import "@cubee-slide/cubee-ui/styles.css";
import { settings } from "./settings.js";

/** 本地宿主模拟权限和设备上报。接入平台时由真实宿主负责这部分。 */
function Preview() {
  const [telemetry, update] = useState({auto:true, brightness:65});
  const allowed = ["auto", "brightness"];
  return <DeviceSettingsPage sessionKey="lamp-demo"
    identity={<DeviceIdentityCard name="阅读灯" product="演示台灯" online image="灯"/>}
    fields={{settings, read:allowed, write:allowed, telemetry,
      onWrite:(id,value) => update(old => ({...old,[id]:value}))}}/>;
}
createRoot(document.getElementById("root")).render(<Preview/>);
