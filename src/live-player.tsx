import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowLeft, Check, LoaderCircle, Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { BottomSheet } from "./react.js";

/** 全屏只改变展示，不替换媒体节点。仅响应所属元素的全屏事件，避免多张卡片互相干扰。 */
export function useLiveFullscreen(ref: RefObject<HTMLElement | null>) {
  const [fullscreen, setFullscreen] = useState(false);
  const leave = useCallback(async () => {
    const node = ref.current;
    if (node && document.fullscreenElement === node) {
      try { await document.exitFullscreen(); }
      catch { if (document.fullscreenElement === node) return; }
    }
    setFullscreen(false);
  }, [ref]);
  useEffect(() => {
    const changed = () => setFullscreen(!!ref.current && document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, [ref]);
  useEffect(() => {
    if (!fullscreen) return;
    // 移动浏览器要求在系统全屏内锁定方向。宿主自行管理系统栏，不能重复锁定。
    const orientation = window.screen?.orientation as (ScreenOrientation & {lock?: (mode: "landscape") => Promise<void>}) | undefined;
    const lock = document.fullscreenElement === ref.current && window.matchMedia?.("(pointer: coarse)").matches
      && typeof orientation?.lock === "function";
    let released = false, owned = false;
    if (lock) void orientation.lock!("landscape").then(() => {
      owned = true;
      if (released && !document.fullscreenElement) orientation.unlock();
    }, () => {
      // 手机浏览器限制锁屏方向时，详情仍可通过内部画布横向展示。
    });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !ref.current?.querySelector('[role="dialog"]')) void leave();
    };
    const hide = () => { if (document.hidden) void leave(); };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    return () => {
      released = true;
      if (owned) orientation?.unlock();
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [fullscreen, leave, ref]);
  const toggleFullscreen = async () => {
    if (fullscreen) return leave();
    const node = ref.current;
    if (!node || document.fullscreenElement) return;
    if (document.fullscreenEnabled && node.requestFullscreen && !node.closest("[data-ipc-native]")) {
      try { await node.requestFullscreen(); return; }
      catch { /* 内嵌浏览器可能拒绝系统全屏，继续使用同一节点铺满窗口。 */ }
    }
    if (ref.current === node && !document.hidden) setFullscreen(true);
  };
  return {fullscreen, toggleFullscreen, leave};
}

interface LiveAudio {
  listenPhase: string;
  listenRequested: boolean;
  availability: string;
  capabilities?: { listen?: boolean } | null;
  device?: { microphoneEnabled?: boolean } | null;
}

export interface LivePlayerProps {
  containerRef: RefObject<HTMLDivElement | null>;
  view: ReturnType<typeof useLiveFullscreen>;
  scene: "card" | "detail";
  state: string;
  children: ReactNode;
  header?: ReactNode;
  actions?: ReactNode;
  notice?: ReactNode;
  audio?: LiveAudio;
  onListen?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  quality?: {
    value?: string;
    options: readonly {value: string; label: string; badge: string}[];
    pending?: boolean;
    disabled?: boolean;
    onChange: (value: string) => void;
  };
}

/** 只管理工具层与全屏展示。播放、权限和设备操作均由调用方提供，切换布局不触发建会。 */
export function LivePlayer({containerRef, view, scene, state, children, header, actions, notice, audio,
  onListen, onPause, onResume, quality}: LivePlayerProps) {
  const {fullscreen, toggleFullscreen} = view;
  const playing = state === "playing";
  const card = scene === "card";
  const [visible, show] = useState(true);
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  const selected = quality?.options.find(option => option.value === quality.value);
  const locked = !playing || !selected || quality?.pending || quality?.disabled;
  const reset = useCallback(() => {
    window.clearTimeout(timer.current);
    if (playing && !open) timer.current = window.setTimeout(() => {
      if (!containerRef.current?.querySelector("button:focus-visible")) show(false);
    }, 3500);
  }, [playing, open, containerRef]);
  useEffect(() => {
    show(true);
    reset();
    return () => window.clearTimeout(timer.current);
  }, [reset, fullscreen]);
  useEffect(() => { if (locked) setOpen(false); }, [locked]);
  // 宿主只需知道展示范围。未建会的封面同样能全屏，退出和卸载必须成对恢复。
  useEffect(() => {
    if (!fullscreen) return;
    const notify = (enabled: boolean) => document.dispatchEvent(new CustomEvent("cui-live-viewport", {detail: enabled}));
    notify(true);
    return () => { notify(false); };
  }, [fullscreen]);
  const listening = audio?.listenPhase === "listening";
  const pending = !!audio && ["starting","waiting","stopping"].includes(audio.listenPhase);
  const sound = audio && onListen && <button type="button" className="cui-live-key" aria-label={audio.listenRequested ? "关闭声音" : "开启声音"}
    aria-pressed={listening} aria-busy={pending || undefined} disabled={!playing || audio.availability !== "ready" ||
      (!audio.listenRequested && (!audio.capabilities?.listen || !audio.device?.microphoneEnabled)) || audio.listenPhase === "stopping"}
    onClick={onListen}>{pending ? <LoaderCircle className="cui-live-spin"/> : listening ? <Volume2/> : <VolumeX/>}</button>;
  const transport = (onPause || onResume) && <button type="button" className="cui-live-key" aria-label={onPause ? "暂停观看" : "继续观看"}
    onClick={onPause ?? onResume}>{onPause ? <Pause/> : <Play/>}</button>;
  const qualityKey = quality && <button type="button" className="cui-live-key" aria-label={"视频画质" + (selected ? "，" + selected.label : "")}
    aria-haspopup="dialog" aria-expanded={open} aria-busy={quality.pending} disabled={locked} onClick={() => setOpen(true)}>
    {quality.pending ? <LoaderCircle className="cui-live-spin"/> : <span>{selected?.badge ?? "画质"}</span>}
  </button>;
  const clean = playing && !visible && !open;
  return <div ref={containerRef as RefObject<HTMLDivElement>} className={"cui-live" + (fullscreen ? " cui-live-full" : "")}
    data-scene={scene} data-player-state={state} data-clean={clean || undefined}
    onPointerDownCapture={reset} onBlur={reset}>
    <div className="cui-live-stage" ref={stage}>
      {children}
      {playing && <button className="cui-live-toggle" type="button" aria-expanded={!clean}
        aria-label={clean ? "显示直播操作" : "隐藏直播操作"} onClick={() => { show(clean); reset(); }}/>}
      <div className="cui-live-chrome">
        {(fullscreen || header) && <div className="cui-live-top">
          {fullscreen && <button type="button" className="cui-live-key" aria-label="退出全屏" onClick={toggleFullscreen}><ArrowLeft/></button>}
          {header}
          {fullscreen && !card && <div className="cui-live-tools">{sound}{qualityKey}</div>}
        </div>}
        {(!fullscreen || card) && <div className="cui-live-bar">
          {card ? <>{sound}{transport}</> : <>{transport}{sound}{qualityKey}</>}
          {!fullscreen && <button className="cui-live-key" type="button" aria-label="全屏观看" onClick={toggleFullscreen}><Maximize2/></button>}
        </div>}
        {fullscreen && actions && <aside className="cui-live-actions" aria-label="全屏直播操作">{actions}</aside>}
        {notice}
      </div>
      {quality && <BottomSheet open={open && !locked} onOpenChange={setOpen} title="视频画质选择"
        container={stage.current ?? undefined}>
        <div className="cui-live-options">{quality.options.map(option =>
          <button type="button" key={option.value} aria-pressed={selected === option} onClick={() => {
            setOpen(false);
            if (selected !== option) quality.onChange(option.value);
          }}>{option.label}{selected === option && <Check aria-hidden="true"/>}</button>)}</div>
      </BottomSheet>}
    </div>
  </div>;
}
