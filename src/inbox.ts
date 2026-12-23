import type {Conversation} from './data'
import {phone} from './format'

export function contactNumber(c:Pick<Conversation,'id'|'whatsapp'>,visible:boolean){
  const number=/^wa-\d{8,15}$/.test(c.id)?c.id.slice(3):c.whatsapp||''
  return visible ? number||'—' : phone(number)
}

export function activeThread<T extends {id:string}>(id:string,all:T[],matches:T[]){
  return id ? all.find(row=>row.id===id) : matches[0]
}

type Transfer=Pick<Conversation,'statut'|'main_a'>
export function pending(c:Transfer){
  return c.statut==='transferee'&&!c.main_a
}
export function transferCount(rows:Transfer[]){
  return rows.filter(pending).length+' à reprendre sur '+rows.filter(c=>c.statut==='transferee').length
}

// Une instance par session. Une confirmation tardive ne doit pas effacer une nouvelle saisie.
export class Drafts {
  private values=new Map<string,string>()
  private listeners=new Set<()=>void>()
  subscribe=(listener:()=>void)=>{
    this.listeners.add(listener)
    return ()=>{this.listeners.delete(listener)}
  }
  read(id:string){return this.values.get(id)??''}
  write(id:string,text:string){
    if(text)this.values.set(id,text)
    else this.values.delete(id)
    this.listeners.forEach(fn=>fn())
  }
  sent(id:string,submitted:string){
    if(this.read(id)===submitted)this.write(id,'')
  }
  clear(){this.values.clear();this.listeners.forEach(fn=>fn())}
}

export function deletionError(code:string){
  switch(code){
    case '55P03':return 'Mise à jour en cours, réessayez dans quelques secondes.'
    case '42501':return 'Accès refusé. Demandez à un administrateur de vérifier vos droits.'
    case '22023':return 'Sélection invalide. Actualisez la liste et choisissez de 1 à 500 conversations d’essai disponibles.'
    default:return 'Suppression non confirmée. Vérifiez la liste avant de réessayer.'
  }
}

export function inHand(c:Pick<Conversation,'serge_actif'|'main_a'>){
  return !c.serge_actif && !!c.main_a
}

export function handDuration(since:string|null,now:number){
  const start=since ? Date.parse(since) : NaN
  if(!Number.isFinite(start))return null
  const minutes=Math.max(0,Math.floor((now-start)/60000))
  const rest=minutes%60
  const label=minutes<60 ? minutes+' min' :
    Math.floor(minutes/60)+' h'+(rest?' '+String(rest).padStart(2,'0'):'')
  return {label,overdue:minutes>=60}
}
