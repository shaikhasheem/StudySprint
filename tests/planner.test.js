import test from 'node:test';
import assert from 'node:assert/strict';
import {localDate,validDate,shiftDate,dayDifference,validateSession,normalizeSession,metrics,filterHistory,demoSessions,readState,writeState,STORAGE_KEY,defaultState,validGoal,MAX_WEEKLY_GOAL} from '../src/planner.js';
const today='2026-12-18';
test('weekly goals respect the 70-hour maximum',()=>{
  assert.equal(MAX_WEEKLY_GOAL,70);
  for (const goal of [0,-1,71,Infinity,'']) assert.equal(validGoal(goal),false);
  for (const goal of [0.5,10,70,'70']) assert.equal(validGoal(goal),true);
});
test('older saved goals are capped at 70 hours',()=>{
  const result=readState({getItem:()=>JSON.stringify({sessions:[],goal:100})});
  assert.equal(result.state.goal,70);
  assert.match(result.error,/70-hour/);
});
const session=(over={})=>({id:'a',date:today,subject:'Science',minutes:60,confidence:3,createdAt:1,...over});
test('calendar dates and day boundaries',()=>{
  assert.equal(validDate('2024-02-29'),true);
  for(const d of ['2025-02-29','2026-02-30','2026-13-01','','not a date']) assert.equal(validDate(d),false);
  assert.equal(shiftDate('2026-01-01',-1),'2025-12-31');
  assert.equal(dayDifference('2026-03-09','2026-03-07'),2);
  assert.match(localDate(),/^\d{4}-\d{2}-\d{2}$/);
});
test('valid session and validation failures',()=>{
  assert.deepEqual(validateSession(session(),today),{});
  const e=validateSession(session({date:'2026-02-30',subject:' ',minutes:0,confidence:6}),today);
  assert.deepEqual(Object.keys(e).sort(),['confidence','date','minutes','subject']);
  for(const minutes of [-1,0,'',1.5,Infinity,1441]) assert.ok(validateSession(session({minutes}),today).minutes);
  for(const confidence of [0,6,1.5,'']) assert.ok(validateSession(session({confidence}),today).confidence);
  assert.ok(validateSession(session({date:'2026-12-19'}),today).date);
  assert.deepEqual(normalizeSession({subject:'  Data   Science ',minutes:'30',confidence:'4'}),{subject:'Data Science',minutes:30,confidence:4});
});
test('rolling seven days includes day six and excludes day seven',()=>{
  const m=metrics([session(),session({date:shiftDate(today,-6),minutes:30}),session({date:shiftDate(today,-7),minutes:120})],10,today);
  assert.equal(m.minutes,90);assert.equal(m.hours,1.5);assert.equal(m.remaining,8.5);assert.equal(m.percent,15);
});
test('edit and delete recalculate totals, confidence, alerts and progress',()=>{
  const old=session({date:shiftDate(today,-4),confidence:2});
  const other=session({id:'b',subject:'Maths',confidence:5});
  let m=metrics([old,other],3,today);
  assert.equal(m.weakest.subject,'Science');assert.equal(m.inactive[0].subject,'Science');
  m=metrics([{...old,date:today,minutes:120,confidence:4},other],3,today);
  assert.equal(m.minutes,180);assert.equal(m.remaining,0);assert.equal(m.percent,100);assert.equal(m.inactive.length,0);
  m=metrics([other],3,today);assert.equal(m.minutes,60);assert.equal(m.weakest.subject,'Maths');assert.equal(m.subjects.length,1);
});
test('goal exceeded, empty state and ties',()=>{
  const empty=metrics([],10,today);assert.equal(empty.weakest,null);assert.equal(empty.coach,null);assert.equal(empty.remaining,10);
  const m=metrics([session({minutes:120,subject:'Zebra'}),session({subject:'Algebra'})],1,today);
  assert.equal(m.percent,100);assert.equal(m.remaining,0);assert.equal(m.weakest.subject,'Algebra');
});
test('subject names grouped case-insensitively and confidence averaged per session',()=>{
  const m=metrics([session({subject:'science',confidence:1}),session({subject:'Science',confidence:5})],10,today);
  assert.equal(m.subjects.length,1);assert.equal(m.weakest.confidence,3);
});
test('history search, range, subject, sorting and clear filters',()=>{
  const rows=[session({date:'2026-12-12'}),session({id:'b',subject:'Maths'}),session({id:'c',createdAt:2})];
  assert.deepEqual(filterHistory(rows,{search:'SCI',start:'2026-12-18',end:'2026-12-18'}).map(s=>s.id),['c']);
  assert.equal(filterHistory(rows,{subject:'maths'}).length,1);
  assert.deepEqual(filterHistory(rows,{}).map(s=>s.id),['c','b','a']);
});
test('demo illustrates neglected subject and partial goal',()=>{
  const m=metrics(demoSessions(today),10,today);
  assert.equal(m.hours,6);assert.equal(m.weakest.subject,'Science');assert.equal(m.inactive[0].days,4);
  assert.equal(m.coach.subject,'Science');assert.equal(m.coach.duration,25);
});
test('storage persists and reports unavailable or malformed storage',()=>{
  const data=new Map();const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const state={sessions:[],goal:12};
  assert.equal(writeState(store,state),'');assert.ok(data.has(STORAGE_KEY));assert.deepEqual(readState(store).state,state);
  const fail={getItem(){throw Error()},setItem(){throw Error()}};
  assert.ok(readState(fail).error);assert.ok(writeState(fail,state));
  store.setItem(STORAGE_KEY,'{');assert.deepEqual(readState(store).state,defaultState());
});

