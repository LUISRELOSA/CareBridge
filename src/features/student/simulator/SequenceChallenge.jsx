import {useState,useEffect,useCallback} from 'react';
const KEY='carebridge-sequence-history-v1';
function read(){try{const x=JSON.parse(localStorage.getItem(KEY));return Array.isArray(x)?x:[];}catch{return [];}}
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}if(a.length>1&&a.every((v,i)=>v===items[i]))[a[0],a[1]]=[a[1],a[0]];return a;}
export default function SequenceChallenge({skill}){
  const steps=skill.sections.find(s=>s.title.trim().toUpperCase()==='PRE-PROCEDURE')?.steps||[];
  const correct=steps.map(s=>s.id);
  const [timed,setTimed]=useState(false);
  const [attempt,setAttempt]=useState(null);
  const [now,setNow]=useState(Date.now());
  const [result,setResult]=useState(null);
  const [history,setHistory]=useState(read);
  const [warning,setWarning]=useState('');
  const remaining=attempt?.deadline?Math.max(0,Math.ceil((attempt.deadline-now)/1000)):null;
  const finish=useCallback(()=>{
    if(!attempt)return;
    const expected=skill.sections.find(s=>s.title.trim().toUpperCase()==='PRE-PROCEDURE')?.steps.map(s=>s.id)||[];
    const score=attempt.order.filter((id,i)=>id===expected[i]).length;
    const record={id:attempt.id,skillId:skill.id,finishedAt:Date.now(),score,total:expected.length,order:attempt.order,timed:!!attempt.deadline};
    const next=[record,...read().filter(r=>r.id!==record.id)];
    try{localStorage.setItem(KEY,JSON.stringify(next));}catch{setWarning('Could not save history locally.');}
    setHistory(next);setResult(record);setAttempt(null);
  },[attempt,skill]);
  useEffect(()=>{if(!attempt?.deadline)return;const timer=setInterval(()=>setNow(Date.now()),250);return ()=>clearInterval(timer);},[attempt?.deadline]);
  useEffect(()=>{if(attempt&&remaining===0)finish();},[attempt,remaining,finish]);
  function start(){const t=Date.now();setNow(t);setResult(null);setAttempt({id:`${skill.id}-${t}`,order:shuffle(correct),deadline:timed?t+120000:null});}
  function move(i,delta){setAttempt(old=>{if(!old||(old.deadline&&Date.now()>=old.deadline))return old;const j=i+delta;if(j<0||j>=old.order.length)return old;const order=[...old.order];[order[i],order[j]]=[order[j],order[i]];return {...old,order};});}
  const label=id=>steps.find(s=>s.id===id)?.label||id;
  return <section className="space-y-4"><h2 className="text-xl font-bold">{skill.title} — Sequence Challenge</h2>
    <p>Arrange pre-procedure steps in the printed task-sheet order. This tests recall of the source, not whether other safe orders are clinically acceptable. Procedure alternatives are excluded.</p>
    {warning&&<p role="alert">{warning}</p>}
    {!attempt&&<div className="space-y-2"><label className="flex gap-2"><input type="checkbox" checked={timed} onChange={e=>setTimed(e.target.checked)}/> Optional 2-minute timer</label><button disabled={steps.length<2} onClick={start} className="bg-blue-600 text-white rounded p-2 disabled:opacity-50">{result?'Try again':'Start challenge'}</button></div>}
    {attempt&&<><p className="font-bold">{remaining===null?'Untimed':`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')} remaining`}</p><ol className="space-y-2">{attempt.order.map((id,i)=><li key={id} className="border rounded p-3 flex items-center gap-2"><span className="flex-1">{i+1}. {label(id)}</span><button className="border rounded p-2" disabled={i===0||remaining===0} aria-label={`Move ${label(id)} up`} onClick={()=>move(i,-1)}>↑</button><button className="border rounded p-2" disabled={i===attempt.order.length-1||remaining===0} aria-label={`Move ${label(id)} down`} onClick={()=>move(i,1)}>↓</button></li>)}</ol><button className="bg-blue-600 text-white rounded p-2" onClick={finish}>Check order</button> <button className="border rounded p-2" onClick={()=>{if(window.confirm('Discard challenge?'))setAttempt(null);}}>Discard</button></>}
    {result&&<div className="border rounded p-3 space-y-2"><h3 className="font-bold">Result: {result.score}/{result.total} positions correct</h3><p>Compare your order with the source checklist:</p>{steps.map((step,i)=><div key={step.id} className="border-b py-2"><p>{i+1}. {step.label} — {result.order[i]===step.id?'Correct position':'Different position'}</p>{result.order[i]!==step.id&&<p className="text-sm">Your choice: {label(result.order[i])}</p>}<details><summary>Original instruction and rationale</summary><p className="whitespace-pre-wrap text-sm">{step.text}</p></details></div>)}</div>}
    <details><summary>Sequence history for this skill</summary>{history.filter(r=>r.skillId===skill.id).length?history.filter(r=>r.skillId===skill.id).map(r=><p key={r.id}>{new Date(r.finishedAt).toLocaleString()} — {r.score}/{r.total} positions correct ({r.timed?'Timed':'Untimed'})</p>):<p>No attempts yet.</p>}</details>
    <p className="text-xs">Source: {skill.source}. Unsubmitted challenges reset when changing skills or refreshing.</p>
  </section>;
}
