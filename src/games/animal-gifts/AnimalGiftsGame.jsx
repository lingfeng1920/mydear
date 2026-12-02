import { useImperativeHandle } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { useGameState } from "../shared/useGameState.js";
import "./game.css";

const gifts = { apple: "苹果", ball: "球" };
const demoOptions = ["apple", "ball"];
const rounds = [
  { animal: "cat", animalName: "小猫", answer: "ball", options: ["apple", "ball"] },
  { animal: "dog", animalName: "小狗", answer: "apple", options: ["apple", "ball"] },
  { animal: "cat", animalName: "小猫", answer: "apple", options: ["ball", "apple"] },
];
const progress = { itemName: "份礼物", icon: "gift" };
const completion = { title: "礼物都送到啦！", hint: "谢谢你帮小动物找到礼物。", illustration: "🎁" };

function initialGame() {
  return { phase: "demo", round: 0, mistakes: 0 };
}

function retryHint(mistakes, soundEnabled) {
  if (mistakes >= 2) return "试试亮起来的礼物。";
  return soundEnabled ? "我们再听一次，慢慢找。" : "再找找和提示图一样的礼物。";
}

export function playIntro(narrator) {
  narrator.speak(["gift-demo", ...demoOptions]);
}

function giftUrl(gift) {
  return assetUrl(`gifts/${gift}.webp`);
}

export default function AnimalGiftsGame({
  ref, backHref, navigate, narrator, activeClip, soundEnabled, enableSound, announce,
}) {
  const [game, update] = useGameState(initialGame);
  const demo = game.phase === "demo";
  const answered = game.phase === "correct";
  const round = rounds[game.round];
  const lastRound = game.round === rounds.length - 1;

  function replay() {
    enableSound();
    if (game.phase === "complete") narrator.speak(["gift-complete"]);
    else if (demo) playIntro(narrator);
    else narrator.speak(answered ? [round.answer, "success"] : [round.answer]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function chooseGift(gift) {
    if (demo) {
      narrator.speak([gift]);
      return;
    }
    if (answered || game.phase === "complete") return;
    if (gift === round.answer) {
      update({ ...game, phase: "correct" }, "next");
      announce(`送对啦，${round.animalName}收到礼物了！`);
      narrator.speak([gift, "success"]);
      return;
    }
    const mistakes = game.mistakes + 1;
    const assisted = mistakes >= 2;
    update({ ...game, mistakes }, `gift-${gift}`);
    announce(retryHint(mistakes, soundEnabled));
    narrator.speak([assisted ? "gift-hint" : "english-retry", round.answer]);
  }

  function beginRound(index) {
    update({ phase: "practice", round: index, mistakes: 0 }, "page-heading");
    narrator.speak(index === 0 ? ["gift-question", rounds[index].answer] : [rounds[index].answer]);
  }

  function nextRound() {
    if (!lastRound) {
      beginRound(game.round + 1);
      return;
    }
    update({ ...game, phase: "complete" }, "page-heading", true);
    announce(completion.title);
    narrator.speak(["gift-complete"]);
  }

  function restart() {
    update(initialGame(), "page-heading", true);
    playIntro(narrator);
  }

  const title = demo ? "先认识两份礼物" : answered ? "送对啦！" : `${round.animalName}想要什么？`;
  let hint = demo ? "点一下礼物，听听它的英文名字。" : "听一听，再点对应的礼物。";
  if (answered) hint = `${round.animalName}收到礼物啦！`;
  else if (game.mistakes) hint = retryHint(game.mistakes, soundEnabled);
  else if (!demo && !soundEnabled) hint = "找一份和提示图一样的礼物。";

  return (
    <PostOfficeLayout
      className="animal-gifts" game={game} total={rounds.length} backHref={backHref}
      navigate={navigate} onRestart={restart} progress={progress} completion={completion}
    >
      <GameHeading title={title} hint={hint} />
      <ListenButton onClick={replay} />
      {!demo && (
        <div className="gift-recipient">
          <img className={answered ? "recipient-delighted" : ""} src={assetUrl(`${round.animal}.webp`)} alt="" />
          {!soundEnabled && !answered && (
            <img className="gift-picture-hint" src={giftUrl(round.answer)} alt={`找一样的礼物：${gifts[round.answer]}`} />
          )}
        </div>
      )}
      <div className="gift-options" role="group" aria-label="选择礼物">
        {(demo ? demoOptions : round.options).map((gift) => {
          const isAnswer = !demo && gift === round.answer;
          const highlighted = !answered && isAnswer && game.mistakes >= 2;
          const confirmed = answered && isAnswer;
          const playingDemo = demo && activeClip === gift;
          return (
            <button
              key={gift}
              type="button"
              id={`gift-${gift}`}
              className={`gift-choice${highlighted ? " hint-target" : ""}${confirmed ? " choice-confirmed" : ""}${playingDemo ? " demo-listening" : ""}`}
              aria-label={gifts[gift]}
              disabled={answered}
              onClick={() => chooseGift(gift)}
            >
              <img className="gift-picture" src={giftUrl(gift)} alt="" draggable={false} />
              {(demo || confirmed) && <span className="gift-word" lang="en">{gift}</span>}
              {confirmed && <span className="choice-check" aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
      {(demo || answered) && (
        <div className="game-controls">
          {demo ? (
            <GameButton action="practice" onClick={() => beginRound(0)}>开始送礼物</GameButton>
          ) : (
            <GameButton action="next" onClick={nextRound}>{lastRound ? "收工啦" : "下一份礼物"}</GameButton>
          )}
        </div>
      )}
    </PostOfficeLayout>
  );
}
