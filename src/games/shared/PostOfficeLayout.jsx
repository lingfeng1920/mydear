import { useId } from "react";
import { assetUrl } from "../../shared/assetUrl.js";
import { BackLink, Icon } from "../../shared/ui/components.jsx";
import "./post-office.css";

function GameProgress({ game, total, itemName = "封信", icon = "letter", completionVerb = "送完" }) {
  if (["demo", "demo-done", "guided", "guided-done"].includes(game.phase)) {
    return <span className="game-progress">先试一试</span>;
  }

  const done = game.phase === "complete";
  const label = done ? `${completionVerb} ${total} ${itemName}` : `第 ${game.round + 1} / ${total} ${itemName}`;
  return (
    <span className="game-progress">
      <span className="progress-marks" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => {
          const finished = done || index < game.round || (index === game.round && game.phase === "correct");
          const status = finished ? "finished" : index === game.round ? "current" : "";
          return <Icon key={index} name={icon} className={status} />;
        })}
      </span>
      {label}
    </span>
  );
}

export function GameHeading({ title, hint }) {
  return (
    <>
      <h1 id="page-heading" className="game-heading" tabIndex={-1}>{title}</h1>
      <p id="game-hint" className="game-hint">{hint}</p>
    </>
  );
}

export function ListenButton({ onClick }) {
  return (
    <div className="listen-row">
      <button type="button" className="replay-button" data-action="replay" onClick={onClick}>
        <Icon name="volume" />重听
      </button>
    </div>
  );
}

export function GameButton({ action, onClick, children }) {
  return (
    <button type="button" id={action} className="primary-button" data-action={action} onClick={onClick}>
      {children} <Icon name="arrow" />
    </button>
  );
}

export function DeliveryFlight({ src }) {
  return (
    <span className="delivery-flight" aria-hidden="true">
      {src ? <img src={src} alt="" /> : <Icon name="letter" />}
    </span>
  );
}

function SceneDecoration({ complete }) {
  const image = complete ? "delivery-celebration" : "airmail";
  const playbackId = encodeURIComponent(useId());

  return (
    <picture className="scene-decoration" aria-hidden="true">
      <source
        media="(prefers-reduced-motion: no-preference)"
        srcSet={assetUrl(`game-scene/${image}.gif?play=${playbackId}`)}
        type="image/gif"
      />
      <img src={assetUrl(`game-scene/${image}.webp`)} alt="" width="160" height="108" draggable={false} />
    </picture>
  );
}

export function PostOfficeLayout({
  className, game, total, backHref, navigate, onRestart, progress, completion, onReplay,
  onChooseTopic, chooseTopicLabel = "换个词组", children,
}) {
  const complete = game.phase === "complete";

  return (
    <div className={`game ${className}`}>
      <div className="game-bar">
        <BackLink href={backHref} navigate={navigate}>返回游戏菜单</BackLink>
        <GameProgress game={game} total={total} {...progress} />
      </div>
      <section className={`game-surface${complete ? " complete" : ""}`} aria-labelledby="page-heading">
        {complete ? (
          <>
            <div className="complete-illustration" aria-hidden="true">{completion?.illustration ?? "💌"}</div>
            <GameHeading title={completion?.title ?? "信都寄出去啦！"} hint={completion?.hint ?? "谢谢你帮小邮差送信。"} />
            {onReplay && <ListenButton onClick={onReplay} />}
            <div className="game-controls">
              <GameButton action="restart" onClick={onRestart}>再玩一遍</GameButton>
              {onChooseTopic && <button type="button" className="secondary-button" onClick={onChooseTopic}>{chooseTopicLabel}</button>}
              <a className="secondary-button" href={backHref} onClick={(event) => navigate(event, backHref)}>返回游戏菜单</a>
            </div>
          </>
        ) : children}
        <SceneDecoration key={complete ? "complete" : "active"} complete={complete} />
      </section>
    </div>
  );
}
