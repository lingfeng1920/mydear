export function CountDots({ count }) {
  return (
    <span className="practice-dots" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => <i key={index} />)}
    </span>
  );
}
