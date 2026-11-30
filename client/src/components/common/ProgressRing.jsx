export default function ProgressRing({ completed = 0, total = 0 }) {
  const rate = total ? Math.round((completed / total) * 100) : 0;
  const circumference = 2 * Math.PI * 44;
  return (
    <div className="progress-ring" role="img" aria-label={`${completed} of ${total} habits completed today`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ring-track" cx="50" cy="50" r="44" />
        <circle className="ring-value" cx="50" cy="50" r="44" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - rate / 100)} />
      </svg>
      <div className="ring-label"><strong>{rate}%</strong><span>today</span></div>
    </div>
  );
}
