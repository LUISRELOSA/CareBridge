import { useState } from 'react';
import AssessmentMode from './AssessmentMode';
import LearningMode from './LearningMode';
import SequenceChallenge from './SequenceChallenge';
import { stations, skills } from './data/skillsData';

export default function SkillsPractice() {
  const [mode,setMode]=useState('assessment');
  const [stationId,setStationId]=useState(1);
  const [skillId,setSkillId]=useState(skills[0]?.id || '');
  const available=skills.filter(s=>s.stationId===stationId);
  const skill=available.find(s=>s.id===skillId);
  return <div className="max-w-5xl mx-auto p-4 space-y-4">
    <h1 className="text-2xl font-bold">Skills Practice Modes</h1>
    <nav className="flex flex-wrap gap-2">{[['learning','Learning Mode'],['sequence','Sequence Challenge'],['assessment','Assessment Mode']].map(([id,label])=><button key={id} aria-pressed={mode===id} onClick={()=>setMode(id)} className={`border rounded p-3 ${mode===id?'bg-blue-600 text-white':''}`}>{label}</button>)}</nav>
    <p className="text-sm">Active timed attempts continue when you switch modes. Educational practice only; supervised clinical instruction is required.</p>
    <div hidden={mode==='assessment'} className="space-y-3">
      <label className="block">Station<select className="block w-full border rounded p-2" value={stationId} onChange={e=>{const id=Number(e.target.value);setStationId(id);setSkillId(skills.find(s=>s.stationId===id)?.id||'');}}>{stations.map(s=><option key={s.id} value={s.id}>{s.id===7?'Post-Activities':`Station ${s.id}`} — {s.title}</option>)}</select></label>
      {available.length>0?<label className="block">Skill<select className="block w-full border rounded p-2" value={skillId} onChange={e=>setSkillId(e.target.value)}>{available.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>:<p>Source checklist not available yet.</p>}
      {skill&&<><div hidden={mode!=='learning'}><LearningMode key={skill.id} skill={skill}/></div><div hidden={mode!=='sequence'}><SequenceChallenge key={skill.id} skill={skill}/></div></>}
    </div>
    <div hidden={mode!=='assessment'}><AssessmentMode/></div>
  </div>;
}
