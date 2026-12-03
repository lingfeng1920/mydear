import { useEffect, useRef, useState } from "react";
import { BackLink, Icon } from "../../shared/ui/components.jsx";
import { assetUrl } from "../../shared/assetUrl.js";
import { loadSceneRenderer } from "../../games/shared/loadSceneRenderers.js";
import { BookOpening } from "../BookOpening.jsx";
import { beats, cues, nightStill, scenes, storyDuration, storySceneIndex } from "./story.js";
import { defaultView, useStoryView } from "./useStoryView.js";
import "./bedtime.css";

export function BedtimeStory({ book, backHref, animateOpening, navigate, soundEnabled, onToggleSound }) {
  const stage = useRef(null);
  const canvas = useRef(null);
  const audio = useRef(null);
  const progress = useRef(null);
  const player = useRef(null);
  const [mode, setMode] = useState("ready");
  const [cue, setCue] = useState(0);
  const [threeActive, setThreeActive] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [opening, setOpening] = useState(() => animateOpening && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const interactive = threeActive && !opening;
  const { view, rotate, zoom, reset, stageProps } = useStoryView(stage, interactive);

  useEffect(() => {
    if (!opening) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finishOpening = () => setOpening(false);
    const deadline = window.setTimeout(finishOpening, 1450);
    motion.addEventListener("change", finishOpening);
    return () => {
      window.clearTimeout(deadline);
      motion.removeEventListener("change", finishOpening);
    };
  }, [opening]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const surface = canvas.current;
    const viewport = stage.current;
    const media = audio.current;
    const bar = progress.current;
    let disposed = false;
    let renderer;
    let rendererRequest = 0;
    let frame = 0;
    let playRequest = 0;
    let playing = false;
    let time = 0;
    let visibleCue = 0;
    let fallback = false;
    let fallbackOrigin = 0;
    let cameraView = defaultView;

    function draw(nextTime) {
      time = Math.min(storyDuration, nextTime);
      const nextCue = cues.findLastIndex(({ start }) => time >= start);
      if (nextCue !== visibleCue) {
        visibleCue = nextCue;
        setCue(nextCue);
      }
      bar.value = time;
      renderer?.render(time);
    }

    function stop(nextMode) {
      playing = false;
      playRequest += 1;
      cancelAnimationFrame(frame);
      media.pause();
      setMode(nextMode);
    }

    function finish() {
      draw(storyDuration);
      stop("finished");
    }

    function tick(now) {
      if (!playing) return;
      const nextTime = fallback ? (now - fallbackOrigin) / 1000 : media.currentTime;
      if (nextTime >= storyDuration || (!fallback && media.ended)) {
        finish();
      } else {
        draw(nextTime);
        frame = requestAnimationFrame(tick);
      }
    }

    function useSilentClock() {
      if (fallback || disposed) return;
      fallback = true;
      setAudioUnavailable(true);
      fallbackOrigin = performance.now() - time * 1000;
      media.pause();
    }

    function start() {
      if (playing) return;
      if (time >= storyDuration) {
        if (!fallback) media.currentTime = 0;
        draw(0);
      }
      playing = true;
      setMode("playing");
      const request = ++playRequest;
      fallbackOrigin = performance.now() - time * 1000;
      if (media.error) useSilentClock();
      if (!fallback) {
        media.play().catch(() => {
          if (request === playRequest) useSilentClock();
        });
      }
      frame = requestAnimationFrame(tick);
    }

    function pause() {
      stop("paused");
      if (!fallback) draw(media.currentTime);
    }

    function removeRenderer() {
      rendererRequest += 1;
      renderer?.dispose();
      renderer = null;
    }

    function showStill() {
      removeRenderer();
      setThreeActive(false);
    }

    async function updateRenderer() {
      if (motion.matches) {
        showStill();
        return;
      }
      const request = ++rendererRequest;
      const createScene = await loadSceneRenderer("createBedtimeScene");
      if (disposed || request !== rendererRequest || !createScene) return;
      renderer = createScene(surface, viewport, showStill);
      if (renderer) {
        renderer.render(time);
        if (cameraView !== defaultView) renderer.setView(cameraView);
        setThreeActive(true);
      }
    }

    player.current = {
      start,
      pause,
      setView(view) {
        cameraView = view;
        renderer?.setView(view);
      },
    };
    draw(0);
    media.addEventListener("error", useSilentClock);
    if (media.error) useSilentClock();
    motion.addEventListener("change", updateRenderer);
    updateRenderer();

    return () => {
      disposed = true;
      playRequest += 1;
      playing = false;
      cancelAnimationFrame(frame);
      media.pause();
      media.removeEventListener("error", useSilentClock);
      motion.removeEventListener("change", updateRenderer);
      removeRenderer();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    player.current?.setView(view);
  }, [view]);

  const sceneIndex = storySceneIndex(cues[cue].start);
  const scene = scenes[sceneIndex];
  const still = cues[cue].start >= beats.home.closed ? nightStill : scene;
  const playing = mode === "playing";
  const label = {
    ready: audioUnavailable ? "开始看" : "开始听",
    playing: "暂停",
    paused: "继续播放",
    finished: audioUnavailable ? "再看一遍" : "再听一遍",
  }[mode];

  return (
    <section className="bedtime-story" aria-labelledby="page-heading">
      <header className="bedtime-heading">
        <BackLink href={backHref} navigate={navigate}>回书架</BackLink>
        <h1 id="page-heading" tabIndex={-1}>{book.title}</h1>
        <button type="button" className="sound-switch" aria-label="声音" aria-pressed={soundEnabled} onClick={onToggleSound}>
          <Icon name="volume" />
        </button>
      </header>
      <div ref={stage} className="bedtime-stage" data-renderer={threeActive ? "3d" : "still"} data-interactive={interactive} {...stageProps}>
        <img src={assetUrl(`stories/${still.image}`)} alt={still.description} />
        <canvas ref={canvas} className={threeActive ? "is-active" : ""} aria-hidden="true" />
      </div>
      <div className="bedtime-player">
        {interactive && (
          <div className="bedtime-view-tools" role="group" aria-label="场景视角">
            <p id="story-gesture-hint">拖动旋转 · 双指缩放</p>
            <button type="button" title="向左转" aria-label="向左转" onClick={() => rotate(-0.16)}>↶</button>
            <button type="button" title="向右转" aria-label="向右转" onClick={() => rotate(0.16)}>↷</button>
            <button type="button" title="缩小" aria-label="缩小" onClick={() => zoom(1 / 1.18)}>−</button>
            <button type="button" title="放大" aria-label="放大" onClick={() => zoom(1.18)}>＋</button>
            <button type="button" aria-label="视角复位" onClick={reset}>复位</button>
          </div>
        )}
        <div className="bedtime-caption">
          <h2>{scene.title}</h2>
          <p aria-live="polite">{mode === "ready" ? `点「${label}」，跟小狐狸一起出发。` : cues[cue].text}</p>
          {audioUnavailable && <p className="bedtime-audio-status" role="status">旁白暂不可用，可以跟着字幕看故事。</p>}
        </div>
        <div className="bedtime-controls">
          <button type="button" disabled={opening} onClick={() => playing ? player.current?.pause() : player.current?.start()}>
            {label}
          </button>
          <progress ref={progress} max={storyDuration} aria-label="故事播放进度" />
          <span>{mode === "finished" ? "故事结束" : `${sceneIndex + 1} / ${scenes.length} 幕`}</span>
        </div>
      </div>
      {opening && <BookOpening book={book} onFinished={() => setOpening(false)} />}
      <audio ref={audio} src={assetUrl("stories/goodnight-letter.wav")} muted={!soundEnabled} preload="auto" />
    </section>
  );
}
