import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { capacity, wagons } from "./cargo.js";
import { loadSceneRenderer } from "../shared/loadSceneRenderers.js";

export function CargoYard({ loaded, targets, demo, locked, checking, departing, onChange }) {
  const [is3D, setIs3D] = useState(false);
  const host = useRef(null);
  const scene = useRef(null);
  const currentSceneState = useRef({ loaded, departing });
  const atCapacity = loaded[0] + loaded[1] >= capacity;

  useEffect(() => {
    let active = true;
    loadSceneRenderer("prepareCargoScene").then((prepareScene) => active && prepareScene?.()).then((createScene) => {
      if (!active || !createScene) return;
      const renderer = createScene(host.current, currentSceneState.current, () => {
        scene.current = null;
        if (active) setIs3D(false);
      });
      scene.current = renderer;
      setIs3D(Boolean(renderer));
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
    currentSceneState.current = { loaded, departing };
    scene.current?.update(currentSceneState.current);
  }, [loaded, departing]);

  return (
    <div
      className="cargo-yard" data-renderer={is3D ? "3d" : "2d"}
      data-departing={departing ? "true" : undefined}
    >
      <div className="yard-view" aria-hidden="true">
        <div className="yard-3d" ref={host} />
        {!is3D && (
          <div className="yard-flat">
            {wagons.map(({ id }, index) => (
              <div className="yard-flat-wagon" data-wagon={id} key={id}>
                <img className="yard-wagon-art" src={assetUrl("game-scene/cargo-wagon.webp")} alt="" draggable={false} />
                <div className="yard-flat-bed" style={{ "--wagon-capacity": capacity }}>
                  {Array.from({ length: loaded[index] }, (_, parcel) => (
                    <img className="yard-parcel" key={parcel} src={assetUrl("game-scene/cargo-parcel.webp")} alt="" draggable={false} />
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
          const remaining = targets[index] - loaded[index];
          const correction = remaining > 0 ? `还差 ${remaining} 件` : `多了 ${-remaining} 件`;
          return (
            <div className="yard-wagon" key={id} data-wagon={id} role="group" aria-labelledby={labelId}>
              <h2 id={labelId}><span aria-hidden="true" />{name}</h2>
              {inactive ? <p>示范时先空着</p> : (
                <>
                  <div className="yard-count"><span>要装 <strong>{targets[index]}</strong></span><span>已装 <strong>{loaded[index]}</strong></span></div>
                  {checking && remaining !== 0 && <p className="yard-correction">{correction}</p>}
                  <div className="yard-buttons">
                    <button
                      id={`load-${id}`} className="yard-load" type="button" disabled={locked || atCapacity}
                      aria-label={`${name}装一件`} onClick={() => onChange(index, 1)}
                    >装一件</button>
                    {!demo && (
                      <button
                        id={`unload-${id}`} type="button" disabled={locked || !loaded[index]}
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
