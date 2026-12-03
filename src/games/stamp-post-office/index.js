import StampPostOfficeGame, { playIntro } from "./StampPostOfficeGame.jsx";

export default {
  id: "post-office",
  title: "邮局游戏",
  description: "点数 1–10，给信封贴邮票",
  scene: "stamp-workshop",
  icon: "letter",
  Component: StampPostOfficeGame,
  playIntro,
};
