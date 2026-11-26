export default function SkillsCategories({ stations, skills, onSelect }) {
  return <section className="space-y-3"><h2 className="text-xl font-bold">Assessment stations</h2>{stations.map(station => {
    const count = skills.filter(s => s.stationId === station.id).length;
    return <button key={station.id} onClick={() => onSelect(station.id)} className="block w-full text-left border rounded p-4"><strong>{station.id === 7 ? 'Post-Activities' : `Station ${station.id}`} — {station.title}</strong><p>{station.minutes} minutes · {count ? `${count} skills` : 'Source content needed'}</p></button>;
  })}</section>;
}
