import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  attachDlingLiveFrame,
  DEFAULT_LOADER_SRC,
  DEMO_ROOT_ID,
  embedDlingLive,
  loadDlingLive,
  playerPath,
} from "./index";
import { DlingLive, DlingLivePlayer } from "./react";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const scripts = () => document.querySelectorAll("script#dlinglive-loader");

afterEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  delete window.DlingLive;
});

describe("loadDlingLive", () => {
  it("injects the CDN loader once", () => {
    loadDlingLive();
    loadDlingLive({ src: "https://other.example/loader.js" });
    expect(scripts()).toHaveLength(1);
    expect((scripts()[0] as HTMLScriptElement).referrerPolicy).toBe("strict-origin");
    expect((scripts()[0] as HTMLScriptElement).src).toBe(DEFAULT_LOADER_SRC);
  });

  it("queues calls made before the loader arrives, for the loader to replay", () => {
    loadDlingLive({ src: "https://cdn.example/loader.js" }).boot({ channel: "test-a" });
    expect(window.DlingLive?.q).toEqual([["boot", { channel: "test-a" }]]);
  });

  it("queues identify for the loader", () => {
    const m = { memberId: "u1", memberHash: "a".repeat(64) };
    loadDlingLive({ src: "https://cdn.example/loader.js" }).identify(m);
    expect(window.DlingLive?.q).toEqual([["identify", m]]);
  });

  it("queues track signals for the loader", () => {
    const signal = { stage: "paid", amountKrw: 39000, orderRef: "1234" } as const;
    loadDlingLive({ src: "https://cdn.example/loader.js" }).track(signal);
    expect(window.DlingLive?.q).toEqual([["track", signal]]);
  });

  it("hands the boot callback to the loader", () => {
    const done = vi.fn();
    loadDlingLive({ src: "https://cdn.example/loader.js" }).boot({ channel: "test-a" }, done);
    expect(window.DlingLive?.q).toEqual([["boot", { channel: "test-a" }, done]]);
  });

  it("queues open/close handlers for the loader and can unsubscribe before it arrives", () => {
    const onOpen = vi.fn();
    const off = loadDlingLive({ src: "https://cdn.example/loader.js" }).onOpen(onOpen);
    const entry = window.DlingLive?.q?.[0] as [string, (reason: string) => void];
    const [cmd, wrapped] = entry;
    expect(cmd).toBe("onOpen");
    wrapped("api");
    expect(onOpen).toHaveBeenCalledWith("api");
    off();
    wrapped("mini");
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("forwards to the loaded widget", () => {
    const widget = Object.assign(vi.fn(), { loaded: true });
    window.DlingLive = widget;
    loadDlingLive().open();
    expect(widget).toHaveBeenCalledWith("open");
  });
});

describe("<DlingLive>", () => {
  it("passes position to boot", () => {
    const widget = Object.assign(vi.fn(), { loaded: true });
    window.DlingLive = widget;
    const root = createRoot(document.createElement("div"));
    act(() => root.render(<DlingLive channel="test-a" position="left" mini={false} />));
    act(() => root.unmount());
    expect(widget.mock.calls[0]).toEqual([
      "boot",
      { channel: "test-a", position: "left", mini: false },
    ]);
  });

  it("boots on mount, reboots on channel change, destroys on unmount", () => {
    const widget = Object.assign(vi.fn(), { loaded: true });
    window.DlingLive = widget;
    const root = createRoot(document.createElement("div"));
    act(() => root.render(<DlingLive channel="test-a" />));
    act(() => root.render(<DlingLive channel="test-b" />));
    act(() => root.unmount());
    expect(widget.mock.calls).toEqual([
      ["boot", { channel: "test-a" }],
      ["destroy"],
      ["boot", { channel: "test-b" }],
      ["destroy"],
    ]);
  });
});

describe("playerPath", () => {
  it("builds the channel, broadcast, read-only preview and demo frame paths", () => {
    expect(playerPath({ channel: "test a" })).toBe("/web/c/test%20a");
    expect(playerPath({ session: "bs_abcdefgh" })).toBe("/web/live/bs_abcdefgh");
    expect(playerPath({ session: "bs_abcdefgh", preview: true })).toBe("/web/preview/bs_abcdefgh");
    expect(playerPath({ demo: true })).toBe("/web/frame");
  });
});

describe("embedDlingLive", () => {
  afterEach(() => history.replaceState(null, "", "/"));

  it("puts the read-only broadcast player in the given area and removes it on destroy", () => {
    const box = document.createElement("div");
    const live = embedDlingLive(box, { session: "bs_abcdefgh", preview: true });
    expect(live.frame.referrerPolicy).toBe("strict-origin");
    expect(box.querySelector("iframe")?.src).toBe("https://dling.live/web/preview/bs_abcdefgh");
    live.destroy();
    expect(box.querySelector("iframe")).toBeNull();
  });

  it("uses this page's origin when origin is empty", () => {
    const live = embedDlingLive(document.body, {
      session: "bs_abcdefgh",
      preview: true,
      origin: "",
    });
    expect(live.frame.src).toBe(`${location.origin}/web/preview/bs_abcdefgh`);
  });

  it("never embeds a same-origin player inside a player page", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    history.replaceState(null, "", "/web/preview/bs_abcdefgh");
    const live = embedDlingLive(document.body, { demo: true, origin: "" });
    expect(live.frame.getAttribute("src")).toBeNull();
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  it("hands over the demo root once the frame announces it is ready", () => {
    const doc = document.implementation.createHTMLDocument();
    const root = doc.createElement("div");
    root.id = DEMO_ROOT_ID;
    doc.body.appendChild(root);
    const win = new EventTarget();
    const frame = {
      src: "",
      contentWindow: win,
      contentDocument: doc,
      removeAttribute: vi.fn(),
    } as unknown as HTMLIFrameElement;
    const onRoot = vi.fn();
    const detach = attachDlingLiveFrame(frame, { demo: true, origin: "", onRoot });
    expect(frame.src).toBe(`${location.origin}/web/frame`);
    expect(onRoot).not.toHaveBeenCalled();
    doc.documentElement.dataset.dlingliveFrame = "ready";
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "dlinglive:frame-ready" },
        source: win as unknown as Window,
      }),
    );
    expect(onRoot).toHaveBeenCalledWith(root);
    detach();
    expect(frame.removeAttribute).toHaveBeenCalledWith("src");
  });
});

describe("<DlingLivePlayer>", () => {
  it("renders the iframe on the server-safe path and points it at the read-only player", () => {
    const box = document.createElement("div");
    const root = createRoot(box);
    act(() =>
      root.render(
        <DlingLivePlayer
          session="bs_abcdefgh"
          preview
          title="미리보기"
          id="pv"
          className="pvframe"
        />,
      ),
    );
    const frame = box.querySelector("iframe");
    expect(frame?.id).toBe("pv");
    expect(frame?.className).toBe("pvframe");
    expect(frame?.src).toBe("https://dling.live/web/preview/bs_abcdefgh");
    act(() => root.unmount());
  });
});
