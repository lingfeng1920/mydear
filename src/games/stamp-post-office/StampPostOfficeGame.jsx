import { useImperativeHandle } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { DeliveryFlight, GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { RangePicker } from "../shared/number-range/RangePicker.jsx";
import { numberClips, numberRanges, numbersInRange } from "../shared/number-range/numbers.js";
import { cycleDecks } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import "./game.css";

const decks = [
  [{ target: 1 }, { target: 2 }, { target: 3 }, { target: 1, preset: [0, 1, 2] }],
  [{ target: 2 }, { target: 3 }, { target: 1 }, { target: 2, preset: [0, 1, 2] }],
  [{ target: 3 }, { target: 1 }, { target: 2 }, { target: 1, preset: [0, 2] }],
];
const nextDeck = cycleDecks(decks);
const beginnerRange = numberRanges[0];
const stampAnimals = ["fox", "rabbit", "squirrel"];

function StampPicture({ id }) {
  const animal = stampAnimals[id % stampAnimals.length];
  return <img className="postmark" src={assetUrl(`vocabulary/${animal}.webp`)} alt="" draggable={false} />;
}

function roundsForRange(range) {
  if (range === beginnerRange) return decks[0];
  return [
    ...numbersInRange(range).map((number) => ({ target: number })),
    { target: range.max - 2, preset: Array.from({ length: range.max }, (_, index) => index) },
  ];
}

function initialGame(range = beginnerRange) {
  const rounds = roundsForRange(range);
  return { range, phase: "demo", rounds, round: 0, mistakes: 0, feedback: "", placed: [0], addedStamp: null };
}

function mathTarget(game) {
  return game.phase === "demo" || game.phase === "demo-done" ? 2 : game.rounds[game.round].target;
}

export function playIntro(narrator) {
  narrator.speak(["math-intro", "one", "math-you-try"]);
}

function MathActivity({ game, onAddStamp, onRemoveStamp, onCheck, onPractice, onNext, onReplay, onRange, nextLabel }) {
  const demo = game.phase === "demo" || game.phase === "demo-done";
  const answered = game.phase === "correct" || game.phase === "demo-done";
  const target = mathTarget(game);
  const capacity = demo ? 2 : game.range.max;
  const visibleStamps = Array.from({ length: capacity }, (_, index) => index);
  const large = !demo && game.range !== beginnerRange;
  const count = game.placed.length;
  const shouldHighlight = game.mistakes >= 2 && !answered && count !== target;
  const helpAdd = shouldHighlight && count < target;
  const helpRemove = shouldHighlight && count > target;
  const nextStamp = visibleStamps.find((id) => !game.placed.includes(id));
  const adjust = !demo && game.rounds[game.round].preset;
  const hint = demo
    ? answered ? "一共两张邮票。" : "小邮差贴了一张。轮到你，点一张邮票。"
    : answered ? `一共 ${target} 张，信寄出去啦！`
      : adjust ? `只留下 ${target} 张。点贴好的邮票可以取回。`
        : large ? "点邮票贴上，点已贴的邮票取回。" : "点邮票贴上去。贴好了，点寄出。";
  const title = demo ? answered ? "一起数完啦！" : "跟着贴邮票"
    : answered ? "贴对啦！" : adjust ? "取回多余的邮票" : `请贴 ${target} 张邮票`;

  let next = null;
  if (game.phase === "demo-done") next = <GameButton action="practice" onClick={onPractice}>开始送信</GameButton>;
  if (game.phase === "practice") next = <GameButton action="check-stamps" onClick={onCheck}>寄出</GameButton>;
  if (game.phase === "correct") next = <GameButton action="next" onClick={onNext}>{nextLabel}</GameButton>;

  return (
    <>
      <GameHeading title={title} hint={game.feedback || hint} />
      {demo && <RangePicker range={game.range} onSelect={onRange} />}
      {!demo && !answered && (
        <div className="stamp-counter">
          <span>已贴 <strong>{count}</strong> / 目标 {target}</span>
          <div className={`count-target${large ? " five-columns" : ""}`} aria-hidden="true">
            {Array.from({ length: target }, (_, index) => (
              <span
                key={index}
                className={`count-dot${index < count ? " filled" : ""}`}
                data-added={game.addedStamp !== null && index === count - 1 ? true : undefined}
              />
            ))}
          </div>
        </div>
      )}
      <ListenButton onClick={onReplay} />
      <div className="stamp-workspace">
        <div className="stamp-delivery">
          <div className={`envelope${demo ? " two-slots" : ""}${large ? " five-columns" : ""}${game.phase === "correct" ? " sent-envelope" : ""}`} role="group" aria-label={`信封，已贴 ${count} 张邮票`}>
            {visibleStamps.map((position) => {
              const id = game.placed[position];
              if (id === undefined) return <div key={`empty-${position}`} className="slot" aria-hidden="true" />;
              const highlighted = helpRemove && position === count - 1 ? " hint-target" : "";
              return (
                <button
                  type="button"
                  key={id}
                  id={`slot-${id}`}
                  className={`slot filled${highlighted}`}
                  data-added={id === game.addedStamp ? true : undefined}
                  aria-label={`第 ${position + 1} 张邮票，点一下取回`}
                  disabled={demo || answered}
                  onClick={() => onRemoveStamp(id)}
                >
                  <StampPicture id={id} />
                  <span className="stamp-number" aria-hidden="true">{position + 1}</span>
                </button>
              );
            })}
          </div>
          {game.phase === "correct" && <DeliveryFlight />}
        </div>
        <div className={`stamp-tray${demo ? " two-slots" : ""}${large ? " five-columns" : ""}`} role="group" aria-label="邮票盒">
          {visibleStamps.map((id) => {
            const used = game.placed.includes(id);
            const highlight = (game.phase === "demo" || helpAdd) && nextStamp === id ? " hint-target" : "";
            return (
              <button
                type="button"
                key={id}
                id={`stamp-${id}`}
                className={`stamp${used ? " in-place" : ""}${highlight}`}
                aria-label={`贴第 ${id + 1} 张邮票`}
                disabled={used || answered}
                onClick={() => onAddStamp(id)}
              >
                {used ? <span aria-hidden="true">·</span> : <StampPicture id={id} />}
              </button>
            );
          })}
        </div>
      </div>
      {next && <div className="game-controls">{next}</div>}
    </>
  );
}

export default function StampPostOfficeGame({
  ref, backHref, navigate, narrator, enableSound, announce,
}) {
  const [game, update] = useGameState(initialGame);
  const total = game.rounds.length;
  const nextLabel = game.round + 1 === total ? "收工啦" : "下一封信";

  function playPrompt(next) {
    if (next.phase === "demo") {
      playIntro(narrator);
      return;
    }
    if (next.phase === "complete") {
      narrator.speak(["complete"]);
      return;
    }
    if (next.phase === "demo-done") {
      narrator.speak(["one", "two", "math-total-2"]);
      return;
    }
    const target = mathTarget(next);
    if (next.phase === "correct") {
      narrator.speak([`math-total-${target}`]);
      return;
    }
    if (next.rounds[next.round].preset) {
      narrator.speak([`math-adjust-${target}`]);
      return;
    }
    const task = `math-task-${target}`;
    narrator.speak(next.round === 0 ? [task, "math-check"] : [task]);
  }

  function replay() {
    enableSound();
    playPrompt(game);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function beginPractice(round, resetScroll = false) {
    const rounds = round === 0 && game.range === beginnerRange ? nextDeck() : game.rounds;
    const next = {
      ...game, phase: "practice", rounds, round, mistakes: 0, feedback: "",
      placed: rounds[round].preset ?? [], addedStamp: null,
    };
    update(next, "page-heading", resetScroll);
    playPrompt(next);
  }

  function addStamp(id) {
    if (game.phase !== "demo" && game.phase !== "practice") return;
    if (game.placed.includes(id)) return;
    const placed = [...game.placed, id];
    const count = placed.length;
    const next = { ...game, placed, feedback: "", addedStamp: id };

    if (game.phase === "demo") {
      next.phase = "demo-done";
      update(next, "practice");
      announce("一共两张邮票。现在可以开始送信。");
      playPrompt(next);
      return;
    }

    const nextStamp = Array.from({ length: game.range.max }, (_, index) => index)
      .find((stamp) => !placed.includes(stamp));
    update(next, count === mathTarget(game) || nextStamp === undefined ? "check-stamps" : `stamp-${nextStamp}`);
    announce(`已贴 ${count} 张邮票。`);
    narrator.count(numberClips[count]);
  }

  function removeStamp(id) {
    if (game.phase !== "practice" || !game.placed.includes(id)) return;
    const placed = game.placed.filter((stamp) => stamp !== id);
    update({ ...game, placed, feedback: "", addedStamp: null }, `stamp-${id}`);
    announce(`已贴 ${placed.length} 张邮票。`);
    narrator.count(numberClips[placed.length]);
  }

  function checkStamps() {
    if (game.phase !== "practice") return;
    const target = mathTarget(game);
    const count = game.placed.length;

    if (count === target) {
      update({ ...game, phase: "correct", feedback: "" }, "next");
      announce(`一共 ${target} 张，信寄出去啦！`);
      narrator.afterCount([`math-total-${target}`, "success"]);
      return;
    }

    const mistakes = game.mistakes + 1;
    const add = count < target;
    const direction = add ? "math-add" : "math-remove";
    const feedback = add ? "还少了，点一张邮票补上。" : "贴多了，点一张贴好的邮票拿回来。";
    update({ ...game, mistakes, feedback }, "check-stamps");
    announce(feedback);
    narrator.afterCount(mistakes >= 2 ? ["math-hint", direction] : [direction]);
  }

  function nextRound() {
    if (game.phase !== "correct") return;
    if (game.round + 1 < total) {
      beginPractice(game.round + 1);
      return;
    }
    const next = { ...game, phase: "complete" };
    update(next, "page-heading", true);
    announce("信都寄出去啦！");
    playPrompt(next);
  }

  function restart() {
    beginPractice(0, true);
  }

  return (
    <PostOfficeLayout
      className="stamp-post-office"
      game={game}
      total={total}
      backHref={backHref}
      navigate={navigate}
      onRestart={restart}
      chooseTopicLabel="换个数字范围"
      onChooseTopic={() => {
        narrator.stop();
        update(initialGame(game.range), "page-heading", true);
      }}
    >
      <MathActivity
        game={game}
        onAddStamp={addStamp}
        onRemoveStamp={removeStamp}
        onCheck={checkStamps}
        onPractice={() => beginPractice(0)}
        onNext={nextRound}
        onReplay={replay}
        onRange={(range) => {
          if (range === game.range) return;
          update({ ...game, range, rounds: roundsForRange(range) });
        }}
        nextLabel={nextLabel}
      />
    </PostOfficeLayout>
  );
}
