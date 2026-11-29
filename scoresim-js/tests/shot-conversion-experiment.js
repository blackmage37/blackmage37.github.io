'use strict';
/** Experiment: tweak goalDivisor and goalChanceFloor to nudge shot→goal conversion up
 * toward real-world ~10-12%, while checking the locked bands still hold.
 * Run: node tests/shot-conversion-experiment.js
 */
const { createMatchEngine, EXPERIMENT, GOAL_RATE_PRESETS } = require('../js/engine.js');
const { mulberry32 } = require('./helpers.js');

const SEED_BASE = 111222333;
const N = 5000;
const neutral = {
  homeCrowdSupport: 0,
  homeMorale: 2,
  awayMorale: 2,
  homeTactics: 1,
  awayTactics: 1,
};

// Save originals
const ORIGINALS = {};
for (const [k, v] of Object.entries(GOAL_RATE_PRESETS)) {
  ORIGINALS[k] = { ...v };
}

function measure(goalRate, h, a, n = N) {
  let hw = 0, aw = 0, goals = 0;
  let totalShots = 0, totalOnTarget = 0, totalGoals = 0;
  let matchCount = 0;

  for (let i = 0; i < n; i++) {
    const e = createMatchEngine(
      { ...neutral, goalRate, homeStrength: h, awayStrength: a },
      mulberry32(SEED_BASE + i * 104729 + 999)
    );
    const s = e.simulateToEnd();
    if (s.homeGoals > s.awayGoals) hw++;
    else if (s.homeGoals < s.awayGoals) aw++;
    goals += s.homeGoals + s.awayGoals;
    totalShots += s.homeShots + s.awayShots;
    totalOnTarget += s.homeShotsOnGoal + s.awayShotsOnGoal;
    totalGoals += s.homeGoals + s.awayGoals;
    matchCount++;
  }

  const shotToGoal = totalShots > 0 ? totalGoals / totalShots : 0;
  const onTargetRate = totalShots > 0 ? totalOnTarget / totalShots : 0;
  const goalGivenOnTarget = totalOnTarget > 0 ? totalGoals / totalOnTarget : 0;

  return {
    favWinRate: hw / n,
    undWinRate: aw / n,
    goalsPerMatch: goals / n,
    shotsPerMatch: totalShots / matchCount,
    onTargetRate,
    shotToGoal,
    goalGivenOnTarget,
  };
}

function applyPreset(divisor, floor) {
  for (const [k, v] of Object.entries(GOAL_RATE_PRESETS)) {
    v.goalDivisor = divisor;
    v.goalChanceFloor = floor;
  }
}

function restorePresets() {
  for (const [k, v] of Object.entries(GOAL_RATE_PRESETS)) {
    Object.assign(v, ORIGINALS[k]);
  }
}

// Current presets for reference
console.log('=== Current presets (50/50) ===');
for (const name of ['low', 'medium', 'high']) {
  const m = measure(name, 50, 50);
  console.log(`${name}: div=${GOAL_RATE_PRESETS[name].goalDivisor}, floor=${GOAL_RATE_PRESETS[name].goalChanceFloor} | goals=${m.goalsPerMatch.toFixed(2)} | shot→goal=${(m.shotToGoal*100).toFixed(1)}% | on-target=${(m.onTargetRate*100).toFixed(1)}% | goal/on-target=${(m.goalGivenOnTarget*100).toFixed(1)}%`);
}

console.log('\n=== Current presets (70/30) ===');
for (const name of ['low', 'medium', 'high']) {
  const m = measure(name, 70, 30);
  console.log(`${name}: div=${GOAL_RATE_PRESETS[name].goalDivisor}, floor=${GOAL_RATE_PRESETS[name].goalChanceFloor} | fav=${(m.favWinRate*100).toFixed(1)}% | und=${(m.undWinRate*100).toFixed(1)}% | goals=${m.goalsPerMatch.toFixed(2)}`);
}

console.log('\n=== Experiment: adjusted divisor/floor (all presets same values) ===');
const experiments = [
  { name: 'A: div=1.05, floor=0.32', divisor: 1.05, floor: 0.32 },
  { name: 'B: div=1.0, floor=0.35', divisor: 1.0, floor: 0.35 },
  { name: 'C: div=0.95, floor=0.35', divisor: 0.95, floor: 0.35 },
  { name: 'D: div=0.9, floor=0.4', divisor: 0.9, floor: 0.4 },
  { name: 'E: div=1.0, floor=0.3', divisor: 1.0, floor: 0.3 },
];

for (const exp of experiments) {
  applyPreset(exp.divisor, exp.floor);
  const m50 = measure('medium', 50, 50);
  const m70 = measure('medium', 70, 30);
  const favOk = m70.favWinRate >= 0.63 && m70.favWinRate <= 0.68 ? '✓' : '✗';
  const undOk = m70.undWinRate >= 0.13 && m70.undWinRate <= 0.17 ? '✓' : '✗';
  console.log(`${exp.name}:`);
  console.log(`  50/50: goals=${m50.goalsPerMatch.toFixed(2)} | shot→goal=${(m50.shotToGoal*100).toFixed(1)}% | goal/on-target=${(m50.goalGivenOnTarget*100).toFixed(1)}%`);
  console.log(`  70/30: fav=${(m70.favWinRate*100).toFixed(1)}% ${favOk} | und=${(m70.undWinRate*100).toFixed(1)}% ${undOk} | goals=${m70.goalsPerMatch.toFixed(2)}`);
}

restorePresets();

console.log('\n=== High preset tuning: need 30/70 goals < 3.2 ===');
const highTests = [
  { name: 'high: div=1.08, floor=0.31', divisor: 1.08, floor: 0.31 },
  { name: 'high: div=1.05, floor=0.32', divisor: 1.05, floor: 0.32 },
  { name: 'high: div=1.1, floor=0.31', divisor: 1.1, floor: 0.31 },
];

for (const t of highTests) {
  GOAL_RATE_PRESETS.high.goalDivisor = t.divisor;
  GOAL_RATE_PRESETS.high.goalChanceFloor = t.floor;
  
  const m50 = measure('high', 50, 50);
  const m70 = measure('high', 70, 30);
  const m30 = measure('high', 30, 70);
  const favOk = m70.favWinRate >= 0.63 && m70.favWinRate <= 0.68 ? '✓' : '✗';
  const undOk = m70.undWinRate >= 0.13 && m70.undWinRate <= 0.17 ? '✓' : '✗';
  console.log(`${t.name}:`);
  console.log(`  50/50: goals=${m50.goalsPerMatch.toFixed(2)} | shot→goal=${(m50.shotToGoal*100).toFixed(1)}%`);
  console.log(`  70/30: fav=${(m70.favWinRate*100).toFixed(1)}% ${favOk} | und=${(m70.undWinRate*100).toFixed(1)}% ${undOk} | goals=${m70.goalsPerMatch.toFixed(2)}`);
  console.log(`  30/70: goals=${m30.goalsPerMatch.toFixed(2)} (need < 3.2) ${m30.goalsPerMatch < 3.2 ? '✓' : '✗'}`);
}

restorePresets();

