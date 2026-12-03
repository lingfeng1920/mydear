import { assetUrl } from "../shared/assetUrl.js";
import "./storyBooks.css";

export function BookOpening({ book, onFinished }) {
  return (
    <div className="story-opening" aria-hidden="true">
      <div className="story-opening-book">
        <div className="story-opening-page story-opening-left" />
        <div className="story-opening-page story-opening-right">
          <img src={assetUrl(`stories/${book.opening}`)} alt="" />
        </div>
        <div className="story-opening-cover">
          <img src={assetUrl(`stories/${book.cover}`)} alt="" />
          <span>{book.title}</span>
        </div>
      </div>
      <div className="story-opening-world" onAnimationEnd={onFinished}>
        <img src={assetUrl(`stories/${book.opening}`)} alt="" />
      </div>
    </div>
  );
}
