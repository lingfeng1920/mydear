import FireflyMailGame from "./FireflyMailGame.jsx";

export default {
  id: "firefly-mail",
  title: "萤火虫邮路",
  description: "点亮五条夜间邮路，练习 10 以内加减",
  scene: "firefly-trail",
  icon: "letter",
  Component: FireflyMailGame,
  playIntro(narrator) {
    narrator.speak(["firefly-intro"]);
  },
};
