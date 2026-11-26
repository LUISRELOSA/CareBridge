import { useEffect, useState } from 'react';
import PracticeChecklist from './PracticeChecklist';
export default function PracticeSession({ session, station, skills, onAnswer, onFinish, onCancel }) {
  const [now,setNow] = useState(Date.now());
  const [index,setIndex] = useState(0);
  const remaining = Math.max(0,Math.ceil((session.deadline-now)/1000));
  useEffect(() => {const timer=setInterval(()=>setNow(Date.now()),250); return ()=>clearInterval(timer);},[]);
  useEffect(() => {if (remaining === 0) onFinish();},[remaining,onFinish]);
  const steps=skills.flatMap(s=>s.sections.flatMap(g=>g.steps));
  const reviewed=steps.filter(s=>session.answers[s.id]).length;
  return <section className="space-y-4"><div className="sticky top-16 z-10 bg-white border rounded p-3"><h2 className="font-bold">{station.title}</h2><p className="text-3xl font-bold tabular-nums">{String(Math.floor(remaining/60)).padStart(2,'0')}:{String(remaining%60).padStart(2,'0')}</p><p>{reviewed} / {steps.length} steps marked</p><progress className="w-full" max={steps.length} value={reviewed}/></div><nav className="flex flex-wrap gap-2">{skills.map((s,i)=><button key={s.id} onClick={()=>setIndex(i)} className={`border rounded p-2 ${index===i?'bg-blue-100':''}`}>{s.title}</button>)}</nav><PracticeChecklist key={skills[index].id} skill={skills[index]} answers={session.answers} disabled={remaining===0} onChange={onAnswer}/><div className="flex gap-2 flex-wrap">{index>0&&<button onClick={()=>setIndex(i=>i-1)} className="border rounded p-2">Previous skill</button>}{index<skills.length-1&&<button onClick={()=>setIndex(i=>i+1)} className="border rounded p-2">Next skill</button>}<button onClick={onFinish} className="bg-blue-600 text-white rounded p-2">Submit station</button><button onClick={onCancel} className="border rounded p-2">Discard attempt</button></div></section>;
}
