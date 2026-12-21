export const SCORING_VERSION = 2;

const WEIGHTS = { activity: 0.3, documentation: 0.35, presentation: 0.2, popularity: 0.15 };

// Each part is 0-100. "audience" is the number of stars plus followers.
export function calculateBreakdown(measurements, audience) {
  // How close a check is to its target, from 0 to 1
  const progress = (id) => Math.min(1, measurements[id].current / measurements[id].target);

  return {
    activity: 100 * progress("recent-activity"),
    documentation:
      30 * progress("repo-descriptions") + 50 * progress("repo-readmes") + 20 * progress("repo-licences"),
    presentation:
      15 * progress("profile-name") +
      25 * progress("profile-bio") +
      30 * progress("repo-topics") +
      30 * progress("live-link"),
    popularity: Math.min(100, 25 * Math.log10(1 + audience)),
  };
}

export function calculateScore(breakdown) {
  const total = Object.entries(WEIGHTS).reduce((sum, [part, weight]) => sum + breakdown[part] * weight, 0);
  // Computers store decimals imprecisely (50.5 can become 50.49999999), so tidy up before rounding
  return Math.round(Number(total.toFixed(6)));
}

export function getLevel(score) {
  if (score >= 85) return "Standout";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Rising";
  if (score >= 35) return "Growing";
  return "Getting started";
}
