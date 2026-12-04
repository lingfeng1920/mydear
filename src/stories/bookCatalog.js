import { BedtimeStory } from "./bedtime/BedtimeStory.jsx";
import { PictureBook } from "./PictureBook.jsx";
import { fables } from "./fables.js";

export const storyShelfHref = "#/storybook";

export const goodnightBook = {
  id: "goodnight-letter",
  title: "小狐狸送出最后一封晚安信",
  coverTitle: ["小狐狸送出", "最后一封晚安信"],
  cover: "lantern-path.jpg",
  opening: "post-office.jpg",
  Component: BedtimeStory,
};

export const storyBooks = [goodnightBook, ...fables.map((fable) => ({
  ...fable,
  coverTitle: [fable.title],
  cover: `${fable.id}/1.webp`,
  opening: `${fable.id}/1.webp`,
  Component: PictureBook,
}))];

export function storyBookHref(book) {
  return `${storyShelfHref}/${book.id}`;
}
