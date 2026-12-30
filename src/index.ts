export const DLING_ORIGIN = "https://dling.live";
export const LOADER_PATH = "/widget/loader.js";
export const DEFAULT_LOADER_SRC = `${DLING_ORIGIN}${LOADER_PATH}`;

export interface BootOptions {
  channel: string;
  position?: "right" | "left";
  history?: boolean;
  mini?: boolean;
}

export interface IdentifyOptions {
  memberId: string;
  memberHash: string;
}

export type BootCallback = (error: Error | null) => void;

export type OpenReason = "api" | "mini" | "link";
export type CloseReason = "api" | "interaction" | "back" | "player";

export type TrackStage = "visit" | "click" | "form" | "checkout" | "paid";

export interface TrackOptions {
  stage: TrackStage;
  planName?: string;
  amountKrw?: number;
  orderRef?: string;
  idempotencyKey?: string;
}

export interface LoadOptions {
  src?: string;
}

type Command = "boot" | "identify" | "track" | "open" | "close" | "destroy" | "onOpen" | "onClose";
type Global = ((cmd: Command, ...args: unknown[]) => void) & { q?: unknown[][]; loaded?: boolean };

declare global {
  interface Window {
    DlingLive?: Global;
  }
}

export interface DlingLiveApi {
  boot(options: BootOptions, callback?: BootCallback): void;
  identify(options: IdentifyOptions | null): void;
  track(signal: TrackOptions): void;
  open(): void;
  close(): void;
  destroy(): void;

  onOpen(handler: (reason: OpenReason) => void): () => void;
  onClose(handler: (reason: CloseReason) => void): () => void;
}

const SCRIPT_ID = "dlinglive-loader";

function call(cmd: Command, ...args: unknown[]): void {
  window.DlingLive?.(cmd, ...args);
}

function subscribe<R>(cmd: "onOpen" | "onClose", handler: (reason: R) => void): () => void {
  let active = true;
  call(cmd, (reason: R) => {
    if (active) handler(reason);
  });
  return () => {
    active = false;
  };
}

const api: DlingLiveApi = {
  boot: (options, callback) => (callback ? call("boot", options, callback) : call("boot", options)),
  identify: (options) => call("identify", options),
  track: (signal) => call("track", signal),
  open: () => call("open"),
  close: () => call("close"),
  destroy: () => call("destroy"),
  onOpen: (handler) => subscribe("onOpen", handler),
  onClose: (handler) => subscribe("onClose", handler),
};

export function loadDlingLive(options: LoadOptions = {}): DlingLiveApi {
  if (typeof window === "undefined") return api;
  if (!window.DlingLive) {
    const stub: Global = (...args: unknown[]) => {
      stub.q ??= [];
      stub.q.push(args);
    };
    window.DlingLive = stub;
  }
  if (!document.getElementById(SCRIPT_ID)) {
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.referrerPolicy = "strict-origin";
    script.src = options.src ?? DEFAULT_LOADER_SRC;
    document.head.appendChild(script);
  }
  return api;
}

export type PlayerTarget =
  | { channel: string }
  | { session: string; preview?: boolean }
  | { demo: true };

export function playerPath(target: PlayerTarget): string {
  if ("demo" in target) return "/web/frame";
  if ("channel" in target) return `/web/c/${encodeURIComponent(target.channel)}`;
  return `/web/${target.preview ? "preview" : "live"}/${encodeURIComponent(target.session)}`;
}

export type EmbedTarget = { session: string; preview: true } | { demo: true };

export type EmbedOptions = EmbedTarget & {
  origin?: string;
  title?: string;
  onRoot?: (root: HTMLElement) => void;
};

export interface DlingLiveEmbed {
  readonly frame: HTMLIFrameElement;
  destroy(): void;
}

export const DEMO_ROOT_ID = "dlinglive-demo-root";
const DEMO_READY = "dlinglive:frame-ready";
const PLAYER_PAGE = /^\/web\/(?:c|live|preview|frame)(?:\/|$)/;

export function attachDlingLiveFrame(frame: HTMLIFrameElement, options: EmbedOptions): () => void {
  const src = new URL(`${options.origin ?? DLING_ORIGIN}${playerPath(options)}`, location.href);
  if (src.origin === location.origin && PLAYER_PAGE.test(location.pathname)) {
    console.error("[dlinglive] 플레이어 페이지 안에는 플레이어를 넣지 않습니다");
    return () => {};
  }
  frame.referrerPolicy = "strict-origin";
  frame.src = src.href;
  if (!("demo" in options)) return () => frame.removeAttribute("src");
  const esc = (e: KeyboardEvent) => {
    if (e.key === "Escape")
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  };
  const take = () => {
    const w = frame.contentWindow;
    const doc = frame.contentDocument;
    const root = doc?.getElementById(DEMO_ROOT_ID);
    if (!w || !root || doc?.documentElement.dataset.dlingliveFrame !== "ready") return;
    w.removeEventListener("keydown", esc);
    w.addEventListener("keydown", esc);
    options.onRoot?.(root);
  };
  const onMsg = (e: MessageEvent) => {
    const m = e.data as { type?: unknown } | null;
    if (e.source === frame.contentWindow && m?.type === DEMO_READY) take();
  };
  window.addEventListener("message", onMsg);
  take();
  return () => {
    window.removeEventListener("message", onMsg);
    frame.contentWindow?.removeEventListener("keydown", esc);
    frame.removeAttribute("src");
  };
}

export function embedDlingLive(container: HTMLElement, options: EmbedOptions): DlingLiveEmbed {
  const frame = document.createElement("iframe");
  frame.title = options.title ?? "들링라이브";
  frame.style.cssText = "border:0;width:100%;height:100%";
  container.appendChild(frame);
  const detach = attachDlingLiveFrame(frame, options);
  return {
    frame,
    destroy: () => {
      detach();
      frame.remove();
    },
  };
}

export function announceDemoFrame(): void {
  document.documentElement.dataset.dlingliveFrame = "ready";
  if (window.parent !== window)
    window.parent.postMessage({ type: DEMO_READY }, window.location.origin);
}

export function embedElement(frameId: string, id: string): HTMLElement | null {
  const frame = document.getElementById(frameId);
  return frame instanceof HTMLIFrameElement
    ? (frame.contentDocument?.getElementById(id) ?? null)
    : null;
}
