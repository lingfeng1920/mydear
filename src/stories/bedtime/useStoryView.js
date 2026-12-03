import { useEffect, useRef, useState } from "react";

export const defaultView = { yaw: 0, pitch: 0, zoom: 1 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);

export function useStoryView(stage, active) {
  const [view, setView] = useState(defaultView);
  const pointers = useRef(new Map());

  function rotate(yaw, pitch = 0) {
    setView((current) => ({
      ...current,
      yaw: clamp(current.yaw + yaw, -0.56, 0.56),
      pitch: clamp(current.pitch + pitch, -0.24, 0.24),
    }));
  }

  function zoom(factor) {
    setView((current) => ({ ...current, zoom: clamp(current.zoom * factor, 0.8, 1.75) }));
  }

  function reset() {
    setView(defaultView);
  }

  useEffect(() => {
    const surface = stage.current;
    const captured = pointers.current;
    if (!active) return;
    function wheel(event) {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (event.deltaY) zoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
    }
    surface.addEventListener("wheel", wheel, { passive: false });
    return () => {
      surface.removeEventListener("wheel", wheel);
      for (const id of captured.keys()) {
        if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
      }
      captured.clear();
    };
  }, [active, stage]);

  function pointerDown(event) {
    const tracked = pointers.current;
    if (event.button !== 0 || tracked.size >= 2) return;
    tracked.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event) {
    const tracked = pointers.current;
    const previous = tracked.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    tracked.set(event.pointerId, next);
    if (tracked.size === 1) {
      rotate((previous.x - next.x) * 0.005, (previous.y - next.y) * 0.003);
    } else {
      const other = [...tracked.entries()].find(([id]) => id !== event.pointerId)[1];
      const previousDistance = distance(previous, other);
      if (previousDistance > 8) zoom(distance(next, other) / previousDistance);
    }
  }

  function pointerEnd(event) {
    pointers.current.delete(event.pointerId);
  }

  function keyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const actions = {
      ArrowLeft: () => rotate(-0.12),
      ArrowRight: () => rotate(0.12),
      ArrowUp: () => rotate(0, -0.08),
      ArrowDown: () => rotate(0, 0.08),
      "+": () => zoom(1.15),
      "=": () => zoom(1.15),
      "-": () => zoom(1 / 1.15),
      Home: reset,
    };
    if (!Object.hasOwn(actions, event.key)) return;
    event.preventDefault();
    actions[event.key]();
  }

  const stageProps = active ? {
    tabIndex: 0,
    role: "group",
    "aria-label": "可互动的故事画面",
    "aria-describedby": "story-gesture-hint",
    onPointerDown: pointerDown,
    onPointerMove: pointerMove,
    onPointerUp: pointerEnd,
    onPointerCancel: pointerEnd,
    onLostPointerCapture: pointerEnd,
    onKeyDown: keyDown,
  } : {};

  return { view, rotate, zoom, reset, stageProps };
}
