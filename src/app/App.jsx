import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createNarrator } from "../shared/audio/narrator.js";
import { BackLink, CardIcon, Icon, MenuCard } from "../shared/ui/components.jsx";
import { firstVocabularySelection } from "../games/word-learning/levels.js";
import { StoryShelf } from "../stories/StoryShelf.jsx";
import { storyShelfHref } from "../stories/bookCatalog.js";
import { gameHref, homeHref, resolveRoute, subjectHref, subjects } from "./catalog.js";

function currentPath() {
  return window.location.hash || homeHref;
}

function subjectCardId(subject) {
  return `subject-${subject.id}`;
}

function gameCardId(game) {
  return `game-${game.id}`;
}

function Header({ navigate, soundEnabled, onToggleSound }) {
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <a className="brand" href={homeHref} onClick={(event) => navigate(event, homeHref)} aria-label="回到森林邮局首页">
          <span className="brand-icon" aria-hidden="true"><Icon name="letter" /></span>
          <span>森林邮局</span>
        </a>
        <button
          type="button"
          className="sound-switch"
          id="sound-switch"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label="声音"
        >
          <Icon name="volume" />
          <span aria-hidden="true">{soundEnabled ? "声音开" : "声音关"}</span>
        </button>
      </div>
    </header>
  );
}

function Home({ navigate }) {
  return (
    <>
      <section className="hero" aria-labelledby="page-heading">
        <div className="hero-copy">
          <h1 id="page-heading" tabIndex={-1}><span>森林邮局</span><span>开门啦！</span></h1>
          <p>和小狐狸一起玩吧。</p>
        </div>
      </section>
      <section className="activities" aria-labelledby="activities-heading">
        <h2 id="activities-heading">今天想学什么？</h2>
        <div className="lesson-list">
          {subjects.map((subject) => {
            const href = subjectHref(subject);
            return (
              <MenuCard
                key={subject.id}
                id={subjectCardId(subject)}
                theme={subject.theme}
                icon={subject.icon}
                title={subject.title}
                description={subject.description}
                href={href}
                onClick={(event) => navigate(event, href)}
              />
            );
          })}
          <MenuCard
            id="storybook-card"
            theme="bedtime-card"
            icon="book"
            title="故事书"
            description="挑一本书，走进故事里"
            href={storyShelfHref}
            onClick={(event) => navigate(event, storyShelfHref)}
          />
        </div>
      </section>
    </>
  );
}

function SubjectMenu({ subject, navigate, narrator }) {
  return (
    <div className={`subject-menu ${subject.theme}`}>
      <BackLink href={homeHref} navigate={navigate}>回首页</BackLink>
      <section className="subject-heading" aria-labelledby="page-heading">
        <span className="subject-icon" aria-hidden="true"><CardIcon name={subject.icon} /></span>
        <div>
          <h1 id="page-heading" tabIndex={-1}>{subject.title}</h1>
          <p>{subject.description}</p>
        </div>
      </section>
      <section className="activities" aria-labelledby="games-heading">
        <h2 id="games-heading">挑一个游戏</h2>
        <div className="lesson-list">
          {subject.games.map((game) => {
            const href = gameHref(subject, game);
            return (
              <MenuCard
                key={game.id}
                id={gameCardId(game)}
                theme={subject.theme}
                icon={game.icon}
                title={game.title}
                description={game.description}
                href={href}
                onClick={(event) => navigate(event, href, () => game.playIntro?.(narrator))}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [navigation, setNavigation] = useState(() => ({ path: currentPath(), previousPath: null }));
  const pathRef = useRef(navigation.path);
  const gameRef = useRef(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vocabularySelection, setVocabularySelection] = useState(firstVocabularySelection);
  const [activeClip, setActiveClip] = useState(null);
  const [announcement, announce] = useState("");
  const [narrator] = useState(() => createNarrator({ onClipChange: setActiveClip, onError: announce }));

  const { subject, game, shelf, book } = resolveRoute(navigation.path);

  const changeLocation = useCallback((path) => {
    const previousPath = pathRef.current;
    if (path === previousPath) return;

    narrator.stop();
    announce("");
    pathRef.current = path;
    setNavigation({ path, previousPath });
  }, [narrator]);

  useEffect(() => {
    const syncPath = () => changeLocation(currentPath());
    window.addEventListener("popstate", syncPath);
    window.addEventListener("hashchange", syncPath);
    return () => {
      window.removeEventListener("popstate", syncPath);
      window.removeEventListener("hashchange", syncPath);
      narrator.stop();
    };
  }, [changeLocation, narrator]);

  useLayoutEffect(() => {
    if (navigation.previousPath === null) return;
    const previous = resolveRoute(navigation.previousPath);
    let focusId = "page-heading";
    if (navigation.path === homeHref && (previous.shelf || previous.book)) {
      focusId = "storybook-card";
    } else if (shelf && previous.book) {
      focusId = `book-${previous.book.id}`;
    } else if (navigation.path === homeHref && previous.subject) {
      focusId = subjectCardId(previous.subject);
    } else if (subject && !game && previous.subject === subject && previous.game) {
      focusId = gameCardId(previous.game);
    }
    window.scrollTo(0, 0);
    document.getElementById(focusId)?.focus({ preventScroll: focusId === "page-heading" });
  }, [navigation, subject, game, shelf]);

  function navigate(event, href, playIntro) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (href === pathRef.current) return;

    window.history.pushState(null, "", href);
    changeLocation(href);
    playIntro?.();
  }

  function enableSound() {
    narrator.setEnabled(true);
    setSoundEnabled(true);
  }

  function toggleSound() {
    if (soundEnabled) {
      narrator.setEnabled(false);
      setSoundEnabled(false);
      return;
    }
    enableSound();
    if (game) gameRef.current?.replay?.();
    else if (!subject && !shelf && !book) narrator.speak(["home"]);
  }

  const Game = game?.Component;
  const StoryReader = book?.Component;

  return (
    <>
      {!StoryReader && <Header navigate={navigate} soundEnabled={soundEnabled} onToggleSound={toggleSound} />}
      <main id="screen" className={Game ? "page game-page" : StoryReader ? "story-reader-page" : "page"} data-scene={game?.scene}>
        {Game && (
          <div key={navigation.path} className="scene-atmosphere" aria-hidden="true">
            <span /><span /><span />
          </div>
        )}
        {Game ? (
          <Game
            key={navigation.path}
            ref={gameRef}
            backHref={subjectHref(subject)}
            navigate={navigate}
            narrator={narrator}
            activeClip={activeClip}
            soundEnabled={soundEnabled}
            enableSound={enableSound}
            announce={announce}
            {...(game.usesVocabularyLevel && { selection: vocabularySelection, setSelection: setVocabularySelection })}
          />
        ) : subject ? (
          <SubjectMenu subject={subject} navigate={navigate} narrator={narrator} />
        ) : StoryReader ? (
          <StoryReader
            key={navigation.path}
            book={book}
            backHref={storyShelfHref}
            animateOpening={navigation.previousPath === storyShelfHref}
            navigate={navigate}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
          />
        ) : shelf ? (
          <StoryShelf homeHref={homeHref} navigate={navigate} />
        ) : (
          <Home navigate={navigate} />
        )}
      </main>
      <div id="announcements" className="sr-only" role="status">{announcement}</div>
    </>
  );
}
