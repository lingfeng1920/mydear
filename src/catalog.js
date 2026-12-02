import PostOfficeGame, { playPostOfficeIntro } from "./games/PostOfficeGame.jsx";

export const homeHref = "#/";

export const subjects = [
  {
    id: "english",
    title: "学英语",
    description: "听单词，认识新朋友",
    theme: "english",
    icon: "headphones",
    games: [
      {
        id: "post-office",
        title: "邮局游戏",
        description: "听英文名字，给小动物送信",
        icon: "letter",
        Component: PostOfficeGame,
        activity: "english",
        playIntro: playPostOfficeIntro,
      },
    ],
  },
  {
    id: "data",
    title: "学数据",
    description: "点一点，认识数量",
    theme: "math",
    icon: "stamp",
    games: [
      {
        id: "post-office",
        title: "邮局游戏",
        description: "点数 1–3，给信封贴邮票",
        icon: "letter",
        Component: PostOfficeGame,
        activity: "math",
        playIntro: playPostOfficeIntro,
      },
    ],
  },
];

export function subjectHref(subject) {
  return `#/${subject.id}`;
}

export function gameHref(subject, game) {
  return `${subjectHref(subject)}/${game.id}`;
}

export function resolveRoute(path) {
  if (!path.startsWith("#/")) return {};
  const [subjectId, gameId, extra] = path.slice(2).split("/");
  const subject = subjects.find(({ id }) => id === subjectId);
  if (!subject || extra !== undefined) return {};
  if (!gameId) return { subject };

  const game = subject.games.find(({ id }) => id === gameId);
  return game ? { subject, game } : {};
}
