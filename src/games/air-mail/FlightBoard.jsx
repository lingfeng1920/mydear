import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { loadSceneRenderer } from "../shared/loadSceneRenderers.js";
import { createFlightQueue } from "./flightQueue.js";
import { adjacent, isBlocked, isMailbox, tileName } from "./routes.js";

const arrows = {
  ArrowUp: [0, -1, "上", "↑"],
  ArrowDown: [0, 1, "下", "↓"],
  ArrowLeft: [-1, 0, "左", "←"],
  ArrowRight: [1, 0, "右", "→"],
};
const flatTerrain = { "#": "flight-trees.webp", "~": "flight-pond.webp", P: "stamp-envelope.webp" };

function placeFlatPlane(plane, size, { position, bearing }) {
  plane.style.setProperty("--air-column", position % size);
  plane.style.setProperty("--air-row", Math.floor(position / size));
  plane.style.setProperty("--air-bearing", `${bearing}rad`);
}

export function FlightBoard({ route, position, bearing, visited, locked, onFly }) {
  const boardSize = route.size;
  const numbered = route.tiles.includes("2");
  const [is3D, setIs3D] = useState(false);
  const host = useRef(null);
  const flatPlane = useRef(null);
  const flatMotion = useRef(null);
  const renderer = useRef(null);
  const sceneState = useRef(null);

  useLayoutEffect(() => {
    const plane = flatPlane.current;
    if (flatMotion.current?.plane !== plane) {
      flatMotion.current?.queue.clear();
      flatMotion.current = null;
      if (!plane) return;

      placeFlatPlane(plane, boardSize, { position, bearing });
      const queue = createFlightQueue((waypoint, finished) => {
        placeFlatPlane(plane, boardSize, waypoint);
        const transition = plane.getAnimations?.().find(({ transitionProperty }) => transitionProperty === "transform");
        if (transition) transition.finished.then(finished, finished);
        else finished();
      });
      flatMotion.current = { plane, queue, position };
    } else if (flatMotion.current && flatMotion.current.position !== position) {
      flatMotion.current.position = position;
      flatMotion.current.queue.move({ position, bearing });
    }
  }, [boardSize, route, position, bearing, is3D]);

  useEffect(() => {
    sceneState.current = { route, position, bearing, visited };
    renderer.current?.update(sceneState.current);
  }, [route, position, bearing, visited]);

  useEffect(() => {
    let active = true;
    loadSceneRenderer("prepareFlightScene").then((prepareScene) => active && prepareScene?.()).then(async (createScene) => {
      if (!active || !createScene) return;
      while (active) {
        const flight = flatPlane.current?.getAnimations?.().find(
          ({ playState }) => playState === "running" || playState === "paused",
        );
        if (!flight) break;
        await flight.finished.catch(() => {});
      }
      if (!active) return;
      renderer.current = createScene(host.current, sceneState.current, () => {
        renderer.current = null;
        if (active) setIs3D(false);
      });
      setIs3D(Boolean(renderer.current));
    }, () => {
      // The illustrated flat map remains usable if the WebGL artwork cannot load.
    });

    return () => {
      active = false;
      flatMotion.current?.queue.clear();
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  function canFly(index) {
    const stop = route.stops.findIndex(({ tile }) => tile === index);
    return !locked && !isBlocked(route.tiles[index]) && adjacent(position, index, boardSize) && stop <= visited;
  }

  function neighbor(dx, dy) {
    const column = position % boardSize + dx;
    const row = Math.floor(position / boardSize) + dy;
    if (column < 0 || column >= boardSize || row < 0 || row >= boardSize) return null;
    return row * boardSize + column;
  }

  function onKeyDown(event) {
    const movement = arrows[event.key];
    if (!movement || locked || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const [dx, dy] = movement;
    const index = neighbor(dx, dy);
    if (index !== null) onFly(index);
  }

  const reachable = new Map(Object.values(arrows).flatMap(([dx, dy, label, symbol]) => {
    const index = neighbor(dx, dy);
    return index !== null && canFly(index) ? [[index, { label, symbol }]] : [];
  }));
  const directions = Array.from(reachable.values(), ({ label }) => label);

  return (
    <div className="air-board" data-renderer={is3D ? "3d" : "2d"} data-position={position} data-size={boardSize} style={{ "--air-size": boardSize }}>
      <div className="air-scene" ref={host} aria-hidden="true" />
      {!locked && <p id="air-directions" className="sr-only">可向{directions.join("、")}飞行，按对应方向键。</p>}
      <div className="air-grid" role="group" aria-label="飞行地图，可以用方向键飞行" onKeyDown={onKeyDown}>
        {route.tiles.map((tile, index) => {
          const current = position === index;
          const stop = route.stops.findIndex(({ tile }) => tile === index);
          const reached = stop >= 0 && stop < visited;
          const target = stop === visited;
          const direction = reachable.get(index);
          const name = tileName(tile, route, index);
          const mailbox = isMailbox(tile);
          const badge = reached ? "✓" : numbered && mailbox ? tile : null;
          const art = mailbox ? "flight-mailbox.webp" : reached ? undefined : flatTerrain[tile];
          const row = Math.floor(index / boardSize) + 1;
          const column = index % boardSize + 1;
          return (
            <button className="air-tile" id={`air-tile-${index}`} key={index} type="button"
              data-kind={tile} data-flyable={Boolean(direction)} data-target={target} data-current={current}
              disabled={locked} tabIndex={current ? 0 : -1} aria-current={current ? "location" : undefined}
              aria-label={`${name}，第 ${row} 行第 ${column} 列${current ? "，小飞机在这里" : ""}${reached ? "，已完成" : target ? "，下一站" : ""}`}
              aria-describedby={current && !locked ? "air-directions" : undefined}
              onClick={() => onFly(index)}
            >
              {!is3D && art && (
                <img className="air-tile-art" src={assetUrl(`game-scene/${art}`)} alt="" draggable={false} />
              )}
              {!is3D && direction && (
                <span className="air-tile-direction" aria-hidden="true">{direction.symbol}</span>
              )}
              {badge && <span className="air-tile-badge" aria-hidden="true">{badge}</span>}
            </button>
          );
        })}
      </div>
      {!is3D && (
        <div className="air-flat-flight" key={route.title} aria-hidden="true">
          <div className="air-flat-plane" ref={flatPlane}>
            <img src={assetUrl("game-scene/flight-plane.webp")} alt="" draggable={false} />
          </div>
        </div>
      )}
    </div>
  );
}
