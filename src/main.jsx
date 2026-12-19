import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {STORAGE_KEY, MAX_WEEKLY_GOAL, MAX_SESSION_MINUTES, STUDY_TOPICS, validGoal, localDate, shiftDate, validateEntry, normalizeSession, metrics, studyStreak, filterHistory, demoSessions, readState, writeState, formatNumber} from './planner.js';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/fraunces/latin-400.css';
import '@fontsource/fraunces/latin-400-italic.css';
import '@fontsource/fraunces/latin-500.css';
import GoalDonut from './GoalDonut.jsx';
import SubjectChart from './SubjectChart.jsx';
import './style.css';

const paths = {
  book:'M4 5.5c3-1.5 5-1.3 8 1v13c-3-2.3-5-2.5-8-1z M12 6.5c3-2.3 5-2.5 8-1v13c-3-1.5-5-1.3-8 1z',
  grid:'M3 3h8v8H3z M14 3h7v8h-7z M3 14h8v7H3z M14 14h7v7h-7z',
  history:'M3 12a9 9 0 1 0 3-6 M3 3v6h6 M12 7v5l3 2',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M9 3h6l1 3 3 1 2 4-2 3v4l-4 3-3-1-3 1-4-3v-4l-2-3 2-4 3-1z',
  plus:'M12 5v14 M5 12h14', clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l4 2',
  target:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11v2',
  chart:'M4 20V4 M4 20h17 M8 16v-5 M13 16V7 M18 16V4',
  spark:'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z',
  bell:'M6 9a6 6 0 0 1 12 0c0 6 3 7 3 8H3c0-1 3-2 3-8z M10 20h4',
  edit:'M4 20l4-1L20 7l-3-3L5 16z M14 7l3 3',
  trash:'M4 7h16 M9 7V4h6v3 M7 7l1 13h8l1-13 M10 10v7 M14 10v7',
  close:'M6 6l12 12 M18 6L6 18', check:'M4 12l5 5L20 6',
  calendar:'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5',
  search:'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M15 15l5 5',
  arrow:'M4 12h15 M14 7l5 5-5 5', play:'M8 4l12 8-12 8z',
  layers:'M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5'
  ,flame:'M12 22c-4.5 0-8-3.2-8-7.5 0-3.4 2.1-6.1 5-8.5 0 3 1.3 4.3 2.5 5.2C13.3 8.5 14 5.5 14 2c4.4 3.8 7 7.8 7 12.5 0 4.3-3.7 7.5-9 7.5z M12 22c-2.4 0-4-1.7-4-4 0-2 1.6-3.7 3.4-5.2 0 2.3 2.6 3.1 2.6 5.5 0 1.7-.8 2.8-2 3.7z'
};
function Icon({name,size=20}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

function Timer({onClose,subject,duration=25}) {
  const [seconds,setSeconds]=useState(duration*60),[running,setRunning]=useState(false);
  const deadline=useRef(0);
  useEffect(()=>{
    if(!running) return;
    const id=setInterval(()=>{
      const left=Math.max(0,Math.ceil((deadline.current-Date.now())/1000));
      setSeconds(left); if(!left) setRunning(false);
    },250);
    return ()=>clearInterval(id);
  },[running]);
  const toggle=()=>{if(running){setRunning(false);}else{const n=seconds||duration*60;setSeconds(n);deadline.current=Date.now()+n*1000;setRunning(true);}};
  return <div className="timer"><p className="muted">{subject?'Focus on '+subject:'A 25-minute focus session'}</p>
    <div className="timer-time">{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</div>
    <p>{seconds===0?'Focus session complete. Log it when you are ready.':'Keep this tab open while the timer runs.'}</p>
    <div className="actions"><button className="secondary" onClick={()=>{setRunning(false);setSeconds(duration*60);}}>Reset</button><button className="primary" onClick={toggle}>{running?'Pause':seconds===duration*60?'Start':'Resume'}</button></div>
    <button className="text-btn" onClick={onClose}>Close timer</button>
  </div>;
}
function App() {
  const [loaded]=useState(initial);
  const [state,setState]=useState(loaded.state);
  const [warning,setWarning]=useState(loaded.error);
  const [page,setPage]=useState('Overview');
  const [modal,setModal]=useState(null);
  const [toast,setToast]=useState('');
  const [today,setToday]=useState(localDate());
  const toastTimer=useRef(null);
  useEffect(()=>{
    try {if(!localStorage.getItem(STORAGE_KEY)) writeState(localStorage,loaded.state);}catch{}
    const id=setInterval(()=>setToday(localDate()),30000);
    return ()=>{clearInterval(id);clearTimeout(toastTimer.current);};
  },[]);
  const notify=msg=>{setToast(msg);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3500);};
  const commit=next=>{
    setState(next);
    try {setWarning(writeState(localStorage,next));} catch {setWarning('Browser storage is unavailable. Changes may not persist.');}
  };
  const close=()=>setModal(null);
  const saveSession=s=>{
    if(modal?.session) commit({...state,sessions:state.sessions.map(x=>x.id===s.id?{...s,updatedAt:Date.now()}:x)});
    else commit({...state,sessions:[...state.sessions,{...s,id:globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random(),createdAt:Date.now()}]});
    notify(modal?.session?'Session updated':'Session saved');close();
  };
  const m=metrics(state.sessions,state.goal,today);
  const streak=studyStreak(state.sessions,today);
  const loadDemo=()=>{
    const existing=state.sessions.filter(s=>!s.demo);
    const samples=demoSessions(today).map(s=>({...s,id:s.id+'-'+Date.now()}));
    commit({...state,sessions:[...existing,...samples]});close();notify('Demo sessions loaded');
  };
  const nav=[['Overview','grid'],['Study History','history'],['Settings','settings']];
  const date=new Date(today+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Icon name="book" size={25}/></div><div>StudySprint<small>STUDY PLANNER</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Main navigation">{nav.map(([label,icon])=><button key={label} className={page===label?'nav-item active':'nav-item'} onClick={()=>setPage(label)} aria-current={page===label?'page':undefined}><Icon name={icon}/><span>{label}</span></button>)}</nav>
      <div className="sidebar-footer"><div className="footer-icon"><Icon name="spark" size={18}/></div><div>Study workspace<small>Saved on this device</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="top-title">Hello, learner </div><div className="date"><Icon name="calendar" size={15}/> {date}</div>
        {state.sessions.some(s=>s.demo)&&<button className="demo-indicator" onClick={()=>setModal({type:'demo'})}>Demo data · Manage</button>}</div>
        <button className="primary log-btn" onClick={()=>setModal({type:'session'})}><Icon name="plus" size={19}/> Log session</button></header>
      {warning&&<div className="warning" role="alert">{warning}</div>}
      {page==='Overview'&&<><Dashboard state={state} m={m} streak={streak} onGoal={()=>setModal({type:'goal'})} onTimer={()=>setModal({type:'timer'})} onDemo={()=>setModal({type:'demo'})}/>
        <div className="history-preview"><History sessions={state.sessions} onEdit={s=>setModal({type:'session',session:s})} onDelete={s=>setModal({type:'delete',session:s})}/></div></>}
      {page==='Study History'&&<><div className="page-heading"><div className="eyebrow">WORKSPACE</div><h1>Study history</h1><p className="muted">Review and manage your saved sessions.</p></div><History sessions={state.sessions} onEdit={s=>setModal({type:'session',session:s})} onDelete={s=>setModal({type:'delete',session:s})}/></>}
      {page==='Settings'&&<><div className="page-heading"><div className="eyebrow">WORKSPACE</div><h1>Settings</h1><p className="muted">Manage your study goal and demo data.</p></div>
        <section className="card settings-card"><h2>Weekly study goal</h2><p className="muted">{formatNumber(state.goal)} hours over the last seven days</p><button className="secondary" onClick={()=>setModal({type:'goal'})}>Edit goal</button></section>
        <section className="card settings-card"><h2>Fictional demo data</h2><p className="muted">Load sample sessions or remove only the demo records.</p><button className="secondary" onClick={()=>setModal({type:'demo'})}>Manage demo data</button></section>
      </>}
    </main>
    {modal?.type==='session'&&<Modal title={modal.session?'Edit session':'Log a study session'} onClose={close}><SessionForm session={modal.session} sessions={state.sessions} onSave={saveSession} onClose={close}/></Modal>}
    {modal?.type==='goal'&&<Modal title="Set weekly goal" onClose={close}><GoalForm goal={state.goal} onClose={close} onSave={goal=>{commit({...state,goal});close();notify('Weekly goal updated');}}/></Modal>}
    {modal?.type==='delete'&&<Modal title="Delete this session?" onClose={close}><p>Remove the {modal.session.subject} session from {modal.session.date}?</p><div className="actions"><button className="secondary" onClick={close}>Cancel</button><button className="delete-btn" onClick={()=>{commit({...state,sessions:state.sessions.filter(s=>s.id!==modal.session.id)});close();notify('Session deleted');}}>Delete session</button></div></Modal>}
    {modal?.type==='demo'&&<Modal title="Manage demo data" onClose={close}><p>Load fictional sessions to explore the dashboard. Loading replaces only existing demo sessions.</p><div className="actions">
      {state.sessions.some(s=>s.demo)&&<button className="secondary" onClick={()=>{commit({...state,sessions:state.sessions.filter(s=>!s.demo)});close();notify('Demo sessions removed');}}>Remove demo</button>}
      <button className="primary" onClick={loadDemo}>Load demo data</button></div></Modal>}
    {modal?.type==='timer'&&<Modal title="Focus timer" onClose={close}><Timer subject={m.coach?.subject} duration={m.coach?.duration||25} onClose={close}/></Modal>}
    {toast&&<div className="toast" role="status"><Icon name="check" size={17}/> {toast}</div>}
  </div>;
}

const initial = () => {
  try {
    if (localStorage.getItem(STORAGE_KEY) === null) return {state:{sessions:demoSessions(),goal:10},error:''};
    return readState(localStorage);
  } catch { return {state:{sessions:[],goal:10},error:'Browser storage is unavailable.'}; }
};
function Modal({title,onClose,children}) {
  const ref = useRef(null);
  useEffect(() => { const d=ref.current; d.showModal(); return () => d.close(); },[]);
  return <dialog ref={ref} aria-label={title} onCancel={onClose} onClick={e=>{if(e.target===ref.current) onClose();}}>
    <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close dialog"><Icon name="close"/></button></div>{children}
  </dialog>;
}
function SessionForm({session,sessions,onSave,onClose}) {
  const [form,setForm]=useState(session || {date:localDate(),subject:'',minutes:'',confidence:3});
  const [errors,setErrors]=useState({});
  const change=(k,v)=>setForm(f=>({...f,[k]:v}));
  const submit=e=>{e.preventDefault(); const errs=validateEntry(form,sessions,localDate(),session); setErrors(errs); if(!Object.keys(errs).length) onSave(normalizeSession(form));};
  return <form onSubmit={submit} noValidate className="form">
    <label>Session date<input type="date" value={form.date} min={session?.date<shiftDate(localDate(),-6)?session.date:shiftDate(localDate(),-6)} max={localDate()} onChange={e=>change('date',e.target.value)} aria-invalid={!!errors.date}/></label>
    {errors.date && <small className="error">{errors.date}</small>}
    <label>Subject or topic<input list="study-topics" value={form.subject} maxLength="60" placeholder="e.g. Algebra" onChange={e=>change('subject',e.target.value)} aria-invalid={!!errors.subject}/></label>
    <datalist id="study-topics">{STUDY_TOPICS.map(topic=><option key={topic} value={topic}/>)}</datalist>
    <small className="muted">Choose a listed subject or topic. You can combine them, such as Maths · Algebra.</small>
    {errors.subject && <small className="error">{errors.subject}</small>}
    <label>Minutes studied<input type="number" min="1" max={MAX_SESSION_MINUTES} step="1" placeholder="e.g. 45" value={form.minutes} onChange={e=>change('minutes',e.target.value)} aria-invalid={!!errors.minutes}/></label>
    <small className="muted">Up to 10 hours per session and 24 hours per day.</small>
    {errors.minutes && <small className="error">{errors.minutes}</small>}
    <fieldset><legend>Confidence</legend><div className="rating">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-pressed={Number(form.confidence)===n} className={Number(form.confidence)===n?'selected':''} onClick={()=>change('confidence',n)}>{n}</button>)}</div><small>1 = need revision · 5 = very confident</small></fieldset>
    {errors.confidence && <small className="error">{errors.confidence}</small>}
    <div className="actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" type="submit">{session?'Save changes':'Save session'}</button></div>
  </form>;
}
function GoalForm({goal,onSave,onClose}) {
  const [value,setValue]=useState(String(goal)); const [error,setError]=useState('');
  return <form className="form" noValidate onSubmit={e=>{e.preventDefault(); const n=Number(value); if(!validGoal(value)){setError('Enter a goal greater than 0 and at most '+MAX_WEEKLY_GOAL+' hours.');return;} onSave(n);}}>
    <label>Weekly goal (hours)<input type="number" min="0" max={MAX_WEEKLY_GOAL} step="any" value={value} onChange={e=>setValue(e.target.value)}/></label>
    {error&&<small className="error">{error}</small>}<div className="actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save goal</button></div>
  </form>;
}
function History({sessions,onEdit,onDelete,compact=false}) {
  const [filters,setFilters]=useState({search:'',subject:'',start:'',end:''});
  const subjects=[...new Set(sessions.map(s=>s.subject))].sort();
  const rows=filterHistory(sessions,filters);
  const change=(k,v)=>setFilters(f=>({...f,[k]:v}));
  return <section className="card history-card">
    <div className="section-head"><div><div className="eyebrow">YOUR LOG</div><h2>Study history</h2></div><span className="count">{rows.length} {rows.length===1?'session':'sessions'}</span></div>
    <div className="filters">
      <label className="search-field"><span>Search</span><div className="input-icon"><Icon name="search" size={17}/><input placeholder="Search subjects" value={filters.search} onChange={e=>change('search',e.target.value)}/></div></label>
      <label><span>Subject</span><select value={filters.subject} onChange={e=>change('subject',e.target.value)}><option value="">All subjects</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></label>
      <label><span>From</span><input type="date" value={filters.start} max={filters.end||undefined} onChange={e=>change('start',e.target.value)}/></label>
      <label><span>To</span><input type="date" value={filters.end} min={filters.start||undefined} onChange={e=>change('end',e.target.value)}/></label>
      <button className="text-btn" onClick={()=>setFilters({search:'',subject:'',start:'',end:''})}>Clear filters</button>
    </div>
    {rows.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Subject</th><th>Minutes</th><th>Confidence</th><th>Actions</th></tr></thead><tbody>{rows.map(s=><tr key={s.id}>
      <td data-label="Date">{s.date}</td><td data-label="Subject"><strong className="key-detail">{s.subject}</strong>{s.demo&&<span className="demo-tag">Demo</span>}</td><td data-label="Minutes"><span className="key-detail">{s.minutes} min</span></td><td data-label="Confidence"><span className="key-detail">{s.confidence} / 5</span></td>
      <td data-label="Actions"><div className="row-actions"><button className="icon-btn" onClick={()=>onEdit(s)} aria-label={'Edit '+s.subject}><Icon name="edit" size={17}/></button><button className="icon-btn danger" onClick={()=>onDelete(s)} aria-label={'Delete '+s.subject}><Icon name="trash" size={17}/></button></div></td>
    </tr>)}</tbody></table></div> : <p className="empty">No matching sessions. Log a session or clear your filters.</p>}
  </section>;
}
function Dashboard({state,m,streak,onGoal,onTimer,onDemo}) {
  return <>
    <section className="hero">
      <div className="hero-copy"><div className="hero-label"><span className="hero-rule"/> LEARNING DASHBOARD</div>
        <h1>Your study <em>overview</em></h1><p>Your progress, priorities and next study session in one place.</p>
      </div>
      <GoalDonut hours={m.hours} goal={state.goal} percent={m.percent} remaining={m.remaining} onEdit={onGoal}/>
    </section>
    <section className="metrics" aria-label="Study metrics">
      <article className="card metric"><div className="metric-icon violet"><Icon name="clock"/></div><div className="metric-label">Study time</div><div className="metric-value key-detail">{formatNumber(m.hours)} <span>hrs</span></div><div className="muted">Last 7 days</div></article>
      <article className="card metric"><div className="metric-icon amber"><Icon name="layers"/></div><div className="metric-label">Needs revision</div><div className="metric-value subject-value key-detail">{m.weakest?.subject||'—'}</div><div className="muted">{m.weakest?<><span className="key-detail">{formatNumber(m.weakest.confidence)} / 5</span> confidence</>:'No recent sessions'}</div></article>
      <article className="card metric streak-card"><div className="metric-icon amber"><Icon name="flame"/></div><div className="metric-label">Study streak</div><div className="metric-value key-detail">{streak.current} <span>{streak.current===1?'day':'days'}</span></div><div className="muted">{streak.studiedToday?'Studied today':streak.current?'Log today to keep it going':'Log a session to start'} · Best {streak.best} {streak.best===1?'day':'days'}</div></article>
    </section>
    <div className="insight-grid">
      <section className="card chart-card"><div className="section-head"><div><div className="eyebrow">TIME BREAKDOWN</div><h2>Study by subject</h2></div><div className="metric-icon violet"><Icon name="chart"/></div></div>
        <p className="muted">Minutes in the last 7 days</p>
        <SubjectChart subjects={m.subjects}/>
      </section>
      <div className="insight-side">
        <section className="card reminders"><div className="section-head"><div><div className="eyebrow">STAY ON TRACK</div><h2>Smart reminders</h2></div><div className="metric-icon teal"><Icon name="bell"/></div></div>
          <div className="notice"><span className="notice-dot"/><p>{m.remaining>0?<>You have <span className="key-detail">{formatNumber(m.remaining)} hours left</span> to reach your weekly goal.</>:<>You <span className="key-detail">reached your weekly study goal</span>. Great work!</>}</p></div>
          <div className="notice warm"><span className="notice-dot"/><p>{m.inactive.length?<>You haven’t studied <span className="key-detail">{m.inactive[0].subject}</span> for <span className="key-detail">{m.inactive[0].days} days</span>. Time to revise!</>:m.weakest?'Your recent subjects are up to date. Keep reviewing regularly.':'Log a session to get revision reminders.'}</p></div>
        </section>
        <section className="coach"><div className="coach-title"><Icon name="spark" size={18}/> Study coach</div><h3>{m.coach?<>Next up · <span className="key-detail">{m.coach.subject}</span></>:'Plan your next session'}</h3>
          <p>{m.coach?<>Try <span className="key-detail">{m.coach.duration} minutes</span> of revision. {m.coach.days>=3?<>It has been <span className="key-detail">{m.coach.days} days</span> since your last session.</>:m.coach.confidence!==null?<>Your recent confidence is <span className="key-detail">{formatNumber(m.coach.confidence)}/5</span>.</>:'Review this subject to build confidence.'}</>:'Add study sessions to get a personalized recommendation.'}</p>
          <button className="coach-btn" onClick={onTimer}><Icon name="play" size={14}/> Focus timer</button>
        </section>
      </div>
    </div>
    {state.sessions.some(s=>s.demo)&&<div className="demo-note"><span>Viewing fictional demo sessions. You can remove them anytime.</span><button className="text-btn" onClick={onDemo}>Manage demo data</button></div>}
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);

