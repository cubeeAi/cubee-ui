import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** 服务端只输出初始标记，浏览器在绘制前清理过期交互。 */
export const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function failure(result: unknown) {
  if (!result || typeof result !== "object" || !("status" in result) || result.status === "confirmed") return;
  if (result.status !== "failed") return "暂未确认执行结果，请核对设备状态后再调整";
  return "message" in result && typeof result.message === "string" && result.message
    ? result.message : "设备拒绝了操作，请检查设备状态后重试";
}

/** 同步回调只表示发出意图。异步回调结束前锁定本控件，不把受理或本地预览当成上报值。 */
export function useIntent<T>(submit: (value: T) => unknown) {
  const [pending, setPending] = useState<T>();
  const [error, setError] = useState<string>();
  const request = useRef<object>();
  useBrowserLayoutEffect(() => () => { request.current = undefined; }, []);
  function send(value: T) {
    if (request.current) return;
    const token = request.current = {};
    setError(undefined);
    function reject(cause: unknown) {
      if (request.current !== token) return;
      setError(cause instanceof Error && cause.message ? cause.message : "操作未完成，请检查设备状态后重试");
    }
    try {
      const result = submit(value);
      if (result && typeof (result as Promise<unknown>).then === "function") {
        setPending(value);
        void Promise.resolve(result).then(response => {
          if (request.current === token) setError(failure(response));
        }, reject).finally(() => {
          if (request.current !== token) return;
          request.current = undefined;
          setPending(undefined);
        });
        return;
      }
      const message = failure(result);
      if (message) setError(message);
      request.current = undefined;
      return !message;
    } catch (cause) {
      reject(cause);
      request.current = undefined;
    }
  }
  return {pending, error, send, clearError: () => setError(undefined)};
}
