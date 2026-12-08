import { NumberMatchGame } from "./ItemMatchGame.jsx";
import { LetterMatchGame } from "./LetterMatchGame.jsx";

export const letterMatch = {
  id: "letter-match",
  title: "字母找朋友",
  description: "送字母信、玩翻牌，帮 A–Z 配成对",
  scene: "forest-clearing",
  icon: "letters",
  Component: LetterMatchGame,
};

export const numberMatch = {
  id: "number-match",
  title: "数字找朋友",
  description: "给数字卡配上圆点一样多的信袋",
  scene: "stamp-workshop",
  icon: "stamp",
  Component: NumberMatchGame,
};
