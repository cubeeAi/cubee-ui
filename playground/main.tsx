import {createRoot} from "react-dom/client";
import {useEffect,useRef,useState} from "react";
import {ChevronDown, ExternalLink, Github, Menu, Moon, Search, Sun, RotateCcw, X, Smartphone, SlidersHorizontal} from "lucide-react";
import {Icon, icons, ToastProvider, type IconName} from "../src/react";
import "../src/tokens.css";
import "../src/styles.css";
import "../src/datetime.css";
import "../src/controls.css";
import "../src/feedback.css";
import "./site.css";
import {Code, Syntax} from "./code";
import {Home, Tutorial, Simulator, version} from "./lamp";
import {fieldCode, reactSnippet} from "./snippets";
import cube from "./cube.svg";
import type {Demo, DemoProps} from "./catalog";
import base from "./base";
import dates from "./datetime";
import controls from "./controls";
import feedback from "./feedback";
import figma from "./figma.json";
import api from "./props.json";
import tokens from "../src/tokens.css?raw";

const components = [...base,...dates,...controls,...feedback];
const found = new Set(components.map(c=>c.name));
if (found.size !== components.length || figma.some(f=>!found.has(f.name))) throw Error("组件预览缺失或重复");
const foundations:Demo[] = [
  {name:"Tokens", title:"设计变量", category:"基础样式", description:"读取当前主题下的实际 CSS 值。", render:()=> <Tokens/>,example:".panel { background: var(--cui-surface); color: var(--cui-text); }"},
  {name:"Icon", title:"图标", category:"基础样式", description:"点击图标复制 TypeScript 示例。纯装饰图标自动隐藏朗读。",render:()=> <Icons/>,example:'<Icon name="lamp" label="台灯"/>'}
];
const catalog = [...foundations,...components].map(c=>{
  const source = figma.find(x=>x.name===c.name);
  const variants = [...new Set([...(source?.variants??[]),...(c.variants??[])])];
  return {...c, id: source?.id, variantIds:source?.variantIds, variants:variants.length?variants:["默认"]};
});
const groups = [...new Set(catalog.map(c=>c.category))];
const params = new URLSearchParams(location.search);
const defaultName = "SliderRow";
const widths=[320,360,375,390,430,768,1024];
const isPage = (name:string) => name.endsWith("Page");
const propsDescriptions:Record<string,string>={
  value:"受控值或设备当前值",defaultValue:"非受控初值",onChange:"用户修改后回传新值",onClick:"触发操作",onConfirm:"提交当前选择",onCancel:"放弃本次操作",
  label:"可读名称",title:"标题",children:"自定义内容",icon:"图标插槽",description:"说明或摘要",hint:"标签右侧状态说明",disabled:"禁止操作",readOnly:"只读展示",loading:"处理中",
  status:"由调用方提供的状态",target:"待确认目标值",variant:"外观或行为变体",className:"附加样式类",style:"局部样式",open:"面板是否打开",
  onOpenChange:"请求切换面板可见性",error:"错误原因",onRetry:"显式重试",min:"下限",max:"上限",step:"步长",unit:"单位",options:"可选项",onBack:"返回上一层",
  onRefresh:"请求刷新",telemetry:"已授权的设备快照",read:"允许展示的属性",write:"允许写入的属性",onWrite:"提交指定属性的写入意图",
  backLabel:"返回文案",backAriaLabel:"返回按钮的朗读名称",headerActions:"右侧操作区",bottomActions:"底部操作区",contentClassName:"正文样式类",
  scrollRef:"正文滚动容器引用",name:"名称或图标标识",product:"产品显示名",image:"设备图片",online:"设备是否在线",type:"原生控件类型",action:"附加操作",
  selected:"是否选中",suffix:"输入框尾部内容",placeholder:"空值提示",required:"必填约束",container:"弹层挂载节点",trigger:"打开面板的触发元素",
  confirmLabel:"确认操作文案",cancelLabel:"取消操作文案",danger:"危险操作强调",confirmDisabled:"禁止确认",spec:"设备信息声明",commit:"松手或手动应用",
  sessionKey:"会话变化时重置草稿",identity:"设备摘要",fields:"设置声明与读写参数",pages:"注册的独立页面",onInfo:"打开设备信息",infoSummary:"信息页摘要",
  management:"管理操作区",subscribeBack:"订阅系统返回并提供解除函数",groups:"已过滤的设置分组",onPage:"打开声明子页",onProductPage:"请求进入产品子页",
  renderField:"自定义单项渲染",trailing:"行尾内容",panel:"对应内容面板",indeterminate:"部分选中",count:"当前数量",total:"总数",actions:"可用操作列表",
  format:"数值显示格式",defaultOpen:"非受控初始展开状态",footer:"底部补充内容",triggerRef:"触发元素引用",loadingLabel:"等待期间文案",samples:"按时间排列的采样",
  emptyLabel:"缺测提示",tone:"语义颜色",minLabel:"下限名称",maxLabel:"上限名称",blocked:"不可操作的方向或范围",position:"当前位置",today:"今天的本地日期",
  hasRecord:"当天是否有记录",adjacent:"是否在相邻月份",range:"日期所在区间",tabIndex:"键盘聚焦顺序",mode:"选择模式",records:"有记录的日期",recordLabel:"记录提示",
  onMonthChange:"可见月份变更",allowAll:"允许全选",startLabel:"起点名称",endLabel:"终点名称",precision:"选择精度",date:"本地日期",timeZoneLabel:"时区提示",
  validate:"返回业务校验结果",values:"可选数值",onStart:"请求启动",onPause:"请求暂停",onResume:"请求继续",start:"开始时刻",end:"结束时刻",endsNextDay:"是否跨日",
  items:"按显示顺序排列的数据",retryLabel:"重试文案",thumbnail:"缩略图",duration:"时长",missing:"内容是否缺失",onManage:"打开管理入口",manageLabel:"管理入口文案",
  statusLabel:"自定义阶段说明",empty:"空内容",currentVersion:"设备上报的当前版本",targetVersion:"目标固件版本",progress:"模块独立进度，未知时省略",
  modules:"独立模块及各自状态",notice:"升级期间提示",onComplete:"用户完成并离开结果页",completeLabel:"完成按钮文案",size:"图标尺寸",fallback:"图片不可用时显示的内容",
  rssi:"信号强度，单位 dBm",connected:"是否连接网络",showValue:"显示强度数值",hideUnknown:"隐藏缺测信号",optionLabel:"选项的朗读名称",item:"提示内容与语气",
  dismiss:"关闭当前提示",offline:"离线时只显示最近上报值",renderAction:"为已授权的非空信息添加操作",device:"本次授权范围内的设备快照",removalDisabled:"禁止移除或删除",settings:"产品设置声明"
};

function Tokens(){
  const style=getComputedStyle(document.documentElement);
  const keys=[...new Set([...tokens.matchAll(/(--cui-[\w-]+):/g)].map(m=>m[1]))];
  return <div className="token-list">{keys.map(key=>{
    const value=style.getPropertyValue(key).trim();
    return <div key={key}><i style={{backgroundColor:CSS.supports("color",value)?value:"transparent"}}/><code>{key}</code><span>{value}</span></div>;
  })}</div>;
}

function Icons(){
  const [hint,setHint]=useState("");
  return <><output>{hint}</output><div className="symbols">{(Object.keys(icons) as IconName[]).map(name=>
    <button key={name} onClick={async()=>{
      const example='<Icon name="'+name+'"/>';
      try { await navigator.clipboard.writeText(example); setHint("已复制 "+name); } catch { setHint(example); }
    }}><Icon name={name}/>{name}</button>)}</div></>;
}

/** 独立视口运行真实组件，使媒体查询、固定底栏和弹层使用所选设备宽度。 */
function Sample({name,params}: {name:string;params:URLSearchParams}) {
  const item=catalog.find(c=>c.name===name);
  const root=useRef<HTMLDivElement>(null);
  const variant=params.get("variant")||item?.variants[0]||"";
  // 并列图册不能争抢焦点，仅在单例画布中进入真实键盘焦点态。
  useEffect(()=>{
    if(!location.search.includes("gallery") && /焦点|聚焦/.test(variant))
      root.current?.querySelector<HTMLElement>('input,button,[tabindex="0"]')?.focus({preventScroll:true});
  },[variant]);
  if(!item) return <a href="./">返回组件目录</a>;
  const args:DemoProps={variant,label:params.get("label")||"",
    disabled:params.has("disabled"),customized:params.has("value"),value:Number(params.get("value")??65)};
  return <div className={"sample"+(isPage(name)?" page-example":"")} ref={root} data-node-id={item.variantIds?.[item.variants.indexOf(variant)]} data-name={name} data-variant={args.variant}>
    <ToastProvider>{item.render(args)}</ToastProvider>
  </div>;
}

type Item = typeof catalog[number];
const links = [
  ["", "首页"], ["guide","指南"], [defaultName,"组件"], ["lamp","设备示例"]
];

/** 站内文档通过哈希切换。外部文档另开标签页，保留当前组件的模拟状态。 */
function Site(){
  const [selected,select]=useState(location.hash.slice(1));
  const [dark,toggle]=useState(params.get("theme")==="dark");
  const [menu,expand]=useState(false);
  const theme=dark?"dark":"light";
  const item=catalog.find(c=>c.name===selected);
  const tutorial=selected==="guide" || selected==="lamp";
  const active=item?defaultName:tutorial?selected:"";
  useEffect(()=>{
    function navigate(){select(location.hash.slice(1));expand(false);window.scrollTo(0,0);}
    function escape(event:KeyboardEvent){if(event.key==="Escape") expand(false);}
    window.addEventListener("hashchange",navigate);
    window.addEventListener("keydown",escape);
    return ()=>{
      window.removeEventListener("hashchange",navigate);
      window.removeEventListener("keydown",escape);
    };
  },[]);
  useEffect(()=>{
    document.documentElement.dataset.cuiTheme=theme;
    const url=new URL(location.href);
    if(dark) url.searchParams.set("theme","dark");
    else url.searchParams.delete("theme");
    history.replaceState(null,"",url);
  },[theme]);
  useEffect(()=>{
    document.title=(item?item.title+" "+item.name:selected==="guide"?"快速开始":selected==="lamp"?"智能台灯":"智能设备组件库")+" · Cubee UI";
  },[selected]);
  return <>
    <header className="mast">
      <div>
        <a className="brand" href="#" onClick={()=>expand(false)}><img src={cube} alt=""/>Cubee UI</a>
        <nav aria-label="站点导航" className={menu?"expanded":""}>
          {links.map(([name,label])=><a href={"#"+name} key={name} aria-current={name===active?"page":undefined}
            onClick={()=>expand(false)}>{label}</a>)}
          <a href="https://cubeeai.github.io/cubee-console-sdk/" target="_blank" rel="noreferrer" onClick={()=>expand(false)}>控制台 SDK <ExternalLink size={14} aria-hidden/></a>
          <a href="https://cubeeai.github.io/cubee-product-tools/" target="_blank" rel="noreferrer" onClick={()=>expand(false)}>产品工具 <ExternalLink size={14} aria-hidden/></a>
        </nav>
        <div className="utilities">
          <span>v{version}</span>
          <button aria-label={dark?"切换浅色":"切换深色"} onClick={()=>toggle(!dark)}>{dark?<Sun/>:<Moon/>}</button>
          <a href="https://github.com/cubeeAi/cubee-ui" target="_blank" rel="noreferrer" aria-label="GitHub 仓库"><Github/></a>
          <button className="menu-toggle" aria-label="站点导航" aria-expanded={menu} onClick={()=>expand(!menu)}>{menu?<X/>:<Menu/>}</button>
        </div>
      </div>
    </header>
    {item?<Reference item={item} theme={theme}/>:tutorial?<Tutorial key={selected} guide={selected==="guide"} theme={theme}/>:<Home/>}
  </>;
}

/** 目录搜索同时匹配中文、导出名和分类。窄屏在选中或按 Escape 后收起目录。 */
function Reference({item,theme}:{item:Item; theme:string}){
  const [search,filter]=useState("");
  const [menu,expand]=useState(false);
  const [preview,show]=useState(false);
  const opener=useRef<HTMLButtonElement>(null);
  const nav=useRef<HTMLElement>(null);
  const matches=catalog.filter(c=>(c.name+c.title+c.category).toLowerCase().includes(search.trim().toLowerCase()));
  useEffect(()=>{
    show(false);
    expand(false);
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({block:"nearest"});
  },[item]);
  useEffect(()=>{
    if(menu) nav.current?.querySelector("input")?.focus();
  },[menu]);
  return <main className={"reference split"+(preview?" previewing":"")} onKeyDown={event=>{
    if(menu && event.key==="Escape"){expand(false);opener.current?.focus();}
  }}>
    <div className="mobile-bar">
      <button ref={opener} aria-expanded={menu} onClick={()=>expand(!menu)}><Menu size={17}/>组件目录</button>
      <div className="switcher"><button aria-pressed={!preview} onClick={()=>show(false)}>文档</button>
        <button aria-pressed={preview} onClick={()=>show(true)}>预览</button></div>
    </div>
    <nav ref={nav} className={"directory"+(menu?" expanded":"")} aria-label="组件目录">
      <div className="find"><label className="search"><Search size={18}/><input placeholder="搜索组件" aria-label="搜索组件" type="search" value={search} onChange={e=>filter(e.target.value)}/></label>
      <div className="nav-links"><a href={"?gallery=1&theme="+theme}>组件总览</a>
        <a href={"?gallery=1&variants=all&theme="+theme}>全部变体</a></div></div>
      {!matches.length && <p>没有匹配的组件</p>}
      {groups.map(group=>{
        const items=matches.filter(c=>c.category===group);
        return items.length>0 && <section key={group}><h2>{group}</h2>{items.map(c=>
          <a key={c.name} aria-current={c===item?"page":undefined} href={"#"+c.name} onClick={()=>expand(false)}>{c.title}<small>{c.name}</small></a>)}</section>;
      })}
    </nav>
    <Details key={item.name} item={item} theme={theme}/>
  </main>;
}

/** 示例参数和独立预览使用同一份查询，切换组件后重置草稿。 */
function Details({item,theme}:{item:Item;theme:string}){
  const [width,resize]=useState(0);
  const [active,choose]=useState(item.variants[0]);
  const [value,change]=useState<number>();
  const [label,rename]=useState("");
  const [disabled,lock]=useState(false);
  const [version,reset]=useState(0);
  const [react,syntax]=useState(true);
  const codeName=item.name==="ActionButton"?"Button":item.name;
  const list=api[codeName as keyof typeof api]??[];
  const query=new URLSearchParams({sample:item.name,theme,variant:active,label});
  if(value!==undefined)query.set("value",String(value));
  if(disabled)query.set("disabled","1");
  const url="?"+query.toString();
  const example=fieldCode(item.name,{variant:active,label,disabled,customized:value!==undefined,value:value??65});
  function restore(){choose(item.variants[0]);change(undefined);rename("");lock(false);reset(i=>i+1);}
  const variants=<label className="variant">状态与变体<select value={active} onChange={e=>choose(e.target.value)}>{item.variants.map(v=><option key={v}>{v}</option>)}</select></label>;
  return <>
    <article className="document">
      <small className="eyebrow">组件 / {item.category}</small>
      <h1>{item.title} <code>{item.name}</code></h1>
      <p>{item.description}</p>
      {import.meta.env.DEV && item.id && <a href={"https://www.figma.com/design/3LZqhiWg0ftFcmZXhzCHNA/?node-id="+(item.variantIds?.[item.variants.indexOf(active)]??item.id).replace(":","-")} target="_blank" rel="noreferrer">Figma <ExternalLink size={16}/></a>}
      <h2>使用示例</h2>
      {variants}
      {example && <Syntax react={react} change={syntax}/>}
      <Code title={item.name==="Tokens"?"CSS":example && !react?"settings.js":"React · JSX"}
        source={example?(react?example.react:example.declaration):reactSnippet(item,codeName)}/>
      {example?<p>{react?"示例使用本地状态。接入设备后，收到确认再更新 value。":"声明描述属性和控件，权限、快照与回执状态由宿主提供。"} <a href="#lamp">查看台灯示例</a></p>:
        item.name!=="Tokens" && <p>以上为用法片段，数据和事件由调用方提供。<a href="#guide">安装和样式引入</a></p>}
      {list.length>0 && <section className="properties"><h2>Props 与事件</h2>
        <p>星号表示必填。原生透传属性仅列常用项，联合类型按当前模式使用。</p>
        <div><b>参数</b><b>类型</b><b>说明</b></div>
        {list.map(row=><div key={row.key}><strong>{row.key}{row.required?" *":""}</strong><code>{row.type}</code><span>{row.doc || propsDescriptions[row.key] || row.key}</span></div>)}
      </section>}
    </article>
    <aside className="preview">
      <div className="line"><strong><Smartphone size={17}/>实时预览</strong>
        <a href={url} target="_blank" rel="noreferrer">独立预览 <ExternalLink size={15}/></a></div>
      <div className="mobile-variant">{variants}</div>
      <div className="tools">
        <label>画布 <select value={width} onChange={e=>resize(Number(e.target.value))}><option value={0}>自适应</option>{widths.map(w=><option key={w} value={w}>{w} px</option>)}</select></label>
        <button onClick={restore}><RotateCcw size={15}/>重置</button>
      </div>
      {item.category!=="基础样式" && <details className="params">
        <summary><SlidersHorizontal size={16}/>示例参数<ChevronDown size={16}/></summary>
        <label>自定义文案<input value={label} placeholder="使用示例文案" onChange={e=>rename(e.target.value)}/></label>
        <label>示例数值 · {value ?? "图册默认"}<input type="range" min="0" max="100" value={value ?? 65} onChange={e=>change(Number(e.target.value))}/></label>
        <label className="lock"><input type="checkbox" checked={disabled} onChange={e=>lock(e.target.checked)}/>禁用操作</label>
        <small>仅作用于支持该属性的示例。</small>
      </details>}
      <div className="stage"><iframe key={version} width={width || "100%"} title={item.title+"预览"} src={url}/></div>
    </aside>
  </>;
}
/** 按类别并列查看全部控件。整页组件使用自己的滚动容器。 */
function Gallery(){
  return <div className="catalog">{groups.map(group=><section key={group}>
    <h2>{group}</h2><div className="gallery">{catalog.filter(c=>c.category===group).map(c=>
      (params.get("variants")==="all" ? c.variants : [c.variants[0]]).map(variant=>{
        const query=new URLSearchParams(params);
        query.set("variant",variant);
        return <article key={c.name+"-"+variant}><a href={(params.get("theme")==="dark"?"?theme=dark":"./")+"#"+c.name}>{c.title} · {c.name} · {variant}</a>
          <Sample name={c.name} params={query}/>
        </article>;
      }))}</div>
  </section>)}</div>;
}
const sampleName=params.get("sample");
document.documentElement.dataset.cuiTheme=params.get("theme")??"light";
createRoot(document.getElementById("root")!).render(params.has("gallery")?<Gallery/>:sampleName==="Lamp"?<div className="standalone"><Simulator react={params.has("react")}/></div>:sampleName?<Sample params={params} name={sampleName}/>:<Site/>);
