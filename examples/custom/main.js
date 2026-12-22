import { createConsoleHost } from "@cubee-slide/cubee-console-sdk";

/** 原生 DOM 页面只使用 SDK，订阅和卸载绑定本次挂载。 */
export function mount(root, sdk) {
  const button = document.createElement("button");
  const status = document.createElement("p");
  status.role = "status";
  let pending = false;
  function render() {
    const enabled = sdk.device.getProperty("enabled");
    button.textContent = typeof enabled !== "boolean" ? "尚未同步" : enabled ? "关闭灯光" : "开启灯光";
    button.disabled = pending || typeof enabled !== "boolean" || !sdk.device.canWrite("enabled") || !sdk.device.getInfo().online;
  }
  button.onclick = async () => {
    pending = true;
    render();
    status.textContent = "";
    try {
      const result = await sdk.device.setProperty("enabled", !sdk.device.getProperty("enabled"));
      if (result.status !== "confirmed") status.textContent = "请核对设备状态";
    } catch {
      status.textContent = "设置失败，请检查连接";
    } finally {
      pending = false;
      if (button.isConnected) render();
    }
  };
  root.replaceChildren(button,status);
  render();
  const unsubscribe = sdk.device.onPropertyChange(render);
  return () => {unsubscribe();root.replaceChildren();};
}

const permissions = {read:["enabled"], write:["enabled"]};
let request = 0;
const host = createConsoleHost({deviceId:"custom-demo",name:"灯光",permissions,
  snapshot:{online:true,telemetry:{enabled:false}},
  async submit(type,id,value) {
    host.update({online:true,telemetry:{[id]:value}});
    return {reqId:String(++request),status:"confirmed"};
  },
  close(){},reportError(){throw new Error("预览失败");}
},permissions);
const stop = mount(document.getElementById("root"),host.sdk);
window.addEventListener("pagehide",() => {stop();host.dispose();},{once:true});
