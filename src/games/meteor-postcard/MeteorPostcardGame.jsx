import { useState } from "react";
import { BackLink, Icon } from "../../shared/ui/components.jsx";
import { GameButton, GameHeading } from "../shared/PostOfficeLayout.jsx";
import "../shared/practice.css";
import { useGameState } from "../shared/useGameState.js";
import { readPostcard } from "./postcard.js";
import "./game.css";

function MeteorTargets({ postcard, selected, onPick }) {
  return (
    <svg className="meteor-postcard-targets" viewBox={postcard.viewBox} aria-hidden="true">
      {postcard.tracks.map(({ number, line, badge }) => (
        <g key={number} data-meteor={number} data-selected={selected.includes(number)} onClick={() => onPick(number)}>
          <line className="meteor-hit" {...line} stroke="transparent" strokeWidth="26"
            strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <g className="meteor-postcard-highlight" fill="none">
            <line {...line} stroke="#baffee" strokeWidth="13" strokeLinecap="round" opacity=".4" />
            <rect {...badge} rx="11" stroke="#c6ffed" strokeWidth="3" />
          </g>
        </g>
      ))}
      {/* Badges take priority where a nearby trail's touch area overlaps on a narrow map. */}
      {postcard.tracks.map(({ number, badge }) => (
        <rect key={number} data-meteor={number} className="meteor-hit" {...badge} rx="11"
          fill="transparent" stroke="transparent" strokeWidth="10" vectorEffect="non-scaling-stroke"
          onClick={() => onPick(number)} />
      ))}
    </svg>
  );
}

export default function MeteorPostcardGame({ backHref, navigate }) {
  const [postcard] = useState(readPostcard);
  const [selected, setSelected] = useState([]);
  const [revealed, reveal] = useGameState(false);
  const target = postcard.correct.length;
  const ready = selected.length === target;
  const score = selected.filter((number) => postcard.correct.includes(number)).length;

  function pick(number) {
    setSelected((current) => {
      if (current.includes(number)) return current.filter((value) => value !== number);
      if (current.length === target) return current;
      return [...current, number];
    });
  }

  function submit() {
    if (ready) reveal(true, "meteor-postcard-art");
  }

  function restart(event) {
    setSelected([]);
    reveal(false, event.detail ? "meteor-postcard-art" : `meteor-choice-${postcard.tracks[0].number}`);
  }

  const result = score === target ? `${target} 条都找对了！` : `找对了 ${score} / ${target} 条。`;

  return (
    <div className="game practice-game meteor-postcard">
      <div className="game-bar">
        <BackLink href={backHref} navigate={navigate}>返回游戏菜单</BackLink>
      </div>
      <section className="game-surface meteor-postcard-layout" aria-labelledby="page-heading">
        <div className="meteor-postcard-heading">
          <GameHeading title="星空明信片" hint={revealed
            ? "看看反向延长的轨迹汇聚在哪里。"
            : `沿箭头反方向想一想，点选来自同一点的 ${target} 条流星。`} />
        </div>
        <div className="meteor-postcard-board">
          <img
            id="meteor-postcard-art"
            src={revealed ? postcard.answer : postcard.puzzle}
            alt={revealed ? "模拟星图答案，标有延长线、共同交点和两条干扰轨迹" : "模拟星图，9 条带编号和方向的流星轨迹"}
            width={postcard.width}
            height={postcard.height}
            tabIndex={-1}
            draggable={false}
          />
          {!revealed && <MeteorTargets postcard={postcard} selected={selected} onPick={pick} />}
        </div>
        <div className="meteor-postcard-controls">
          <p role="status" className="meteor-postcard-feedback">
            {revealed ? result : `已选 ${selected.length} / ${target} 条`}
          </p>
          {revealed ? (
            <>
              <GameButton action="meteor-restart" onClick={restart}>再玩一次</GameButton>
              <dl className="meteor-postcard-key">
                <div><dt>同源流星</dt><dd>{postcard.correct.join("、")}</dd></div>
                <div><dt>干扰项</dt><dd>{postcard.distractors.join("、")}</dd></div>
              </dl>
            </>
          ) : (
            <>
              <div className="meteor-postcard-choices" role="group" aria-label="按编号选择流星">
                {postcard.tracks.map(({ number }) => {
                  const picked = selected.includes(number);
                  return (
                    <button
                      key={number}
                      id={`meteor-choice-${number}`}
                      type="button"
                      aria-label={`流星 ${number}`}
                      aria-pressed={picked}
                      disabled={ready && !picked}
                      onClick={() => pick(number)}
                    >
                      {number}
                    </button>
                  );
                })}
              </div>
              <button type="button" className="primary-button" disabled={!ready} onClick={submit}>
                提交答案 <Icon name="arrow" />
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
