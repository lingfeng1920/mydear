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
  bird: { label: "小鸟" },
  pear: { label: "梨" },
  peach: { label: "桃子" },
  grapes: { label: "葡萄" },
  lemon: { label: "柠檬" },
  red: { label: "红色" },
  blue: { label: "蓝色" },
  green: { label: "绿色" },
  yellow: { label: "黄色" },
  pink: { label: "粉色" },
  cup: { label: "杯子" },
  hat: { label: "帽子" },
  shoe: { label: "鞋子" },
  book: { label: "书" },
  deer: { label: "鹿" },
  owl: { label: "猫头鹰" },
  bus: { label: "巴士" },
  car: { label: "小汽车" },
  bike: { label: "自行车" },
  puzzle: { label: "拼图" },
  teddy: { label: "玩具熊" },
  crayon: { label: "蜡笔" },
  cow: { label: "奶牛" },
  pig: { label: "猪" },
  sheep: { label: "绵羊" },
  horse: { label: "马" },
  butterfly: { label: "蝴蝶" },
  ladybug: { label: "瓢虫" },
  hedgehog: { label: "刺猬" },
  pineapple: { label: "菠萝" },
  rainbow: { label: "彩虹" },
  sunshine: { label: "阳光" },
  snowflake: { label: "雪花" },
  lightning: { label: "闪电" },
  raindrop: { label: "雨滴" },
  backpack: { label: "背包" },
  umbrella: { label: "雨伞" },
  toothbrush: { label: "牙刷" },
  scissors: { label: "剪刀" },
  telescope: { label: "望远镜" },
};

export function wordLabel(word) {
  return vocabulary[word].label;
}

export function wordMotion(word) {
  return vocabulary[word].motion ?? "pop";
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
