"use client";

import {
  type CSSProperties,
  createElement,
  Fragment,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  attachDlingLiveFrame,
  type BootOptions,
  type EmbedTarget,
  type LoadOptions,
  loadDlingLive,
} from "./index.ts";

export interface DlingLiveProps extends LoadOptions {
  channel: string;
  position?: BootOptions["position"];
  mini?: BootOptions["mini"];
}

export function DlingLive({ channel, position, mini, src }: DlingLiveProps): null {
  useEffect(() => {
    const live = loadDlingLive(src === undefined ? {} : { src });
    const options: BootOptions = { channel };
    if (position !== undefined) options.position = position;
    if (mini !== undefined) options.mini = mini;
    live.boot(options);
    return () => live.destroy();
  }, [channel, position, mini, src]);
  return null;
}

export type DlingLivePlayerProps = EmbedTarget & {
  title: string;
  origin?: string;
  id?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  children?: ReactNode;
};

export function DlingLivePlayer(props: DlingLivePlayerProps): ReactNode {
  const { title, origin, id, className, style, children } = props;
  const session = "session" in props ? props.session : null;
  const ref = useRef<HTMLIFrameElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const target: EmbedTarget = session === null ? { demo: true } : { session, preview: true };
    const detach = attachDlingLiveFrame(frame, {
      ...target,
      ...(origin === undefined ? {} : { origin }),
      onRoot: setRoot,
    });
    return () => {
      detach();
      setRoot(null);
    };
  }, [session, origin]);
  return createElement(
    Fragment,
    null,
    createElement("iframe", { ref, title, id, className, style }),
    root && children ? createPortal(children, root) : null,
  );
}
