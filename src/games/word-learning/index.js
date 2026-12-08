import VocabularyBook from "./VocabularyBook.jsx";
import WordMemoryGame from "./WordMemoryGame.jsx";
import WordBuilderGame from "./WordBuilderGame.jsx";

export const vocabularyBook = {
  id: "vocabulary-book",
  title: "分级单词册",
  description: "选等级和主题，点图片听 60 个英文单词",
  scene: "forest-clearing",
  icon: "book",
  usesVocabularyLevel: true,
  Component: VocabularyBook,
};

export const wordMemory = {
  id: "word-memory",
  title: "单词翻翻乐",
  description: "翻开纸牌，给图片找它的英文名字",
  scene: "gift-orchard",
  icon: "gift",
  usesVocabularyLevel: true,
  Component: WordMemoryGame,
};

export const wordBuilder = {
  id: "word-builder",
  title: "单词拼拼乐",
  description: "看图听词，用字母拼出单词",
  scene: "stamp-workshop",
  icon: "letters",
  usesVocabularyLevel: true,
  Component: WordBuilderGame,
};
