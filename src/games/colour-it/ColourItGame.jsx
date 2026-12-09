import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PracticeLayout, PracticeOptions } from "../shared/PracticeLayout.jsx";
import { traceTopics } from "./templates.js";
import "./game.css";

const width = 240;
const height = 200;
const traceTolerance = {
  touch: { start: 27, path: 19, endpoint: 19 },
  precise: { start: 15, path: 13, endpoint: 3 },
};
const colours = [
  { id: "red", label: "红色", value: "#bd4847" },
  { id: "orange", label: "橙色", value: "#b85b20" },
  { id: "green", label: "绿色", value: "#357150" },
  { id: "blue", label: "蓝色", value: "#336aab" },
  { id: "purple", label: "紫色", value: "#7e51a4" },
];
const initialTrace = { stroke: 0, point: 0 };

function line(context, points) {
  context.beginPath();
  const [first, ...rest] = points;
  context.moveTo(...first);
  rest.forEach((point) => context.lineTo(...point));
}

function draw(canvas, template, trace, colour, fill) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const complete = trace.stroke === template.strokes.length;
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.clearRect(0, 0, width, height);
  context.lineCap = "round";
  context.lineJoin = "round";
  template.strokes.forEach((stroke, index) => {
    line(context, stroke);
    if (complete && fill) {
      context.fillStyle = colour;
      context.globalAlpha = .25;
      context.fill();
      context.globalAlpha = 1;
    }
    context.lineWidth = 12;
    context.strokeStyle = "#e5dac1";
    context.stroke();

    const traced = index < trace.stroke ? stroke : index === trace.stroke ? stroke.slice(0, trace.point) : [];
    if (traced.length > 1) {
      line(context, traced);
      context.lineWidth = 8;
      context.strokeStyle = colour;
      context.stroke();
    }
  });
  if (!complete) {
    const [x, y] = template.strokes[trace.stroke][trace.point];
    context.beginPath();
    context.arc(x, y, 5, 0, Math.PI * 2);
    context.fillStyle = colour;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = "#fffdf4";
    context.stroke();
  }
}

function canvasPoint(event) {
  const bounds = event.currentTarget.getBoundingClientRect();
  return [(event.clientX - bounds.left) / bounds.width * width, (event.clientY - bounds.top) / bounds.height * height];
}

function alongSegment([x, y], [startX, startY], [endX, endY], minimum, endTolerance) {
  const dx = endX - startX;
  const dy = endY - startY;
  const squaredLength = dx * dx + dy * dy;
  const projection = ((x - startX) * dx + (y - startY) * dy) / squaredLength;
  const fraction = Math.max(minimum, projection);
  if (fraction > 1 && Math.hypot(x - endX, y - endY) > endTolerance) return null;
  const bounded = Math.min(1, fraction);
  return {
    fraction: bounded,
    distance: Math.hypot(x - (startX + dx * bounded), y - (startY + dy * bounded)),
  };
}

export default function ColourItGame({ narrator, ...navigation }) {
  const [topicId, setTopicId] = useState("shapes");
  const [index, setIndex] = useState(0);
  const [colour, setColour] = useState(colours[2]);
  const [trace, setTrace] = useState(initialTrace);
  const traceRef = useRef(initialTrace);
  const canvas = useRef(null);
  const paper = useRef(null);
  const pointer = useRef(null);
  const topic = traceTopics.find(({ id }) => id === topicId);
  const template = topic.templates[index];
  const complete = trace.stroke === template.strokes.length;

  useLayoutEffect(() => {
    draw(canvas.current, template, trace, colour.value, topic.fill);
  }, [template, trace, colour, topic.fill]);

  useEffect(() => {
    const surface = paper.current;
    function preventPageDrag(event) {
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
    }
    surface.addEventListener("touchmove", preventPageDrag, { passive: false });
    return () => surface.removeEventListener("touchmove", preventPageDrag);
  }, []);

  function reset(nextTopic, nextIndex) {
    narrator.stop();
    setTopicId(nextTopic);
    setIndex(nextIndex);
    traceRef.current = initialTrace;
    pointer.current = null;
    setTrace(initialTrace);
  }

  function advance(point) {
    const { stroke } = traceRef.current;
    if (!template.strokes[stroke]) return;
    const next = point < template.strokes[stroke].length ? { stroke, point } : { stroke: stroke + 1, point: 0 };
    traceRef.current = next;
    if (next.stroke !== stroke) pointer.current = null;
    setTrace(next);
    if (next.stroke === template.strokes.length) narrator.speak(["success"]);
  }

  function traceSegment(from, to, { path, endpoint }) {
    const { stroke, point } = traceRef.current;
    const points = template.strokes[stroke];
    if (!points) return;
    let next = point;
    let fraction = 0;
    while (next < points.length) {
      const closest = alongSegment(points[next], from, to, fraction, endpoint);
      if (!closest || closest.distance > path) break;
      fraction = closest.fraction;
      next += 1;
    }
    if (next > point) advance(next);
  }

  function startPointer(event) {
    const { stroke, point: index } = traceRef.current;
    const target = template.strokes[stroke]?.[index];
    if (!event.isPrimary || event.button !== 0 || !target) return;
    const point = canvasPoint(event);
    const tolerance = event.pointerType === "touch" ? traceTolerance.touch : traceTolerance.precise;
    if (Math.hypot(point[0] - target[0], point[1] - target[1]) > tolerance.start) return;
    pointer.current = { id: event.pointerId, point, tolerance };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function movePointer(event) {
    const activePointer = pointer.current;
    if (activePointer?.id !== event.pointerId) return;
    const [x, y] = canvasPoint(event);
    const previous = activePointer.point;
    // Break the segment at the edge so re-entering cannot connect across the drawing.
    if (x < 0 || x > width || y < 0 || y > height) {
      activePointer.point = null;
      return;
    }
    const point = [x, y];
    activePointer.point = point;
    if (!previous || (x === previous[0] && y === previous[1])) return;
    traceSegment(previous, point, activePointer.tolerance);
  }

  function clearPointer(event) {
    if (pointer.current?.id === event.pointerId) pointer.current = null;
  }

  function finishPointer(event) {
    movePointer(event);
    clearPointer(event);
  }

  return (
    <PracticeLayout
      {...navigation}
      className="colour-it"
      title="邮票描画室"
      hint="选颜色，每一笔都从彩色小点出发，沿浅色线描一描。"
      progress={`第 ${index + 1} / ${topic.templates.length} 张`}
    >
      <div className="trace-workspace">
        <PracticeOptions label="描画主题" options={traceTopics} value={topicId} onChange={(next) => next !== topicId && reset(next, 0)} />
        <PracticeOptions
          label={`${topic.label}图样`}
          options={topic.templates.map(({ label }, position) => ({ id: position, label }))}
          value={index}
          onChange={(next) => next !== index && reset(topicId, next)}
        />
        <div className="trace-paper" ref={paper}>
          <canvas
            ref={canvas}
            width={width * 2}
            height={height * 2}
            className="trace-canvas"
            role="img"
            aria-label={`描画${template.label}`}
            onPointerDown={startPointer}
            onPointerMove={movePointer}
            onPointerUp={finishPointer}
            onPointerCancel={clearPointer}
            onLostPointerCapture={clearPointer}
          />
        </div>
        <div className="trace-palette" role="group" aria-label="画笔颜色">
          {colours.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-label={option.label}
              aria-pressed={colour.id === option.id}
              style={{ "--crayon": option.value }}
              onClick={() => setColour(option)}
            >
              <span aria-hidden="true">{colour.id === option.id && "✓"}</span>
            </button>
          ))}
        </div>
        <p className="progress-feedback" role="status">
          {complete ? `${template.label}描好啦！` : `第 ${trace.stroke + 1} / ${template.strokes.length} 笔`}
        </p>
        <div className="game-controls">
          <button className="secondary-button" type="button" disabled={complete} onClick={() => advance(traceRef.current.point + 4)}>描下一段</button>
          <button className="secondary-button" type="button" onClick={() => reset(topicId, index)}>重新描</button>
          <button className="primary-button" type="button" onClick={() => reset(topicId, (index + 1) % topic.templates.length)}>下一张</button>
        </div>
      </div>
    </PracticeLayout>
  );
}
