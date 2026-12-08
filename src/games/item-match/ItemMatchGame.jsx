import { useImperativeHandle, useState } from "react";
import { numberClips, numberRanges, numbersInRange } from "../shared/number-range/numbers.js";
import { PracticeLayout, PracticeOptions } from "../shared/PracticeLayout.jsx";
import { GameButton } from "../shared/PostOfficeLayout.jsx";
import { CountDots } from "../shared/CountDots.jsx";
import { shuffled } from "../shared/roundDeck.js";
import "./game.css";

const numberGroups = numberRanges.map((range) => ({
  id: range.min,
  label: `${range.min}–${range.max}`,
  values: numbersInRange(range),
}));

function newRound(group) {
  const cards = shuffled(group.values);
  const targets = shuffled(cards);
  if (targets.every((value, index) => value === cards[index])) targets.push(targets.shift());
  return { cards, targets };
}

export function NumberMatchGame({ ref, narrator, ...navigation }) {
  const [group, setGroup] = useState(numberGroups[0].id);
  const [round, setRound] = useState(() => newRound(numberGroups[0]));
  const [matched, setMatched] = useState([]);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState("");
  const complete = matched.length === round.cards.length;

  useImperativeHandle(ref, () => ({
    replay() {
      if (complete) narrator.speak(["success"]);
      else if (selected !== null) narrator.speak([numberClips[selected]]);
    },
  }));

  function start(nextGroup) {
    narrator.stop();
    setGroup(nextGroup);
    setRound(newRound(numberGroups.find(({ id }) => id === nextGroup)));
    setMatched([]);
    setSelected(null);
    setFeedback("");
  }

  function select(value) {
    if (matched.includes(value)) return;
    setSelected(value);
    setFeedback("");
    narrator.speak([numberClips[value]]);
  }

  function match(value) {
    if (matched.includes(value)) return;
    if (selected === null) {
      setFeedback("先选上面的数字。");
      return;
    }
    if (selected !== value) {
      setFeedback("再数一数信袋上的圆点。");
      return;
    }
    const finished = matched.length + 1 === round.cards.length;
    setMatched([...matched, value]);
    setSelected(null);
    setFeedback(finished ? "都配对成功啦！" : "配对成功！");
    narrator.speak(["success"]);
  }

  return (
    <PracticeLayout
      {...navigation}
      className="item-match number-match"
      title="数字找朋友"
      hint="点一张数字邮票，再找圆点一样多的信袋。"
      progress={`已配 ${matched.length} / ${round.cards.length} 对`}
    >
      <PracticeOptions
        label="数字范围"
        options={numberGroups}
        value={group}
        onChange={(next) => next !== group && start(next)}
      />
      <div className="match-board" style={{ "--match-columns": Math.min(round.cards.length, 4) }}>
        <div className="match-row" role="group" aria-label="数字卡">
          {round.cards.map((value) => (
            <button
              key={value}
              type="button"
              className="match-card"
              aria-label={`数字 ${value}`}
              aria-pressed={selected === value}
              aria-disabled={matched.includes(value)}
              onClick={() => select(value)}
            >
              {value}
              {matched.includes(value) && <span className="match-postmark" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
        <div className="match-row match-targets" role="group" aria-label="圆点信袋">
          {round.targets.map((value) => (
            <button
              key={value}
              type="button"
              className="match-card"
              aria-label={`${value} 个圆点`}
              aria-disabled={matched.includes(value)}
              onClick={() => match(value)}
            >
              <CountDots count={value} />
              {matched.includes(value) && <span className="match-postmark" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="practice-footer">
        <p className="progress-feedback" role="status">{feedback}</p>
        {complete && (
          <div className="game-controls">
            <GameButton action="match-restart" onClick={() => start(group)}>再玩一遍</GameButton>
          </div>
        )}
      </div>
    </PracticeLayout>
  );
}
