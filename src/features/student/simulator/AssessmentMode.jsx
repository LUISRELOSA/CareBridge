import { useState, useEffect, useCallback } from 'react';
import { stations, skills } from './data/skillsData';
import SkillsCategories from './SkillsCategories';
import SkillsLibrary from './SkillsLibrary';
import PracticeSession from './PracticeSession';
import PracticeResults from './PracticeResults';
const KEY='carebridge-station-practice-v2';
function read(){try{const value=JSON.parse(localStorage.getItem(KEY));return value && Array.isArray(value.history) ? value : {session:null,history:[]};}catch{return {session:null,history:[]};}}
export default function SkillsPractice(){
  const [store,setStore]=useState(read);
  const [stationId,setStationId]=useState(null);
  const [resultId,setResultId]=useState(null);
  const [warning,setWarning]=useState('');
  const session=store.session;
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(store));setWarning('');}catch{setWarning('Unable to save locally. Progress may be lost after refresh.');}},[store]);
  const finish=useCallback(()=>{
    if(!session)return;
    const steps=skills.filter(s=>session.skillIds.includes(s.id)).flatMap(s=>s.sections.flatMap(g=>g.steps));
    const done=steps.filter(s=>session.answers[s.id]==='done').length;
    const na=steps.filter(s=>session.answers[s.id]==='na').length;
    const result={...session,finishedAt:Date.now(),done,na,missed:steps.length-done-na};
    setStore(old=>old.session?.id===session.id?{session:null,history:[result,...old.history]}:old);
    setResultId(result.id);
  },[session]);
  function start(skillIds){const station=stations.find(s=>s.id===stationId);const now=Date.now();setStore(old=>({...old,session:{id:String(now),stationId,skillIds,startedAt:now,deadline:now+station.minutes*60000,answers:{}}}));}
  function answer(id,value){setStore(old=>{if(!old.session||Date.now()>=old.session.deadline)return old;const answers={...old.session.answers};if(value)answers[id]=value;else delete answers[id];return {...old,session:{...old.session,answers}};});}
  function cancel(){if(window.confirm('Discard this practice attempt?')){setStore(old=>({...old,session:null}));setStationId(null);}}
  const result=store.history.find(r=>r.id===resultId);
  const station=stations.find(s=>s.id===stationId);
  return <div className="max-w-4xl mx-auto p-4 space-y-4"><h1 className="text-2xl font-bold">Skills Practice</h1><p className="text-sm">Educational practice using supplied task sheets. Instructor review and supervision required. Do not enter real client information.</p>{warning&&<p role="alert">{warning}</p>}{session?<PracticeSession key={session.id} session={session} station={stations.find(s=>s.id===session.stationId)} skills={skills.filter(s=>session.skillIds.includes(s.id))} onAnswer={answer} onFinish={finish} onCancel={cancel}/>:result?<PracticeResults result={result} skills={skills} onBack={()=>{setResultId(null);setStationId(null);}}/>:station?<SkillsLibrary key={station.id} station={station} skills={skills.filter(s=>s.stationId===station.id)} onStart={start} onBack={()=>setStationId(null)}/>:<><SkillsCategories stations={stations} skills={skills} onSelect={setStationId}/><section className="space-y-2"><h2 className="font-bold">Practice history</h2>{store.history.length===0?<p>No completed attempts yet.</p>:store.history.map(r=><button key={r.id} onClick={()=>setResultId(r.id)} className="block w-full border rounded p-3 text-left">{stations.find(s=>s.id===r.stationId)?.title} — {new Date(r.finishedAt).toLocaleString()}<br/>{r.done} completed / {r.missed} missed / {r.na} N/A</button>)}</section></>}</div>;
}
