import { useImperativeHandle } from "react";
import { GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { useGameState } from "../shared/useGameState.js";
import { FlightBoard } from "./FlightBoard.jsx";
import { adjacent, demoRoute, isBlocked, routes, tileName } from "./routes.js";
import "./game.css";

const progress = { itemName: "关", completionVerb: "完成" };
const completion = {
  title: "森林里的信都送到啦！",
  hint: "你飞过树林、取到了信，把信送到了每一站。",
  illustration: "🛩️",
};

export function playIntro(narrator) {
  narrator.speak(["air-demo"]);
}

function start(phase = "demo", round = 0) {
  const route = phase === "demo" ? demoRoute : routes[round];
  return { phase, round, position: route.start, bearing: Math.PI / 2, visited: 0, feedback: null };
}

export default function AirMailGame({ ref, backHref, navigate, narrator, enableSound, announce }) {
  const [game, update] = useGameState(start);
  const demo = game.phase === "demo" || game.phase === "demo-done";
  const ready = game.phase === "demo-done" || game.phase === "correct";
  const route = demo ? demoRoute : routes[game.round];
  const target = route.stops[game.visited];
  const boardSize = route.size;
  const finalRound = game.round === routes.length - 1;
  const clip = game.phase === "complete" ? "air-complete" : ready ? "success" : game.feedback?.clip ?? target.clip;

  function replay() {
    enableSound();
    narrator.speak([clip]);
  }
  useImperativeHandle(ref, () => ({ replay }));

  function fly(tile) {
    if (ready || game.phase === "complete") return;

    function retry(hint, retryClip) {
      update({ ...game, feedback: { hint, clip: retryClip } }, `air-tile-${game.position}`);
      announce(hint);
      narrator.speak([retryClip]);
    }

    const terrain = route.tiles[tile];
    if (isBlocked(terrain)) {
      const hint = terrain === "~" ? "池塘没有落脚点，试试沿岸绕过去。" : "树林飞不过去，找一找旁边亮起来的格子。";
      retry(hint, "air-retry");
      return;
    }
    if (!adjacent(game.position, tile, boardSize)) {
      retry("小飞机一次飞一格，点旁边亮起来的一格。", "air-retry");
      return;
    }
    if (route.stops.slice(game.visited + 1).some((stop) => stop.tile === tile)) {
      retry(target.hint, target.clip);
      return;
    }

    const reached = tile === target.tile;
    const visited = game.visited + Number(reached);
    const nextTarget = route.stops[visited];
    const horizontal = tile % boardSize - game.position % boardSize;
    const heading = horizontal ? horizontal * Math.PI / 2 : tile > game.position ? Math.PI : 0;
    const turn = heading - game.bearing;
    const bearing = game.bearing + Math.atan2(Math.sin(turn), Math.cos(turn));
    const next = { ...game, position: tile, bearing, visited, feedback: null };
    if (reached && !nextTarget) {
      update({ ...next, phase: demo ? "demo-done" : "correct" }, demo ? "practice" : "next");
      announce("送到啦！");
      narrator.speak(["success"]);
      return;
    }

    update(next, `air-tile-${tile}`);
    if (reached) {
      announce(nextTarget.hint);
      narrator.speak([nextTarget.clip]);
    } else {
      const row = Math.floor(tile / boardSize) + 1;
      announce(`小飞机飞到第 ${row} 行第 ${tile % boardSize + 1} 列。`);
    }
  }

  function begin(round, resetScroll = false) {
    const next = start("practice", round);
    update(next, "page-heading", resetScroll);
    narrator.speak([routes[round].stops[0].clip]);
  }

  function advance() {
    if (!finalRound) {
      begin(game.round + 1);
      return;
    }
    update({ ...game, phase: "complete" }, "page-heading", true);
    announce(completion.title);
    narrator.speak(["air-complete"]);
  }

  return (
    <PostOfficeLayout className="air-mail" game={game} total={routes.length} backHref={backHref}
      navigate={navigate} onRestart={() => begin(0, true)} progress={progress} completion={completion} onReplay={replay}
    >
      {game.phase !== "complete" && (
        <>
          <GameHeading
            title={ready ? "送到啦！" : route.title}
            hint={ready ? (demo ? "下一次轮到你规划路线。" : "小飞机到站了。") : game.feedback?.hint ?? target.hint}
          />
          <ListenButton onClick={replay} />
          <FlightBoard route={route} position={game.position} bearing={game.bearing} visited={game.visited} locked={ready} onFly={fly} />
          {target && <p className="air-destination">下一站 <strong>{tileName(route.tiles[target.tile], route, target.tile)}</strong></p>}
          {ready && (
            <div className="game-controls">
              {demo
                ? <GameButton action="practice" onClick={() => begin(0)}>开始送信</GameButton>
                : <GameButton action="next" onClick={advance}>{finalRound ? "完成送信" : "下一关"}</GameButton>}
            </div>
          )}
        </>
      )}
    </PostOfficeLayout>
  );
}
