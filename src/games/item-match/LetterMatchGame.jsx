import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../../shared/ui/components.jsx";
import { PracticeLayout, PracticeOptions } from "../shared/PracticeLayout.jsx";
import { GameButton } from "../shared/PostOfficeLayout.jsx";
import { shuffled } from "../shared/roundDeck.js";
import "./letter-match.css";

const groups = ["ABCDE", "FGHIJ", "KLMNO", "PQRST", "UVWXYZ"].map((letters) => ({
  id: letters,
  label: `${letters.at(0)}–${letters.at(-1)}`,
}));
const modes = [
  { id: "delivery", label: "送字母信" },
  { id: "memory", label: "翻牌挑战" },
];
const cardRevealTime = 1500;

function makeRound(mode, group) {
  const letters = [...group];
  if (mode === "memory") {
    return shuffled(letters.flatMap((letter) => [
      { letter, uppercase: true },
      { letter, uppercase: false },
    ]));
  }
  return shuffled(letters).map((letter, index) => ({
    letter,
    uppercase: index % 2 === 0,
    choices: shuffled([letter, ...shuffled(letters.filter((other) => other !== letter)).slice(0, 2)]),
  }));
}

function letterGlyph(letter, uppercase) {
  return uppercase ? letter : letter.toLowerCase();
}

function DeliveryBoard({ question, promptRef, answered, wrong, onAnswer }) {
  const { letter, uppercase, choices } = question;
  const friendCase = uppercase ? "小写" : "大写";

  return (
    <div className="letter-board letter-delivery">
      <h2 className="letter-envelope" ref={promptRef} tabIndex={-1}>
        <span className="letter-prompt">找它的{friendCase}朋友</span>
        <span className="letter-glyph" lang="en">{letterGlyph(letter, uppercase)}</span>
      </h2>
      <div className="letter-choices" role="group" aria-label={`${friendCase}字母邮筒`}>
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="letter-tile"
            aria-label={`${friendCase} ${letterGlyph(choice, !uppercase)}`}
            aria-disabled={answered}
            data-state={answered && choice === letter ? "matched" : choice === wrong ? "retry" : undefined}
            onClick={() => onAnswer(choice)}
          >
            <span className="letter-glyph" lang="en">{letterGlyph(choice, !uppercase)}</span>
            {answered && choice === letter && <span className="choice-check" aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

function MemoryBoard({ cards, promptRef, matched, flipped, waiting, onFlip }) {
  return (
    <div className="letter-board letter-memory" role="group" aria-label="翻牌区" ref={promptRef} tabIndex={-1}>
      {cards.map(({ letter, uppercase }, index) => {
        const paired = matched.includes(letter);
        const faceUp = paired || flipped.includes(index);
        const glyph = letterGlyph(letter, uppercase);
        const faceLabel = `${uppercase ? "大写" : "小写"} ${glyph}`;
        return (
          <button
            key={index}
            type="button"
            className="letter-tile"
            aria-label={faceUp ? `第 ${index + 1} 张，${faceLabel}${paired ? "，已配对" : ""}` : `翻开第 ${index + 1} 张卡`}
            aria-disabled={faceUp || waiting}
            tabIndex={paired ? -1 : undefined}
            data-state={paired ? "matched" : faceUp ? "revealed" : "hidden"}
            onClick={() => onFlip(index)}
          >
            {faceUp ? <span className="letter-glyph" lang="en">{glyph}</span> : <Icon name="letter" />}
            {paired && <span className="choice-check" aria-hidden="true">✓</span>}
          </button>
        );
      })}
    </div>
  );
}

export function LetterMatchGame({ ref, narrator, backHref, navigate }) {
  const [mode, setMode] = useState("delivery");
  const [group, setGroup] = useState(groups[0].id);
  const [round, setRound] = useState(() => makeRound("delivery", groups[0].id));
  const [matched, setMatched] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [wrong, setWrong] = useState(null);
  const [flipped, setFlipped] = useState([]);
  const [feedback, setFeedback] = useState("");
  const prompt = useRef(null);
  const actions = useRef(null);
  const focusPrompt = useRef(false);
  const memory = mode === "memory";
  const question = round[questionIndex];
  const answered = !memory && matched.includes(question.letter);
  const complete = matched.length === group.length;
  const waiting = flipped.length === 2;
  const showActions = answered || complete;

  useImperativeHandle(ref, () => ({
    replay() {
      if (complete) narrator.speak(["success"]);
    },
  }));

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setFlipped([]);
      setFeedback("再翻两张试试。");
    }, cardRevealTime);
    return () => clearTimeout(timer);
  }, [waiting]);

  useLayoutEffect(() => {
    if (showActions) actions.current?.querySelector("button")?.focus();
    else if (focusPrompt.current) {
      focusPrompt.current = false;
      prompt.current?.focus();
    }
  }, [round, questionIndex, showActions]);

  function start(nextMode, nextGroup) {
    narrator.stop();
    setMode(nextMode);
    setGroup(nextGroup);
    setRound(makeRound(nextMode, nextGroup));
    setMatched([]);
    setQuestionIndex(0);
    setWrong(null);
    setFlipped([]);
    setFeedback("");
  }

  function restart(nextMode) {
    focusPrompt.current = true;
    start(nextMode, group);
  }

  function recordPair(letter) {
    setMatched([...matched, letter]);
    const pair = `${letter} 和 ${letter.toLowerCase()} 配成一对啦！`;
    const finish = memory ? "字母朋友都找到了！" : "字母信都送到了！";
    setFeedback(matched.length + 1 === group.length ? `${pair}${finish}` : pair);
    narrator.speak(["success"]);
  }

  function answer(choice) {
    if (answered) return;
    if (choice !== question.letter) {
      setWrong(choice);
      setFeedback("这封信还没送对，再找找。");
      return;
    }
    setWrong(null);
    recordPair(choice);
  }

  function nextLetter() {
    focusPrompt.current = true;
    setQuestionIndex(questionIndex + 1);
    setFeedback("");
  }

  function flip(index) {
    const { letter } = round[index];
    if (waiting || flipped.includes(index) || matched.includes(letter)) return;
    if (!flipped.length) {
      setFlipped([index]);
      setFeedback("再翻一张，找找它的朋友。");
    } else if (round[flipped[0]].letter === letter) {
      setFlipped([]);
      recordPair(letter);
    } else {
      setFlipped([...flipped, index]);
      setFeedback("这两张还不是一对。");
    }
  }

  return (
    <PracticeLayout
      backHref={backHref}
      navigate={navigate}
      className="letter-match"
      title="字母找朋友"
      hint={memory ? "每次翻两张，让同一个字母的大写和小写见面。" : "看看信上的字母，点它的大小写朋友，把信送过去。"}
      progress={memory ? `已配 ${matched.length} / ${group.length} 对` : `已送 ${matched.length} / ${group.length} 封`}
    >
      <div className="letter-settings">
        <PracticeOptions label="玩法" options={modes} value={mode} onChange={(next) => next !== mode && start(next, group)} />
        <PracticeOptions label="字母范围" options={groups} value={group} onChange={(next) => next !== group && start(mode, next)} />
      </div>
      {memory ? (
        <MemoryBoard cards={round} promptRef={prompt} matched={matched} flipped={flipped} waiting={waiting} onFlip={flip} />
      ) : (
        <DeliveryBoard question={question} promptRef={prompt} answered={answered} wrong={wrong} onAnswer={answer} />
      )}
      <div className="practice-footer letter-footer">
        <p className="progress-feedback" role="status">{feedback}</p>
        {showActions && (
          <div className="game-controls" ref={actions}>
            {complete ? (
              <>
                {!memory && <GameButton action="letter-memory" onClick={() => restart("memory")}>试试翻牌</GameButton>}
                <button type="button" className={memory ? "primary-button" : "secondary-button"} onClick={() => restart(mode)}>再玩一遍</button>
              </>
            ) : (
              <GameButton action="letter-next" onClick={nextLetter}>送下一封</GameButton>
            )}
          </div>
        )}
      </div>
    </PracticeLayout>
  );
}
