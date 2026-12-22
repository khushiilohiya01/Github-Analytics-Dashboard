export default function ScoreRing({ score, level }) {
  return (
    <div className="verdict">
      <div className="score-ring" style={{ "--score-angle": `${score * 3.6}deg` }}>
        <p>
          <span className="visually-hidden">Score: </span>
          <span className="score-number">{score}</span>
          <span className="score-total">/100</span>
        </p>
      </div>
      <p className="level">
        <span className="visually-hidden">Level: </span>
        <em>{level}</em>
      </p>
    </div>
  );
}
