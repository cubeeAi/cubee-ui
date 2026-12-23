import {useEffect, useRef, useState} from "react";
import {Check, Copy} from "lucide-react";

/** 直接渲染文本，保留 JSX、命令及自定义文案的原始复制内容。 */
export function Code({title, source, compact=false}:{title:string; source:string; compact?:boolean}) {
  const [result, setResult] = useState("");
  const code = useRef<HTMLElement>(null);
  useEffect(()=>{
    setResult("");
    code.current?.parentElement?.scrollTo(0,0);
  },[source]);
  useEffect(()=>{
    if(!result) return;
    const timer = setTimeout(()=>setResult(""),2000);
    return ()=>clearTimeout(timer);
  },[result]);

  async function copy(){
    try {
      await navigator.clipboard.writeText(source);
      setResult("已复制");
    } catch {
      const selection = window.getSelection();
      if(code.current) selection?.selectAllChildren(code.current);
      setResult("请手动复制");
    }
  }
  const action = <button className="copy" aria-label={"复制 "+title} onClick={copy}>
    {result==="已复制"?<Check size={16}/>:<Copy size={16}/>}
    <span aria-live="polite">{result || (compact?"":"复制")}</span>
  </button>;
  return compact ? <div className="install"><span aria-hidden="true">$</span><code ref={code}>{source}</code>{action}</div> :
    <section className="code">
      <div className="line"><strong>{title}</strong>{action}</div>
      <pre tabIndex={0}><code ref={code}>{source.split(/(\/\/[^\n]*|"[^"\n]*"|\b(?:export|import|from|return|function|const|true|false|async|await|new)\b|<\/?[A-Z]\w*)/g)
        .map((part,i)=>i%2?<span key={i} className={part.startsWith('"')?"string":part.startsWith("//")?"comment":"keyword"}>{part}</span>:part)}</code></pre>
    </section>;
}

/** 提供声明映射的行才显示写法切换。 */
export function Syntax({react, change}:{react:boolean; change:(value:boolean)=>void}){
  return <div className="switcher" role="group" aria-label="示例写法">
    <button aria-pressed={!react} onClick={()=>change(false)}>设置声明</button>
    <button aria-pressed={react} onClick={()=>change(true)}>React</button>
  </div>;
}
