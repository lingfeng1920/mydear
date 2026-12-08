import { useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { PracticeLayout, PracticeOptions } from "../shared/PracticeLayout.jsx";
import { GameButton } from "../shared/PostOfficeLayout.jsx";
import { shuffled } from "../shared/roundDeck.js";
import "./game.css";

const difficulties = [
  { id: 0, label: "4 块", cols: 2, rows: 2 },
  { id: 1, label: "6 块", cols: 3, rows: 2 },
  { id: 2, label: "9 块", cols: 3, rows: 3 },
  { id: 3, label: "12 块", cols: 4, rows: 3 },
  { id: 4, label: "16 块", cols: 4, rows: 4 },
];
const scenes = [
  { id: 0, label: "森林空地", image: "forest-clearing" },
  { id: 1, label: "河边邮站", image: "riverside-sorting" },
  { id: 2, label: "礼物果园", image: "gift-orchard" },
];

function shuffledTiles(total) {
  const tiles = shuffled(Array.from({ length: total }, (_, index) => index));
  if (tiles.every((tile, index) => tile === index)) tiles.push(tiles.shift());
  return tiles;
}

function tileStyle(tile, cols, rows) {
  return {
    backgroundSize: `${cols * 100}% ${rows * 100}%`,
    backgroundPosition: `${(tile % cols) / (cols - 1) * 100}% ${Math.floor(tile / cols) / (rows - 1) * 100}%`,
  };
}

export default function ForestPuzzleGame({ narrator, ...navigation }) {
  const [difficulty, setDifficulty] = useState(0);
  const [scene, setScene] = useState(0);
  const [tiles, setTiles] = useState(() => shuffledTiles(4));
  const [placed, setPlaced] = useState([]);
  const [selected, setSelected] = useState(null);
  const [drag, setDrag] = useState(null);
  const [feedback, setFeedback] = useState("");
  const dragRef = useRef(null);
  const suppressClick = useRef(false);
  const boardRef = useRef(null);
  const trayRef = useRef(null);
  const restartRef = useRef(null);
  const focusRequest = useRef(null);
  const { cols, rows } = difficulties[difficulty];
  const total = cols * rows;
  const complete = placed.length === total;
  const picture = assetUrl(`game-scene/${scenes[scene].image}.webp`);

  useLayoutEffect(() => {
    const target = focusRequest.current;
    focusRequest.current = null;
    if (target === "board") boardRef.current.querySelector("button[tabindex='0']")?.focus();
    if (target === "tray") trayRef.current.querySelector("button:not(:disabled)")?.focus();
    if (target === "restart") restartRef.current.querySelector("button")?.focus();
  }, [placed, selected, tiles]);

  function start(nextDifficulty, nextScene, focusTray = false) {
    const level = difficulties[nextDifficulty];
    narrator.stop();
    setDifficulty(nextDifficulty);
    setScene(nextScene);
    setTiles(shuffledTiles(level.cols * level.rows));
    setPlaced([]);
    setSelected(null);
    setFeedback("");
    dragRef.current = null;
    setDrag(null);
    if (focusTray) focusRequest.current = "tray";
  }

  function place(tile, slot, keyboard = false) {
    if (tile === null || placed.includes(tile)) return;
    const occupied = placed.includes(slot);
    if (occupied || tile !== slot) {
      setSelected(tile);
      setFeedback(occupied ? "这一格已经拼好啦，试试旁边的空格。" : "试试另一个格子。");
      return;
    }
    const finished = placed.length + 1 === total;
    if (keyboard) focusRequest.current = finished ? "restart" : "tray";
    setPlaced([...placed, tile]);
    setSelected(null);
    setFeedback(finished ? "拼好啦！森林的图画完整了。" : "咔嗒，拼好了这一块！");
    if (finished) narrator.speak(["success"]);
  }

  function startDrag(event, tile) {
    if (event.button !== 0 || !event.isPrimary || dragRef.current) return;
    suppressClick.current = false;
    const { clientX, clientY, pointerId } = event;
    dragRef.current = { tile, pointerId, x: clientX, y: clientY };
    event.currentTarget.setPointerCapture(pointerId);
  }

  function moveDrag(event) {
    const pending = dragRef.current;
    if (pending?.pointerId !== event.pointerId) return;
    if (!suppressClick.current && Math.hypot(event.clientX - pending.x, event.clientY - pending.y) < 6) return;
    suppressClick.current = true;
    setDrag({ tile: pending.tile, x: event.clientX, y: event.clientY });
  }

  function finishDrag(event, cancelled = false) {
    const pending = dragRef.current;
    if (pending?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
    if (cancelled || !suppressClick.current) return;

    const { clientX: x, clientY: y } = event;
    const target = document.elementFromPoint(x, y)?.closest("[data-puzzle-slot]");
    const correct = boardRef.current.querySelector(`[data-puzzle-slot="${pending.tile}"]`).getBoundingClientRect();
    const dx = Math.max(correct.left - x, x - correct.right, 0);
    const dy = Math.max(correct.top - y, y - correct.bottom, 0);
    if (Math.hypot(dx, dy) <= 10) place(pending.tile, pending.tile);
    else if (target && boardRef.current.contains(target)) place(pending.tile, Number(target.dataset.puzzleSlot));
    else {
      setSelected(pending.tile);
      setFeedback("把拼片放进图里的空格。");
    }
  }

  function selectTile(event, tile) {
    if (event.detail && suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (!event.detail && selected !== tile) focusRequest.current = "board";
    setSelected(selected === tile ? null : tile);
    setFeedback("");
  }

  return (
    <PracticeLayout
      {...navigation}
      className="forest-puzzle"
      title="森林拼图"
      hint="拖动拼片，或先点拼片、再点图里的位置。"
      progress={`已拼 ${placed.length} / ${total} 块`}
    >
      <div className="puzzle-options">
        <PracticeOptions label="拼图难度" options={difficulties} value={difficulty} onChange={(next) => next !== difficulty && start(next, scene)} />
        <PracticeOptions label="拼图场景" options={scenes} value={scene} onChange={(next) => next !== scene && start(difficulty, next)} />
      </div>
      <div className="puzzle-workspace" style={{ "--puzzle-art": `url("${picture}")`, "--puzzle-cols": cols, "--puzzle-rows": rows }}>
        <div className={`puzzle-board${difficulty < 2 ? " puzzle-guide" : ""}`} ref={boardRef} role="group" aria-label="拼图板">
          {Array.from({ length: total }, (_, slot) => {
            const filled = placed.includes(slot);
            return (
              <button
                className={`puzzle-slot${filled ? " filled" : ""}`}
                type="button"
                key={slot}
                data-puzzle-slot={slot}
                aria-label={`第 ${slot + 1} 格${filled ? "，已放好" : ""}`}
                aria-disabled={filled}
                tabIndex={filled || selected === null ? -1 : 0}
                style={tileStyle(slot, cols, rows)}
                onClick={(event) => place(selected, slot, !event.detail)}
              />
            );
          })}
        </div>
        <div className="puzzle-side">
          <div className="puzzle-preview">
            <img src={picture} alt={`${scenes[scene].label}拼图原图`} draggable={false} />
          </div>
          <div className="puzzle-tray" ref={trayRef} role="group" aria-label="待拼拼片">
            {tiles.map((tile, index) => {
              const filled = placed.includes(tile);
              return (
                <button
                  key={tile}
                  type="button"
                  className="puzzle-piece"
                  aria-label={`拼片 ${index + 1}${filled ? "，已放好" : ""}`}
                  aria-pressed={selected === tile}
                  disabled={filled}
                  data-piece={tile}
                  style={tileStyle(tile, cols, rows)}
                  onClick={(event) => selectTile(event, tile)}
                  onPointerDown={(event) => startDrag(event, tile)}
                  onPointerMove={moveDrag}
                  onPointerUp={finishDrag}
                  onPointerCancel={(event) => finishDrag(event, true)}
                  onLostPointerCapture={(event) => finishDrag(event, true)}
                />
              );
            })}
          </div>
        </div>
        {drag && (
          <span
            className="puzzle-piece puzzle-drag"
            aria-hidden="true"
            style={{ ...tileStyle(drag.tile, cols, rows), left: drag.x, top: drag.y }}
          />
        )}
      </div>
      <div className="practice-footer">
        <p className="progress-feedback" role="status">{feedback}</p>
        {complete && (
          <div className="game-controls" ref={restartRef}>
            <GameButton action="puzzle-restart" onClick={() => start(difficulty, scene, true)}>再拼一次</GameButton>
            {difficulty + 1 < difficulties.length && (
              <button className="secondary-button" type="button" onClick={() => start(difficulty + 1, scene, true)}>挑战更多拼片</button>
            )}
          </div>
        )}
      </div>
    </PracticeLayout>
  );
}
