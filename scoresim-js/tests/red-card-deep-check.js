'use strict';
/** Deep-dive: why does the red card effect seem weak?
 * Check the goal chance formula with and without red card,
 * showing how goalChanceFloor masks the strength reduction.
 */
const { createMatchEngine, conversionStrength, GOAL_RATE_PRESETS } = require('../js/engine.js');

const { high, medium, low } = GOAL_RATE_PRESETS;

function showGoalChance(strength, morale, crowd, divisor, floor, label) {
  const power = conversionStrength(strength) + morale + crowd;
  const raw = power / 100 / (divisor + 0.5); // avg rand = 0.5
  const final = Math.max(floor, raw);
  console.log(`  ${label}: strength=${strength.toFixed(1)}, morale=${morale}, crowd=${crowd}`);
  console.log(`    power = ${power.toFixed(1)}, raw chance = ${(raw*100).toFixed(1)}%, final = ${(final*100).toFixed(1)}% (floor=${floor})`);
  return { raw, final };
}

console.log('=== Goal chance with and without red card (high preset) ===');
console.log(`Preset: divisor=${high.goalDivisor}, floor=${high.goalChanceFloor}`);
console.log('');

// Before red card: strength=50, morale=2, crowd=0
showGoalChance(50, 2, 0, high.goalDivisor, high.goalChanceFloor, 'Before red card (50/2/0)');

// After red card: strength=42.5 (15% reduction), morale range 1.7 to 2.3 (-15% to +5%)
showGoalChance(42.5, 1.7, 0, high.goalDivisor, high.goalChanceFloor, 'After red card morale DOWN 15% (42.5/1.7/0)');
showGoalChance(42.5, 1.9, 0, high.goalDivisor, high.goalChanceFloor, 'After red card morale DOWN 5% (42.5/1.9/0)');
showGoalChance(42.5, 2.1, 0, high.goalDivisor, high.goalChanceFloor, 'After red card morale UP 5% (42.5/2.1/0)');

console.log('\n=== With LOW preset (floor=0.225) ===');
console.log(`Preset: divisor=${low.goalDivisor}, floor=${low.goalChanceFloor}`);
showGoalChance(50, 2, 0, low.goalDivisor, low.goalChanceFloor, 'Before red card');
showGoalChance(45.5, 1.7, 0, low.goalDivisor, low.goalChanceFloor, 'After red card');

console.log('\n=== What if floor was removed (0.0) ===');
showGoalChance(50, 2, 0, high.goalDivisor, 0, 'Before red card (no floor)');
showGoalChance(45.5, 1.7, 0, high.goalDivisor, 0, 'After red card (no floor)');

console.log('\n=== What if strength reduction was 20% instead of 9% ===');
showGoalChance(50, 2, 0, high.goalDivisor, high.goalChanceFloor, 'Before red card');
showGoalChance(40, 1.7, 0, high.goalDivisor, high.goalChanceFloor, 'After 20% reduction (40/1.7/0)');

console.log('\n=== What if morale penalty was 25% instead of 15% ===');
showGoalChance(50, 2, 0, high.goalDivisor, high.goalChanceFloor, 'Before red card');
showGoalChance(45.5, 1.5, 0, high.goalDivisor, high.goalChanceFloor, 'After 25% morale down (45.5/1.5/0)');

console.log('\n=== Combined: 20% strength + 25% morale + no floor ===');
showGoalChance(50, 2, 0, high.goalDivisor, 0, 'Before red card');
showGoalChance(40, 1.5, 0, high.goalDivisor, 0, 'After combined (40/1.5/0, no floor)');
