'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatchEngine } = require('../js/engine.js');

describe('substitution logic', () => {
  const NEUTRAL = { homeCrowdSupport: 0, homeMorale: 2, awayMorale: 2, homeTactics: 1, awayTactics: 1 };

  test('subCount starts at 0', () => {
    const e = createMatchEngine(NEUTRAL);
    assert.equal(e.state.subCount, 0);
  });

  test('maxSubs defaults to 5', () => {
    const e = createMatchEngine(NEUTRAL);
    assert.equal(e.state.maxSubs, 5);
  });

  test('substitution reduces available sub count', () => {
    const e = createMatchEngine(NEUTRAL);
    e.kickOff();
    const outPlayer = e.state.homeLineup[0];
    const inPlayer = { name: 'Sub1', position: 'DF', goalWeight: 1 };
    const result = e.substitutePlayer(outPlayer, inPlayer, 'tactical');
    assert.equal(result, true);
    assert.equal(e.state.subCount, 1);
  });

  test('max 5 substitutions allowed', () => {
    const e = createMatchEngine(NEUTRAL);
    e.kickOff();
    for (let i = 0; i < 5; i++) {
      const outPlayer = e.state.homeLineup[0];
      const inPlayer = { name: `Sub${i}`, position: 'DF', goalWeight: 1 };
      assert.equal(e.substitutePlayer(outPlayer, inPlayer, 'tactical'), true);
    }
    const outPlayer = e.state.homeLineup[0];
    const inPlayer = { name: 'Sub6', position: 'DF', goalWeight: 1 };
    assert.equal(e.substitutePlayer(outPlayer, inPlayer, 'tactical'), false);
  });

  test('substitute replaces player in lineup', () => {
    const e = createMatchEngine(NEUTRAL);
    e.kickOff();
    const outPlayer = e.state.homeLineup[0];
    const outName = outPlayer.name;
    const inPlayer = { name: 'SubPlayer', position: 'DF', goalWeight: 2 };
    e.substitutePlayer(outPlayer, inPlayer, 'tactical');
    const names = e.state.homeLineup.map(p => p.name);
    assert.ok(!names.includes(outName), 'Outgoing player should not be in lineup');
    assert.ok(names.includes('SubPlayer'), 'Substitute should be in lineup');
  });

  test('goalWeight is preserved for substitutes', () => {
    const e = createMatchEngine(NEUTRAL);
    e.kickOff();
    const outPlayer = e.state.homeLineup[0];
    const inPlayer = { name: 'HeavyScorer', position: 'FW', goalWeight: 10 };
    e.substitutePlayer(outPlayer, inPlayer, 'tactical');
    const subPlayer = e.state.homeLineup.find(p => p.name === 'HeavyScorer');
    assert.ok(subPlayer);
    assert.equal(subPlayer.goalWeight, 10);
  });

  test('substitution events are logged', () => {
    const e = createMatchEngine(NEUTRAL);
    e.kickOff();
    const outPlayer = e.state.homeLineup[0];
    const inPlayer = { name: 'SubPlayer', position: 'DF', goalWeight: 2 };
    e.substitutePlayer(outPlayer, inPlayer, 'tactical');
    assert.equal(e.state.homeSubEvents.length, 1);
    assert.equal(e.state.homeSubEvents[0].player, outPlayer.name);
    assert.equal(e.state.homeSubEvents[0].incoming, 'SubPlayer');
  });

  test('subCount reflects actual substitutions', () => {
    const e = createMatchEngine(NEUTRAL);
    e.kickOff();
    for (let i = 0; i < 3; i++) {
      const outPlayer = e.state.homeLineup[0];
      const inPlayer = { name: `CountSub${i}`, position: 'MF', goalWeight: 3 };
      e.substitutePlayer(outPlayer, inPlayer, 'tactical');
    }
    assert.equal(e.state.subCount, 3);
    assert.equal(e.state.homeSubs, 3);
  });
});
