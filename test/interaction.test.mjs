import test from "node:test";
import assert from "node:assert/strict";
import {JSDOM} from "jsdom";
import {act, createElement as h, useRef} from "react";

const window = new JSDOM('<main></main>', {pretendToBeVisual: true}).window;
for (const key of ["window","document","HTMLElement","HTMLInputElement","NodeFilter","Node","Element",
  "MutationObserver","Event","CustomEvent","getComputedStyle","DocumentFragment"]) globalThis[key] = window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const {createRoot} = await import("react-dom/client");
const {SliderRow, SwitchRow, SelectRow, LivePlayer, useLiveFullscreen} = await import("@cubee-slide/cubee-ui/react");
const query = (s) => document.querySelector(s);

test("直播卡片全屏保留同一画面和两个快捷操作，详情封面无需开播也能进入和恢复",async()=>{
  const root = createRoot(query("main"));
  const events = [];
  const viewport = event => events.push(event.detail);
  document.addEventListener("cui-live-viewport",viewport);
  function Viewer({scene,state}) {
    const ref = useRef(null);
    return h(LivePlayer,{scene,state,containerRef:ref,view:useLiveFullscreen(ref),
      audio:{listenPhase:"off",availability:"ready"},onListen:()=>{},onPause:()=>{},
      quality:{value:"sd",options:[{value:"sd",label:"标清",badge:"720P"}],onChange:()=>{}}},
      h("video"));
  }
  const click = label => act(()=>query('[aria-label="'+label+'"]').click());
  try {
    await act(()=>root.render(h(Viewer,{scene:"card",state:"playing"})));
    const video = query("video");
    await click("隐藏直播操作");
    assert.ok(query("[data-clean]"));
    await click("显示直播操作");
    await click("全屏观看");
    assert.equal(query("video"),video);
    assert.deepEqual([...document.querySelectorAll(".cui-live-bar button")].map(b=>b.getAttribute("aria-label")),["开启声音","暂停观看"]);
    await click("退出全屏");
    await act(()=>root.render(h(Viewer,{scene:"detail",state:"idle"})));
    await click("全屏观看");
    assert.ok(query(".cui-live-full"));
    assert.equal(query("video"),video);
    assert.ok(query('[aria-haspopup="dialog"]').disabled);
    await act(()=>root.unmount());
    assert.deepEqual(events,[true,false,true,false]);
  } finally {
    document.removeEventListener("cui-live-viewport",viewport);
  }
});

test("手机浏览器详情从封面全屏时请求横屏，系统退出后释放方向", async () => {
  const root = createRoot(query("main"));
  const calls = [];
  const media = window.matchMedia;
  const orientation = Object.getOwnPropertyDescriptor(window.screen, "orientation");
  window.matchMedia = () => ({matches:true});
  Object.defineProperty(window.screen,"orientation",{configurable:true,value:{
    lock:async mode=>calls.push(mode),unlock:()=>calls.push("unlock")
  }});
  document.fullscreenEnabled = true;
  function Detail() {
    const ref = useRef(null);
    return h(LivePlayer,{scene:"detail",state:"idle",containerRef:ref,view:useLiveFullscreen(ref)},h("video"));
  }
  try {
    await act(()=>root.render(h(Detail)));
    const element = query(".cui-live");
    element.requestFullscreen = async () => {
      document.fullscreenElement = element;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    await act(async()=>query('[aria-label="全屏观看"]').click());
    assert.deepEqual(calls,["landscape"]);
    document.fullscreenElement = null;
    await act(()=>document.dispatchEvent(new Event("fullscreenchange")));
    assert.deepEqual(calls,["landscape","unlock"]);
    assert.equal(query(".cui-live-full"),null);
  } finally {
    await act(()=>root.unmount());
    window.matchMedia = media;
    if (orientation) Object.defineProperty(window.screen,"orientation",orientation);
    else delete window.screen.orientation;
    delete document.fullscreenEnabled;
    delete document.fullscreenElement;
  }
});

/** 触发浏览器原生输入路径，不直接调用组件内部回调。 */
async function drag(value) {
  const input = query("input");
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,String(value));
    input.dispatchEvent(new Event("input",{bubbles:true}));
  });
}

test("电源成功或失败均保留亮度草稿，值或身份改变才清除",async()=>{
  const root = createRoot(query("main"));
  const sent = [];
  const render = (disabled=false, power=false, value=30, device="device-1") => act(() => root.render(h("div",{key:device},
    h(SliderRow,{label:"亮度",value,min:0,max:100,disabled,onConfirm:v=>sent.push(v)}),
    h(SwitchRow,{label:"电源",value:power,disabled,onChange:v=>sent.push(v)}))));
  await render();
  await drag(31);
  for (const power of [false,true]) {
    await act(()=>query('[role="switch"]').click());
    await render(true);
    assert.ok(query("input").disabled);
    await render(false,power);
    assert.equal(query("input").value,"31");
  }
  assert.deepEqual(sent,[true,true]);
  await act(()=>query(".cui-apply button").click());
  assert.deepEqual(sent,[true,true,31]);
  await render(true);
  await render();
  assert.equal(query("input").value,"31");
  await render(false,true,28);
  assert.equal(query("input").value,"28");
  await drag(40);
  await render(false,true,28,"device-2");
  assert.equal(query("input").value,"28");
  await act(()=>root.unmount());
});

test("恢复在线不会重开色温弹层，只有用户重新选择才写入",async()=>{
  const root = createRoot(query("main"));
  const sent=[];
  const render = disabled => act(()=>root.render(h(SelectRow,{label:"色温",disabled,
    options:[{label:"暖白",value:1},{label:"冷白",value:2}],value:1,onChange:v=>sent.push(v)})));
  const trigger = () => query('[aria-haspopup="dialog"]');
  await render(false);
  await act(()=>trigger().click());
  assert.ok(query('[role="dialog"]'));
  await render(true);
  await render(false);
  assert.equal(trigger().getAttribute("aria-expanded"),"false");
  assert.equal(query('[role="dialog"]'),null);
  assert.deepEqual(sent,[]);
  await act(()=>trigger().click());
  await act(()=>query('[aria-pressed="false"]').click());
  assert.deepEqual(sent,[2]);
  await act(()=>root.unmount());
});

test("独立产品页只读取获权遥测，卸载后停止渲染", async () => {
  const {mountProduct} = await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost} = await import("@cubee-slide/cubee-console-sdk");
  const permissions = {read:["power"],write:[],services:[],events:[]};
  const host = createConsoleHost({deviceId:"a",name:"A",permissions,
    snapshot:{online:true,telemetry:{power:0,hidden:1}},close(){},reportError(){assert.fail();}},permissions);
  const mount = mountProduct(({device}) => h("span",null,JSON.stringify(device.telemetry)));
  let stop;
  await act(() => {stop=mount(query("main"),host.sdk);});
  assert.equal(query("main").textContent,'{"power":0}');
  await act(() => host.update({online:true,telemetry:{power:1,hidden:2}}));
  assert.equal(query("main").textContent,'{"power":1}');
  await act(() => {stop();host.dispose();});
  assert.equal(query("main").textContent,"");
});

test("设备封面随宿主更新或撤回，不依赖遥测值变化", async () => {
  const {mountProduct} = await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost} = await import("@cubee-slide/cubee-console-sdk");
  const snapshot = {online:true, telemetry:{}};
  let deviceInfo = {thumbnailRef:"v1", thumbnailUrl:"cover-1"};
  const permissions = {read:[],write:[],events:[]};
  const host = createConsoleHost({deviceId:"a", name:"A", permissions, snapshot, get deviceInfo(){return deviceInfo;},
    capabilities:{"media.live":{supported:true, authorized:true, available:true}}, close(){}, reportError(){assert.fail();}},
    permissions, {required:[], optional:["media.live"]});
  const mount = mountProduct(({device}) => h("span", null, device.thumbnailRef, device.thumbnailUrl));
  let stop;
  await act(() => {stop = mount(query("main"), host.sdk);});
  assert.equal(query("main").textContent, "v1cover-1");
  deviceInfo = {thumbnailRef:"v2", thumbnailUrl:"cover-2"};
  await act(() => host.update(snapshot));
  assert.equal(query("main").textContent, "v2cover-2");
  deviceInfo = {};
  await act(() => host.update(snapshot));
  assert.equal(query("main").textContent, "");
  await act(() => {stop(); host.dispose();});
});

test("机主分享和删除行共用禁用状态，删除只打开宿主确认，非机主无删除入口", async () => {
  const {mountProduct, DeviceSharingSettingsGroup, DeviceDeleteRow} = await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost} = await import("@cubee-slide/cubee-console-sdk");
  const permissions = {read:[],write:[],services:[],events:[]};
  const routes = [];
  for (const [owner, bound, busy] of [[true,true,false],[true,true,true],[false,true,false],[false,false,false],[true,false,false]]) {
    const host = createConsoleHost({deviceId:"a", name:"A", permissions, snapshot:{online:true,telemetry:{}},
      deviceInfo:{access:{owner,bound,scopes:[]}}, capabilities:{"system.navigate":{supported:true,authorized:true,available:true}},
      system:{navigate:async path=>routes.push(path)}, close(){}, reportError(){assert.fail();}},
      permissions, {required:["system.navigate"],optional:[]});
    const mount = mountProduct(({device}) => h("div",null,
      h(DeviceSharingSettingsGroup,{device,removalDisabled:busy},h(DeviceDeleteRow)),
      !owner && h(DeviceDeleteRow,{device})));
    let stop;
    await act(() => {stop=mount(query("main"),host.sdk);});
    const rows = [...document.querySelectorAll(".cui-group > .cui-card > button")];
    if (owner && bound) {
      assert.equal(query(".cui-group h2").textContent,"设备管理");
      assert.deepEqual(rows.map(row=>row.textContent),["分享设备","删除设备"]);
      assert.ok(rows[0].querySelector(".lucide-share-2"));
      assert.ok(rows[1].querySelector(".lucide-trash-2"));
      assert.equal(rows[1].dataset.danger,"true");
      assert.ok(!rows[1].querySelector(".cui-chevron"));
      for (const row of rows) {
        assert.equal(row.disabled,busy);
        await act(() => row.click());
      }
    } else assert.equal(query("main button"),null);
    await act(() => {stop();host.dispose();});
  }
  assert.deepEqual(routes,["sharing","settings/remove"]);
});

test("设备图缺失时保留通用图标，加载失败时使用产品自定义回退", async () => {
  const {DeviceIdentityCard} = await import("@cubee-slide/cubee-ui/console");
  const root = createRoot(query("main"));
  const device = {name:"A",online:true,productKey:"demo"};
  await act(()=>root.render(h(DeviceIdentityCard,{device})));
  assert.equal(query(".cui-avatar svg").getAttribute("width"),"24");
  await act(()=>root.render(h(DeviceIdentityCard,{device:{...device,productIcon:"broken.png"},fallback:h("i",null,"备用")})));
  await act(()=>query(".cui-avatar img").dispatchEvent(new Event("error")));
  assert.equal(query(".cui-avatar").textContent,"备用");
  await act(()=>root.unmount());
});

const pointer = (type, id=1) => act(() => {
  const event = new window.MouseEvent(type,{bubbles:true});
  Object.defineProperty(event,"pointerId",{value:id});
  query("input").dispatchEvent(event);
});
const key = (type, key="ArrowRight") => act(() =>
  {query("input").dispatchEvent(new window.KeyboardEvent(type,{key,bubbles:true}));});

test("松手只提交最终小数一次，等待锁定，拒绝和超时恢复已知值，撤权丢弃迟到回执",async()=>{
  const root=createRoot(query("main"));
  const calls=[];
  let finish;
  const render=(extra={})=>act(()=>root.render(h(SliderRow,{min:0,max:1,step:0.1,value:0,commit:"release",
    label:"范围",onConfirm:value=>{calls.push(value);return new Promise(resolve=>{finish=resolve;});},...extra})));
  await render();
  await pointer("pointerdown");
  for (const n of [0.1,0.2,0.7]) await drag(n);
  assert.deepEqual(calls,[]);
  await pointer("pointerup");
  assert.equal(query(".cui-slider").ariaBusy,"true");
  assert.match(query('[role="status"]').textContent,/^等待确认 · 0 →0\.7$/);
  assert.equal(query("input").getAttribute("aria-valuetext"), "当前 0，目标 0.7");
  await pointer("pointerdown");await drag(1);await pointer("pointerup");
  assert.deepEqual(calls,[0.7]);
  await act(async()=>finish({status:"failed",message:"设备忙，请稍后再试"}));
  assert.equal(query("input").value,"0");
  assert.match(query('[role="alert"]').textContent,/设备忙/);
  await pointer("pointerdown");await drag(1);await pointer("pointerup");
  await act(async()=>finish({status:"unknown"}));
  assert.match(query('[role="alert"]').textContent,/核对设备状态/);
  await pointer("pointerdown");await drag(0.5);await pointer("pointerup");
  await render({readOnly:true});
  await act(async()=>finish({status:"failed",message:"过期"}));
  assert.equal(query('[role="alert"]'),null);
  assert.ok(query("input").disabled);
  assert.deepEqual(calls,[0.7,1,0.5]);
  await act(()=>root.unmount());
});

test("拖回原点、手势取消、禁用、换会话和卸载均不补发，键盘连按只提交一次",async()=>{
  const root=createRoot(query("main"));
  const sent=[];
  const render=(extra={})=>act(()=>root.render(h(SliderRow,{label:"音量",min:0,max:100,value:65,commit:"release",
    onConfirm:v=>sent.push(v),...extra})));
  await render();
  for(const action of ["reset","pointercancel","lostpointercapture","disabled","session"]) {
    await pointer("pointerdown");await drag(100);
    if(action==="reset") await drag(65);
    else if(action==="disabled") {await render({disabled:true});await render();}
    else if(action==="session") await render({sessionKey:"new"});
    else await pointer(action);
    await pointer("pointerup");
    assert.equal(query("input").value,"65");
  }
  assert.deepEqual(sent,[]);
  for (const value of [66,67,68]) {await key("keydown");await drag(value);await key("keyup");}
  assert.deepEqual(sent,[]);
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});
  assert.deepEqual(sent,[68]);
  await key("keydown");await drag(77);await key("keyup");
  await act(()=>root.unmount());
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.deepEqual(sent,[68]);
});

test("应用与恢复位置固定，遥测确认后保留焦点，其他字段写入不丢失草稿",async()=>{
  const root=createRoot(query("main"));
  const sent=[];
  const render=(value=65)=>act(()=>root.render(h(SliderRow,{label:"亮度",value,min:0,max:100,commit:"apply",
    onConfirm:n=>sent.push(n)})));
  await render();
  const input=query("input"),apply=query(".cui-apply button"),reset=query('[data-variant="secondary"]');
  assert.ok(apply.disabled && reset.disabled);
  await drag(66);
  await act(()=>reset.click());
  assert.equal(input.value,"65");
  await drag(67);
  assert.deepEqual(sent,[]);
  await act(()=>apply.click());
  await render(67);
  assert.deepEqual(sent,[67]);
  assert.equal(query(".cui-apply button"),apply);
  assert.equal(document.activeElement,input);
  await act(()=>root.unmount());
});

test("弹层使用实例主题，未选项不带箭头，确认框可指定容器",async()=>{
  const {ConfirmDialog}=await import("@cubee-slide/cubee-ui/react");
  const root=createRoot(query("main"));
  await act(()=>root.render(h("section",{"data-cui-theme":"dark"},h(SelectRow,{label:"模式",
    value:2,options:[{label:"阅读",value:1},{label:"夜间",value:2}],onChange(){}}))));
  await act(()=>query('[aria-haspopup="dialog"]').click());
  assert.ok(query('section[data-cui-theme=dark] [role=dialog]'));
  assert.equal(query('[aria-pressed=false] svg'),null);
  assert.ok(query('[aria-pressed=true] .lucide-check'));
  assert.equal(document.body.dataset.cuiTheme,undefined);
  const container=document.createElement("aside");
  document.body.append(container);
  await act(()=>root.render(h(ConfirmDialog,{container,title:"确认",open:true,description:"放弃修改？",
    confirmLabel:"放弃",onConfirm(){},onOpenChange(){}})));
  assert.ok(container.querySelector('[role=alertdialog]'));
  await act(()=>root.unmount());
  container.remove();
});

test("确认框聚焦安全操作，等待期间保留两个按钮，禁止取消、关闭和重复提交", async () => {
  const {ConfirmDialog} = await import("@cubee-slide/cubee-ui/react");
  const root = createRoot(query("main"));
  const changes = [];
  let submits = 0;
  const render = loading => act(() => root.render(h(ConfirmDialog, {
    title:"删除设备", description:"删除后将失去控制权。", open:true, loading, danger:true,
    cancelLabel:"保留设备", confirmLabel:loading ? "删除中…" : "确认删除",
    onConfirm:() => submits++, onOpenChange:value => changes.push(value)
  })));
  try {
    await render(false);
    const [cancel, confirm] = document.querySelectorAll(".cui-panel .cui-buttons button");
    assert.equal(document.activeElement, cancel);
    await act(() => confirm.click());
    await render(true);
    assert.equal(query(".cui-buttons button:first-child"), cancel);
    assert.equal(query(".cui-buttons button:last-child"), confirm);
    assert.ok(cancel.disabled && confirm.disabled);
    assert.equal(confirm.textContent, "删除中…");
    assert.equal(confirm.getAttribute("aria-busy"), "true");
    await act(() => {
      cancel.click();
      confirm.click();
      document.dispatchEvent(new window.KeyboardEvent("keydown", {key:"Escape", bubbles:true, cancelable:true}));
    });
    assert.equal(submits, 1);
    assert.deepEqual(changes, []);
    await render(false);
    assert.ok(!cancel.disabled && !confirm.disabled);
    await act(() => cancel.click());
    assert.deepEqual(changes, [false]);
  } finally {
    await act(() => root.unmount());
  }
});

test("公共错误转换保留业务原因和字段提示，屏蔽传输异常、技术正文和堆栈", async () => {
  const {getErrorMessage} = await import("@cubee-slide/cubee-ui/console");
  const fallback = "录像记录读取失败，请重试";
  const request = (status, data) => Object.assign(new Error("Request failed with status code " + status),
    {isAxiosError:true, response:{status, data}});
  const reason = "当前设备没有可访问的录像。";
  assert.equal(getErrorMessage(request(400, {code:"A0401", message:reason}), fallback), reason);
  assert.equal(getErrorMessage(request(400, {code:"A0401", message:"参数错误", details:{id:" ", date:"日期范围过大"}}), fallback), "日期范围过大");
  assert.equal(getErrorMessage(new Error("仅机主可以分享设备"), fallback), "仅机主可以分享设备");
  for (const error of [request(503), request(503, "<html>代理错误</html>"), request(400, {message:"Malformed JSON request"}),
    request(503, {message:"<html>网关异常</html>"}), request(500, {message:'{"message":"服务异常"}'}),
    request(400, {message:"加载失败\n    at request (internal.js:1:2)"}), new Error("Network Error"),
    Object.assign(new Error("网络异常"), {isAxiosError:true}), null]) {
    assert.equal(getErrorMessage(error, fallback), fallback);
  }
});

test("混合设置复用首页，返回保护未保存修改，撤销能力立即关闭页面并清理订阅",async()=>{
  const {mountProduct,ConsoleSettingsPage}=await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost}=await import("@cubee-slide/cubee-console-sdk");
  const {useEffect}=await import("react");
  const permissions={read:["level"],write:[]};
  const capability={supported:true,authorized:true,available:true};
  const host=createConsoleHost({deviceId:"d",name:"设备",permissions,snapshot:{online:true,telemetry:{level:0}},
    capabilities:{"media.live":capability},close(){assert.fail("不应退出控制台");},reportError(){assert.fail();}},
    permissions,{required:[],optional:["media.live"]});
  const settings={version:1,groups:[{title:"功能",items:[
    {type:"info",property:"level",label:"档位"},{type:"productPage",pageId:"edit",label:"编辑"}]}]};
  let allowed=true,disposed=0;
  function Editor({setDirty}){
    useEffect(()=>()=>{disposed++;},[]);
    return h("button",{id:"dirty",onClick:()=>setDirty(true)},"修改");
  }
  const mount=mountProduct(({device})=>h(ConsoleSettingsPage,{device,settings,
    pages:[{id:"edit",canOpen:()=>allowed,required:["media.live"],component:Editor}],
    renderField:()=>h("span",null,"替换档位")},h("div",null,"扩展分组")));
  let stop;
  await act(()=>{stop=mount(query("main"),host.sdk);});
  assert.match(query("main").textContent,/替换档位编辑扩展分组/);
  const scroll=query(".cui-scroll"),open=query(".cui-row");
  scroll.scrollTop=150;
  allowed=false;
  await act(()=>open.click());
  assert.equal(query("#dirty"),null);
  allowed=true;
  open.focus();
  await act(()=>open.click());
  assert.equal(document.querySelectorAll(".cui-identity").length,1);
  await act(()=>query("#dirty").click());
  await act(()=>host.back());
  assert.match(query('[role="alertdialog"]').textContent,/放弃未保存/);
  await act(()=>host.back());
  assert.ok(!query('[role="alertdialog"]'),"弹窗仍在");
  assert.ok(query("#dirty"));
  await act(()=>host.back());
  await act(()=>query('[data-variant="danger"]').click());
  assert.equal(disposed,1);
  assert.ok(document.activeElement===open,"焦点落在 "+document.activeElement.tagName);
  assert.equal(query(".cui-scroll").scrollTop,150);
  await act(()=>open.click());
  await act(()=>host.updateCapabilities({}));
  assert.equal(disposed,2);
  assert.ok(!query(".cui-row"),"仍有可见的行");
  await act(()=>host.dispose("revoked"));
  assert.equal(query("main").textContent,"");
  await act(()=>stop());
});

test("直接分享接收者只请求宿主设置，家庭成员及无权账号无管理操作",async()=>{
  const {mountProduct,DeviceSharingSettingsGroup,DeviceDeleteRow}=await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost}=await import("@cubee-slide/cubee-console-sdk");
  const permissions={read:[],write:[]},routes=[];
  const capability={supported:true,authorized:true,available:true};
  for(const sources of [["DIRECT"],["HOME"],["DIRECT","HOME"],[]]) {
    const host=createConsoleHost({deviceId:"d",name:"设备",permissions,snapshot:{online:true,telemetry:{}},
      deviceInfo:{access:{owner:false,bound:false,scopes:[],sources}},
      capabilities:{"system.openSettings":capability,"system.navigate":capability},
      system:{openSettings:async()=>routes.push("settings"),navigate:async path=>routes.push(path)},
      close(){},reportError(){assert.fail();}},permissions,{required:["system.openSettings","system.navigate"],optional:[]});
    const mount=mountProduct(({device})=>h(DeviceSharingSettingsGroup,{device},h(DeviceDeleteRow)));
    let stop;
    await act(()=>{stop=mount(query("main"),host.sdk);});
    assert.equal(query("main").textContent,sources.join()==="DIRECT"?"设备管理移除设备":"");
    await act(()=>query(".cui-row")?.click());
    await act(()=>{stop();host.dispose();});
  }
  assert.deepEqual(routes,["settings"]);
});

test("属性进度绑定本次请求，外部回执与迟到事件不更新当前控件",async()=>{
  const {mountProduct,useDevicePropertyControl}=await import("@cubee-slide/cubee-ui/console");
  const {createConsoleHost}=await import("@cubee-slide/cubee-console-sdk");
  const permissions={read:["n"],write:["n"]};
  let finish,dispatch;
  const host=createConsoleHost({deviceId:"d",name:"D",permissions,snapshot:{online:true,telemetry:{n:1}},
    submit(type,id,v,notify){notify({reqId:"mine",status:"submitted"});return new Promise(r=>{finish=r;});},
    close(){},reportError(){assert.fail();}},permissions);
  const listeners=new Set();
  const sdk={...host.sdk,onCommand:fn=>{
    listeners.add(fn);const off=host.sdk.onCommand(fn);
    return ()=>{listeners.delete(fn);off();};
  }};
  const mount=mountProduct(()=>{
    const {execute,message}=useDevicePropertyControl({identifier:"n",pendingMessage:()=>"发送",
      acceptedMessage:()=>"等待",confirmedMessage:()=>"已确认"});
    dispatch=execute;
    return h("span",null,message);
  });
  let stop,task;
  await act(()=>{stop=mount(query("main"),sdk);});
  await act(()=>{task=dispatch(2);});
  const progress=(reqId,status="accepted")=>act(()=>{for(const send of listeners)send({reqId,status});});
  await progress("other");
  assert.equal(query("main").textContent,"发送");
  await progress("mine");
  assert.equal(query("main").textContent,"等待");
  await progress("mine","syncing");
  assert.equal(query("main").textContent,"正在同步最新状态…");
  await act(async()=>{finish({reqId:"mine",status:"unknown",message:"请核对设备状态"});await task;});
  await progress("mine");
  assert.equal(query("main").textContent,"请核对设备状态");
  await act(()=>{stop();host.dispose();});
  assert.equal(listeners.size,0);
});

test("错误提示优先，关闭后保留最后一条低优先级消息", async () => {
  const {ToastProvider, useToast} = await import("@cubee-slide/cubee-ui/react");
  const root = createRoot(query("main"));
  function Sample() {
    const {pushToast} = useToast();
    return h("button", {onClick() {
      pushToast("同步失败", "error");
      pushToast("第一次刷新", "info");
      pushToast("刷新完成", "success");
    }}, "刷新");
  }
  await act(()=>root.render(h(ToastProvider,null,h(Sample))));
  await act(()=>query("main button").click());
  assert.equal(query(".cui-toast [role=alert]").textContent,"同步失败");
  await act(()=>query(".cui-toast button").click());
  assert.equal(query(".cui-toast [role=status]").textContent,"刷新完成");
  await act(()=>query(".cui-toast button").click());
  assert.equal(query(".cui-toast"),null);
  await act(()=>root.unmount());
});
