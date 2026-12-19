import React, {useState} from 'react';

const palette=['#273dc5','#7760bb','#b18420','#397e77','#bc604b'];

function slicePath(start,end) {
  const point=angle=>[90+76*Math.cos(angle),90+76*Math.sin(angle)];
  const [x1,y1]=point(start), [x2,y2]=point(end);
  return `M 90 90 L ${x1} ${y1} A 76 76 0 ${end-start>Math.PI?1:0} 1 ${x2} ${y2} Z`;
}

export default function SubjectChart({subjects}) {
  const [selected,setSelected]=useState(null);
  const [hovered,setHovered]=useState(null);
  const total=subjects.reduce((sum,s)=>sum+s.minutes,0);
  if(!total) return <p className="empty">Your subject chart will appear after you log a session.</p>;
  let angle=-Math.PI/2;
  const slices=subjects.map((s,i)=>{
    const start=angle;
    angle+=s.minutes/total*Math.PI*2;
    const share=s.minutes/total*100;
    return {...s,start,end:angle,color:palette[i]||`hsl(${(i*137.508+205)%360} 48% 42%)`,percent:share<.1?'<0.1':Number(share.toFixed(1))};
  });
  const candidate=hovered??selected;
  const active=slices.some(s=>s.subject===candidate)?candidate:null;
  return <div className="subject-visual">
    <svg className="subject-pie" viewBox="0 0 180 180" role="img" aria-label={'Study time by subject: '+slices.map(s=>`${s.subject}, ${s.minutes} minutes`).join('; ')} onMouseLeave={()=>setHovered(null)}>
      {slices.map((s,i)=>{
        const props={fill:s.color,opacity:active===null||active===s.subject?1:.35,onMouseEnter:()=>setHovered(s.subject),className:'pie-slice'};
        return slices.length===1?<circle key={s.subject} cx="90" cy="90" r="76" {...props}/>:<path key={s.subject} d={slicePath(s.start,s.end)} {...props}/>;
      })}
    </svg>
    <div className="subject-legend" aria-label="Subject chart legend">
      {slices.map(s=><button key={s.subject} type="button" className="legend-item" aria-pressed={selected===s.subject}
        onMouseEnter={()=>setHovered(s.subject)} onMouseLeave={()=>setHovered(null)} onFocus={()=>setHovered(s.subject)} onBlur={()=>setHovered(null)}
        onClick={()=>setSelected(selected===s.subject?null:s.subject)}>
        <span className="legend-swatch" style={{background:s.color}}/>
        <span className="legend-name key-detail">{s.subject}</span><span className="legend-value">{s.minutes} min · {s.percent}%</span>
      </button>)}
    </div>
  </div>;
}
