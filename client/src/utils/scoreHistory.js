function summarize(scores, isComparable) {
  const first = scores[0];
  const newest = scores.at(-1);
  const count = scores.length;

  if (count === 1) return `One scan so far, with a score of ${newest}`;
  if (!isComparable) {
    return `${count} scans. The newest score is ${newest}. The scores can't be compared with each other`;
  }
  if (scores.every((score) => score === first)) return `Score stayed at ${first} over ${count} scans`;
  if (first === newest) return `Score started and ended at ${first} over ${count} scans`;
  return `Score went from ${first} to ${newest} over ${count} scans`;
}

// Works out what the score chart draws. "scans" are newest first, as the server sends them, and the
// points are oldest first. x and y are percentages of the chart, measured from its top left corner.
export function getScoreHistory(scans, isComparable) {
  if (scans.length === 0) return null;

  const points = scans.toReversed().map(({ id, score, scannedAt }, index) => ({
    id,
    score,
    scannedAt,
    x: scans.length === 1 ? 50 : (index / (scans.length - 1)) * 100,
    y: 100 - score,
  }));

  return {
    points,
    // Each line joins two neighbours. Scores that can't be compared are not joined.
    lines: isComparable ? points.slice(1).map((to, index) => ({ from: points[index], to })) : [],
    summary: summarize(
      points.map(({ score }) => score),
      isComparable,
    ),
  };
}
