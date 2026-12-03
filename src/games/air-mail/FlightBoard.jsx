import { useEffect, useRef, useState } from "react";
import { loadSceneRenderer } from "../shared/loadSceneRenderers.js";
import { adjacent, isBlocked, isMailbox, tileName } from "./routes.js";

const arrows = {
  ArrowUp: [0, -1, "上"], ArrowDown: [0, 1, "下"], ArrowLeft: [-1, 0, "左"], ArrowRight: [1, 0, "右"],
};
const flatIcons = { "#": "🌲", "~": "🌊" };

export function FlightBoard({ route, position, visited, locked, onFly }) {
  const boardSize = route.size;
  const numbered = route.tiles.includes("2");
  const [is3D, setIs3D] = useState(false);
  const host = useRef(null);
  const renderer = useRef(null);
  const sceneState = useRef(null);

  useEffect(() => {
    sceneState.current = { route, position, visited };
    renderer.current?.update(sceneState.current);
  }, [route, position, visited]);

  useEffect(() => {
    let active = true;
    loadSceneRenderer("createFlightScene").then((createScene) => {
      if (!active || !createScene) return;
      renderer.current = createScene(host.current, sceneState.current, () => {
        renderer.current = null;
        if (active) setIs3D(false);
      });
      setIs3D(Boolean(renderer.current));
    });

    return () => {
      active = false;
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

  const directions = Object.values(arrows).flatMap(([dx, dy, label]) => {
    const index = neighbor(dx, dy);
    return index !== null && canFly(index) ? [label] : [];
  });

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
          const flyable = canFly(index);
          const name = tileName(tile, route, index);
          const mailbox = isMailbox(tile);
          const badge = reached ? "✓" : numbered && mailbox ? tile : null;
          const icon = mailbox ? "📮" : tile === "P" && !reached ? "✉️" : flatIcons[tile];
          const row = Math.floor(index / boardSize) + 1;
          const column = index % boardSize + 1;
          return (
            <button className="air-tile" id={`air-tile-${index}`} key={index} type="button"
              data-kind={tile} data-flyable={flyable} data-target={target} data-current={current}
              disabled={locked} tabIndex={current ? 0 : -1} aria-current={current ? "location" : undefined}
              aria-label={`${name}，第 ${row} 行第 ${column} 列${current ? "，小飞机在这里" : ""}${reached ? "，已完成" : target ? "，下一站" : ""}`}
              aria-describedby={current && !locked ? "air-directions" : undefined}
              onClick={() => onFly(index)}
            >
              {!is3D && (
                <span className="air-tile-art" aria-hidden="true">{current ? "🛩️" : icon}</span>
              )}
              {badge && <span className="air-tile-badge" aria-hidden="true">{badge}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
