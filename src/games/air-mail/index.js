import AirMailGame, { playIntro } from "./AirMailGame.jsx";

export default {
  id: "air-mail",
  title: "小飞机送信",
  description: "闯过 20 条航线，绕路取信并按顺序投递",
  scene: "riverside-sorting",
  icon: "letter",
  Component: AirMailGame,
  playIntro,
};
