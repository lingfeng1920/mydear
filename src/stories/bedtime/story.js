// Measured clip boundaries and word cues from the bundled narration.
export const letterCue = 5.45;
export const sceneChange = 12.78;
export const pathCue = 17.94;
export const storyDuration = 91.8;

export const beats = {
  bridge: {
    start: 25.54,
    step: 26.226,
    pause: 34.518,
    reflect: 36.569,
    lightWindow: 40.534,
    cross: 43.994,
    end: 46.52,
  },
  delivery: {
    start: 46.52,
    knock: 49.012,
    reveal: 52.525,
    letterOffer: 55.11,
    hold: 57.4,
    open: 59.076,
    hug: 66.051,
    smile: 66.968,
  },
  home: {
    start: 69.02,
    arrive: 71.196,
    hang: 74.031,
    lights: 77.578,
    closed: 78.765,
    goodnight: 82.75,
    nod: 85.458,
  },
};

export const cues = [
  { start: 0, text: "小狐狸正要关门，忽然听见门口轻轻响了两声。" },
  { start: letterCue, text: "是小兔来寄一封晚安信。信封上，贴着一枚月亮邮票。" },
  { start: sceneChange, text: "小狐狸把信装进邮包，提起了门边的小灯笼。" },
  { start: pathCue, text: "它沿着小路慢慢走。过了前面的木桥，就是小刺猬的家。" },
  { start: beats.bridge.start, text: "小狐狸踏上木桥。木板轻轻响了一声，桥下的溪水还在慢慢流。" },
  { start: 33, text: "走到桥中间，它停了下来。水里的月亮，也在轻轻摇。" },
  { start: 40.13, text: "对岸亮起一扇小窗。小狐狸提着灯笼，走过了木桥。" },
  { start: beats.delivery.start, text: "到了小刺猬家，小狐狸轻轻敲门。小刺猬揉揉眼睛，从门后探出头来。" },
  { start: 54.44, text: "小狐狸递上晚安信。小刺猬捧在手里，小心地打开。" },
  { start: 60.84, text: "小兔在信上写：晚安呀，明天一起去看花。小刺猬抱着信，笑了。" },
  { start: beats.home.start, text: "小狐狸沿着来时的小路，回到了森林邮局。它把灯笼挂回门边。" },
  { start: 76.19, text: "最后，小狐狸熄了灯。" },
  { start: beats.home.closed, text: "森林邮局，今天打烊了。" },
  { start: beats.home.goodnight, text: "夜已经深了。晚安，小狐狸。晚安，森林里的朋友们。" },
];

export const nightStill = {
  image: "post-office-night.jpg",
  description: "森林邮局熄了灯，小狐狸静静地站在桌边。",
};

export const scenes = [
  { start: 0, title: "邮局收信", image: "post-office.jpg", description: "小兔把一封晚安信递进暖黄色的森林邮局。" },
  { start: sceneChange, title: "提灯出门", image: "lantern-path.jpg", description: "小狐狸提着灯笼，带着晚安信走上夜色中的小路。" },
  { start: beats.bridge.start, title: "走过木桥", image: "moonlit-bridge.jpg", description: "小狐狸提着灯笼站在木桥上，溪水倒映着月亮。" },
  { start: beats.delivery.start, title: "晚安信送到了", image: "goodnight-delivery.jpg", description: "小刺猬在亮灯的小屋前打开晚安信，小狐狸站在一旁。" },
  { start: beats.home.start, title: "森林邮局打烊", image: "post-office-return.jpg", description: "小狐狸回到邮局，准备把灯笼挂回门边。" },
];

export function storySceneIndex(time) {
  return scenes.findLastIndex((scene) => time >= scene.start);
}
