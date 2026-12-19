import test from 'node:test';
import assert from 'node:assert/strict';
import {validateEntry, validTopic, studyStreak, shiftDate} from '../src/planner.js';

const today='2026-12-19';
const entry=(over={})=>({id:'new',date:today,subject:'Algebra',minutes:60,confidence:3,...over});

test('new entries are limited to today and the previous six calendar days',()=>{
  assert.deepEqual(validateEntry(entry({date:shiftDate(today,-6)}),[],today),{});
  assert.ok(validateEntry(entry({date:shiftDate(today,-7)}),[],today).date);
  assert.ok(validateEntry(entry({date:shiftDate(today,1)}),[],today).date);
  const legacy=entry({date:shiftDate(today,-20),subject:'Old topic'});
  assert.deepEqual(validateEntry(legacy,[legacy],today,legacy),{});
});

test('subjects and topics support custom names and reject obvious random text',()=>{
  for(const name of ['Algebra','Physics','Maths · Algebra','Computer Science - Python','C++']) assert.ok(validTopic(name));
  for(const name of ['World Religions','Media Studies','Astronomy','C#','AI Ethics','हिन्दी']) assert.ok(validTopic(name),name);
  for(const name of ['sdkjfhiu','djjdsfui','Algebra · djjdsfui','']) assert.equal(validTopic(name),false);
  assert.ok(validateEntry(entry({subject:'sdkjfhiu'}),[],today).subject);
});

test('session and daily limits apply on add and edit',()=>{
  assert.deepEqual(validateEntry(entry({minutes:600}),[],today),{});
  assert.ok(validateEntry(entry({minutes:601}),[],today).minutes);
  const a=entry({id:'a',minutes:600}), b=entry({id:'b',minutes:600}), c=entry({id:'c',minutes:240});
  assert.deepEqual(validateEntry(c,[a,b],today),{});
  assert.ok(validateEntry({...c,minutes:241},[a,b],today).minutes);
  assert.deepEqual(validateEntry({...c,minutes:240},[a,b,c],today,c),{});
  assert.ok(validateEntry({...c,minutes:241},[a,b,c],today,c).minutes);
});

test('streak counts distinct consecutive dates and allows today to be pending',()=>{
  const rows=[0,0,-1,-2,-5,-6].map((d,i)=>entry({id:String(i),date:shiftDate(today,d)}));
  assert.deepEqual(studyStreak(rows,today),{current:3,best:3,studiedToday:true});
  assert.deepEqual(studyStreak(rows.slice(2),today),{current:2,best:2,studiedToday:false});
  assert.deepEqual(studyStreak(rows,shiftDate(today,2)),{current:0,best:3,studiedToday:false});
  assert.deepEqual(studyStreak([],today),{current:0,best:0,studiedToday:false});
});
