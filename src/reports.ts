import type {Message} from './data'

/** Rattacher les notes à la demande même quand la synchronisation arrive après la réponse. */
export function placeReports(rows:Message[]){
  const linked=new Map<string,Message[]>()
  const ids=new Map(rows.filter(m=>m.de==='voyageur'&&m.execution).map(m=>[m.execution,m.id]))
  for(const m of rows)if(m.signalement && m.execution && ids.has(m.execution)){
    const group=linked.get(m.execution)??[]
    group.push(m);linked.set(m.execution,group)
  }
  return rows.flatMap(m=>{
    if(!m.execution || !linked.has(m.execution))return [m]
    if(m.signalement)return []
    return ids.get(m.execution)===m.id?[m,...linked.get(m.execution)!]:[m]
  })
}
