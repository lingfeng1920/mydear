import { useImperativeHandle } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { useGameState } from "../shared/useGameState.js";
import "./game.css";

const animals = { cat: "小猫", dog: "小狗" };
const guidedRound = { answer: "cat", options: ["dog", "cat"] };
const englishRounds = [
  { answer: "dog", options: ["cat", "dog"] },
  { answer: "cat", options: ["cat", "dog"] },
  { answer: "dog", options: ["dog", "cat"] },
];

function initialGame() {
  return { phase: "demo", round: 0, mistakes: 0 };
}

function englishRound(game) {
  return game.phase === "guided" || game.phase === "guided-done" ? guidedRound : englishRounds[game.round];
}

function retryHint(game, soundEnabled) {
  if (game.phase === "guided" || game.mistakes >= 2) {
    return soundEnabled ? "听一听，试试亮起来的图片。" : "试试亮起来的小动物。";
  }
  return soundEnabled ? "我们再听一次，慢慢找。" : "再找找和提示图一样的小动物。";
}

export function playIntro(narrator) {
  narrator.speak(["english-demo", "cat", "dog"]);
}

function EnglishActivity({ game, activeClip, soundEnabled, onAnimal, onGuided, onPractice, onNext, onReplay, nextLabel }) {
  const demo = game.phase === "demo";
  const guided = game.phase === "guided" || game.phase === "guided-done";
  const answered = game.phase === "guided-done" || game.phase === "correct";
  const round = demo ? { options: ["cat", "dog"] } : englishRound(game);
  const title = demo ? "先认识小动物" : answered ? "送对啦！" : "这封信送给谁？";
  let hint = demo
    ? "点小动物，听听它的英文名字。"
    : answered ? "小动物收到信了！"
      : guided ? "听一听，再点亮起来的小动物。" : "听一听，再点小动物。";

  const showPictureHint = !soundEnabled && !demo && !answered;
  if (!demo && !answered && game.mistakes) hint = retryHint(game, soundEnabled);
  else if (showPictureHint) hint = "找一只和提示图一样的小动物。";

  let next = null;
  if (demo) next = <GameButton action="english-guided" onClick={onGuided}>我来试试</GameButton>;
  if (game.phase === "guided-done") next = <GameButton action="practice" onClick={onPractice}>开始送信</GameButton>;
  if (game.phase === "correct") next = <GameButton action="next" onClick={onNext}>{nextLabel}</GameButton>;

  return (
    <>
      <GameHeading title={title} hint={hint} />
      <ListenButton onClick={onReplay} />
      {showPictureHint && (
        <img
          className="animal-picture-hint"
          src={assetUrl(`${round.answer}.webp`)}
          alt={`找一样的小动物：${animals[round.answer]}`}
        />
      )}
      <div className="animal-options">
        {round.options.map((animal) => {
          const isAnswer = animal === round.answer;
          const highlighted = isAnswer && !answered && (guided || game.mistakes >= 2);
          const style = isAnswer && answered ? "answered"
            : highlighted ? "hint-target" : demo && animal === activeClip ? "demo-listening" : "";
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

export default function EnglishPostOfficeGame({
  ref, backHref, navigate, narrator, activeClip, soundEnabled, enableSound, announce,
}) {
  const [game, update] = useGameState(initialGame);
  const total = englishRounds.length;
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
    const { answer } = englishRound(next);
    if (next.phase === "guided") narrator.speak(["english-intro", answer]);
    else if (next.phase === "guided-done" || next.phase === "correct") narrator.speak([answer, "success"]);
    else narrator.speak([answer]);
  }

  function replay() {
    enableSound();
    playPrompt(game);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function startGuided() {
    const next = { ...game, phase: "guided" };
    update(next, "page-heading");
    playPrompt(next);
  }

  function beginPractice(round) {
    const next = { ...game, phase: "practice", round, mistakes: 0 };
    update(next, "page-heading");
    playPrompt(next);
  }

  function chooseAnimal(animal) {
    if (game.phase === "demo") {
      narrator.speak([animal]);
      return;
    }
    if (game.phase !== "guided" && game.phase !== "practice") return;

    const { answer } = englishRound(game);
    if (animal === answer) {
      const guided = game.phase === "guided";
      const next = { ...game, phase: guided ? "guided-done" : "correct" };
      update(next, guided ? "practice" : "next");
      announce("送对啦，小动物收到信了！");
      playPrompt(next);
      return;
    }

    const mistakes = game.mistakes + 1;
    const assisted = game.phase === "guided" || mistakes >= 2;
    const next = { ...game, mistakes };
    update(next, `animal-${animal}`);
    announce(retryHint(next, soundEnabled));
    narrator.speak(assisted ? ["english-hint", answer] : ["english-retry", answer]);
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
    const next = initialGame();
    update(next, "page-heading", true);
    playPrompt(next);
  }

  return (
    <PostOfficeLayout
      className="english-post-office"
      game={game}
      total={total}
      backHref={backHref}
      navigate={navigate}
      onRestart={restart}
    >
      <EnglishActivity
        game={game}
        activeClip={activeClip}
        soundEnabled={soundEnabled}
        onAnimal={chooseAnimal}
        onGuided={startGuided}
        onPractice={() => beginPractice(0)}
        onNext={nextRound}
        onReplay={replay}
        nextLabel={nextLabel}
      />
    </PostOfficeLayout>
  );
}
