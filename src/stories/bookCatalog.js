import { BedtimeStory } from "./bedtime/BedtimeStory.jsx";

export const storyShelfHref = "#/storybook";

export const goodnightBook = {
  id: "goodnight-letter",
  title: "小狐狸送出最后一封晚安信",
  coverTitle: ["小狐狸送出", "最后一封晚安信"],
  cover: "lantern-path.jpg",
  opening: "post-office.jpg",
  Component: BedtimeStory,
};

export const storyBooks = [goodnightBook];

export function storyBookHref(book) {
  return `${storyShelfHref}/${book.id}`;
}
