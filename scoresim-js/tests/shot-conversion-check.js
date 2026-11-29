'use strict';
/** Measure actual shot conversion rates across many matches.
 * Run: node tests/shot-conversion-check.js
 */
const { createMatchEngine, EXPERIMENT } = require('../js/engine.js');
const { mulberry32 } = require('./helpers.js');

const SEED_BASE = 987654321;
const neutral = {
  homeCrowdSupport: 0,
  homeMorale: 2,
  awayMorale: 2,
  homeTactics: 1,
  awayTactics: 1,
};

function measure(goalRate, h, a, n = 20000) {
  let totalShots = 0, totalOnTarget = 0, totalGoals = 0;
  let totalHomeShots = 0, totalHomeOnTarget = 0, totalHomeGoals = 0;
  let totalAwayShots = 0, totalAwayOnTarget = 0, totalAwayGoals = 0;
  let matchCount = 0;

  for (let i = 0; i < n; i++) {
    const e = createMatchEngine(
      { ...neutral, goalRate, homeStrength: h, awayStrength: a },
      mulberry32(SEED_BASE + i * 104729)
    );
    const s = e.simulateToEnd();
    totalShots += s.homeShots + s.awayShots;
    totalOnTarget += s.homeShotsOnGoal + s.awayShotsOnGoal;
    totalGoals += s.homeGoals + s.awayGoals;
    totalHomeShots += s.homeShots;
    totalHomeOnTarget += s.homeShotsOnGoal;
    totalHomeGoals += s.homeGoals;
    totalAwayShots += s.awayShots;
    totalAwayOnTarget += s.awayShotsOnGoal;
    totalAwayGoals += s.awayGoals;
    matchCount++;
  }

  const conv = totalOnTarget > 0 ? totalGoals / totalOnTarget : 0;
  const onTargetRate = totalShots > 0 ? totalOnTarget / totalShots : 0;
  const shotToGoal = totalShots > 0 ? totalGoals / totalShots : 0;

  console.log(`\n=== ${goalRate} preset, ${h}/${a} strength split, N=${matchCount} ===`);
  console.log(`  Shots per match (total):  ${(totalShots / matchCount).toFixed(1)}`);
  console.log(`  Shots on target (total):  ${(totalOnTarget / matchCount).toFixed(1)}`);
  console.log(`  Goals per match (total):  ${(totalGoals / matchCount).toFixed(2)}`);
  console.log(`  On-target rate:           ${(onTargetRate * 100).toFixed(1)}%`);
  console.log(`  Goal given on target:     ${(conv * 100).toFixed(1)}%`);
  console.log(`  Shot-to-goal conversion:  ${(shotToGoal * 100).toFixed(1)}%`);
  console.log(`  Home shots: ${(totalHomeShots/matchCount).toFixed(1)}, on target: ${(totalHomeOnTarget/matchCount).toFixed(1)}, goals: ${(totalHomeGoals/matchCount).toFixed(2)}`);
  console.log(`  Away shots: ${(totalAwayShots/matchCount).toFixed(1)}, on target: ${(totalAwayOnTarget/matchCount).toFixed(1)}, goals: ${(totalAwayGoals/matchCount).toFixed(2)}`);

  return { shots: totalShots/matchCount, onTarget: totalOnTarget/matchCount, goals: totalGoals/matchCount,
           onTargetRate, goalGivenOnTarget: conv, shotToGoal };
}

// Run for all presets at balanced 50/50
for (const preset of ['low', 'medium', 'high']) {
  measure(preset, 50, 50);
}

// Also test 70/30 mismatch
console.log('\n\n=== Mismatch 70/30 (high preset) ===');
measure('high', 70, 30);

console.log('\n\n=== Current EXPERIMENT settings ===');
console.log(JSON.stringify(EXPERIMENT, null, 2));
