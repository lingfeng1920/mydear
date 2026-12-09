import { useImperativeHandle, useState } from "react";
import { GameButton, ListenButton } from "../shared/PostOfficeLayout.jsx";
import { PracticeLayout } from "../shared/PracticeLayout.jsx";
import { shuffled } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import { WordPicture } from "../shared/vocabulary/WordCards.jsx";
import { wordLabel } from "../shared/vocabulary/words.js";
import { nextVocabularySelection } from "./levels.js";
import { VocabularyLevelPicker } from "./VocabularyLevelPicker.jsx";

function startRound({ level, topic }, group = 0) {
  const offset = group * level.pairs;
  const words = Array.from({ length: level.pairs }, (_, index) => topic.words[(offset + index) % topic.words.length]);
  const cards = shuffled(words.flatMap((word) => [
    { id: `${word}-picture`, kind: "picture", word },
    { id: `${word}-word`, kind: "word", word },
  ]));
  return { group, cards, opened: [], matched: [], lastWord: null, feedback: "" };
}

export default function WordMemoryGame({ ref, selection, setSelection, narrator, soundEnabled, enableSound, ...navigation }) {
  const { level, topic } = selection;
  const [round, update] = useGameState(() => startRound(selection));
  const [pictureHints, setPictureHints] = useState(false);
  const complete = round.matched.length === level.pairs;
  const mismatch = round.opened.length === 2;
  const showPictures = pictureHints || !soundEnabled;
  const groupCount = Math.ceil(topic.words.length / level.pairs);
  const lastGroup = round.group + 1 === groupCount;
  const nextSelection = nextVocabularySelection(selection);

  function start(next, group, moveFocus) {
    narrator.stop();
    const nextRound = startRound(next, group);
    setSelection(next);
    update(nextRound, moveFocus ? `memory-${nextRound.cards[0].id}` : undefined);
  }

  function flip(card, keyboard) {
    if (complete || round.matched.includes(card.word)) return;
    if (round.opened.includes(card)) {
      if (mismatch) cover();
      return;
    }
    const previous = mismatch ? null : round.opened[0];
    if (!previous) {
      update({ ...round, opened: [card], lastWord: card.word, feedback: "" });
      narrator.speak([card.word]);
      return;
    }

    if (previous.word === card.word) {
      const matched = [...round.matched, card.word];
      const finished = matched.length === level.pairs;
      const nextCard = round.cards.find(({ word }) => !matched.includes(word));
      const focusId = finished ? "memory-repeat" : `memory-${nextCard.id}`;
      update({
        ...round, opened: [], matched, lastWord: card.word,
        feedback: finished ? "这组单词都配对啦！" : "图和单词配对啦！",
      }, keyboard ? focusId : undefined);
      narrator.speak([card.word, "success"]);
      return;
    }

    update({
      ...round, opened: [previous, card], lastWord: card.word, feedback: "这两张不成对，记住位置再试。",
    });
    narrator.speak([card.word]);
  }

  function cover(focusId) {
    narrator.stop();
    update({ ...round, opened: [], feedback: "" }, focusId);
  }

  function replay() {
    if (round.lastWord) narrator.speak([round.lastWord]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  return (
    <PracticeLayout
      {...navigation}
      className="word-learning word-memory"
      title="单词翻翻乐"
      hint="翻开两张牌，把图片和它的英文单词配成对。"
      progress={`已配 ${round.matched.length} / ${level.pairs} 对`}
    >
      <VocabularyLevelPicker selection={selection} onChange={(next) => start(next, 0, false)} />
      <p className="word-memory-group" aria-hidden="true">第 {round.group + 1} / {groupCount} 组</p>
      <div className="word-memory-grid" role="group" aria-label={`翻牌区，第 ${round.group + 1} / ${groupCount} 组`}>
        {round.cards.map((card, index) => {
          const matched = round.matched.includes(card.word);
          const opened = round.opened.includes(card);
          const faceUp = matched || opened;
          const wordFace = card.kind === "word";
          const position = `第 ${index + 1} 张`;
          const canCover = opened && mismatch;
          const label = faceUp
            ? `${position}，${wordFace ? card.word : wordLabel(card.word)}${matched ? "，已配对" : canCover ? "，盖回这两张" : ""}`
            : `${position}，未翻开`;
          return (
            <button
              key={card.id}
              type="button"
              id={`memory-${card.id}`}
              className="word-memory-card"
              aria-label={label}
              aria-disabled={matched || (opened && !mismatch)}
              data-face={faceUp ? card.kind : "back"}
              data-matched={matched || undefined}
              data-mismatch={canCover || undefined}
              onClick={(event) => flip(card, event.detail === 0)}
            >
              {faceUp ? (
                <>
                  {(!wordFace || showPictures) && <WordPicture word={card.word} />}
                  {wordFace && <span className="word-memory-text" lang="en">{card.word}</span>}
                  {matched && <span className="choice-check" aria-hidden="true">✓</span>}
                  {canCover && <span className="word-memory-cover-mark" aria-hidden="true">↶</span>}
                </>
              ) : (
                <span className="word-memory-back" aria-hidden="true">✦</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="practice-footer">
        <div className="game-controls">
          {round.lastWord && <ListenButton onClick={() => { enableSound(); replay(); }} />}
          {soundEnabled && (
            <button className="secondary-button" type="button" aria-pressed={pictureHints} onClick={() => setPictureHints(!pictureHints)}>
              看图提示
            </button>
          )}
          {mismatch && (
            <GameButton action="memory-cover" onClick={() => cover(`memory-${round.opened[0].id}`)}>盖回去，再试</GameButton>
          )}
          {complete && (
            <>
              <GameButton action="memory-repeat" onClick={() => start(selection, round.group, true)}>再玩这组</GameButton>
              <button className="secondary-button" type="button" onClick={() => start(selection, (round.group + 1) % groupCount, true)}>换一组词</button>
              {lastGroup && nextSelection && (
                <button className="secondary-button" type="button" onClick={() => start(nextSelection, 0, true)}>
                  {nextSelection.level === level ? "下一个主题" : "下一个等级"}
                </button>
              )}
            </>
          )}
        </div>
        <p className="progress-feedback" role="status">{round.feedback}</p>
      </div>
    </PracticeLayout>
  );
}
