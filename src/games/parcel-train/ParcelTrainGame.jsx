import { useImperativeHandle } from "react";
import { GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { cycleDecks } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import { CargoYard } from "./CargoYard.jsx";
import { capacity, cargoSlotId, cargoSlots, decks, demoTargets, wagons } from "./cargo.js";
import "./game.css";

const nextDeck = cycleDecks(decks);
const numberClips = ["cargo-zero", "one", "two", "three", "four", "five"];
const progress = { itemName: "趟车", icon: "gift", completionVerb: "发出" };
const completion = { title: "小车都出发啦！", hint: "包裹装进了正确的车厢。", illustration: "🚂" };

function initialGame() {
  return { phase: "demo", rounds: decks[0], round: 0, loaded: [[0], []], checking: false };
}

export function playIntro(narrator) {
  narrator.speak(["cargo-demo"]);
}

export default function ParcelTrainGame({ ref, backHref, navigate, narrator, enableSound, announce }) {
  const [game, update] = useGameState(initialGame);
  const demo = game.phase === "demo" || game.phase === "demo-done";
  const ready = game.phase === "correct" || game.phase === "demo-done";
  const targets = demo ? demoTargets : game.rounds[game.round];
  const totalLoaded = game.loaded[0].length + game.loaded[1].length;
  const lastRound = game.round === game.rounds.length - 1;

  function replay() {
    enableSound();
    if (game.phase === "complete") narrator.speak(["cargo-complete"]);
    else if (ready) narrator.speak([numberClips[totalLoaded], "success"]);
    else if (demo) playIntro(narrator);
    else narrator.speak(game.checking ? ["cargo-retry"] : ["cargo-question"]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function changeCargo(wagon, amount, slot) {
    if (game.phase !== "demo" && game.phase !== "practice") return;
    if (demo && (wagon === 1 || amount < 0)) return;
    if (amount > 0 && totalLoaded >= capacity) return;
    const packages = game.loaded[wagon];
    if (amount < 0 && !packages.length) return;
    if (slot !== undefined && (slot >= targets[wagon] || packages.includes(slot))) return;

    // Keep loading order so taking one back frees the last occupied slot.
    const wagonLoad = amount > 0 ? [...packages, slot ?? cargoSlots.find((index) => !packages.includes(index))]
      : packages.slice(0, -1);
    const loaded = game.loaded.map((previous, index) => index === wagon ? wagonLoad : previous);
    const count = wagonLoad.length;
    const id = wagons[wagon].id;
    const next = { ...game, loaded, checking: false };

    if (demo && count === demoTargets[0]) {
      update({ ...next, phase: "demo-done" }, "practice");
      announce("绿车厢装好了。可以开始送包裹了。");
      narrator.speak(["two", "success"]);
      return;
    }

    let focus = amount > 0 && totalLoaded + 1 === capacity ? "check-cargo"
      : amount < 0 && count > 0 ? `unload-${id}` : `load-${id}`;
    if (slot !== undefined && totalLoaded + 1 < capacity) {
      focus = "check-cargo";
      for (const nextWagon of [wagon, 1 - wagon]) {
        const empty = cargoSlots.find((index) => index < targets[nextWagon] && !loaded[nextWagon].includes(index));
        if (empty === undefined) continue;
        focus = cargoSlotId(wagons[nextWagon].id, empty);
        break;
      }
    }
    update(next, focus);
    announce(`${wagons[wagon].name}有 ${count} 件包裹。`);
    narrator.count(numberClips[count]);
  }

  function dispatchTrain() {
    if (game.phase !== "practice") return;
    if (game.loaded.every((packages, index) => packages.length === targets[index])) {
      update({ ...game, phase: "correct", checking: false }, "next");
      announce(`装对啦，一共 ${totalLoaded} 件包裹。小车出发！`);
      narrator.afterCount([numberClips[totalLoaded], "success"]);
      return;
    }
    const corrections = targets.flatMap((target, index) => {
      const count = game.loaded[index].length;
      if (target === count) return [];
      return [`${wagons[index].name}${target > count ? "还少了" : "装多了"}`];
    });
    update({ ...game, checking: true }, "check-cargo");
    announce(`${corrections.join("，")}。`);
    narrator.afterCount(["cargo-retry"]);
  }

  function beginRound(index, resetScroll = false) {
    const rounds = index === 0 ? nextDeck() : game.rounds;
    update({ phase: "practice", rounds, round: index, loaded: [[], []], checking: false }, "page-heading", resetScroll);
    narrator.speak(["cargo-question"]);
  }

  function nextRound() {
    if (!lastRound) {
      beginRound(game.round + 1);
      return;
    }
    update({ ...game, phase: "complete" }, "page-heading", true);
    announce(completion.title);
    narrator.speak(["cargo-complete"]);
  }

  const title = ready ? (demo ? "绿车厢装好了！" : "装对啦，小车出发！")
    : demo ? "先跟着装车" : "给两节车厢装包裹";
  const hint = ready ? (demo ? "准备好了吗？下一趟你来装。" : `这趟一共送出 ${totalLoaded} 件包裹。`)
    : demo ? "点一下绿车厢的虚线框，再装一件。"
      : game.checking ? "点空着的虚线框继续装，装多了就取回。" : "点一个虚线框，就装一件。装好两节车厢，再点发车。";

  return (
    <PostOfficeLayout
      className="parcel-train" game={game} total={game.rounds.length} backHref={backHref}
      navigate={navigate} onRestart={() => beginRound(0, true)} progress={progress} completion={completion}
    >
      <GameHeading title={title} hint={hint} />
      <ListenButton onClick={replay} />
      {game.phase !== "complete" && (
        <CargoYard
          loaded={game.loaded} targets={targets} demo={demo} locked={ready}
          checking={game.checking} departing={game.phase === "correct"} onChange={changeCargo}
        />
      )}
      <div className="game-controls">
        {game.phase === "demo-done" && <GameButton action="practice" onClick={() => beginRound(0)}>开始送包裹</GameButton>}
        {game.phase === "practice" && <GameButton action="check-cargo" onClick={dispatchTrain}>发车</GameButton>}
        {game.phase === "correct" && <GameButton action="next" onClick={nextRound}>{lastRound ? "到站啦" : "下一趟"}</GameButton>}
      </div>
    </PostOfficeLayout>
  );
}
