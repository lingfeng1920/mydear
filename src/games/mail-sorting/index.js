import MailSortingGame, { playIntro } from "./MailSortingGame.jsx";

export default {
  id: "mail-sorting",
  title: "按数字分信",
  description: "数一数，把信放进对应的邮袋",
  scene: "riverside-sorting",
  icon: "stamp",
  Component: MailSortingGame,
  playIntro,
};
