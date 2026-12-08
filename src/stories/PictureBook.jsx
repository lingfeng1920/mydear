import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { assetUrl } from "../shared/assetUrl.js";
import { BackLink, Icon } from "../shared/ui/components.jsx";
import { BookOpening, useBookOpening } from "./BookOpening.jsx";
import "./pictureBook.css";

function ReadPage({ book, pageIndex, soundEnabled, onToggleSound, titleRef, narrationRef }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const page = book.pages[pageIndex];
  const pagePath = `stories/${book.id}/${pageIndex + 1}`;
  const lastPage = pageIndex === book.pages.length - 1;

  useLayoutEffect(() => {
    const player = audio.current;
    return () => player.pause();
  }, []);

  const playNarration = useCallback(() => {
    const player = audio.current;
    setAudioUnavailable(false);
    if (player.error) player.load();
    player.play().catch((error) => {
      if (audio.current === player && error.name !== "AbortError") {
        setAudioUnavailable(true);
        setPlaying(false);
      }
    });
  }, []);

  useImperativeHandle(narrationRef, () => ({ play: playNarration }), [playNarration]);

  function toggleNarration() {
    const player = audio.current;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (!soundEnabled) onToggleSound();
    playNarration();
  }

  return (
    <div className="picture-spread">
      <img className="picture-art" src={assetUrl(`${pagePath}.webp`)} alt={page.description} />
      <div className="picture-copy">
        <p className="picture-page-count" id="picture-page-count">第 {pageIndex + 1} 页 / 共 {book.pages.length} 页</p>
        <h2 ref={titleRef} tabIndex={-1} aria-describedby="picture-page-count">{page.title}</h2>
        <p className="picture-text">{page.text}</p>
        <button className="picture-listen" type="button" onClick={toggleNarration}>
          <Icon name="volume" />{playing ? "暂停旁白" : "听这一页"}
        </button>
        {audioUnavailable && <p className="picture-audio-status" role="status">旁白暂不可用，可以继续翻页阅读。</p>}
        {lastPage && <p className="picture-question"><strong>一起聊聊</strong>{book.question}</p>}
      </div>
      <audio
        ref={audio}
        src={assetUrl(`${pagePath}.wav?v=xiaoxiao`)}
        preload="none"
        muted={!soundEnabled}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setAudioUnavailable(true);
        }}
      />
    </div>
  );
}

export function PictureBook({ book, backHref, animateOpening, navigate, soundEnabled, onToggleSound }) {
  const [pageIndex, setPageIndex] = useState(0);
  const bookTitle = useRef(null);
  const title = useRef(null);
  const pageTurnInput = useRef(null);
  const narration = useRef(null);
  const { opening, finishOpening } = useBookOpening(animateOpening);
  const lastPage = pageIndex === book.pages.length - 1;

  useLayoutEffect(() => {
    bookTitle.current.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (!pageTurnInput.current) return;
    window.scrollTo(0, 0);
    title.current.focus({ preventScroll: true });
    if (pageTurnInput.current === "keyboard") title.current.scrollIntoView({ block: "nearest" });
    pageTurnInput.current = null;
  }, [pageIndex]);

  const turnTo = useCallback((nextIndex, input) => {
    if (nextIndex < 0 || nextIndex >= book.pages.length || nextIndex === pageIndex) return;
    finishOpening();
    pageTurnInput.current = input;
    if (!soundEnabled || nextIndex < pageIndex) {
      setPageIndex(nextIndex);
      return;
    }

    // Mount the new audio before the gesture handler returns so Safari can play it.
    flushSync(() => setPageIndex(nextIndex));
    narration.current.play();
  }, [book.pages.length, finishOpening, pageIndex, soundEnabled]);

  useEffect(() => {
    function handleArrow(event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"))) return;
      event.preventDefault();
      turnTo(pageIndex + (event.key === "ArrowLeft" ? -1 : 1), "keyboard");
    }
    document.addEventListener("keydown", handleArrow);
    return () => document.removeEventListener("keydown", handleArrow);
  }, [pageIndex, turnTo]);

  return (
    <section className="picture-book" aria-labelledby="page-heading">
      <header className="picture-heading">
        <BackLink href={backHref} navigate={navigate}>回书架</BackLink>
        <h1 id="page-heading" ref={bookTitle} tabIndex={-1}>{book.title}</h1>
        <button type="button" className="sound-switch" aria-label="声音" aria-pressed={soundEnabled} onClick={onToggleSound}>
          <Icon name="volume" />
        </button>
      </header>
      <ReadPage key={pageIndex} book={book} pageIndex={pageIndex} soundEnabled={soundEnabled} onToggleSound={onToggleSound} titleRef={title} narrationRef={narration} />
      <nav className="picture-turn" aria-label="翻页">
        <button className="picture-previous" type="button" disabled={pageIndex === 0} onClick={(event) => turnTo(pageIndex - 1, event.detail === 0 ? "keyboard" : "pointer")}>上一页</button>
        <button className="picture-next" type="button" onClick={(event) => turnTo(lastPage ? 0 : pageIndex + 1, event.detail === 0 ? "keyboard" : "pointer")}>
          {lastPage ? "从头读" : "下一页"}
        </button>
      </nav>
      {opening && <BookOpening book={book} onFinished={finishOpening} />}
    </section>
  );
}
