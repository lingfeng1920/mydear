import { useImperativeHandle } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { DeliveryFlight, GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { cycleDecks } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import "./game.css";

const gifts = { apple: "苹果", ball: "球" };
const demoOptions = ["apple", "ball"];
const reversedOptions = ["ball", "apple"];

function giftRound(animal, answer, options, pieces = 1) {
  return { animal, answer, options, pieces, animalName: animal === "cat" ? "小猫" : "小狗" };
}

const decks = [
  [
    giftRound("cat", "ball", demoOptions),
    giftRound("dog", "apple", demoOptions),
    giftRound("cat", "apple", reversedOptions),
    giftRound("dog", "ball", reversedOptions, 2),
  ],
  [
    giftRound("dog", "apple", reversedOptions),
    giftRound("cat", "ball", demoOptions),
    giftRound("dog", "ball", reversedOptions),
    giftRound("cat", "apple", demoOptions, 2),
  ],
  [
    giftRound("cat", "apple", demoOptions),
    giftRound("dog", "ball", reversedOptions),
    giftRound("dog", "apple", reversedOptions),
    giftRound("cat", "ball", demoOptions, 2),
  ],
];
const nextDeck = cycleDecks(decks);
const progress = { itemName: "次送礼", icon: "gift", completionVerb: "完成" };
const completion = { title: "礼物都送到啦！", hint: "谢谢你帮小动物找到礼物。", illustration: "🎁" };

function initialGame() {
  return { phase: "demo", rounds: decks[0], round: 0, mistakes: 0, packed: 0 };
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
  const round = game.rounds[game.round];
  const lastRound = game.round === game.rounds.length - 1;

  function replay() {
    enableSound();
    if (game.phase === "complete") narrator.speak(["gift-complete"]);
    else if (demo) playIntro(narrator);
    else if (answered) narrator.speak([round.answer, "success"]);
    else narrator.speak(round.pieces === 2 && !game.packed ? ["gift-double", round.answer] : [round.answer]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function chooseGift(gift) {
    if (demo) {
      narrator.speak([gift]);
      return;
    }
    if (answered || game.phase === "complete") return;
    if (gift === round.answer) {
      const packed = game.packed + 1;
      if (packed < round.pieces) {
        update({ ...game, packed, mistakes: 0 }, `gift-${gift}`);
        announce("装好一份了，再装一份一样的。");
        narrator.speak([gift]);
        return;
      }
      update({ ...game, packed, phase: "correct" }, "next");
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

  function beginRound(index, resetScroll = false) {
    const rounds = index === 0 ? nextDeck() : game.rounds;
    const { answer, pieces } = rounds[index];
    update({ phase: "practice", rounds, round: index, mistakes: 0, packed: 0 }, "page-heading", resetScroll);
    if (pieces === 2) narrator.speak(["gift-double", answer]);
    else narrator.speak(index === 0 ? ["gift-question", answer] : [answer]);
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
    beginRound(0, true);
  }

  const title = demo ? "先认识两份礼物" : answered ? "送对啦！"
    : round.pieces === 2 ? "装两份一样的礼物" : `${round.animalName}想要什么？`;
  let hint = demo ? "点一下礼物，听听它的英文名字。" : "听一听，再点对应的礼物。";
  if (answered) hint = `${round.animalName}收到礼物啦！`;
  else if (game.mistakes) hint = retryHint(game.mistakes, soundEnabled);
  else if (game.packed) hint = "装好一份了，再装一份一样的。";
  else if (!demo && !soundEnabled) hint = "找一份和提示图一样的礼物。";

  return (
    <PostOfficeLayout
      className="animal-gifts" game={game} total={game.rounds.length} backHref={backHref}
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
      {!demo && round.pieces === 2 && (
        <div className="round-slots gift-basket" role="img" aria-label={`篮子里有 ${game.packed} / 2 份礼物`}>
          {Array.from({ length: round.pieces }, (_, index) => (
            <span key={index} className={index < game.packed ? "filled" : ""} aria-hidden="true">
              {index < game.packed && <img src={giftUrl(round.answer)} alt="" />}
            </span>
          ))}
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
              {isAnswer && game.packed > 0 && <DeliveryFlight key={game.packed} src={giftUrl(gift)} />}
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
