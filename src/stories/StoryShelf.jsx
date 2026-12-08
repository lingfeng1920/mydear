import { BackLink } from "../shared/ui/components.jsx";
import { assetUrl } from "../shared/assetUrl.js";
import { storyBookHref, storyShelves } from "./bookCatalog.js";
import "./storyBooks.css";

export function StoryShelf({ homeHref, navigate }) {
  return (
    <section className="story-library" aria-labelledby="page-heading">
      <BackLink href={homeHref} navigate={navigate}>回首页</BackLink>
      <div className="story-library-wall">
        <h1 id="page-heading" tabIndex={-1}>故事书</h1>
        <nav className="story-age-nav" aria-label="按年龄找故事">
          {storyShelves.map((shelf) => (
            <button key={shelf.id} type="button" onClick={() => document.getElementById(shelf.id)?.focus()}>{shelf.title}</button>
          ))}
        </nav>
        <div className="story-age-groups">
          {storyShelves.map((shelf) => (
            <section key={shelf.id} className="story-age-group" aria-labelledby={shelf.id}>
              <div className="story-age-heading">
                <h2 id={shelf.id} tabIndex={-1}>{shelf.title}</h2>
                <p>{shelf.description}</p>
              </div>
              <ul className="story-shelf">
                {shelf.books.map((book) => {
                  const href = storyBookHref(book);
                  return (
                    <li key={book.id}>
                      <a className="story-book" id={`book-${book.id}`} href={href} aria-label={book.title} onClick={(event) => navigate(event, href)}>
                        <img src={assetUrl(`stories/${book.cover}`)} alt="" />
                        {book.coverTitle.map((line) => <span key={line}>{line}</span>)}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
