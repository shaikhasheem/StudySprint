export const MAX_WEEKLY_GOAL = 70;
export const MAX_SESSION_MINUTES = 600;
export const MAX_DAILY_MINUTES = 1440;
// Focus time is rounded up to the next whole minute for the session log.
export function focusElapsed(accumulated, startedAt, now, durationMs) {
  return Math.min(durationMs, Math.max(0, accumulated + (startedAt === null ? 0 : Math.max(0, now-startedAt))));
}
export function focusMinutes(elapsedMs) {
  return elapsedMs > 0 ? Math.ceil(elapsedMs/60000) : 0;
}
export const STUDY_TOPICS = [
  'Mathematics','Maths','Math','Physics','Chemistry','Biology','Science','English','Hindi','History','Geography','Economics','Computer Science','Computer Studies','Social Studies','Civics','Political Science','Psychology','Sociology','Literature','Art','Music','Business Studies','Accountancy','Statistics','Environmental Science','Computer Programming','Physical Education','Sanskrit','French','Spanish','German','Marathi','Tamil','Telugu','Bengali','Urdu','Philosophy','Commerce','General Knowledge',
  'Algebra','Arithmetic','Geometry','Trigonometry','Calculus','Number Theory','Probability','Linear Algebra','Differential Equations','Matrices','Vectors','Fractions','Decimals','Percentages','Polynomials','Quadratic Equations','Linear Equations','Coordinate Geometry','Mensuration','Integers','Sets','Functions','Limits','Derivatives','Integration','Sequences and Series','Statistics and Probability',
  'Mechanics','Motion','Laws of Motion','Gravitation','Work and Energy','Heat','Thermodynamics','Optics','Light','Sound','Waves','Electricity','Magnetism','Current Electricity','Electrostatics','Modern Physics','Force','Energy',
  'Atoms','Molecules','Atomic Structure','Chemical Bonding','Chemical Reactions','Acids and Bases','Organic Chemistry','Inorganic Chemistry','Physical Chemistry','Periodic Table','Electrochemistry','Carbon Compounds','Solutions',
  'Cells','Cell Biology','Genetics','Human Biology','Human Anatomy','Physiology','Ecology','Evolution','Botany','Zoology','Photosynthesis','Respiration','Reproduction','Microbiology','Biotechnology','Plant Biology',
  'Grammar','Algebra Basics','Reading','Reading Comprehension','Writing','Essay Writing','Creative Writing','Poetry','Prose','Vocabulary','English Literature','Language','Tenses','Sentence Structure',
  'Ancient History','Modern History','World History','Indian History','Political Geography','Physical Geography','Maps','Climate','Indian Constitution','Democracy','Government','Microeconomics','Macroeconomics','Demand and Supply','Financial Accounting',
  'Programming','Python','Java','JavaScript','C Programming','C++','Data Structures','Algorithms','Database Systems','Web Development','Operating Systems','Computer Networks','Artificial Intelligence','Machine Learning','HTML','CSS','Spreadsheets','Logic','Reasoning','Aptitude','Drawing','Music Theory'
];
const topicKey=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const topicKeys=new Set(STUDY_TOPICS.map(topicKey));
export function validTopic(value) {
  const text=String(value??'').normalize('NFKC').trim();
  if(!text || text.length>60) return false;
  const parts=text.split(/\s*[·:/|]\s*|\s+-\s+/);
  return parts.length<=3 && parts.every(part=>{
    if(topicKeys.has(topicKey(part))) return true;
    if(!part || !/^[\p{L}\p{M}\p{N}\s+.#&'’()\-]+$/u.test(part) || !/\p{L}/u.test(part)) return false;
    const words=part.match(/[\p{L}\p{M}]+/gu) || [];
    return words.every(word=>{
      if(/[^\x00-\x7F]/.test(word)) return true;
      if(/^[A-Z]{1,5}$/.test(word)) return true;
      const lower=word.toLowerCase();
      return lower.length>=2 && /[aeiouy]/.test(lower) && !/(.)\1{3}/.test(lower) &&
        (!/[bcdfghjklmnpqrstvwxz]{5}/.test(lower) || /ngths$/.test(lower));
    });
  });
}
export function validGoal(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= MAX_WEEKLY_GOAL;
}
export const STORAGE_KEY = 'studysprint.v1';
export const defaultState = () => ({ sessions: [], goal: 10 });
export function localDate(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
export function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const [y,m,d] = s.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(y,m-1,d); date.setHours(12,0,0,0);
  return y >= 1000 && localDate(date) === s;
}
export function shiftDate(s, amount) {
  const [y,m,d] = s.split('-').map(Number);
  const date = new Date(y,m-1,d,12);
  date.setDate(date.getDate()+amount);
  return localDate(date);
}
export function dayDifference(a,b) {
  const utc = s => { const [y,m,d] = s.split('-').map(Number); return Date.UTC(y,m-1,d); };
  return Math.round((utc(a)-utc(b))/86400000);
}
export function validateSession(s, today = localDate()) {
  const errors = {};
  if (!validDate(s.date)) errors.date = 'Choose a valid calendar date.';
  else if (s.date > today) errors.date = 'A study session cannot be in the future.';
  if (!String(s.subject ?? '').trim()) errors.subject = 'Enter a subject.';
  if (String(s.subject ?? '').trim().length > 60) errors.subject = 'Use 60 characters or fewer.';
  if (!Number.isFinite(Number(s.minutes)) || !Number.isInteger(Number(s.minutes)) || Number(s.minutes) <= 0 || Number(s.minutes) > 1440) errors.minutes = 'Enter a whole number from 1 to 1,440.';
  if (!Number.isInteger(Number(s.confidence)) || Number(s.confidence) < 1 || Number(s.confidence) > 5) errors.confidence = 'Choose a confidence rating from 1 to 5.';
  return errors;
}
// Apply entry limits to new and edited records while retaining older saved history.
export function validateEntry(s, sessions=[], today=localDate(), original=null) {
  const errors=validateSession(s,today);
  if(!errors.date && s.date<shiftDate(today,-6) && s.date!==original?.date)
    errors.date='Choose today or one of the previous 6 days.';
  if(!errors.subject && !validTopic(s.subject) && topicKey(s.subject)!==topicKey(original?.subject))
    errors.subject='Enter a recognizable subject or topic, such as Algebra or World Religions.';
  if(Number(s.minutes)>MAX_SESSION_MINUTES)
    errors.minutes='A session can be at most 600 minutes (10 hours).';
  if(!errors.date && !errors.minutes) {
    const existing=sessions.filter(x=>x.date===s.date && x.id!==original?.id).reduce((sum,x)=>sum+x.minutes,0);
    if(existing+Number(s.minutes)>MAX_DAILY_MINUTES)
      errors.minutes='All sessions on this date must total 24 hours or less.';
  }
  return errors;
}
export function studyStreak(sessions, today=localDate()) {
  const dates=new Set(sessions.filter(s=>validDate(s.date)&&s.date<=today&&s.minutes>0).map(s=>s.date));
  let day=dates.has(today)?today:shiftDate(today,-1), current=0;
  while(dates.has(day)){current++;day=shiftDate(day,-1);}
  let best=0, run=0, previous=null;
  for(const date of [...dates].sort()) {
    run=previous && dayDifference(date,previous)===1?run+1:1;
    best=Math.max(best,run);previous=date;
  }
  return {current,best,studiedToday:dates.has(today)};
}
export function normalizeSession(s) {
  return { ...s, subject: s.subject.trim().replace(/\s+/g,' '), minutes: Number(s.minutes), confidence: Number(s.confidence) };
}
export function metrics(sessions, goal, today = localDate()) {
  const start = shiftDate(today,-6);
  const week = sessions.filter(s => s.date >= start && s.date <= today);
  const groups = new Map();
  const latest = new Map();
  for (const s of sessions.filter(s => s.date <= today)) {
    const key = s.subject.toLowerCase();
    const old = latest.get(key);
    if (!old || s.date > old.date) latest.set(key,s);
  }
  for (const s of week) {
    const key = s.subject.toLowerCase();
    if (!groups.has(key)) groups.set(key,{ subject:s.subject, minutes:0, confidenceSum:0, count:0 });
    const g = groups.get(key);
    g.minutes += s.minutes; g.confidenceSum += s.confidence; g.count++;
  }
  const subjects = [...groups.values()].map(g => ({...g, confidence:g.confidenceSum/g.count})).sort((a,b) => b.minutes-a.minutes || a.subject.localeCompare(b.subject));
  const weakest = [...subjects].sort((a,b) => a.confidence-b.confidence || a.subject.localeCompare(b.subject))[0] || null;
  const minutes = week.reduce((n,s) => n+s.minutes,0);
  const hours = minutes/60;
  const inactive = [...latest.values()].map(s => ({subject:s.subject, days:dayDifference(today,s.date)})).filter(s => s.days >= 3).sort((a,b) => b.days-a.days || a.subject.localeCompare(b.subject));
  const remaining = Math.max(0,goal-hours);
  const candidates = [...latest.values()].map(s => {
    const group = subjects.find(g => g.subject.toLowerCase() === s.subject.toLowerCase());
    return {subject:s.subject, days:dayDifference(today,s.date), confidence:group?.confidence ?? null};
  }).sort((a,b) => (a.confidence ?? 0)-(b.confidence ?? 0) || b.days-a.days || a.subject.localeCompare(b.subject));
  const coach = candidates[0] ? {...candidates[0], duration:remaining > 0 ? Math.max(1,Math.min(25,Math.ceil(remaining*60))) : 15} : null;
  return {week, subjects, weakest, minutes, hours, remaining, percent: Math.min(100, hours/goal*100), inactive, coach};
}
export function filterHistory(sessions, filters = {}) {
  const query = (filters.search || '').trim().toLowerCase();
  return sessions.filter(s => (!filters.subject || s.subject.toLowerCase() === filters.subject.toLowerCase()) &&
    (!filters.start || s.date >= filters.start) && (!filters.end || s.date <= filters.end) &&
    (!query || s.subject.toLowerCase().includes(query))).sort((a,b) => b.date.localeCompare(a.date) || (b.createdAt || 0)-(a.createdAt || 0));
}
export function demoSessions(today = localDate()) {
  return [['Mathematics',90,4,0],['Physics',60,4,1],['Mathematics',120,5,2],['English',45,3,3],['Science',45,2,4]].map(([subject,minutes,confidence,days],i) => ({
    id:'demo-'+today+'-'+i, date:shiftDate(today,-days), subject, minutes, confidence, demo:true, createdAt:Date.now()+i
  }));
}
export function readState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {state:defaultState(), error:''};
    const data = JSON.parse(raw);
    if (!Array.isArray(data.sessions) || !Number.isFinite(data.goal) || data.goal <= 0) throw new Error();
    const sessions = data.sessions.filter(s => s && typeof s.id === 'string' && Object.keys(validateSession(s)).length === 0).map(normalizeSession);
    return {state:{sessions,goal:Math.min(MAX_WEEKLY_GOAL,data.goal)}, error:data.goal > MAX_WEEKLY_GOAL ? 'Your saved goal was adjusted to the new 70-hour maximum.' : sessions.length !== data.sessions.length ? 'Some saved entries could not be read.' : ''};
  } catch { return {state:defaultState(), error:'Browser storage could not be read. Changes may not persist.'}; }
}
export function writeState(storage,state) {
  try { storage.setItem(STORAGE_KEY,JSON.stringify(state)); return ''; }
  catch { return 'Browser storage is unavailable. Your changes may be lost when you close this page.'; }
}
export const formatNumber = n => Number(n.toFixed(1)).toLocaleString('en-US');

