import MailSortingGame, { playIntro } from "./MailSortingGame.jsx";

export default {
  id: "mail-sorting",
  title: "按数字分信",
  description: "点数 1–10 封信，再比较两袋有多少",
  scene: "riverside-sorting",
  icon: "stamp",
  Component: MailSortingGame,
  playIntro,
};
