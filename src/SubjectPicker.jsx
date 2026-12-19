import React, {useEffect, useRef, useState} from 'react';
import {STUDY_TOPICS, validTopic} from './planner.js';

export default function SubjectPicker({value, onChange, sessions, error}) {
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(-1);
  const input=useRef(null);
  const list=useRef(null);
  const query=value.trim().toLocaleLowerCase();
  const all=[...new Map([...sessions.map(s=>s.subject),...STUDY_TOPICS]
    .map(s=>[s.toLocaleLowerCase(),s])).values()];
  const matches=all.filter(s=>s.toLocaleLowerCase().includes(query)).slice(0,10);
  const custom=value.trim();
  const options=custom && validTopic(custom) && !matches.some(s=>s.toLocaleLowerCase()===query)
    ? [...matches,custom] : matches;
  useEffect(()=>{
    if(open && active>=0) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({block:'nearest'});
  },[open,active]);
  function choose(topic) {
    onChange(topic);
    input.current?.focus();
    setOpen(false);
    setActive(-1);
  }
  function keyDown(e) {
    if(e.key==='Escape' && open) {
      e.preventDefault(); e.stopPropagation(); setOpen(false); setActive(-1);
    } else if((e.key==='ArrowDown' || e.key==='ArrowUp') && options.length) {
      e.preventDefault(); setOpen(true);
      setActive(i=>e.key==='ArrowDown' ? Math.min(i+1,options.length-1) : Math.max(i-1,0));
    } else if(e.key==='Enter' && open && active>=0 && options[active]) {
      e.preventDefault(); choose(options[active]);
    }
  }
  return <div className="subject-picker" onBlur={e=>{
    if(!e.currentTarget.contains(e.relatedTarget)){setOpen(false);setActive(-1);}
  }}>
    <label htmlFor="subject-topic">Subject or topic</label>
    <div className="subject-input">
      <input id="subject-topic" ref={input} type="text" role="combobox" autoComplete="off"
        aria-autocomplete="list" aria-expanded={open} aria-controls="subject-options"
        aria-activedescendant={open && active>=0 ? 'subject-option-'+active : undefined}
        aria-invalid={!!error} aria-describedby={error?'subject-help subject-error':'subject-help'}
        maxLength={60} placeholder="Type any subject or topic" value={value}
        onFocus={()=>setOpen(true)} onKeyDown={keyDown}
        onChange={e=>{onChange(e.target.value);setOpen(true);setActive(-1);}}/>
      <button type="button" className="subject-toggle" aria-label={open?'Hide subject suggestions':'Show subject suggestions'}
        aria-expanded={open} onMouseDown={e=>e.preventDefault()}
        onClick={()=>{input.current?.focus();setOpen(!open);setActive(-1);}}>
        <span aria-hidden="true">⌄</span>
      </button>
    </div>
    {open && <div id="subject-options" className="subject-options" role="listbox" aria-label="Subject suggestions" ref={list}>
      {options.map((topic,i)=><div key={topic} id={'subject-option-'+i} role="option"
        aria-selected={active===i} data-active={active===i}
        onPointerDown={e=>e.preventDefault()} onClick={()=>choose(topic)}>
        {i>=matches.length ? <>Use “{topic}”</> : topic}
      </div>)}
      {!options.length && <div className="subject-no-results" role="presentation">Type a subject or topic to use it.</div>}
    </div>}
    <small id="subject-help" className="muted">Choose a suggestion or type your own topic.</small>
    {error && <small id="subject-error" className="error">{error}</small>}
  </div>;
}
