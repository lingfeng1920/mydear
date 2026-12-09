import "./ui.css";

export function Icon({ name, className = "" }) {
  return <i className={`icon icon-${name} ${className}`.trim()} aria-hidden="true" />;
}

export function BackLink({ href, navigate, children, className = "" }) {
  return (
    <a className={`back-button ${className}`.trim()} href={href} onClick={(event) => navigate(event, href)}>
      <Icon name="arrow" className="back" />
      {children}
    </a>
  );
}

export function CardIcon({ name }) {
  if (name === "stamp") return <span className="mini-stamp">1 2 3</span>;
  if (name === "letters") return <span className="mini-stamp">A a</span>;
  if (name === "puzzle") return <span className="mini-activity">🧩</span>;
  if (name === "brush") return <span className="mini-activity">🖍️</span>;
  if (name === "rabbit") return <span className="mini-activity">🐇</span>;
  return <Icon name={name} />;
}

export function MenuCard({ id, theme, icon, title, description, href, onClick }) {
  return (
    <a id={id} className={`lesson-card ${theme}`} href={href} onClick={onClick}>
      <span className="lesson-icon" aria-hidden="true"><CardIcon name={icon} /></span>
      <span>
        <span className="lesson-name">{title}</span>
        <span className="lesson-description">{description}</span>
      </span>
      <span className="lesson-start" aria-hidden="true"><Icon name="arrow" /></span>
    </a>
  );
}
