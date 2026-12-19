import test from 'node:test';
import assert from 'node:assert/strict';
import {focusElapsed, focusMinutes} from '../src/planner.js';

test('focus time excludes pauses and stops at the planned duration',()=>{
  const limit=25*60000;
  assert.equal(focusElapsed(0,1000,181000,limit),180000);
  assert.equal(focusElapsed(180000,null,900000,limit),180000);
  assert.equal(focusElapsed(180000,900000,960000,limit),240000);
  assert.equal(focusElapsed(240000,960000,9999999,limit),limit);
  assert.equal(focusElapsed(0,1000,900,limit),0);
});

test('early stops and completed timers produce loggable whole minutes',()=>{
  assert.equal(focusMinutes(0),0);
  assert.equal(focusMinutes(1),1);
  assert.equal(focusMinutes(120000),2);
  assert.equal(focusMinutes(180000),3);
  assert.equal(focusMinutes(181000),4);
  assert.equal(focusMinutes(25*60000),25);
});
