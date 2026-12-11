import airMail from "../games/air-mail/index.js";
import animalGifts from "../games/animal-gifts/index.js";
import colourIt from "../games/colour-it/index.js";
import englishPostOffice from "../games/english-post-office/index.js";
import fireflyMail from "../games/firefly-mail/index.js";
import forestPuzzle from "../games/forest-puzzle/index.js";
import { letterMatch, numberMatch } from "../games/item-match/index.js";
import mailSorting from "../games/mail-sorting/index.js";
import meteorPostcard from "../games/meteor-postcard/index.js";
import orchardCounting from "../games/orchard-counting/index.js";
import parcelTrain from "../games/parcel-train/index.js";
import rabbitCare from "../games/rabbit-care/index.js";
import stampPostOffice from "../games/stamp-post-office/index.js";
import { vocabularyBook, wordBuilder, wordMemory } from "../games/word-learning/index.js";
import { goodnightBook, storyBookHref, storyBooks, storyShelfHref } from "../stories/bookCatalog.js";

export const homeHref = "#/";

export const subjects = [
  {
    id: "english",
    title: "学英语",
    description: "分级认单词，听一听、翻一翻、拼一拼",
    theme: "english",
    icon: "headphones",
    games: [vocabularyBook, wordMemory, wordBuilder, englishPostOffice, animalGifts, letterMatch],
  },
  {
    id: "data",
    title: "学数学",
    description: "点一点，认识 1 到 10",
    theme: "math",
    icon: "stamp",
    games: [stampPostOffice, mailSorting, parcelTrain, airMail, fireflyMail, numberMatch, orchardCounting],
  },
  {
    id: "explore",
    title: "森林工坊",
    description: "拼森林，画邮票，照料小兔，找流星",
    theme: "explore",
    icon: "puzzle",
    games: [forestPuzzle, colourIt, rabbitCare, meteorPostcard],
  },
];

export function subjectHref(subject) {
  return `#/${subject.id}`;
}

export function gameHref(subject, game) {
  return `${subjectHref(subject)}/${game.id}`;
}

export function resolveRoute(path) {
  if (path === storyShelfHref) return { shelf: true };
  const book = path === "#/bedtime" ? goodnightBook : storyBooks.find((entry) => storyBookHref(entry) === path);
  if (book) return { book };
  if (!path.startsWith("#/")) return {};
  const [subjectId, gameId, extra] = path.slice(2).split("/");
  const subject = subjects.find(({ id }) => id === subjectId);
  if (!subject || extra !== undefined) return {};
  if (!gameId) return { subject };

  const game = subject.games.find(({ id }) => id === gameId);
  return game ? { subject, game } : {};
}
