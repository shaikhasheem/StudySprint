import React, {useEffect, useImperativeHandle, useRef, useState} from 'react';
import SubjectPicker from './SubjectPicker.jsx';
import {focusElapsed, focusMinutes, localDate, normalizeSession, validTopic, validateEntry} from './planner.js';

export default function Timer({onClose,onSave,onReview,timerRef,sessions,subject,duration=25}) {
  const [topic,setTopic]=useState(subject||'');
  const [confidence,setConfidence]=useState(3);
  const [elapsed,setElapsed]=useState(0),[running,setRunning]=useState(false),[started,setStarted]=useState(false);
  const [error,setError]=useState('');
  const clock=useRef({accumulated:0,startedAt:null,saved:false});
  const limit=duration*60000;
  const current=()=>focusElapsed(clock.current.accumulated,clock.current.startedAt,Date.now(),limit);
  const draftFor=ms=>({date:localDate(),subject:topic,minutes:focusMinutes(ms),confidence});
  function finish(ms) {
    if(clock.current.saved) return;
    clock.current.accumulated=ms; clock.current.startedAt=null;
    setElapsed(ms); setRunning(false);
    if(!ms) {onClose();return;}
    const draft=draftFor(ms), errors=validateEntry(draft,sessions);
    if(Object.keys(errors).length) {setError(Object.values(errors)[0]);return;}
    clock.current.saved=true;
    onSave(normalizeSession(draft));
  }
  useImperativeHandle(timerRef,()=>({requestClose:()=>started?finish(current()):onClose()}));
  useEffect(()=>{
    if(!running) return;
    const tick=()=>{
      const ms=current(); setElapsed(ms);
      if(ms>=limit) finish(limit);
    };
    const id=setInterval(tick,250);
    return ()=>clearInterval(id);
  },[running]);
  function toggle() {
    if(running) {
      const ms=current();
      if(ms>=limit) {finish(limit);return;}
      clock.current.accumulated=ms;clock.current.startedAt=null;
      setElapsed(ms);setRunning(false);return;
    }
    if(!validTopic(topic)) {setError('Enter a recognizable subject before starting.');return;}
    setError('');clock.current.startedAt=Date.now();setStarted(true);setRunning(true);
  }
  const seconds=Math.ceil(Math.max(0,limit-elapsed)/1000);
  return <div className="timer focus-timer">
    {!started ? <><SubjectPicker value={topic} onChange={setTopic} sessions={sessions} error={false}/>
      <fieldset><legend>Confidence</legend><div className="rating">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-pressed={confidence===n} className={confidence===n?'selected':''} onClick={()=>setConfidence(n)}>{n}</button>)}</div></fieldset></> : <p className="muted">Focus on {topic}</p>}
    <div className="timer-time" role="timer" aria-label={`${Math.floor(seconds/60)} minutes ${seconds%60} seconds remaining`}>{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</div>
    <p className="muted">Time is saved to this subject when you stop or finish. Partial minutes round up.</p>
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="actions"><button className="primary" onClick={toggle}>{running?'Pause':started?'Resume':'Start'}</button>
      {started&&<button className="secondary" onClick={()=>finish(current())}>Stop &amp; save</button>}</div>
    {error&&elapsed>0&&<button className="text-btn" onClick={()=>onReview(draftFor(elapsed))}>Review session</button>}
    <button className="text-btn" onClick={()=>started?finish(current()):onClose()}>{started?'Close and save':'Close timer'}</button>
  </div>;
}
