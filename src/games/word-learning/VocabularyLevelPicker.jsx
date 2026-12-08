import { PracticeOptions } from "../shared/PracticeLayout.jsx";
import { firstVocabularySelection, vocabularyLevels } from "./levels.js";
import "./game.css";

export function VocabularyLevelPicker({ selection: { level, topic }, onChange }) {
  const wordCount = level.topics.reduce((total, entry) => total + entry.words.length, 0);

  return (
    <div className="vocabulary-levels">
      <PracticeOptions
        label="词汇等级"
        options={vocabularyLevels}
        value={level.id}
        onChange={(id) => {
          if (level.id !== id) onChange(firstVocabularySelection(vocabularyLevels.find((entry) => entry.id === id)));
        }}
      />
      <p>{wordCount} 个单词 · {level.description}</p>
      <PracticeOptions
        label="词汇主题"
        options={level.topics}
        value={topic.id}
        onChange={(id) => {
          if (topic.id !== id) onChange({ level, topic: level.topics.find((entry) => entry.id === id) });
        }}
      />
    </div>
  );
}
