'use strict';
/** Investigate red card effect on scoring chance.
 * Compares baseline matches (no red card) vs matches with a red card at
 * various minutes, measuring goal expectancy change.
 * Run: node tests/red-card-check.js
 */
const { createMatchEngine, EXPERIMENT } = require('../js/engine.js');
const { mulberry32 } = require('./helpers.js');

const SEED_BASE = 555111222;
const N = 30000; // matches per scenario
const neutral = {
  homeCrowdSupport: 0,
  homeMorale: 2,
  awayMorale: 2,
  homeTactics: 1,
  awayTactics: 1,
};

/**
 * Force a red card for the home team at a given minute by patching simulateShot
 * to intercept fouls/reds, or simpler: just run a normal match but look at
 * matches where a red card occurred at a specific minute. That's hard to control.
 * 
 * Instead: directly call sendOff via the engine internals isn't exposed.
 * So we patch by running matches and checking if reds happen.
 * 
 * Actually simpler approach: run baseline matches, then run matches where we
 * manually reduce strength at a given minute. But engine doesn't expose that.
 * 
 * Best approach: run many matches, identify those with a home red card,
 * record the minute it happened, and compare goals before/after the red.
 * Also compare against baseline matches with no reds at all.
 */
function measureScenario(config, rng, label) {
  let noRedMatches = 0;
  let noRedHomeGoals = 0, noRedAwayGoals = 0;
  let redMatches = 0;
  let redHomeGoals = 0, redAwayGoals = 0;
  let redPreGoals = 0, redPostGoals = 0;
  let redMinuteSum = 0;

  for (let i = 0; i < N; i++) {
    const e = createMatchEngine({ ...neutral, ...config }, mulberry32(SEED_BASE + i * 104729 + 777));
    const s = e.simulateToEnd();
    
    const hadHomeRed = s.homeRedCards > 0;
    const hadAwayRed = s.awayRedCards > 0;
    
    if (!hadHomeRed && !hadAwayRed) {
      noRedMatches++;
      noRedHomeGoals += s.homeGoals;
      noRedAwayGoals += s.awayGoals;
    } else if (hadHomeRed || hadAwayRed) {
      redMatches++;
      if (hadHomeRed) {
        redHomeGoals += s.homeGoals;
        redAwayGoals += s.awayGoals;
        // Find red card minute
        const redMin = s.homeRedEvents.length > 0 ? s.homeRedEvents[0].minute : 0;
        redMinuteSum += redMin;
        // Split goals by before/after red
        let preHome = 0, postHome = 0, preAway = 0, postAway = 0;
        for (const g of s.homeGoalEvents) {
          if (g.minute < redMin) preHome++; else postHome++;
        }
        for (const g of s.awayGoalEvents) {
          if (g.minute < redMin) preAway++; else postAway++;
        }
        redPreGoals += preHome + preAway;
        redPostGoals += postHome + postAway;
      }
      if (hadAwayRed) {
        redHomeGoals += s.homeGoals;
        redAwayGoals += s.awayGoals;
        const redMin = s.awayRedEvents.length > 0 ? s.awayRedEvents[0].minute : 0;
        redMinuteSum += redMin;
        let preHome = 0, postHome = 0, preAway = 0, postAway = 0;
        for (const g of s.homeGoalEvents) {
          if (g.minute < redMin) preHome++; else postHome++;
        }
        for (const g of s.awayGoalEvents) {
          if (g.minute < redMin) preAway++; else postAway++;
        }
        redPreGoals += preHome + preAway;
        redPostGoals += postHome + postAway;
      }
    }
  }

  console.log(`\n=== ${label} ===`);
  console.log(`  No-red matches:   ${noRedMatches}`);
  console.log(`  Red-card matches: ${redMatches}`);
  console.log(`  Red rate:         ${((redMatches/N)*100).toFixed(1)}%`);
  console.log(`  Avg red minute:   ${redMatches>0 ? (redMinuteSum/redMatches).toFixed(0) : 'n/a'}'`);
  console.log(``);
  console.log(`  NO RED - Home goals/match: ${noRedMatches>0 ? (noRedHomeGoals/noRedMatches).toFixed(3) : 'n/a'}`);
  console.log(`  NO RED - Away goals/match: ${noRedMatches>0 ? (noRedAwayGoals/noRedMatches).toFixed(3) : 'n/a'}`);
  console.log(`  NO RED - Total goals/match: ${noRedMatches>0 ? ((noRedHomeGoals+noRedAwayGoals)/noRedMatches).toFixed(3) : 'n/a'}`);
  console.log(``);
  console.log(`  RED    - Home goals/match: ${redMatches>0 ? (redHomeGoals/redMatches).toFixed(3) : 'n/a'}`);
  console.log(`  RED    - Away goals/match: ${redMatches>0 ? (redAwayGoals/redMatches).toFixed(3) : 'n/a'}`);
  console.log(`  RED    - Total goals/match: ${redMatches>0 ? ((redHomeGoals+redAwayGoals)/redMatches).toFixed(3) : 'n/a'}`);
  console.log(``);
  if (redMatches > 0 && noRedMatches > 0) {
    const noRedTotal = (noRedHomeGoals + noRedAwayGoals) / noRedMatches;
    const redTotal = (redHomeGoals + redAwayGoals) / redMatches;
    const diff = redTotal - noRedTotal;
    const pctChange = (diff / noRedTotal) * 100;
    console.log(`  GOAL EXPECTANCY CHANGE: ${diff.toFixed(3)} goals/match (${pctChange.toFixed(1)}%)`);
    console.log(`  Pre-red goals/match:    ${(redPreGoals/redMatches).toFixed(3)}`);
    console.log(`  Post-red goals/match:   ${(redPostGoals/redMatches).toFixed(3)}`);
  }
}

// Run scenarios
measureScenario({ homeStrength: 50, awayStrength: 50, goalRate: 'high' }, null, 'Balanced 50/50, high preset');
measureScenario({ homeStrength: 70, awayStrength: 30, goalRate: 'high' }, null, 'Mismatch 70/30, high preset');
measureScenario({ homeStrength: 50, awayStrength: 50, goalRate: 'medium' }, null, 'Balanced 50/50, medium preset');

console.log('\n\nCurrent sendOff logic:');
console.log('  Strength reduction: 9% (state.homeStrength -= state.homeStrength * 0.09)');
console.log('  Morale adjustment:  ±15% of current morale, randomly +/-');
console.log('  conversionExponent: 1 (linear)');
console.log('\nIssues to consider:');
console.log('  1. Morale can INCREASE after a red card (random +/-) - counter-intuitive');
console.log('  2. Only 9% strength reduction may be too small to feel significant');
console.log('  3. Away side morale adjustment was previously asymmetric (-25%/+5%)');
