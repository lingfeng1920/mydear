import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { capacity, cargoSlotId, cargoSlots, wagons } from "./cargo.js";
import { loadSceneRenderer } from "../shared/loadSceneRenderers.js";

function CargoSlot({ wagon, slot, disabled, style, onClick }) {
  const { id, name } = wagons[wagon];
  return (
    <button
      type="button" id={cargoSlotId(id, slot)}
      className={style ? "yard-slot-hit" : "yard-empty-slot"}
      data-slot={slot} style={style} disabled={disabled}
      aria-label={`${name}第 ${slot + 1} 格装一件`} onClick={onClick}
    />
  );
}

export function CargoYard({ loaded, targets, demo, locked, checking, departing, onChange }) {
  const [slotLayout, setSlotLayout] = useState(null);
  const is3D = slotLayout !== null;
  const view = useRef(null);
  const slotFocus = useRef(null);
  const host = useRef(null);
  const scene = useRef(null);
  const currentSceneState = useRef({ loaded, targets, departing });
  const atCapacity = loaded[0].length + loaded[1].length >= capacity;

  function emptySlots(wagon) {
    return cargoSlots.filter((slot) => slot < targets[wagon] && !loaded[wagon].includes(slot));
  }

  useLayoutEffect(() => {
    const id = slotFocus.current;
    slotFocus.current = null;
    if (id && document.activeElement === document.body) {
      document.getElementById(id)?.focus({ preventScroll: true });
    }
  }, [is3D]);

  useEffect(() => {
    let active = true;
    function saveSlotFocus() {
      slotFocus.current = view.current?.querySelector("button[data-slot]:focus")?.id;
    }
    loadSceneRenderer("prepareCargoScene").then((prepareScene) => active && prepareScene?.()).then((createScene) => {
      if (!active || !createScene) return;
      let hasLayout = false;
      const renderer = createScene(host.current, currentSceneState.current, () => {
        scene.current = null;
        if (!active) return;
        saveSlotFocus();
        setSlotLayout(null);
      }, (layout) => {
        if (!hasLayout) saveSlotFocus();
        hasLayout = true;
        setSlotLayout(layout);
      });
      scene.current = renderer;
      if (!renderer) setSlotLayout(null);
    }, () => {
      // The illustrated flat yard remains usable if the WebGL artwork cannot load.
    });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    currentSceneState.current = { loaded, targets, departing };
    scene.current?.update(currentSceneState.current);
  }, [loaded, targets, departing]);

  return (
    <div
      className="cargo-yard" data-renderer={is3D ? "3d" : "2d"}
      data-departing={departing ? "true" : undefined}
    >
      <div className="yard-view" ref={view}>
        <div className="yard-3d" ref={host} aria-hidden="true" />
        {is3D ? (
          <div className="yard-slot-overlay">
            {wagons.flatMap(({ id }, wagon) => emptySlots(wagon).map((slot) => (
              <CargoSlot
                key={cargoSlotId(id, slot)} wagon={wagon} slot={slot} disabled={locked || atCapacity}
                style={slotLayout[wagon][slot]} onClick={() => onChange(wagon, 1, slot)}
              />
            )))}
          </div>
        ) : (
          <div className="yard-flat">
            {wagons.map(({ id }, index) => (
              <div className="yard-flat-wagon" data-wagon={id} key={id}>
                <img className="yard-wagon-art" src={assetUrl("game-scene/cargo-wagon.webp")} alt="" draggable={false} />
                <div className="yard-flat-bed">
                  {cargoSlots.filter((slot) => loaded[index].includes(slot) || slot < targets[index]).map((slot) => (
                    loaded[index].includes(slot)
                      ? <img className="yard-parcel" key={slot} data-slot={slot} src={assetUrl("game-scene/cargo-parcel.webp")} alt="" draggable={false} />
                      : <CargoSlot
                          key={slot} wagon={index} slot={slot} disabled={locked || atCapacity}
                          onClick={() => onChange(index, 1, slot)}
                        />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="yard-instructions">
        {wagons.map(({ id, name }, index) => {
          const labelId = `label-${id}`;
          const inactive = demo && index === 1;
          const count = loaded[index].length;
          const remaining = targets[index] - count;
          const correction = remaining > 0 ? `还差 ${remaining} 件` : `多了 ${-remaining} 件`;
          return (
            <div className="yard-wagon" key={id} data-wagon={id} role="group" aria-labelledby={labelId}>
              <h2 id={labelId}><span aria-hidden="true" />{name}</h2>
              {inactive ? <p>示范时先空着</p> : (
                <>
                  <div className="yard-count"><span>要装 <strong>{targets[index]}</strong></span><span>已装 <strong>{count}</strong></span></div>
                  {checking && remaining !== 0 && <p className="yard-correction">{correction}</p>}
                  <div className="yard-buttons">
                    <button
                      id={`load-${id}`} className="yard-load" type="button" disabled={locked || atCapacity}
                      aria-label={`${name}装一件`} onClick={() => onChange(index, 1)}
                    >装一件</button>
                    {!demo && (
                      <button
                        id={`unload-${id}`} type="button" disabled={locked || !count}
                        aria-label={`${name}取回一件`} onClick={() => onChange(index, -1)}
                      >取回</button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
