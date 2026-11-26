import { useState } from 'react';
export default function LearningMode({skill}) {
  const [reviewed,setReviewed]=useState([]);
  const steps=skill.sections.flatMap(s=>s.steps);
  return <section className="space-y-4">
    <h2 className="text-xl font-bold">{skill.title} — Learning Mode</h2>
    <p className="text-sm">Untimed study. Mark a step as reviewed when you understand it. This is not a competency rating.</p>
    <p>{reviewed.length} / {steps.length} reviewed</p><progress className="w-full" max={steps.length} value={reviewed.length}/>
    <details open className="border rounded p-3"><summary className="font-bold">Objective and role classification</summary><p className="whitespace-pre-wrap mt-2">{skill.overview}</p></details>
    {skill.sections.map((section,i)=><details key={i} open className="border rounded p-3"><summary className="font-bold">{section.title}</summary>{section.steps.map(step=><article key={step.id} className="border-b py-3 space-y-2"><h3 className="font-semibold">{step.number}. {step.label}</h3><p className="whitespace-pre-wrap text-sm">{step.text}</p><label className="flex gap-2 items-center"><input type="checkbox" checked={reviewed.includes(step.id)} onChange={e=>setReviewed(old=>e.target.checked?[...old,step.id]:old.filter(id=>id!==step.id))}/> Mark as reviewed</label></article>)}</details>)}
    {skill.supplementary&&<details className="border rounded p-3"><summary>Supplementary guide and performance criteria</summary><p className="whitespace-pre-wrap text-sm mt-2">{skill.supplementary}</p></details>}
    <button className="border rounded p-2" onClick={()=>setReviewed([])}>Reset study progress</button><p className="text-xs">Source: {skill.source}</p>
  </section>;
}
