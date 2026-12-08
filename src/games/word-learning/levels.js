export const vocabularyLevels = [
  {
    id: "starter",
    label: "入门",
    description: "从身边常见的东西开始。",
    topics: [
      { id: "familiar-animals", label: "常见动物", words: ["cat", "dog", "bird", "fish", "bear"] },
      { id: "fruit-shop", label: "水果小店", words: ["apple", "pear", "peach", "grapes", "lemon"] },
      { id: "colours", label: "缤纷颜色", words: ["red", "blue", "green", "yellow", "pink"] },
      { id: "everyday", label: "身边物品", words: ["ball", "cup", "hat", "shoe", "book"] },
    ],
    pairs: 2,
    extraLetters: 0,
  },
  {
    id: "explorer",
    label: "进阶",
    description: "在树林、农场和出行场景里认词。",
    topics: [
      { id: "forest", label: "森林动物", words: ["fox", "rabbit", "frog", "deer", "owl"] },
      { id: "transport", label: "交通工具", words: ["boat", "train", "bus", "car", "bike"] },
      { id: "playroom", label: "玩具乐园", words: ["kite", "drum", "puzzle", "teddy", "crayon"] },
      { id: "farm", label: "农场动物", words: ["duck", "cow", "pig", "sheep", "horse"] },
    ],
    pairs: 3,
    extraLetters: 1,
  },
  {
    id: "challenge",
    label: "挑战",
    description: "练习更长的单词和复合词。",
    topics: [
      { id: "little-creatures", label: "小动物探秘", words: ["turtle", "squirrel", "butterfly", "ladybug", "hedgehog"] },
      { id: "orchard", label: "缤纷果园", words: ["banana", "orange", "strawberry", "watermelon", "pineapple"] },
      { id: "weather", label: "天气观察", words: ["rainbow", "sunshine", "snowflake", "lightning", "raindrop"] },
      { id: "find-and-use", label: "生活用品", words: ["backpack", "umbrella", "toothbrush", "scissors", "telescope"] },
    ],
    pairs: 4,
    extraLetters: 2,
  },
];

export function firstVocabularySelection(level = vocabularyLevels[0]) {
  return { level, topic: level.topics[0] };
}

export function nextVocabularySelection({ level, topic }) {
  const nextTopic = level.topics[level.topics.indexOf(topic) + 1];
  if (nextTopic) return { level, topic: nextTopic };

  const nextLevel = vocabularyLevels[vocabularyLevels.indexOf(level) + 1];
  return nextLevel ? firstVocabularySelection(nextLevel) : null;
}
