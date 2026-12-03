import { BackLink } from "../shared/ui/components.jsx";
import { assetUrl } from "../shared/assetUrl.js";
import { storyBookHref, storyBooks } from "./bookCatalog.js";
import "./storyBooks.css";

export function StoryShelf({ homeHref, navigate }) {
  return (
    <section className="story-library" aria-labelledby="page-heading">
      <BackLink href={homeHref} navigate={navigate}>回首页</BackLink>
      <div className="story-library-wall">
        <h1 id="page-heading" tabIndex={-1}>故事书</h1>
        <p>挑一本想读的书</p>
        <ul className="story-shelf">
          {storyBooks.map((book) => (
            <li key={book.id}>
              <a className="story-book" id={`book-${book.id}`} href={storyBookHref(book)} aria-label={book.title} onClick={(event) => navigate(event, storyBookHref(book))}>
                <img src={assetUrl(`stories/${book.cover}`)} alt="" />
                {book.coverTitle.map((line) => <span key={line}>{line}</span>)}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
