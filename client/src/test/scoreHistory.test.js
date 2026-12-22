import { describe, expect, it } from "vitest";
import { getScoreHistory } from "../utils/scoreHistory.js";

// The server sends scans newest first. These helpers take scores oldest first, which reads more easily.
function scansOf(scores) {
  return scores
    .map((score, index) => ({ id: `s${index}`, score, scannedAt: new Date(2026, 0, index + 1).toISOString() }))
    .toReversed();
}

const xs = (history) => history.points.map((point) => point.x);
const ys = (history) => history.points.map((point) => point.y);

describe("score chart calculations", () => {
  it("draws nothing without scans", () => {
    expect(getScoreHistory([], true)).toBeNull();
  });

  it("puts a single scan in the middle, with no line", () => {
    const history = getScoreHistory(scansOf([70]), true);
    expect(xs(history)).toEqual([50]);
    expect(ys(history)).toEqual([30]);
    expect(history.lines).toEqual([]);
    expect(history.summary).toBe("One scan so far, with a score of 70");
  });

  it("joins two scans from the left edge to the right, oldest first", () => {
    const history = getScoreHistory(scansOf([40, 55]), true);
    expect(history.points.map((point) => point.id)).toEqual(["s0", "s1"]);
    expect(xs(history)).toEqual([0, 100]);
    expect(ys(history)).toEqual([60, 45]);
    expect(history.lines).toEqual([{ from: history.points[0], to: history.points[1] }]);
    expect(history.summary).toBe("Score went from 40 to 55 over 2 scans");
  });

  it("spaces 50 scans evenly and joins each to the next", () => {
    const history = getScoreHistory(scansOf(Array.from({ length: 50 }, (_, index) => index * 2)), true);
    expect(history.points).toHaveLength(50);
    history.points.forEach((point, index) => expect(point.x).toBeCloseTo((index * 100) / 49));
    expect(history.points.at(-1).x).toBe(100);
    expect(history.lines).toHaveLength(49);
    history.lines.forEach((line, index) => {
      expect(line.from).toBe(history.points[index]);
      expect(line.to).toBe(history.points[index + 1]);
    });
    expect(history.summary).toBe("Score went from 0 to 98 over 50 scans");
  });

  it("describes equal scores", () => {
    const same = getScoreHistory(scansOf([70, 70, 70]), true);
    expect(ys(same)).toEqual([30, 30, 30]);
    expect(same.lines).toHaveLength(2);
    expect(same.summary).toBe("Score stayed at 70 over 3 scans");

    expect(getScoreHistory(scansOf([50, 80, 50]), true).summary).toBe(
      "Score started and ended at 50 over 3 scans",
    );
  });

  it("puts a score of 0 at the bottom and 100 at the top", () => {
    const history = getScoreHistory(scansOf([0, 100]), true);
    expect(ys(history)).toEqual([100, 0]);
    expect(history.summary).toBe("Score went from 0 to 100 over 2 scans");
  });

  it("does not join scores that cannot be compared", () => {
    const history = getScoreHistory(scansOf([40, 55, 60]), false);
    expect(history.points).toHaveLength(3);
    expect(history.lines).toEqual([]);
    expect(history.summary).toBe("3 scans. The newest score is 60. The scores can't be compared with each other");

    expect(getScoreHistory(scansOf([40]), false).summary).toBe("One scan so far, with a score of 40");
  });
});
