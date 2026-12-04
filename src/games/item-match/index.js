import { LetterMatchGame, NumberMatchGame } from "./ItemMatchGame.jsx";

export const letterMatch = {
  id: "letter-match",
  title: "字母找朋友",
  description: "帮 A–Z 的大写字母找到小写朋友",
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
