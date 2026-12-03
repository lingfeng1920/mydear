import { useImperativeHandle } from "react";
import { DeliveryFlight, GameButton, GameHeading, ListenButton, PostOfficeLayout } from "../shared/PostOfficeLayout.jsx";
import { cycleDecks } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import { WordCaption, WordPicture, WordTopics } from "../shared/vocabulary/WordCards.jsx";
import { animalTopics, topicQuestions, wordLabel, wordPicture } from "../shared/vocabulary/words.js";
import "./game.css";

const progress = { itemName: "次送信", completionVerb: "完成" };
const guidedRound = { answer: "cat", options: ["dog", "cat"] };
const catFirst = ["cat", "dog"];
const dogFirst = ["dog", "cat"];
const decks = [
  [
    { answer: "dog", options: catFirst },
    { answer: "cat", options: catFirst },
    { answer: "dog", options: dogFirst },
    { route: catFirst, options: dogFirst },
  ],
  [
    { answer: "cat", options: dogFirst },
    { answer: "dog", options: catFirst },
    { answer: "cat", options: catFirst },
    { route: dogFirst, options: catFirst },
  ],
  [
    { answer: "dog", options: dogFirst },
    { answer: "cat", options: catFirst },
    { answer: "cat", options: dogFirst },
    { route: catFirst, options: catFirst },
  ],
];
const nextDeck = cycleDecks(decks);

function initialGame(topic = animalTopics[0]) {
  const rounds = topic === animalTopics[0] ? decks[0] : [
    ...topicQuestions(topic.words),
    { route: [topic.words[1], topic.words[3]], options: topic.words },
  ];
  return { topic, phase: "demo", rounds, round: 0, step: 0, mistakes: 0, lastAnimal: null, preview: null };
}

function englishRound(game) {
  if (game.phase !== "guided" && game.phase !== "guided-done") return game.rounds[game.round];
  return game.topic === animalTopics[0] ? guidedRound : game.rounds[0];
}

function expectedAnimal(round, step) {
  return round.route ? round.route[step] : round.answer;
}

function retryHint(game, soundEnabled) {
  if (game.phase === "guided" || game.mistakes >= 2) {
    return soundEnabled ? "听一听，试试亮起来的图片。" : "试试亮起来的小动物。";
  }
  return soundEnabled ? "我们再听一次，慢慢找。" : "再找找和提示图一样的小动物。";
}

export function playIntro(narrator) {
  narrator.speak(["english-demo", "cat", "dog"]);
}

function EnglishActivity({ game, activeClip, soundEnabled, onAnimal, onTopic, onGuided, onPractice, onNext, onReplay, nextLabel }) {
  const demo = game.phase === "demo";
  const guided = game.phase === "guided" || game.phase === "guided-done";
  const answered = game.phase === "guided-done" || game.phase === "correct";
  const round = demo ? { options: game.topic.words } : englishRound(game);
  const answer = expectedAnimal(round, game.step);
  const title = demo ? "先认识小动物" : answered ? "送对啦！" : round.route ? "按顺序送两封信" : "这封信送给谁？";
  let hint = demo
    ? "点小动物，听听它的英文名字。"
    : answered ? "小动物收到信了！"
      : guided ? "听一听，再点亮起来的小动物。" : "听一听，再点小动物。";
  if (round.route && !answered) {
    hint = game.step ? "第一封送到了，接着送第二封。" : "先听两个名字，再按顺序点小动物。";
  }

  const showPictureHint = !soundEnabled && !demo && !answered;
  if (!demo && !answered && game.mistakes) hint = retryHint(game, soundEnabled);
  else if (showPictureHint) hint = "找一只和提示图一样的小动物。";

  let next = null;
  if (demo) next = <GameButton action="english-guided" onClick={onGuided}>我来试试</GameButton>;
  if (game.phase === "guided-done") next = <GameButton action="practice" onClick={onPractice}>开始送信</GameButton>;
  if (game.phase === "correct") next = <GameButton action="next" onClick={onNext}>{nextLabel}</GameButton>;

  return (
    <>
      <GameHeading title={title} hint={hint} />
      {demo && <WordTopics topics={animalTopics} selected={game.topic} onSelect={onTopic} />}
      <ListenButton onClick={onReplay} />
      {showPictureHint && (
        <img
          className="animal-picture-hint"
          src={wordPicture(answer)}
          alt={`找一样的小动物：${wordLabel(answer)}`}
        />
      )}
      {round.route && (
        <div className="round-slots" role="img" aria-label={`已送 ${answered ? 2 : game.step} / 2 封信`}>
          {round.route.map((name, index) => (
            <span key={name} className={answered || index < game.step ? "filled" : ""} aria-hidden="true">✉</span>
          ))}
        </div>
      )}
      <div className="animal-options" data-count={round.options.length}>
        {round.options.map((animal) => {
          const isAnswer = animal === answer;
          const highlighted = isAnswer && !answered && (guided || game.mistakes >= 2);
          const preview = demo && game.preview?.word === animal;
          const playing = demo && (preview || activeClip === animal);
          const delivered = game.lastAnimal === animal;
          const style = isAnswer && answered ? "answered"
            : highlighted ? "hint-target" : playing ? "demo-listening" : "";
          return (
            <button
              type="button"
              key={animal}
              className={`animal-choice ${style}`.trim()}
              id={`animal-${animal}`}
              data-item={animal}
              aria-label={wordLabel(animal)}
              aria-description={demo || delivered ? animal : undefined}
              disabled={answered}
              onClick={() => onAnimal(animal)}
            >
              <WordPicture
                key={preview ? game.preview.count : delivered ? `sent-${game.step}` : playing ? "audio" : "still"}
                word={animal}
                className="animal-picture"
                moving={playing || delivered}
              />
              {(demo || delivered) && <WordCaption word={animal} />}
              {delivered && <DeliveryFlight key={game.step} />}
            </button>
          );
        })}
      </div>
      {next && <div className="game-controls">{next}</div>}
    </>
  );
}

export default function EnglishPostOfficeGame({
  ref, backHref, navigate, narrator, activeClip, soundEnabled, enableSound, announce,
}) {
  const [game, update] = useGameState(initialGame);
  const total = game.rounds.length;
  const nextLabel = game.round + 1 === total ? "收工啦" : "下一封信";

  function playPrompt(next) {
    if (next.phase === "demo") {
      if (next.topic === animalTopics[0]) playIntro(narrator);
      else narrator.speak(next.topic.words);
      return;
    }
    if (next.phase === "complete") {
      narrator.speak(["complete"]);
      return;
    }
    const round = englishRound(next);
    const answer = expectedAnimal(round, next.step);
    if (next.phase === "guided") narrator.speak(["english-intro", answer]);
    else if (next.phase === "guided-done" || next.phase === "correct") narrator.speak([answer, "success"]);
    else if (round.route && next.step === 0) narrator.speak(["english-route", ...round.route]);
    else narrator.speak([answer]);
  }

  function replay() {
    enableSound();
    if (game.preview) update({ ...game, preview: null });
    playPrompt(game);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function startGuided() {
    const next = { ...game, phase: "guided", preview: null };
    update(next, "page-heading");
    playPrompt(next);
  }

  function beginPractice(round, resetScroll = false) {
    const rounds = round === 0 && game.topic === animalTopics[0] ? nextDeck() : game.rounds;
    const next = { ...game, phase: "practice", rounds, round, step: 0, mistakes: 0, lastAnimal: null };
    update(next, "page-heading", resetScroll);
    playPrompt(next);
  }

  function chooseAnimal(animal) {
    if (game.phase === "demo") {
      update({ ...game, preview: { word: animal, count: (game.preview?.count ?? 0) + 1 } });
      narrator.speak([animal]);
      return;
    }
    if (game.phase !== "guided" && game.phase !== "practice") return;

    const round = englishRound(game);
    const answer = expectedAnimal(round, game.step);
    if (animal === answer) {
      if (round.route && game.step < round.route.length - 1) {
        const next = { ...game, step: game.step + 1, mistakes: 0, lastAnimal: animal };
        update(next, `animal-${animal}`);
        announce("第一封送到了，接着送第二封。");
        playPrompt(next);
        return;
      }
      const guided = game.phase === "guided";
      const next = { ...game, phase: guided ? "guided-done" : "correct", lastAnimal: animal };
      update(next, guided ? "practice" : "next");
      announce("送对啦，小动物收到信了！");
      playPrompt(next);
      return;
    }

    const mistakes = game.mistakes + 1;
    const assisted = game.phase === "guided" || mistakes >= 2;
    const next = { ...game, mistakes };
    update(next, `animal-${animal}`);
    announce(retryHint(next, soundEnabled));
    narrator.speak(assisted ? ["english-hint", answer] : ["english-retry", answer]);
  }

  function nextRound() {
    if (game.phase !== "correct") return;
    if (game.round + 1 < total) {
      beginPractice(game.round + 1);
      return;
    }
    const next = { ...game, phase: "complete" };
    update(next, "page-heading", true);
    announce("信都寄出去啦！");
    playPrompt(next);
  }

  function restart() {
    beginPractice(0, true);
  }

  return (
    <PostOfficeLayout
      className="english-post-office"
      game={game}
      total={total}
      backHref={backHref}
      navigate={navigate}
      onRestart={restart}
      onChooseTopic={() => {
        narrator.stop();
        update(initialGame(game.topic), "page-heading", true);
      }}
      progress={progress}
    >
      <EnglishActivity
        game={game}
        activeClip={activeClip}
        soundEnabled={soundEnabled}
        onAnimal={chooseAnimal}
        onTopic={(topic) => {
          if (topic === game.topic) return;
          const next = initialGame(topic);
          update(next);
          playPrompt(next);
        }}
        onGuided={startGuided}
        onPractice={() => beginPractice(0)}
        onNext={nextRound}
        onReplay={replay}
        nextLabel={nextLabel}
      />
    </PostOfficeLayout>
  );
}
