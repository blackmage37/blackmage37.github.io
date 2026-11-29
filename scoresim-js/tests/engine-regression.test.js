'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatchEngine, normaliseStrength } = require('../js/engine.js');
const { mulberry32 } = require('./helpers.js');