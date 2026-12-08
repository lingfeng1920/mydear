import { BedtimeStory } from "./bedtime/BedtimeStory.jsx";
import { PictureBook } from "./PictureBook.jsx";
import { fables } from "./fables.js";
import { longStories } from "./longStories.js";

export const storyShelfHref = "#/storybook";

export const goodnightBook = {
  id: "goodnight-letter",
  title: "小狐狸送出最后一封晚安信",
  coverTitle: ["小狐狸送出", "最后一封晚安信"],
  cover: "lantern-path.jpg",
  opening: "post-office.jpg",
  Component: BedtimeStory,
};

function pictureBooks(stories) {
  return stories.map((story) => ({
    ...story,
    coverTitle: [story.title],
    cover: `${story.id}/1.webp`,
    opening: `${story.id}/1.webp`,
    Component: PictureBook,
  }));
}

export const storyShelves = [
  { id: "ages-1-3", title: "1–3 岁", description: "亲子听读", books: [goodnightBook, ...pictureBooks(fables)] },
  { id: "ages-4-6", title: "4–6 岁", description: "长篇绘本", books: pictureBooks(longStories) },
];

export const storyBooks = storyShelves.flatMap((shelf) => shelf.books);

export function storyBookHref(book) {
  return `${storyShelfHref}/${book.id}`;
}
