import { useImperativeHandle, useLayoutEffect, useRef } from "react";
import { Icon } from "../../shared/ui/components.jsx";
import { GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { RangePicker } from "../shared/number-range/RangePicker.jsx";
import { numberClips, numberRanges, numbersInRange } from "../shared/number-range/numbers.js";
import { cycleDecks } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import "./game.css";

const demoRound = { answer: 2, options: [1, 2] };
const decks = [
  [
    { answer: 1, options: [2, 1] },
    { answer: 3, options: [3, 2] },
    { answer: 2, options: [2, 3] },
    { answer: 3, options: [1, 3], compare: "more" },
  ],
  [
    { answer: 2, options: [1, 2] },
    { answer: 1, options: [1, 3] },
    { answer: 3, options: [2, 3] },
    { answer: 2, options: [3, 2], compare: "fewer" },
  ],
  [
    { answer: 3, options: [3, 1] },
    { answer: 2, options: [2, 1] },
    { answer: 1, options: [3, 1] },
    { answer: 3, options: [3, 2], compare: "more" },
  ],
];
const nextDeck = cycleDecks(decks);
const beginnerRange = numberRanges[0];
const progress = { itemName: "组信", completionVerb: "分完" };
const completion = { title: "信都分好啦！", hint: "每封信都进了合适的邮袋。" };

function roundsForRange(range) {
  if (range === beginnerRange) return decks[0];
  return [
    ...numbersInRange(range).map((answer, index) => {
      const neighbor = answer === range.max ? answer - 1 : answer + 1;
      return { answer, options: index % 2 === 0 ? [neighbor, answer] : [answer, neighbor] };
    }),
    { answer: range.max, options: [range.min, range.max], compare: "more" },
    { answer: range.max - 1, options: [range.max - 1, range.max], compare: "fewer" },
  ];
}

function initialGame(range = beginnerRange) {
  const rounds = roundsForRange(range);
  return { range, phase: "demo", rounds, round: 0, mistakes: 0, counted: [] };
}

function questionClip(round) {
  return round.compare ? `sort-${round.compare}` : "sort-question";
}

export function playIntro(narrator) {
  narrator.speak(["sort-demo"]);
}

export default function MailSortingGame({ ref, backHref, navigate, narrator, enableSound, announce }) {
  const [game, update] = useGameState(initialGame);
  const letterTray = useRef(null);
  const bagOpening = useRef(null);
  const demo = game.phase === "demo" || game.phase === "demo-done";
  const answered = game.phase === "correct" || game.phase === "demo-done";
  const round = demo ? demoRound : game.rounds[game.round];
  const sending = answered && !round.compare;
  const lastRound = game.round === game.rounds.length - 1;
  const comparison = round.compare === "more" ? "多" : "少";
  const successHint = round.compare ? `这袋有 ${round.answer} 封信，信更${comparison}。`
    : `${round.answer} 封信进了 ${round.answer} 号邮袋。`;
  const retryHint = round.compare ? "再数数两袋的信，比一比。" : "再数一次信，找找相同的数字。";

  function replay() {
    enableSound();
    if (game.phase === "complete") narrator.speak(["sort-complete"]);
    else if (answered) narrator.speak(["success"]);
    else if (demo) playIntro(narrator);
    else narrator.speak([questionClip(round)]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  useLayoutEffect(() => {
    if (!sending) return;
    const tray = letterTray.current;
    const opening = bagOpening.current;
    function updateFlightTargets() {
      const source = tray.getBoundingClientRect();
      const target = opening.getBoundingClientRect();
      const offsets = Array.from(tray.children, (letter) => ({
        letter,
        x: target.left - source.left - letter.offsetLeft - letter.offsetWidth / 2,
        y: target.top - source.top - letter.offsetTop - letter.firstElementChild.offsetHeight / 2,
      }));
      for (const { letter, x, y } of offsets) {
        letter.style.setProperty("--flight-x", `${x}px`);
        letter.style.setProperty("--flight-y", `${y}px`);
      }
    }
    updateFlightTargets();
    window.addEventListener("resize", updateFlightTargets);
    return () => window.removeEventListener("resize", updateFlightTargets);
  }, [sending]);

  function countLetter(index) {
    if (answered || game.phase === "complete" || round.compare || game.counted.includes(index)) return;
    const counted = [...game.counted, index];
    update({ ...game, counted });
    announce(`数到第 ${counted.length} 封信。`);
    narrator.count(numberClips[counted.length]);
  }

  function chooseBag(number) {
    if (answered || game.phase === "complete") return;
    if (number === round.answer) {
      update({ ...game, phase: demo ? "demo-done" : "correct" }, demo ? "practice" : "next");
      announce(`选对啦！${successHint}`);
      narrator.afterCount(["success"]);
      return;
    }
    const mistakes = game.mistakes + 1;
    const assisted = demo || mistakes >= 2;
    update({ ...game, mistakes }, `bag-${number}`);
    announce(assisted ? "试试亮起来的邮袋。" : retryHint);
    narrator.afterCount([assisted ? "sort-hint" : questionClip(round)]);
  }

  function beginRound(index, resetScroll = false) {
    const rounds = index === 0 && game.range === beginnerRange ? nextDeck() : game.rounds;
    update({ ...game, phase: "practice", rounds, round: index, mistakes: 0, counted: [] }, "page-heading", resetScroll);
    narrator.speak([questionClip(rounds[index])]);
  }

  function nextRound() {
    if (!lastRound) {
      beginRound(game.round + 1);
      return;
    }
    update({ ...game, phase: "complete" }, "page-heading", true);
    announce(completion.title);
    narrator.speak(["sort-complete"]);
  }

  function restart() {
    beginRound(0, true);
  }

  const title = answered ? "分对啦！" : demo ? "先来分一次信"
    : round.compare ? `哪袋里的信更${comparison}？` : "这些信进哪个邮袋？";
  let hint = round.compare ? "数一数两袋的信，再点一个邮袋。" : "点信逐封数一数，再选同号邮袋。";
  if (answered) hint = successHint;
  else if (game.mistakes && (demo || game.mistakes >= 2)) hint = "试试亮起来的邮袋。";
  else if (game.mistakes) hint = retryHint;

  return (
    <PostOfficeLayout
      className="mail-sorting" game={game} total={game.rounds.length} backHref={backHref}
      navigate={navigate} onRestart={restart} progress={progress} completion={completion}
      chooseTopicLabel="换个数字范围"
      onChooseTopic={() => {
        narrator.stop();
        update(initialGame(game.range), "page-heading", true);
      }}
    >
      <GameHeading title={title} hint={hint} />
      {demo && (
        <RangePicker range={game.range} onSelect={(range) => {
          if (range === game.range) return;
          update({ ...game, range, rounds: roundsForRange(range) });
        }} />
      )}
      <ListenButton onClick={replay} />
      {!round.compare && (
        <div
          key={demo ? "demo" : game.round}
          ref={letterTray}
          className={`sorting-letters${sending ? " is-sending" : ""}`}
          role="group"
          aria-label={`${round.answer} 封信`}
          style={{ "--letter-columns": Math.min(round.answer, 5) }}
        >
          {Array.from({ length: round.answer }, (_, index) => {
            const count = game.counted.indexOf(index) + 1;
            return (
              <button
                key={index}
                type="button"
                id={`count-letter-${index + 1}`}
                className={`sorting-letter${count ? " counted" : ""}`}
                style={{ "--letter-index": index }}
                aria-label={count ? `已数到第 ${count} 封信` : `点数位置 ${index + 1} 的信`}
                aria-disabled={count ? true : undefined}
                disabled={answered}
                onClick={() => countLetter(index)}
              >
                <Icon name="letter" />
                <span className="letter-count" aria-hidden="true">{count || "·"}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className={`sorting-bags${round.compare ? " compare-bags" : ""}`} role="group" aria-label="选择邮袋">
        {round.options.map((number, index) => {
          const isAnswer = number === round.answer;
          const highlighted = !answered && isAnswer && (demo || game.mistakes >= 2);
          const confirmed = answered && isAnswer;
          return (
            <button
              key={number}
              type="button"
              id={`bag-${number}`}
              className={`sorting-bag${highlighted ? " hint-target" : ""}${confirmed ? " choice-confirmed" : ""}`}
              aria-label={round.compare ? `${index === 0 ? "左边" : "右边"}邮袋，${number} 封信` : `${number} 号邮袋`}
              disabled={answered}
              onClick={() => chooseBag(number)}
            >
              {round.compare ? (
                <span className={`bag-letters${game.range !== beginnerRange ? " five-columns" : ""}`} aria-hidden="true">
                  {Array.from({ length: number }, (_, index) => <Icon key={index} name="letter" />)}
                </span>
              ) : <span className="sorting-bag-label" aria-hidden="true">{number}</span>}
              <span className="sorting-bag-opening" ref={isAnswer ? bagOpening : undefined} aria-hidden="true" />
              {confirmed && <span className="choice-check" aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="game-controls">
          {demo ? (
            <GameButton action="practice" onClick={() => beginRound(0)}>开始分信</GameButton>
          ) : (
            <GameButton action="next" onClick={nextRound}>{lastRound ? "收工啦" : "下一组信"}</GameButton>
          )}
        </div>
      )}
    </PostOfficeLayout>
  );
}
