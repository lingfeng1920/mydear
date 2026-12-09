import RabbitCareGame, { rabbitCareIntro } from "./RabbitCareGame.jsx";

export default {
  id: "rabbit-care",
  title: "照料新来的小兔",
  description: "把胡萝卜放进食盆，看看小兔来吃",
  icon: "rabbit",
  Component: RabbitCareGame,
  playIntro: rabbitCareIntro,
};
