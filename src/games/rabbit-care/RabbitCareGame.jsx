import { useImperativeHandle, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { GameButton, ListenButton } from "../shared/PostOfficeLayout.jsx";
import { PracticeLayout } from "../shared/PracticeLayout.jsx";
import { useGameState } from "../shared/useGameState.js";
import "./game.css";

const dropTolerance = 12;
const dragThreshold = 6;
const feedback = {
  ready: "",
  choose: "先点一下胡萝卜。",
  selected: "把胡萝卜放进食盆吧。",
  retry: "差一点！拖近食盆，或者点一下食盆。",
  fed: "小兔吃到胡萝卜啦！",
};

export function rabbitCareIntro(narrator) {
  narrator.speak(["rabbit-care-intro"]);
}

export default function RabbitCareGame({ ref, narrator, enableSound, ...navigation }) {
  const [phase, update] = useGameState("ready");
  const [drag, setDrag] = useState(null);
  const gesture = useRef(null);
  const suppressClick = useRef(false);
  const bowl = useRef(null);
  const selected = phase === "selected" || phase === "retry";
  const fed = phase === "fed";

  function replay() {
    if (fed) narrator.speak(["rabbit-care-fed"]);
    else rabbitCareIntro(narrator);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function feed(keyboard = false) {
    gesture.current = null;
    setDrag(null);
    update("fed", keyboard ? "rabbit-care-restart" : undefined);
    narrator.speak(["rabbit-care-fed"]);
  }

  function chooseCarrot(event) {
    if (event.detail && suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    update(selected ? "ready" : "selected", !selected && !event.detail ? "rabbit-care-bowl" : undefined);
  }

  function chooseBowl(event) {
    if (selected) feed(!event.detail);
    else if (phase !== "choose") update("choose", event.detail ? undefined : "rabbit-care-carrot");
  }

  function restart(event) {
    suppressClick.current = false;
    update("ready", event.detail ? undefined : "rabbit-care-carrot");
    rabbitCareIntro(narrator);
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    const { pointerId, clientX, clientY } = event;
    suppressClick.current = false;
    gesture.current = { pointerId, clientX, clientY, moved: false };
    event.currentTarget.setPointerCapture(pointerId);
  }

  function moveDrag(event) {
    const pending = gesture.current;
    if (pending?.pointerId !== event.pointerId) return;
    if (!pending.moved && Math.hypot(event.clientX - pending.clientX, event.clientY - pending.clientY) < dragThreshold) return;
    pending.moved = true;
    suppressClick.current = true;
    setDrag({ x: event.clientX, y: event.clientY });
  }

  function clearDrag(event) {
    const pending = gesture.current;
    if (pending?.pointerId !== event.pointerId) return;
    gesture.current = null;
    setDrag(null);
    return pending;
  }

  function finishDrag(event) {
    const pending = clearDrag(event);
    if (!pending?.moved) return;
    const bounds = bowl.current.getBoundingClientRect();
    const dx = Math.max(bounds.left - event.clientX, event.clientX - bounds.right, 0);
    const dy = Math.max(bounds.top - event.clientY, event.clientY - bounds.bottom, 0);
    if (Math.hypot(dx, dy) <= dropTolerance) feed();
    else update("retry");
  }

  return (
    <PracticeLayout
      {...navigation}
      className="rabbit-care"
      title="照料新来的小兔"
      hint="拖胡萝卜进食盆，或者先点胡萝卜，再点食盆。"
    >
      <div
        className="rabbit-yard"
        data-fed={fed}
        style={{ "--rabbit-yard-image": `url("${assetUrl("game-scene/forest-clearing.webp")}")` }}
      >
        {!fed && (
          <button
            type="button"
            id="rabbit-care-carrot"
            className="rabbit-carrot-source"
            aria-pressed={selected}
            onClick={chooseCarrot}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={finishDrag}
            onPointerCancel={clearDrag}
            onLostPointerCapture={clearDrag}
          >
            <span className="rabbit-carrot" aria-hidden="true" />
            胡萝卜
          </button>
        )}
        <button
          type="button"
          id="rabbit-care-bowl"
          ref={bowl}
          className="rabbit-bowl"
          disabled={fed}
          data-ready={selected || Boolean(drag)}
          onClick={chooseBowl}
        >
          <span className="rabbit-bowl-art" aria-hidden="true">
            {fed && <span className="rabbit-carrot rabbit-bowl-carrot" />}
          </span>
          食盆
        </button>
        <div className="rabbit-character">
          <img src={assetUrl("vocabulary/rabbit.webp")} alt="小兔" width={256} height={256} draggable={false} />
          {fed && <span className="rabbit-heart" aria-hidden="true">♥</span>}
        </div>
      </div>
      {drag && (
        <span className="rabbit-carrot rabbit-carrot-drag" aria-hidden="true" style={{ left: drag.x, top: drag.y }} />
      )}
      <div className="practice-footer">
        <p className="progress-feedback" role="status">{feedback[phase]}</p>
        <div className="game-controls">
          <ListenButton onClick={() => { enableSound(); replay(); }} />
          {fed && <GameButton action="rabbit-care-restart" onClick={restart}>再喂一次</GameButton>}
        </div>
      </div>
    </PracticeLayout>
  );
}
