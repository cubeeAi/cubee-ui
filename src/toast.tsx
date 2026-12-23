import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useMemo, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Info, X, TriangleAlert } from "lucide-react";


export type ToastTone = "success" | "warning" | "error" | "info";
type Tone = ToastTone;
type Item = { title: string; tone: Tone };
type Queue = { current?: Item; pending?: Item };
const priority = { error: 2, warning: 1, success: 0, info: 0 };
const icons = { error: CircleAlert, warning: TriangleAlert, success: CircleCheck, info: Info };
const ToastContext = createContext<{ pushToast: (title: string, tone?: ToastTone) => void } | null>(null);

/** 只保留一个较低优先级的候选。相同提示沿用朗读节点，重新开始计时。 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Queue>({});
  const anchor = useRef<HTMLTemplateElement>(null);
  const value = useMemo(() => ({
    pushToast(title: string, tone: ToastTone = "success") {
      const item = { title, tone } satisfies Item;
      setQueue(({ current, pending }) => current && priority[tone] < priority[current.tone]
        ? { current, pending: item } : { current: item, pending });
    },
  }), []);
  const dismiss = useMemo(() => (item: Item) => setQueue(q => q.current === item ? { current: q.pending } : q), []);
  return <ToastContext.Provider value={value}>
    <template ref={anchor}/>{children}
    {queue.current && <Toast container={anchor.current?.closest<HTMLElement>("[data-cui-theme]") ?? undefined} key={queue.current.tone + queue.current.title} item={queue.current} dismiss={dismiss} />}
  </ToastContext.Provider>;
}

/** 挂在当前模态或全屏内部。手动 popover 避免被弹层的变换、滚动或裁切影响。 */
export function Toast({ item, dismiss, container }: { container?: HTMLElement; item: Item; dismiss: (item: Item) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const [host, setHost] = useState(() => Array.from(document.querySelectorAll<HTMLElement>(
    '[role="dialog"]:not([data-state="closed"]),[role="alertdialog"]:not([data-state="closed"])'
  )).pop() ?? document.fullscreenElement ?? container ?? document.body);
  const Icon = icons[item.tone];
  useLayoutEffect(() => {
    const node = ref.current!;
    node.setAttribute("popover", "manual");
    if (node.isConnected) node.showPopover?.();
    // 关闭对话框时将未到期的提示移回页面，避免焦点或悬停暂停后一直占用队列。
    const observer = new MutationObserver(() => {
      if (!host.isConnected) setHost(document.fullscreenElement ?? container ?? document.body);
    });
    if (host !== document.body) observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (node.isConnected) node.hidePopover?.();
    };
  }, [host]);
  useEffect(() => {
    const node = ref.current!;
    let remaining = priority[item.tone] > 0 ? 5000 : 3200;
    let started = 0;
    let timer: number | undefined;
    let hover = node.matches(":hover") && window.matchMedia?.("(hover: hover)").matches === true;
    const update = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        remaining -= performance.now() - started;
        timer = undefined;
      }
      if (hover || node.contains(document.activeElement)) return;
      started = performance.now();
      timer = window.setTimeout(() => dismiss(item), Math.max(0, remaining));
    };
    const enter = (e: PointerEvent) => { if (e.pointerType !== "touch") { hover = true; update(); } };
    const leave = () => { hover = false; update(); };
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("focusin", update);
    node.addEventListener("focusout", update);
    update();
    return () => {
      clearTimeout(timer);
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("focusin", update);
      node.removeEventListener("focusout", update);
    };
  }, [item, dismiss, host]);
  const close = () => {
    if (ref.current?.contains(document.activeElement) && previous.current?.isConnected) previous.current.focus({ preventScroll: true });
    dismiss(item);
  };
  return createPortal(<div ref={ref} className="cui-toast" data-tone={item.tone}
    onFocus={e => { if (e.relatedTarget instanceof HTMLElement) previous.current = e.relatedTarget; }}
    onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }}>
    <Icon size={24} aria-hidden="true" />
    <span role={item.tone === "error" ? "alert" : "status"}>{item.title}</span>
    <button type="button" aria-label="关闭提示" onClick={close}><X size={22} aria-hidden="true" /></button>
  </div>, host);
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
