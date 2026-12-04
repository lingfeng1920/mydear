import { useImperativeHandle, useLayoutEffect, useRef } from "react";
import { assetUrl } from "../../shared/assetUrl.js";

export function fireflyGroups({ question, limit, moved }) {
  const original = Array.from({ length: question.start }, (_, index) => index);
  if (question.operation === "subtract") {
    return { lantern: original.filter((id) => !moved.includes(id)), grass: moved };
  }

  const outside = Array.from(
    { length: Math.min(Math.max(5, question.change), limit - question.start) },
    (_, index) => question.start + index,
  );
  return { lantern: [...original, ...moved], grass: outside.filter((id) => !moved.includes(id)) };
}

function Firefly({ id, label, extra, counted, canCount, disabled, onClick }) {
  return (
    <button
      type="button"
      id={`firefly-bug-${id}`}
      className={`firefly-bug${extra ? " is-extra" : ""}${counted ? " is-counted" : ""}`}
      aria-label={label}
      aria-pressed={canCount ? counted : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="firefly-glow" data-light={id} aria-hidden="true" />
    </button>
  );
}

function lightPosition(light) {
  const rect = light.getBoundingClientRect();
  return { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
}

export function FireflyBoard({ ref, game, ready, retry, onMove, onCount }) {
  const boardRef = useRef(null);
  const flight = useRef(null);
  const { question, limit, moved, counted, phase } = game;
  const adding = question.operation === "add";
  const { lantern, grass } = fireflyGroups(game);
  const solved = phase === "correct";

  useImperativeHandle(ref, () => ({
    prepareFlight(id) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const light = boardRef.current.querySelector(`[data-light="${id}"]`);
      if (light) flight.current = { id, ...lightPosition(light) };
    },
  }));

  useLayoutEffect(() => {
    const origin = flight.current;
    flight.current = null;
    if (!origin) return;
    const light = boardRef.current.querySelector(`[data-light="${origin.id}"]`);
    if (!light) return;
    const target = lightPosition(light);
    const x = origin.x - target.x;
    const y = origin.y - target.y;
    light.animate?.([
      { transform: `translate(${x}px, ${y}px) scale(.8)`, opacity: .65 },
      { transform: `translate(${x * .5}px, ${y * .5 - 30}px) scale(1.35)`, opacity: 1, offset: .5 },
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
    ], { duration: 470, easing: "ease-out" });
  }, [moved]);

  useLayoutEffect(() => {
    if (!retry || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lights = boardRef.current.querySelectorAll(".firefly-lantern .firefly-glow");
    const animations = Array.from(lights, (light, index) => (
      light.animate?.([
        { filter: "brightness(1)", transform: "scale(1)" },
        { filter: "brightness(1.65)", transform: "scale(1.36)" },
        { filter: "brightness(1)", transform: "scale(1)" },
      ], { duration: 420, delay: index * 135 })
    ));
    return () => animations.forEach((animation) => animation?.cancel());
  }, [retry]);

  return (
    <div className="firefly-board" ref={boardRef}>
      <section className="firefly-lantern" aria-labelledby="firefly-lantern-label">
        <h2 id="firefly-lantern-label">灯笼</h2>
        <div className="firefly-lantern-scene" data-limit={limit}>
          <img className="firefly-illustration" src={assetUrl("game-scene/firefly-lantern.webp")} alt="" draggable={false} />
          <div className="firefly-lantern-light" style={{ opacity: lantern.length / limit }} aria-hidden="true" />
          <div className="firefly-slots">
            {Array.from({ length: limit }, (_, slot) => {
              const id = lantern[slot];
              return (
                <div className="firefly-slot" key={slot}>
                  {id !== undefined && (
                    <Firefly
                      id={id}
                      label={`${ready ? "数" : "放走"}灯笼里的第 ${slot + 1} 只萤火虫`}
                      extra={adding && moved.includes(id)}
                      canCount={ready && !solved}
                      counted={counted.includes(id)}
                      disabled={solved || (!ready && adding)}
                      onClick={() => ready ? onCount(id) : onMove(id)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <section className="firefly-grass" aria-labelledby="firefly-grass-label">
        <h2 id="firefly-grass-label">草丛</h2>
        <div className="firefly-grass-scene">
          <img className="firefly-illustration" src={assetUrl("game-scene/firefly-grass.webp")} alt="" draggable={false} />
          <div className="firefly-grass-lights">
            {grass.map((id, index) => (
              <Firefly
                key={id}
                id={id}
                label={`${adding ? "请进" : "已回到"}草丛里的第 ${index + 1} 只萤火虫`}
                extra={!adding}
                disabled={ready || solved || !adding}
                onClick={() => onMove(id)}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
