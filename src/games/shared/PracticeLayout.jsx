import { BackLink } from "../../shared/ui/components.jsx";
import { GameHeading } from "./PostOfficeLayout.jsx";
import "./practice.css";

export function PracticeLayout({ className, backHref, navigate, title, hint, progress, children }) {
  return (
    <div className={`game practice-game ${className}`}>
      <div className="game-bar">
        <BackLink href={backHref} navigate={navigate}>返回游戏菜单</BackLink>
        {progress && <span className="game-progress">{progress}</span>}
      </div>
      <section className="game-surface" aria-labelledby="page-heading">
        <GameHeading title={title} hint={hint} />
        {children}
      </section>
    </div>
  );
}

export function PracticeOptions({ label, options, value, onChange }) {
  return (
    <div className="practice-options" role="group" aria-label={label}>
      {options.map(({ id, label: optionLabel }) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
