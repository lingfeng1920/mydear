import { useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { numberClips, numberRanges, numbersInRange } from "../shared/number-range/numbers.js";
import { PracticeLayout, PracticeOptions } from "../shared/PracticeLayout.jsx";
import { GameButton } from "../shared/PostOfficeLayout.jsx";
import { shuffled } from "../shared/roundDeck.js";
import "./game.css";

const ranges = numberRanges.map((range) => ({ ...range, id: range.min, label: `${range.min}–${range.max}` }));
const fruit = [
  { name: "苹果", image: "gifts/apple.webp", board: "apple" },
  { name: "橙子", image: "vocabulary/orange.webp", board: "orange" },
  { name: "草莓", image: "vocabulary/strawberry.webp", board: "berry" },
];

function fruitPosition(image) {
  const { left, top, width, height } = image.getBoundingClientRect();
  return { x: left + width / 2 + window.scrollX, y: top + height / 2 + window.scrollY, width };
}

function createRounds(range, firstFruit) {
  const values = numbersInRange(range);
  const batch = shuffled(values);
  return batch.map((total, index) => {
    const type = fruit[(firstFruit + index) % fruit.length];
    const otherOptions = shuffled(values.filter((value) => value !== total)).slice(0, 2);
    return { total, type, options: [total, ...otherOptions].sort((a, b) => a - b) };
  });
}

export default function OrchardCountingGame({ ref, narrator, ...navigation }) {
  const [range, setRange] = useState(ranges[0]);
  const [rounds, setRounds] = useState(() => createRounds(ranges[0], 0));
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState([]);
  const [answered, setAnswered] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [firstFruit, setFirstFruit] = useState(0);
  const basket = useRef(null);
  const flight = useRef(null);
  const { total, type, options } = rounds[round];
  const allPicked = picked.length === total;
  const complete = answered && round === rounds.length - 1;
  const image = assetUrl(type.image);

  useImperativeHandle(ref, () => ({
    replay() {
      if (picked.length) narrator.speak([numberClips[picked.length]]);
    },
  }));

  useLayoutEffect(() => {
    const origin = flight.current;
    flight.current = null;
    if (!origin) return;
    const harvestedFruit = basket.current.querySelector(`[data-picked="${origin.index}"]`);
    if (!harvestedFruit) return;
    const target = fruitPosition(harvestedFruit);
    const x = origin.x - target.x;
    const y = origin.y - target.y;
    harvestedFruit.animate?.([
      { transform: `translate(${x}px, ${y}px) scale(${origin.width / target.width})` },
      { transform: `translate(${x / 3 + 9}px, ${y / 3}px) rotate(12deg)` },
      { transform: "translate(0, 0) rotate(0)" },
    ], { duration: 410, easing: "ease-in" });
  }, [picked]);

  function resetPicking() {
    setPicked([]);
    setAnswered(false);
    setFeedback("");
  }

  function restart(nextRange) {
    const nextFruit = (firstFruit + 1) % fruit.length;
    narrator.stop();
    setFirstFruit(nextFruit);
    setRange(nextRange);
    setRounds(createRounds(nextRange, nextFruit));
    setRound(0);
    resetPicking();
  }

  function pick(index, button) {
    if (picked.includes(index)) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      flight.current = { index, ...fruitPosition(button.firstElementChild) };
    }
    const nextPicked = [...picked, index];
    setPicked(nextPicked);
    setFeedback(nextPicked.length === total ? "都摘到了。篮子里一共有几个？" : "");
    narrator.count(numberClips[nextPicked.length]);
  }

  function answer(value) {
    if (!allPicked || answered) return;
    if (value !== total) {
      setFeedback("再数数篮子里的果子。");
      return;
    }
    setAnswered(true);
    setFeedback(round === rounds.length - 1 ? "收好所有果篮啦！" : `数对了，一共有 ${total} 个${type.name}！`);
    narrator.afterCount(["success"]);
  }

  function nextRound() {
    narrator.stop();
    setRound(round + 1);
    resetPicking();
  }

  return (
    <PracticeLayout
      {...navigation}
      className="orchard-counting"
      title="数数果园"
      hint={`点${type.name}摘进篮子，摘完再选一共有几个。`}
      progress={`第 ${round + 1} / ${rounds.length} 篮`}
    >
      <PracticeOptions
        label="点数范围"
        options={ranges}
        value={range.id}
        onChange={(next) => next !== range.id && restart(ranges.find(({ id }) => id === next))}
      />
      <div className="orchard-workspace">
        <div className="orchard-picking" data-fruit={type.board} role="group" aria-label={`待摘${type.name}`}>
          <img className="orchard-leaves" src={assetUrl("game-scene/orchard-leaves.webp")} alt="" draggable={false} />
          {Array.from({ length: total }, (_, index) => (
            <button
              key={index}
              type="button"
              className="orchard-fruit"
              onClick={(event) => pick(index, event.currentTarget)}
              aria-disabled={picked.includes(index)}
              aria-label={`第 ${index + 1} 个${type.name}${picked.includes(index) ? "，已摘下" : ""}`}
            >
              <img src={image} alt="" draggable={false} />
            </button>
          ))}
        </div>
        <div className="orchard-basket" ref={basket} role="group" aria-label={`篮子里已有 ${picked.length} 个${type.name}`}>
          <img className="orchard-basket-art" src={assetUrl("game-scene/orchard-basket.webp")} alt="" draggable={false} />
          <div className="orchard-harvest" aria-hidden="true">
            {picked.map((index) => <img key={index} data-picked={index} src={image} alt="" draggable={false} />)}
          </div>
        </div>
      </div>
      <div className="orchard-answers" role="group" aria-label="选择总数">
        {options.map((value) => (
          <button
            key={value}
            type="button"
            className="secondary-button"
            disabled={!allPicked}
            aria-disabled={allPicked && answered}
            data-correct={answered && value === total || undefined}
            onClick={() => answer(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <div className="practice-footer">
        <p className="progress-feedback" role="status">{feedback}</p>
        {answered && (
          <div className="game-controls">
            {complete ? (
              <GameButton action="count-restart" onClick={() => restart(range)}>再收一轮</GameButton>
            ) : (
              <GameButton action="count-next" onClick={nextRound}>摘下一篮</GameButton>
            )}
          </div>
        )}
      </div>
    </PracticeLayout>
  );
}
