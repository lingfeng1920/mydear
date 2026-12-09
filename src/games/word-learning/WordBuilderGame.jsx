import { useImperativeHandle, useState } from "react";
import { GameButton, ListenButton } from "../shared/PostOfficeLayout.jsx";
import { PracticeLayout } from "../shared/PracticeLayout.jsx";
import { shuffled } from "../shared/roundDeck.js";
import { useGameState } from "../shared/useGameState.js";
import { WordPicture } from "../shared/vocabulary/WordCards.jsx";
import { wordLabel } from "../shared/vocabulary/words.js";
import { nextVocabularySelection } from "./levels.js";
import { VocabularyLevelPicker } from "./VocabularyLevelPicker.jsx";

const alphabet = [..."abcdefghijklmnopqrstuvwxyz"];

function startRound({ level, topic }, index = 0) {
  const word = topic.words[index];
  const extras = shuffled(alphabet.filter((letter) => !word.includes(letter))).slice(0, level.extraLetters);
  const tiles = shuffled([...word, ...extras].map((letter, id) => ({ id, letter })));
  return { word, index, tiles, used: [], mistakes: 0, feedback: "", finished: false };
}

export default function WordBuilderGame({ ref, selection, setSelection, narrator, enableSound, ...navigation }) {
  const { level, topic } = selection;
  const [round, update] = useGameState(() => startRound(selection));
  const [guide, setGuide] = useState(true);
  const solved = round.used.length === round.word.length;
  const lastWord = round.index === topic.words.length - 1;
  const nextSelection = nextVocabularySelection(selection);

  function replay() {
    narrator.speak([round.word]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  function start(next, index, focusHeading = false) {
    const nextRound = startRound(next, index);
    setSelection(next);
    update(nextRound, focusHeading ? "page-heading" : undefined);
    narrator.speak([nextRound.word]);
  }

  function choose(tile) {
    if (solved || round.used.includes(tile.id)) return;

    if (tile.letter !== round.word[round.used.length]) {
      update({ ...round, mistakes: round.mistakes + 1, feedback: "试试下一格的字母。" });
      return;
    }

    const used = [...round.used, tile.id];
    const correct = used.length === round.word.length;
    const nextTile = round.tiles.find(({ id }) => !used.includes(id));
    update({
      ...round, used, mistakes: 0, feedback: correct ? "拼对啦！" : "",
    }, correct ? "word-builder-next" : `word-tile-${nextTile.id}`);
    if (correct) narrator.speak([round.word, "success"]);
  }

  function next() {
    if (!lastWord) start(selection, round.index + 1, true);
    else update({ ...round, finished: true, feedback: "这个主题的单词都拼好啦！" }, "word-builder-repeat");
  }

  return (
    <PracticeLayout
      {...navigation}
      className="word-learning word-builder"
      title="单词拼拼乐"
      hint="看图听单词，从左到右点字母，把单词拼出来。"
      progress={round.finished ? `完成 ${topic.words.length} 个单词` : `第 ${round.index + 1} / ${topic.words.length} 个词`}
    >
      <VocabularyLevelPicker selection={selection} onChange={(next) => start(next, 0)} />
      <div className="word-builder-workspace">
        <div>
          <div className="word-builder-picture" role="img" aria-label={wordLabel(round.word)}>
            <WordPicture word={round.word} />
            <span aria-hidden="true">{wordLabel(round.word)}</span>
          </div>
          <ListenButton onClick={() => { enableSound(); replay(); }} />
        </div>
        <div>
          <div className="word-builder-slots" role="group" aria-label="拼写位置">
            {[...round.word].map((letter, index) => {
              const filled = index < round.used.length;
              const current = index === round.used.length;
              const visible = filled || guide || (current && round.mistakes >= 2);
              return (
                <span
                  key={index}
                  className="word-builder-slot"
                  lang="en"
                  data-filled={filled || undefined}
                  data-current={current || undefined}
                  aria-label={visible ? undefined : "空格"}
                >
                  {visible ? letter : "·"}
                </span>
              );
            })}
          </div>
          {!round.finished && (
            <div className="word-builder-tiles" role="group" aria-label="可选字母">
              {round.tiles.map((tile) => {
                const used = round.used.includes(tile.id);
                return (
                  <button
                    type="button"
                    key={tile.id}
                    id={`word-tile-${tile.id}`}
                    className="word-builder-letter"
                    aria-label={tile.letter}
                    lang="en"
                    disabled={used || solved}
                    data-used={used || undefined}
                    onClick={() => choose(tile)}
                  >
                    {tile.letter}
                  </button>
                );
              })}
            </div>
          )}
          <p className="progress-feedback" role="status">{round.feedback}</p>
          <div className="game-controls">
            {round.finished ? (
              <>
                <GameButton action="word-builder-repeat" onClick={() => start(selection, 0, true)}>再拼一轮</GameButton>
                {nextSelection && (
                  <button className="secondary-button" type="button" onClick={() => start(nextSelection, 0, true)}>
                    {nextSelection.level === level ? "下一个主题" : "下一个等级"}
                  </button>
                )}
              </>
            ) : solved ? (
              <GameButton action="word-builder-next" onClick={next}>{lastWord ? "完成这个主题" : "下一个词"}</GameButton>
            ) : (
              <button className="secondary-button" type="button" aria-pressed={guide} onClick={() => setGuide(!guide)}>
                拼写提示
              </button>
            )}
          </div>
        </div>
      </div>
    </PracticeLayout>
  );
}
