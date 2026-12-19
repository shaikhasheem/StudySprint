import React, {useEffect, useId, useRef, useState} from 'react';
import {formatNumber} from './planner.js';

export default function GoalDonut({hours, goal, percent, remaining, onEdit}) {
  const gradientId=useId();
  const displayed=percent>=100?100:Math.floor(percent);
  const [animated,setAnimated]=useState(0);
  const current=useRef(0);
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0;
    const animate=()=>{
      cancelAnimationFrame(frame);
      const start=current.current;
      if(motion.matches){current.current=percent;setAnimated(percent);return;}
      let started;
      const tick=time=>{
        if(started===undefined) started=time;
        const t=Math.min(1,(time-started)/(start===0?1350:850));
        const eased=1-Math.pow(1-t,3);
        const value=start+(percent-start)*eased;
        current.current=value;setAnimated(value);
        if(t<1) frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    };
    animate();
    motion.addEventListener('change',animate);
    return ()=>{cancelAnimationFrame(frame);motion.removeEventListener('change',animate);};
  },[percent]);
  const angle=animated/100*Math.PI*2;
  const tip={x:60+49*Math.cos(angle),y:60+49*Math.sin(angle)};
  return <section className="goal-visual" aria-label="Weekly study goal">
    <div className="donut" role="progressbar" aria-label="Weekly study goal progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={displayed} aria-valuetext={formatNumber(hours)+' of '+formatNumber(goal)+' hours'}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#273dc5"/><stop offset="100%" stopColor="#6574e8"/></linearGradient></defs>
        {Array.from({length:24},(_,i)=><line key={i} className="donut-tick" x1="60" y1="1" x2="60" y2="4" transform={'rotate('+i*15+' 60 60)'}/>)}
        <circle className="donut-track" cx="60" cy="60" r="49"/>
        <circle className="donut-fill" cx="60" cy="60" r="49" pathLength="100" stroke={'url(#'+gradientId+')'} style={{strokeDashoffset:100-animated,opacity:animated>0?1:0}}/>
        {animated>0&&animated<100&&<g className="donut-tip"><circle cx={tip.x} cy={tip.y} r="7"/><circle cx={tip.x} cy={tip.y} r="2.3"/></g>}
      </svg>
      <div className="donut-center"><strong className="key-detail">{Math.floor(animated)}%</strong><span>complete</span></div>
    </div>
    <div className="goal-summary"><div className="eyebrow">WEEKLY GOAL</div>
      <div className="goal-value key-detail">{formatNumber(hours)} / {formatNumber(goal)} hrs</div>
      <p><span className="key-detail">{remaining>0?formatNumber(remaining)+' hrs to go':'Goal reached'}</span></p>
      <button className="text-btn" onClick={onEdit}>Edit goal</button>
    </div>
  </section>;
}
