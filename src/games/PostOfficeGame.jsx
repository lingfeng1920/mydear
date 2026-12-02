import { useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { BackLink, GameButton, Icon } from "../components.jsx";
import { assetUrl } from "../narrator.js";

const animals = { cat: "小猫", dog: "小狗" };
const guidedRound = { answer: "cat", options: ["dog", "cat"] };
const englishRounds = [
  { answer: "dog", options: ["cat", "dog"] },
  { answer: "cat", options: ["cat", "dog"] },
  { answer: "dog", options: ["dog", "cat"] },
];
const mathRounds = [1, 2, 3];
const counts = ["math-zero", "one", "two", "three"];
const stampIds = [0, 1, 2];

function initialGame(activity) {
  return { phase: "demo", round: 0, mistakes: 0, feedback: "", placed: activity === "math" ? [0] : [] };
}

function englishRound(game) {
  return game.phase === "guided" || game.phase === "guided-done" ? guidedRound : englishRounds[game.round];
}

function mathTarget(game) {
  return game.phase === "demo" || game.phase === "demo-done" ? 2 : mathRounds[game.round];
}

export function playPostOfficeIntro(narrator, activity) {
  if (activity === "english") narrator.demo();
  else narrator.speak(["math-intro", "one", "math-you-try"]);
}

function GameProgress({ game, total }) {
  if (["demo", "demo-done", "guided", "guided-done"].includes(game.phase)) {
    return <span className="game-progress">先试一试</span>;
  }

  const done = game.phase === "complete";
  const label = done ? `送完 ${total} 封信` : `第 ${game.round + 1} / ${total} 封信`;
  return (
    <span className="game-progress">
      <span className="progress-marks" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => {
          const finished = done || index < game.round || (index === game.round && game.phase === "correct");
          const status = finished ? "finished" : index === game.round ? "current" : "";
          return <Icon key={index} name="letter" className={status} />;
        })}
      </span>
      {label}
    </span>
  );
}

function GameHeading({ title, hint }) {
  return (
    <>
      <h1 id="page-heading" className="game-heading" tabIndex={-1}>{title}</h1>
      <p id="game-hint" className="game-hint">{hint}</p>
    </>
  );
}

function ListenButton({ onClick }) {
  return (
    <div className="listen-row">
      <button type="button" className="replay-button" data-action="replay" onClick={onClick}>
        <Icon name="volume" />重听
      </button>
    </div>
  );
}

function EnglishActivity({ game, demoWord, onAnimal, onGuided, onPractice, onNext, onReplay, nextLabel }) {
  const demo = game.phase === "demo";
  const guided = game.phase === "guided" || game.phase === "guided-done";
  const answered = game.phase === "guided-done" || game.phase === "correct";
  const round = demo ? { options: ["cat", "dog"] } : englishRound(game);
  const title = demo ? "先认识小动物" : answered ? "送对啦！" : "这封信送给谁？";
  const hint = demo
    ? "点小动物，听听它的英文名字。"
    : answered ? "小动物收到信了！"
      : guided ? "听一听，再点亮起来的小动物。" : "听一听，再点小动物。";

  let next = null;
  if (demo) next = <GameButton action="english-guided" onClick={onGuided}>我来试试</GameButton>;
  if (game.phase === "guided-done") next = <GameButton action="practice" onClick={onPractice}>开始送信</GameButton>;
  if (game.phase === "correct") next = <GameButton action="next" onClick={onNext}>{nextLabel}</GameButton>;

  return (
    <>
      <GameHeading title={title} hint={game.feedback || hint} />
      <ListenButton onClick={onReplay} />
      <div className="animal-options">
        {round.options.map((animal) => {
          const isAnswer = animal === round.answer;
          const highlighted = isAnswer && !answered && (guided || game.mistakes >= 2);
          const style = isAnswer && answered ? "answered"
            : highlighted ? "hint-target" : demo && animal === demoWord ? "demo-listening" : "";
          return (
            <button
              type="button"
              key={animal}
              className={`animal-choice ${style}`.trim()}
              id={`animal-${animal}`}
              data-item={animal}
              aria-label={animals[animal]}
              disabled={answered}
              onClick={() => onAnimal(animal)}
            >
              <img className="animal-picture" src={assetUrl(`${animal}.webp`)} alt="" draggable={false} />
              {demo && <span className="animal-word" lang="en">{animal}</span>}
            </button>
          );
        })}
      </div>
      {next && <div className="game-controls">{next}</div>}
    </>
  );
}

function MathActivity({ game, onAddStamp, onRemoveStamp, onCheck, onPractice, onNext, onReplay, nextLabel }) {
  const demo = game.phase === "demo" || game.phase === "demo-done";
  const answered = game.phase === "correct" || game.phase === "demo-done";
  const target = mathTarget(game);
  const visibleStamps = demo ? stampIds.slice(0, 2) : stampIds;
  const count = game.placed.length;
  const shouldHighlight = game.mistakes >= 2 && !answered && count !== target;
  const helpAdd = shouldHighlight && count < target;
  const helpRemove = shouldHighlight && count > target;
  const nextStamp = visibleStamps.find((id) => !game.placed.includes(id));
  const hint = demo
    ? answered ? "一共两张邮票。" : "小邮差贴了一张。轮到你，点一张邮票。"
    : answered ? `一共 ${target} 张，信寄出去啦！` : "点邮票贴上去。贴好了，点寄出。";
  const title = demo ? answered ? "一起数完啦！" : "跟着贴邮票" : answered ? "贴对啦！" : `请贴 ${target} 张邮票`;

  let next = null;
  if (game.phase === "demo-done") next = <GameButton action="practice" onClick={onPractice}>开始送信</GameButton>;
  if (game.phase === "practice") next = <GameButton action="check-stamps" onClick={onCheck}>寄出</GameButton>;
  if (game.phase === "correct") next = <GameButton action="next" onClick={onNext}>{nextLabel}</GameButton>;

  return (
    <>
      <GameHeading title={title} hint={game.feedback || hint} />
      {!demo && !answered && (
        <div className="count-target" aria-hidden="true">
          {Array.from({ length: target }, (_, index) => <span key={index} className="count-dot" />)}
        </div>
      )}
      <ListenButton onClick={onReplay} />
      <div className={`envelope${demo ? " two-slots" : ""}`} role="group" aria-label={`信封，已贴 ${count} 张邮票`}>
        {visibleStamps.map((position) => {
          const id = game.placed[position];
          if (id === undefined) return <div key={position} className="slot" aria-hidden="true" />;
          const highlighted = helpRemove && position === count - 1 ? " hint-target" : "";
          const demoStamp = demo && position === 0 ? " demo-stamp" : "";
          return (
            <button
              type="button"
              key={position}
              id={`slot-${id}`}
              className={`slot filled${highlighted}${demoStamp}`}
              aria-label={`第 ${position + 1} 张邮票，点一下取回`}
              disabled={demo || answered}
              onClick={() => onRemoveStamp(id)}
            >
              <span className="postmark" aria-hidden="true">🍃</span>
              <span className="stamp-number" aria-hidden="true">{position + 1}</span>
            </button>
          );
        })}
      </div>
      <div className={`stamp-tray${demo ? " two-slots" : ""}`} role="group" aria-label="邮票盒">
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
              <span aria-hidden="true">{used ? "·" : "🍃"}</span>
            </button>
          );
        })}
      </div>
      {next && <div className="game-controls">{next}</div>}
    </>
  );
}

export default function PostOfficeGame({
  ref, activity, backHref, navigate, narrator, demoWord, enableSound, announce,
}) {
  const [game, setGame] = useState(() => initialGame(activity));
  const focusRequest = useRef(null);
  const total = activity === "english" ? englishRounds.length : mathRounds.length;
  const complete = game.phase === "complete";
  const nextLabel = game.round + 1 === total ? "收工啦" : "下一封信";

  useLayoutEffect(() => {
    if (!focusRequest.current) return;
    const { id, resetScroll } = focusRequest.current;
    focusRequest.current = null;
    if (resetScroll) window.scrollTo(0, 0);
    document.getElementById(id)?.focus({ preventScroll: resetScroll });
  }, [game]);

  function update(next, id, resetScroll = false) {
    focusRequest.current = { id, resetScroll };
    setGame(next);
  }

  function playPrompt(next) {
    if (next.phase === "demo") {
      playPostOfficeIntro(narrator, activity);
      return;
    }
    if (next.phase === "complete") {
      narrator.speak(["complete"]);
      return;
    }
    if (activity === "english") {
      const { answer } = englishRound(next);
      if (next.phase === "guided") narrator.speak(["english-intro", answer]);
      else if (next.phase === "guided-done" || next.phase === "correct") narrator.speak([answer, "success"]);
      else narrator.speak([answer]);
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
    const task = `math-task-${target}`;
    narrator.speak(next.round === 0 ? [task, "math-check"] : [task]);
  }

  function replay() {
    enableSound();
    playPrompt(game);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function startGuided() {
    const next = { ...game, phase: "guided", feedback: "" };
    update(next, "page-heading");
    playPrompt(next);
  }

  function beginPractice(round) {
    const next = { ...game, phase: "practice", round, mistakes: 0, feedback: "", placed: [] };
    update(next, "page-heading");
    playPrompt(next);
  }

  function chooseAnimal(animal) {
    if (game.phase === "demo") {
      narrator.demo([animal]);
      return;
    }
    if (game.phase !== "guided" && game.phase !== "practice") return;

    const { answer } = englishRound(game);
    if (animal === answer) {
      const guided = game.phase === "guided";
      const next = { ...game, phase: guided ? "guided-done" : "correct", feedback: "" };
      update(next, guided ? "practice" : "next");
      announce("送对啦，小动物收到信了！");
      playPrompt(next);
      return;
    }

    const mistakes = game.mistakes + 1;
    const assisted = game.phase === "guided" || mistakes >= 2;
    const feedback = assisted ? "听一听，试试亮起来的图片。" : "我们再听一次，慢慢找。";
    update({ ...game, mistakes, feedback }, `animal-${animal}`);
    announce(feedback);
    narrator.speak(assisted ? ["english-hint", answer] : ["english-retry", answer]);
  }

  function addStamp(id) {
    if (game.phase !== "demo" && game.phase !== "practice") return;
    if (game.placed.includes(id)) return;
    const placed = [...game.placed, id];
    const count = placed.length;
    const next = { ...game, placed, feedback: "" };

    if (game.phase === "demo") {
      next.phase = "demo-done";
      update(next, "practice");
      announce("一共两张邮票。现在可以开始送信。");
      playPrompt(next);
      return;
    }

    const nextStamp = stampIds.find((stamp) => !placed.includes(stamp));
    update(next, count === mathTarget(game) || nextStamp === undefined ? "check-stamps" : `stamp-${nextStamp}`);
    announce(`已贴 ${count} 张邮票。`);
    narrator.count(counts[count]);
  }

  function removeStamp(id) {
    if (game.phase !== "practice" || !game.placed.includes(id)) return;
    const placed = game.placed.filter((stamp) => stamp !== id);
    update({ ...game, placed, feedback: "" }, `stamp-${id}`);
    announce(`已贴 ${placed.length} 张邮票。`);
    narrator.count(counts[placed.length]);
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
    const next = initialGame(activity);
    update(next, "page-heading", true);
    playPrompt(next);
  }

  return (
    <div className={`game ${activity}`}>
      <div className="game-bar">
        <BackLink href={backHref} navigate={navigate}>返回游戏菜单</BackLink>
        <GameProgress game={game} total={total} />
      </div>
      <section className={`game-surface${complete ? " complete" : ""}`} aria-labelledby="page-heading">
        {complete ? (
          <>
            <div className="complete-illustration" aria-hidden="true">💌</div>
            <GameHeading title="信都寄出去啦！" hint="谢谢你帮小邮差送信。" />
            <div className="game-controls">
              <GameButton action="restart" onClick={restart}>再玩一遍</GameButton>
              <a className="secondary-button" href={backHref} onClick={(event) => navigate(event, backHref)}>返回游戏菜单</a>
            </div>
          </>
        ) : activity === "english" ? (
          <EnglishActivity
            game={game}
            demoWord={demoWord}
            onAnimal={chooseAnimal}
            onGuided={startGuided}
            onPractice={() => beginPractice(0)}
            onNext={nextRound}
            onReplay={replay}
            nextLabel={nextLabel}
          />
        ) : (
          <MathActivity
            game={game}
            onAddStamp={addStamp}
            onRemoveStamp={removeStamp}
            onCheck={checkStamps}
            onPractice={() => beginPractice(0)}
            onNext={nextRound}
            onReplay={replay}
            nextLabel={nextLabel}
          />
        )}
      </section>
    </div>
  );
}
