import { assetUrl } from "../../../shared/assetUrl.js";

export const animalTopics = [
  { id: "pets", label: "小宠物", words: ["cat", "dog"] },
  { id: "woods", label: "森林动物", words: ["rabbit", "fox", "bear", "squirrel"] },
  { id: "pond", label: "池塘朋友", words: ["duck", "frog", "fish", "turtle"] },
];

export const giftTopics = [
  { id: "first-gifts", label: "入门礼物", words: ["apple", "ball"] },
  { id: "fruit", label: "水果篮", words: ["banana", "orange", "strawberry", "watermelon"] },
  { id: "toys", label: "玩具箱", words: ["kite", "train", "drum", "boat"] },
];

const vocabulary = {
  cat: { label: "小猫", motion: "peek", picture: "cat.webp" },
  dog: { label: "小狗", motion: "wag", picture: "dog.webp" },
  rabbit: { label: "兔子", motion: "hop" },
  fox: { label: "狐狸", motion: "prowl" },
  bear: { label: "小熊", motion: "waddle" },
  squirrel: { label: "松鼠", motion: "hop" },
  duck: { label: "鸭子", motion: "sail" },
  frog: { label: "青蛙", motion: "hop" },
  fish: { label: "鱼", motion: "swim" },
  turtle: { label: "乌龟", motion: "crawl" },
  apple: { label: "苹果", motion: "tumble", picture: "gifts/apple.webp" },
  ball: { label: "球", motion: "bounce", picture: "gifts/ball.webp" },
  banana: { label: "香蕉", motion: "rock" },
  orange: { label: "橙子", motion: "tumble" },
  strawberry: { label: "草莓", motion: "pop" },
  watermelon: { label: "西瓜", motion: "rock" },
  kite: { label: "风筝", motion: "fly" },
  train: { label: "火车", motion: "roll" },
  drum: { label: "鼓", motion: "beat" },
  boat: { label: "帆船", motion: "sail" },
};

export function wordLabel(word) {
  return vocabulary[word].label;
}

export function wordMotion(word) {
  return vocabulary[word].motion;
}

export function wordPicture(word) {
  return assetUrl(vocabulary[word].picture ?? `vocabulary/${word}.webp`);
}

export function topicQuestions(words) {
  return words.map((answer, index) => {
    const options = Array.from({ length: 3 }, (_, offset) => words[(index + offset) % words.length]);
    const answerPosition = (index + 1) % options.length;
    [options[0], options[answerPosition]] = [options[answerPosition], options[0]];
    return { answer, options };
  });
}
