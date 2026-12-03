import { wordLabel, wordMotion, wordPicture } from "./words.js";
import "./word-cards.css";

export function WordTopics({ topics, selected, onSelect }) {
  return (
    <div className="word-topics" role="group" aria-label="词组">
      {topics.map((topic) => (
        <button
          key={topic.id}
          type="button"
          aria-pressed={selected === topic}
          onClick={() => onSelect(topic)}
        >
          {topic.label}
        </button>
      ))}
    </div>
  );
}

export function WordPicture({ word, className, moving }) {
  return (
    <span className="word-art" data-motion={moving ? wordMotion(word) : undefined}>
      <img className={className} src={wordPicture(word)} alt="" draggable={false} />
    </span>
  );
}

export function WordCaption({ word }) {
  return (
    <span className="word-caption" aria-hidden="true">
      <span lang="en">{word}</span>
      <span>{wordLabel(word)}</span>
    </span>
  );
}
