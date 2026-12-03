import ParcelTrainGame, { playIntro } from "./ParcelTrainGame.jsx";

export default {
  id: "parcel-train",
  title: "小车送包裹",
  description: "把最多 5 件包裹分装到两节小车厢",
  scene: "cargo-station",
  icon: "gift",
  Component: ParcelTrainGame,
  playIntro,
};
