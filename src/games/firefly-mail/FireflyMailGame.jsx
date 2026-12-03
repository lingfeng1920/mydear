import { useImperativeHandle, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { BackLink } from "../../shared/ui/components.jsx";
import { GameButton, ListenButton } from "../shared/PostOfficeLayout.jsx";
import { useGameState } from "../shared/useGameState.js";
import { FireflyBoard, fireflyGroups } from "./FireflyBoard.jsx";
import { numbers, readProgress, routes, saveProgress, startRound, taskClip } from "./routes.js";
import "./game.css";

function resultClips(question) {
  return [
    question.operation === "add" ? "firefly-total-add" : "firefly-total-subtract",
    numbers[question.answer],
    "firefly-unit",
  ];
}

function RouteLights({ route, lit, current, onNext }) {
  return (
    <div className="firefly-route-lights" style={{ "--firefly-position": `${lit * 30 + 5}%` }}>
      <span className="firefly-fox" aria-hidden="true">🦊</span>
      <ol aria-label="邮路上的三盏灯">
        {route.stops.map((stop, index) => (
          <li key={stop} className={index < lit ? "is-lit" : ""} aria-current={index === current ? "step" : undefined}>
            {onNext && index === lit ? (
              <button className="firefly-waypoint" type="button" aria-label={`前往${stop}`} onClick={onNext} />
            ) : <span className="firefly-waypoint" aria-hidden="true" />}
            <span>{stop}</span>
            <span className="sr-only">{index < lit ? "，已点亮" : "，还未点亮"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const meadowLights = [
  [6, 69, 18, -17, 7], [14, 83, -12, -26, 10], [23, 61, 20, -14, 8],
  [33, 71, -18, -22, 12], [43, 86, 19, -24, 9], [55, 73, -23, -16, 11],
  [63, 90, 19, -28, 8], [70, 64, 16, -14, 9], [80, 79, -21, -25, 11],
  [90, 68, -11, -20, 8], [94, 86, -17, -28, 10],
];

function MeadowFireflies() {
  return (
    <div className="firefly-meadow" aria-hidden="true">
      {meadowLights.map(([x, y, driftX, driftY, duration], index) => (
        <span key={x} style={{
          "--light-x": `${x}%`,
          "--light-y": `${y}%`,
          "--drift-x": `${driftX}px`,
          "--drift-y": `${driftY}px`,
          "--flight-time": `${duration}s`,
          "--flight-delay": `-${index * 720}ms`,
          "--glow-delay": `-${(index * 1630) % 5600}ms`,
        }} />
      ))}
    </div>
  );
}

function RoutePicker({ completed, onSelect }) {
  return (
    <>
      <section className="firefly-intro" aria-labelledby="page-heading">
        <MeadowFireflies />
        <div>
          <h1 id="page-heading" tabIndex={-1}>萤火虫邮路</h1>
          <p>点亮灯笼，陪小狐狸送夜信。</p>
        </div>
      </section>
      <ol className="firefly-route-list" aria-label="选择邮路">
        {routes.map((route, index) => (
          <li key={route.name}>
            <button
              type="button"
              className="firefly-route-card"
              disabled={index > completed}
              onClick={() => onSelect(index)}
            >
              <span className="firefly-route-symbol" aria-hidden="true">{route.animal}</span>
              <span className="firefly-route-info">
                <strong>{route.name}</strong>
                <span>{route.skill}</span>
              </span>
              <span className="firefly-route-status">
                {index > completed ? "待解锁" : index < completed ? "已送达 · 再玩" : "出发"}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

function Delivery({ route, next, onNext, onReplay, onMap }) {
  return (
    <section className="firefly-panel firefly-delivery" aria-labelledby="page-heading">
      <span className="firefly-recipient" aria-hidden="true">{route.animal}</span>
      <h1 id="page-heading" tabIndex={-1}>{route.recipient}收到信啦！</h1>
      <p>信里画着你刚点亮的三盏灯。</p>
      <div className="firefly-postcard">
        <img src={assetUrl(route.picture)} alt={`${route.name}的夜景`} />
        <RouteLights route={route} lit={route.stops.length} />
      </div>
      <div className="firefly-actions">
        {next && <GameButton action="firefly-next-route" onClick={onNext}>去{next.name}</GameButton>}
        <button type="button" className="firefly-secondary" onClick={onReplay}>再送一次</button>
        <button type="button" className="firefly-secondary" onClick={onMap}>回邮路地图</button>
      </div>
    </section>
  );
}

export default function FireflyMailGame({ ref, backHref, navigate, narrator, enableSound, announce }) {
  const [game, update] = useGameState(() => null);
  const [completed, setCompleted] = useState(readProgress);
  const [retry, setRetry] = useState(0);
  const board = useRef(null);

  const route = game && routes[game.routeIndex];
  const delivered = game?.phase === "delivered";
  const solved = game?.phase === "correct";
  const question = game?.question;
  const adding = question?.operation === "add";
  const ready = game && game.moved.length === question.change;
  const answering = ready || game?.direct;
  const finalStop = game?.stop === route?.stops.length - 1;
  const lastRoute = game?.routeIndex === routes.length - 1;
  const resultClip = adding ? "firefly-answer-add" : "firefly-answer-subtract";
  const resultQuestion = adding ? "现在一共有几只？" : "灯笼里还剩几只？";

  function replay() {
    enableSound();
    if (!game) narrator.speak(["firefly-intro"]);
    else if (delivered) narrator.speak([lastRoute ? "firefly-finale" : "firefly-delivered"]);
    else if (solved) narrator.speak([taskClip(question), ...resultClips(question)]);
    else narrator.speak([taskClip(question), ...(answering ? [resultClip] : [])]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function begin(routeIndex, stop = 0, deck) {
    const next = startRound(routeIndex, stop, deck);
    setRetry(0);
    announce("");
    update(next, "page-heading", true);
    narrator.speak([taskClip(next.question)]);
  }

  function showMap() {
    narrator.stop();
    announce("");
    update(null, "page-heading", true);
  }

  function move(id) {
    if (solved || ready || game.direct) return;
    board.current?.prepareFlight(id);
    const moved = [...game.moved, id];
    const next = { ...game, moved };
    const doneMoving = moved.length === question.change;
    const remaining = fireflyGroups(next)[adding ? "grass" : "lantern"];
    update(next, doneMoving ? "firefly-answer-heading" : `firefly-bug-${remaining[0]}`);
    announce(doneMoving ? resultQuestion : `已经${adding ? "请进" : "放走"} ${moved.length} 只。`);
    narrator.speak(doneMoving ? ["firefly-chime", resultClip] : ["firefly-chime"]);
  }

  function undo() {
    if (!game.moved.length || solved) return;
    const id = game.moved.at(-1);
    board.current?.prepareFlight(id);
    setRetry(0);
    update({ ...game, moved: game.moved.slice(0, -1), counted: [] }, `firefly-bug-${id}`);
    announce("上一只萤火虫回去了。");
    narrator.stop();
  }

  function count(id) {
    if (!ready || solved) return;
    const counted = game.counted.includes(id) ? game.counted : [...game.counted, id];
    const position = counted.indexOf(id) + 1;
    update({ ...game, counted }, null);
    announce(`第 ${position} 只。`);
    narrator.count(numbers[position]);
  }

  function choose(answer) {
    if (!answering || solved) return;
    if (answer !== question.answer) {
      setRetry(retry + 1);
      announce("我们再数数。");
      update({ ...game, counted: [] }, null);
      narrator.speak(["firefly-retry"]);
      return;
    }

    setRetry(0);
    const moonlight = question.answer === 0;
    update({ ...game, phase: "correct" }, "firefly-continue");
    announce(moonlight ? "答对啦！月光照亮了小路。" : "答对啦！又点亮了一盏灯。");
    narrator.speak([...resultClips(question), moonlight ? "firefly-moonlight" : "firefly-lit"]);
  }

  function advance() {
    if (!finalStop) {
      begin(game.routeIndex, game.stop + 1, game.deck);
      return;
    }
    setCompleted(saveProgress(Math.max(completed, game.routeIndex + 1)));
    update({ ...game, phase: "delivered" }, "page-heading", true);
    announce(`${route.recipient}收到信啦！`);
    narrator.speak([lastRoute ? "firefly-finale" : "firefly-delivered"]);
  }

  const equation = question && `${question.start} ${adding ? "+" : "−"} ${question.change} = ${solved ? question.answer : "？"}`;
  const hideBoard = game?.direct && !solved;

  return (
    <div className="game firefly-game">
      <div className="firefly-top">
        <BackLink href={backHref} navigate={navigate}>返回游戏菜单</BackLink>
        {game && !delivered && (
          <button type="button" className="firefly-secondary" onClick={showMap}>邮路地图</button>
        )}
      </div>
      {!game ? (
        <RoutePicker completed={completed} onSelect={begin} />
      ) : delivered ? (
        <Delivery route={route} next={routes[game.routeIndex + 1]}
          onNext={() => begin(game.routeIndex + 1)} onReplay={() => begin(game.routeIndex)} onMap={showMap}
        />
      ) : (
        <section className="firefly-panel" aria-labelledby="page-heading">
          <div className="firefly-trail-picture" style={{ backgroundImage: `url("${assetUrl(route.picture)}")` }}>
            <MeadowFireflies />
            <h1 id="page-heading" tabIndex={-1}>{route.name}</h1>
            <RouteLights route={route} lit={game.stop + Number(solved)} current={solved ? undefined : game.stop}
              onNext={solved && !finalStop ? advance : undefined}
            />
          </div>
          <div className="firefly-play">
            <div className="firefly-task">
              <p>
                灯笼里有 <span className="firefly-quantity">{question.start} 只</span>萤火虫，
                {question.change === 0 ? "这一站没有新的萤火虫飞进来。" : (
                  <>{adding ? "再请进" : "放走"} <span className="firefly-quantity">{question.change} 只。</span></>
                )}
              </p>
              <ListenButton onClick={replay} />
            </div>
            {game.routeIndex === 0 && game.stop === 0 && !ready && (
              <p className="firefly-demo">点一下草丛里的萤火虫，它就会飞进灯笼。</p>
            )}
            {!game.direct && <FireflyBoard ref={board} key={game.stop} game={game} ready={ready} retry={retry} onMove={move} onCount={count} />}
            {solved ? (
              <div className="firefly-result">
                <p className="firefly-equation">{equation}</p>
                <p>{question.answer === 0 ? "月亮照亮小路，小狐狸继续送信。" : "答对啦！又点亮了一盏灯。"}</p>
                <GameButton action="firefly-continue" onClick={advance}>
                  {finalStop ? `把信交给${route.recipient}` : "点亮下一盏灯"}
                </GameButton>
              </div>
            ) : (
              <>
                {!hideBoard && (
                  <div className="firefly-move-progress">
                    {question.change > 0 && (
                      <div className="firefly-move-dots" role="img" aria-label={`已${adding ? "请进" : "放走"} ${game.moved.length} 只，共需 ${question.change} 只`}>
                        {Array.from({ length: question.change }, (_, index) => (
                          <span key={index} aria-hidden="true" className={index < game.moved.length ? "is-lit" : ""} />
                        ))}
                      </div>
                    )}
                    {game.moved.length > 0 && (
                      <button type="button" className="firefly-secondary" onClick={undo}>撤回上一只</button>
                    )}
                  </div>
                )}
                {answering && (
                  <div className="firefly-answer" aria-labelledby="firefly-answer-heading">
                    <h2 id="firefly-answer-heading" tabIndex={-1}>{resultQuestion}</h2>
                    {hideBoard && <p className="firefly-equation">{equation}</p>}
                    {!!retry && <p className="firefly-retry">我们再数数。</p>}
                    <div className="firefly-options">
                      {game.answers.map((answer) => (
                        <button key={answer} type="button" onClick={() => choose(answer)}>{answer}</button>
                      ))}
                    </div>
                  </div>
                )}
                {lastRoute && !game.moved.length && (
                  <button type="button" className="firefly-secondary firefly-mode"
                    onClick={() => {
                      setRetry(0);
                      const focus = game.direct && !ready ? "page-heading" : "firefly-answer-heading";
                      update({ ...game, direct: !game.direct, counted: [] }, focus);
                    }}
                  >{hideBoard ? "用灯笼数一数" : "直接答题"}</button>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
