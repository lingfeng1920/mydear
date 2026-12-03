import AnimalGiftsGame, { playIntro } from "./AnimalGiftsGame.jsx";

export default {
  id: "animal-gifts",
  title: "给小动物送礼物",
  description: "听英文单词，找出小动物想要的礼物",
  scene: "gift-orchard",
  icon: "gift",
  Component: AnimalGiftsGame,
  playIntro,
};
