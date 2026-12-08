import { useImperativeHandle, useState } from "react";
import { ListenButton } from "../shared/PostOfficeLayout.jsx";
import { PracticeLayout } from "../shared/PracticeLayout.jsx";
import { WordCaption, WordPicture } from "../shared/vocabulary/WordCards.jsx";
import { wordLabel } from "../shared/vocabulary/words.js";
import { VocabularyLevelPicker } from "./VocabularyLevelPicker.jsx";

export default function VocabularyBook({ ref, selection, setSelection, narrator, activeClip, enableSound, ...navigation }) {
  const [selected, setSelected] = useState(null);
  const { topic } = selection;

  function replay() {
    narrator.speak([selected ?? topic.words[0]]);
  }

  useImperativeHandle(ref, () => ({ replay }));

  return (
    <PracticeLayout
      {...navigation}
      className="word-learning vocabulary-book"
      title="分级单词册"
      hint="点一张图片，听听它的英文名字。"
    >
      <VocabularyLevelPicker selection={selection} onChange={(next) => {
        narrator.stop();
        setSelected(null);
        setSelection(next);
      }} />
      <div className="vocabulary-book-grid" role="group" aria-label={`${topic.label}单词`}>
        {topic.words.map((word) => (
          <button
            key={word}
            type="button"
            className="vocabulary-book-card"
            aria-label={`${wordLabel(word)}，${word}`}
            aria-pressed={selected === word}
            onClick={() => {
              setSelected(word);
              narrator.speak([word]);
            }}
          >
            <WordPicture key={activeClip === word ? "speaking" : "still"} word={word} moving={activeClip === word} />
            <WordCaption word={word} />
          </button>
        ))}
      </div>
      <ListenButton onClick={() => { enableSound(); replay(); }} />
    </PracticeLayout>
  );
}
