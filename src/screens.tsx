import {handDuration,inHand,deletionError,activeThread,contactNumber,Drafts,pending,transferCount} from './inbox'
import React,{useEffect,useLayoutEffect,useSyncExternalStore,useRef,useState} from 'react'
import {db,nom,thread,type Board,type Conversation,type Meeting,type Member,type Message,type Stats} from './data'
import {dateLabel,duration,email,heure,instant,jour,privateText,shiftDay} from './format'
import {animateIn,liftCard} from './appearance'
function advisorColor(name:string){
 return name==='Lamia'?'lamia':name==='Julien'?'julien':'jorge'
}
type Open=(id:string,note?:number)=>void
const labelStatus=(c:Conversation)=>c.statut==='ouverte'?'Ouverte':c.statut==='avec_rdv'?'Avec rendez-vous':'Transférée'
function Empty({children}:{children:React.ReactNode}){return <p className="empty py-5 text-muted">{children}</p>}
const metricSymbols: Record<string,string> = {
 "Messages reçus aujourd’hui":"M3 4h18v13H8l-5 4z M7 9h10 M7 12h6",
 "Conversations ouvertes":"M3 4h14v10H8l-4 3v-3H3z M19 8h2v12l-4-3h-5",
 "Conversations transférées":"M4 12h15m-6-6 6 6-6 6",
 "Rendez-vous à venir":"M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5",
 "Demandes reçues":"M3 15l3-9h12l3 9v4H3z M3 15h5l2 2h4l2-2h5",
 "Avec réponse de Serge":"M4 4h16v12h-9l-6 4v-4H4z M8 10l2 2 5-5",
 "Délai médian de première réponse":"M12 3a9 9 0 1 0 .01 0z M12 7v5l3 2",
 "Rendez-vous réservés":"M4 6h16v15H4z M8 3v5 M16 3v5 M8 14l3 3 5-6",
 "Rendez-vous annulés":"M4 6h16v15H4z M8 3v5 M16 3v5 M9 12l6 6m0-6-6 6",
 "Transferts à Jorge":"M3 6h5c4 0 4 6 8 6h5m-5-5 5 5-5 5",
 "Prises en main":"M5 13l4 3V7a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v5c0 4-2 6-6 6h-3c-2 0-3-1-5-3l-4-5z",
}
function Metrics({values}:{values:[string,number|string][]}){return <div className="metrics mb-4 grid grid-cols-4 gap-3 max-[800px]:grid-cols-2 [&_article]:rounded-xl [&_article]:border [&_article]:border-line [&_article]:bg-surface [&_article]:px-[1.2rem] [&_article]:py-4 dark:[&_article]:border-t-2 dark:[&_article]:border-t-[#93ae85] [&_p]:min-h-[2.45em] [&_p]:text-[.83rem] [&_p]:text-muted [&_strong]:mt-1.5 [&_strong]:block [&_strong]:font-serif [&_strong]:text-[clamp(2rem,3.2vw,3.4rem)] [&_strong]:font-medium [&_strong]:leading-[1.08] [&_strong]:tracking-[-.055em] [&_strong]:tabular-nums">{values.map(([k,v])=><article key={k} onPointerEnter={e=>liftCard(e.currentTarget,true)} onPointerLeave={e=>liftCard(e.currentTarget,false)}>
  <svg className="metric-icon hidden" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={metricSymbols[k]}/></svg>
  <p>{k}</p><strong>{typeof v==='number'?v.toLocaleString('fr-CH'):v}</strong></article>)}</div>}
function Bars({values,period="Depuis le début"}:{values:Record<string,number>;period?:string}){const sorted=Object.entries(values).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));return sorted.length?<><p className="mt-2 text-muted">{period} · La barre la plus longue représente la catégorie la plus fréquente.</p><div className="bars mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-x-4 gap-y-3 [&>div]:grid [&>div]:grid-cols-[1fr_auto] [&>div]:gap-1 [&>div]:text-[.86rem] dark:[&_strong]:text-accent">{sorted.map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong><progress value={v} max={Math.max(1,sorted[0][1])}/></div>)}</div></>:<Empty>Aucune demande sur cette période.</Empty>}
function HandStatus({c,team}:{c:Conversation;team:Member[]}){
 const [,tick]=useState(0)
 const held=inHand(c)
 const since=held?c.main_depuis:null
 useEffect(()=>{
   const start=since?Date.parse(since):NaN
   if(!Number.isFinite(start))return
   let timer:ReturnType<typeof setTimeout>
   function schedule(){
     clearTimeout(timer)
     const elapsed=Math.max(0,Date.now()-start)
     timer=setTimeout(update,60000-elapsed%60000)
   }
   function update(){tick(n=>n+1);schedule()}
   schedule()
   document.addEventListener('visibilitychange',update)
   return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update)}
 },[since])
 if(!held)return null
 const duration=handDuration(since,Date.now())
 const holder=team.find(m=>m.user_id===c.main_a)?.prenom||'Conseiller'
 return <strong className={'hand-status block'+(duration?.overdue?' overdue':'')}>
   En main · {holder}{duration?' depuis '+duration.label:''}
 </strong>
}
function ContactRow({c,team,visible,onClick,active}:{c:Conversation;team:Member[];visible:boolean;onClick:()=>void;active?:boolean}){
 const name=nom(c),anon=!Object.keys(c.formulaire||{}).length
 return <button aria-current={active?"true":undefined} className={"contact group flex w-full items-start gap-2.5 rounded-none border-0 border-b border-line bg-transparent px-0.5 py-3 text-left last:border-b-0 "+(active?'rounded-md bg-hover dark:bg-[#2d4033]':'')} onClick={onClick}><span className="avatar grid size-[30px] shrink-0 place-items-center rounded-full bg-hover text-xs dark:bg-[#344a40] dark:text-[#cde4d5] max-[1100px]:hidden">{anon?'V':name.split(' ').slice(0,2).map(s=>s[0]).join('')}</span><span className="contact-text min-w-0 flex-1 [&_b]:block [&_small]:my-0.5 [&_small]:block [&_small]:truncate [&_em]:text-[.71rem] [&_em]:not-italic [&_em]:text-muted"><b>{name}</b>{contactNumber(c,visible)!=='—'&&<small>{contactNumber(c,visible)}</small>}
 <HandStatus c={c} team={team}/>{pending(c)&&<strong className="block">À reprendre</strong>}<small>{privateText(c.dernier_message_extrait||'Aucun message',visible)}</small><span data-status={c.statut} className="badge rounded bg-hover px-1.5 py-0.5 text-[.7rem] dark:bg-[#293e30] dark:text-[#c1e4bc]">{labelStatus(c)}</span> <em>score —</em>{anon&&<small>Depuis le {dateLabel(c.cree_le)}</small>}</span><time className="text-[.71rem] text-muted">{jour(c.dernier_message_le)===jour(Date.now())?heure(c.dernier_message_le):dateLabel(c.dernier_message_le)}</time></button>
}
function RendezVous({r,b,open}:{r:Meeting;b:Board;open:Open}){
 const c=b.conversations.find(c=>c.id===r.conversation_id)
 return <button className={"appointment flex w-full items-center gap-2.5 rounded-none border-0 border-b border-line bg-transparent px-0.5 py-3 text-left last:border-b-0 [&_b]:block [&_small]:block "+advisorColor(r.conseiller)} disabled={!c} onClick={()=>c&&open(c.id)}><span className="timebox min-w-[95px] border-l-[3px] border-[var(--advisor)] pl-2.5">{heure(r.debut)}<small>{dateLabel(r.debut)}</small></span><span><b>{c?nom(c):'Conversation indisponible'}</b><small>{r.conseiller} · {r.statut==='annule'?'Annulé':'Google Meet'}</small></span></button>
}
export function Overview({b,open,navigate,visible}:{b:Board;open:Open;navigate:(p:string)=>void;visible:boolean}){
 const future=b.meetings.filter(r=>r.statut==='reserve'&&instant(r.debut).getTime()>=Date.now())
 const groups:Record<string,number>=Object.create(null)
 b.conversations.forEach(c=>{const k=c.canal||'Non renseigné';groups[k]=(groups[k]||0)+1})
 return <>{b.conversations.some(pending)&&<button className="mb-4" onClick={()=>navigate('Transférées')}>Transférées · {transferCount(b.conversations)} →</button>}<Metrics values={[["Messages reçus aujourd’hui",b.today],['Conversations ouvertes',b.conversations.filter(c=>c.statut==='ouverte').length],['Conversations transférées',b.conversations.filter(c=>c.statut==='transferee').length],['Rendez-vous à venir',future.length]]}/>
 <section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>Demandes par canal d’acquisition</h2><Bars values={groups}/></section><div className="columns grid grid-cols-2 gap-4 max-[800px]:grid-cols-1"><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><div className="section-head flex items-center justify-between gap-2 pb-2.5 [&_button]:text-xs"><h2>Dernières conversations</h2><button onClick={()=>navigate('Toutes')}>Voir toutes</button></div>{b.conversations.slice(0,5).map(c=><ContactRow team={b.team} key={c.id} c={c} visible={visible} onClick={()=>open(c.id)}/>)}{!b.conversations.length&&<Empty>Aucune conversation.</Empty>}</section><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><div className="section-head flex items-center justify-between gap-2 pb-2.5 [&_button]:text-xs"><h2>Prochains rendez-vous</h2><button onClick={()=>navigate('Calendrier')}>Calendrier</button></div>{future.slice(0,5).map(r=><RendezVous key={r.reference} r={r} b={b} open={open}/>)}{!future.length&&<Empty>Aucun rendez-vous à venir.</Empty>}</section></div></>
}
function Details({c,meetings,visible}:{c:Conversation;meetings:Meeting[];visible:boolean}){
 const form=c.formulaire||{},reserved=meetings.filter(r=>r.conversation_id===c.id)
 const fields=[['Destination',c.destination],['Voyageurs',form.Voyageurs],['Durée',form.Durée],['Budget',form.Budget],['Départ',form.Départ],['Message',form.Message],['Canal',c.canal]].filter(([,v])=>v)
 return <aside className="details overflow-auto border-l border-line p-4 text-[.84rem] max-[800px]:col-span-full max-[800px]:border-l-0 max-[800px]:border-t [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:border-t [&_h3]:border-line [&_h3]:pt-3 [&_p]:whitespace-pre-wrap [&_p]:break-words [&_p]:text-muted [&_dt]:mt-2 [&_dt]:text-xs [&_dt]:text-muted [&_dd]:break-words"><h2>Demande</h2>{Object.keys(form).length?<dl>{fields.map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd>{privateText(String(v),visible)}</dd></React.Fragment>)}</dl>:<p>Pas de formulaire : la conversation a commencé directement par un message.</p>}
 <h3>Contact</h3><p>WhatsApp · {contactNumber(c,visible)}<br/>{visible?c.email||'—':email(c.email||'')}</p><h3>Pour le conseiller</h3>{reserved.some(r=>r.note)?reserved.filter(r=>r.note).map(r=><p key={r.reference}>{privateText(typeof r.note==='string'?r.note:JSON.stringify(r.note),visible)}</p>):<p>Aucune note.</p>}
 <h3>Rendez-vous</h3>{reserved.length?reserved.map(r=><p key={r.reference}>{dateLabel(r.debut)} · {heure(r.debut)}<br/>{r.conseiller} · {r.statut==='reserve'?'Réservé':'Annulé'}</p>):<p>Aucun rendez-vous.</p>}
 <h3>Transfert</h3><p>{c.transfert_le?dateLabel(c.transfert_le)+' · '+heure(c.transfert_le):'Aucun transfert.'}</p><h3>Priorité</h3><p>score —<br/>Priorité non calculée</p></aside>
}
interface ThreadProps{reportId?:number;back:()=>void;outside:boolean;drafts:Drafts;c:Conversation;b:Board;me:Member;visible:boolean;rev:number;refresh:()=>void}
function Dialogue({reportId,back,outside,drafts,c,b,me,visible,rev,refresh}:ThreadProps){
 const [messages,setMessages]=useState<Message[]>([]),[busy,setBusy]=useState(false),[problem,setProblem]=useState(''),[loadError,setLoadError]=useState(false)
 const draft=useSyncExternalStore(drafts.subscribe,()=>drafts.read(c.id))
 const whatsapp=c.id.startsWith('wa-')
 const channel=whatsapp?'Envoyer sur WhatsApp':'Envoyer au simulateur'
 const [loaded,setLoaded]=useState(false)
 const [announcement,announce]=useState('')
 const previous=useRef<Set<number>|null>(null)
 const stream=useRef<HTMLDivElement>(null),stick=useRef(true),lock=useRef(false)
 useEffect(()=>{let active=true;thread(c.id).then(rows=>{if(active){const before=previous.current
    const added=before?rows.filter(m=>!before.has(m.id)).length:0
    if(added)announce((added===1?'Un nouveau message':'Nouveaux messages · '+added)+' dans ce fil. Total · '+rows.length)
    previous.current=new Set(rows.map(m=>m.id))
    setMessages(rows);setLoaded(true);setLoadError(false)}}).catch(()=>{if(active)setLoadError(true)});return ()=>{active=false}},[c.id,rev])
 const jumped=useRef(false)
 useLayoutEffect(()=>{
   const el=stream.current
   if(!el||!messages.length)return
   if(reportId!=null&&!jumped.current){
     const note=el.querySelector<HTMLElement>('[data-report="'+reportId+'"]')
     if(note){
       jumped.current=true
       stick.current=false
       note.focus({preventScroll:true})
       note.scrollIntoView({block:'center'})
       return
     }
   }
   if(stick.current)el.scrollTop=el.scrollHeight
 },[messages,reportId])
 const hasControl=!c.serge_actif && c.main_a===me.user_id
 async function action(fn:'prendre_la_main'|'rendre_la_main'|'envoyer_reponse'){
  if(lock.current||(fn==='envoyer_reponse'&&!hasControl))return;lock.current=true;setBusy(true);setProblem('')
  try{const input=fn==='envoyer_reponse'?{p_conversation:c.id,p_texte:draft.trim()}:{p_conversation:c.id}
    const r=await db.rpc(fn,input);if(r.error)throw r.error
    if(fn==='envoyer_reponse'){drafts.sent(c.id,draft);stick.current=true}refresh()
  }catch{setProblem('Action non confirmée. Vérifiez la conversation avant de réessayer.');refresh()}finally{lock.current=false;setBusy(false)}
 }
 const dialogue=useRef<HTMLDivElement>(null)
 const seen=useRef<Set<string>|null>(null)
 useLayoutEffect(()=>animateIn(dialogue.current),[])
 useLayoutEffect(()=>{
   if(!stream.current || !messages.length)return
   const bubbles=Array.from(stream.current.querySelectorAll<HTMLElement>('[data-bubble]'))
   const arrived=seen.current ? bubbles.filter(el=>!seen.current!.has(el.dataset.bubble!)) : []
   seen.current=new Set(bubbles.map(el=>el.dataset.bubble!))
   return animateIn(arrived)
 },[messages])

 return <div ref={dialogue} className="dialogue flex min-h-0 min-w-0 flex-col max-[800px]:h-[70vh] max-[520px]:h-[68vh]">{outside&&<p role="status" className="p-2">Cette conversation ne correspond plus au filtre actif.</p>}<div data-status={c.statut} className="thread-head flex items-start justify-between gap-2 border-b border-line bg-raised p-4 [&_h2]:text-xl"><div className="min-w-0"><h2 id="thread-title" tabIndex={-1}>{nom(c)}</h2>
 <button className="sr-only focus:not-sr-only" onClick={back}>Retour à la liste</button>{c.statut==='transferee'&&<p className="transfer-reason"><b>Transfert à Jorge</b><br/>{privateText(c.transfert_raison||'Demande à reprendre',visible)}</p>}<small>{contactNumber(c,visible)}{!inHand(c)&&(' · '+(pending(c)?'En attente de prise en main':c.serge_actif?'Serge répond':'Serge en pause'))}</small>
 <HandStatus c={c} team={b.team}/></div><div className="ml-auto flex shrink-0 flex-col items-end gap-1">{c.main_a!==me.user_id&&<button disabled={busy} onClick={()=>action('prendre_la_main')}>Prendre la main</button>} {!c.serge_actif&&(me.role==='admin'||c.main_a===me.user_id)&&<button disabled={busy} onClick={()=>action('rendre_la_main')}>Rendre la main à Serge</button>}</div></div>
 <div className="stream min-h-0 flex-1 overflow-auto bg-stream p-4" ref={stream} onScroll={()=>{const el=stream.current;stick.current=!!el&&el.scrollHeight-el.scrollTop-el.clientHeight<90}}>{loadError&&<p role="alert">Lecture du fil impossible. <button onClick={refresh}>Réessayer</button></p>}
 <span className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</span>
 {!loadError&&(!loaded?<Empty>Chargement…</Empty>:!messages.length&&<Empty>Aucun message dans ce fil</Empty>)}
 {messages.map((m,i)=><React.Fragment key={m.id}>{(!i||jour(messages[i-1].envoye_le)!==jour(m.envoye_le))&&<p className="daybreak my-2 text-center text-[.71rem] text-muted">{dateLabel(m.envoye_le)}</p>}{m.signalement?<aside tabIndex={-1} className="report" data-report={m.id} aria-current={reportId===m.id?'true':undefined}>
 <strong>{reportName(m.signalement)}</strong>
 <p>Note interne liée à cette demande · créée à {heure(m.envoye_le)}</p>
 {m.signalement!=='transfert'&&<p>{privateText(m.texte,visible)}</p>}</aside>:m.de==='note'?<p className="event my-2 text-center text-[.71rem] text-muted">{privateText(m.texte,visible)} · {heure(m.envoye_le)}</p>:<article data-bubble={m.id} className={"bubble my-2.5 w-fit max-w-[85%] rounded-[10px] px-3.5 py-2.5 [&_p]:whitespace-pre-wrap [&_p]:break-words [&_p]:text-[.91rem] [&_b]:text-[.7rem] [&_small]:mt-0.5 [&_small]:block [&_small]:text-right [&_small]:text-[.7rem] dark:[&_b]:text-[#bdd0c0] dark:[&_small]:text-[#bdd0c0] "+(m.de==='voyageur'?'incoming bg-incoming':'outgoing ml-auto bg-outgoing')}><b>{m.de==='voyageur'?nom(c):m.de==='serge'?'Serge':b.team.find(t=>t.user_id===m.auteur)?.prenom||'Conseiller'}</b><p>{privateText(m.texte,visible)}</p>{m.choix?.items?.map(item=><span className="slot mr-1 mt-1 inline-block rounded border border-line bg-hover px-1.5 py-0.5 text-[.7rem] dark:border-[#72936c] dark:bg-[#293e30] dark:text-[#c1e4bc]" key={item.title}>{item.title}</span>)}<small>{heure(m.envoye_le)} {m.de==='conseiller'&&(' · '+(m.envoi==='envoye'?'Envoyé':m.envoi==='echec'?'Échec : '+privateText(m.envoi_erreur||'envoi impossible',visible):'En attente d’envoi'))}</small></article>}</React.Fragment>)}</div>
 {problem&&<p className="alert" role="alert">{problem}</p>}{c.essai&&<form className="composer grid grid-cols-[minmax(0,1fr)_auto] max-[1100px]:grid-cols-1 gap-1.5 border-t border-line bg-raised p-4 [&_label]:col-span-full [&_small]:col-span-full [&_small]:text-[.69rem] [&_button]:self-end" onSubmit={e=>{e.preventDefault();if(hasControl&&draft.trim())void action('envoyer_reponse')}}><label className="text-[1rem]" htmlFor="reply">{channel}{!whatsapp&&' · Données d’essai'}</label><textarea disabled={!hasControl||busy} className="disabled:cursor-not-allowed disabled:opacity-50" id="reply" rows={2} maxLength={4000} value={draft} onChange={e=>drafts.write(c.id,e.target.value)} placeholder="Écrire une réponse…"/><button className="primary" disabled={!hasControl||busy||!draft.trim()}>{channel}</button><small>{whatsapp&&'Envoi dans les 24 h suivant le dernier message reçu.'} {hasControl?'Serge ne répond pas tant que vous avez la main. Pensez à la lui rendre après votre réponse.':'Prenez la main pour répondre.'}</small></form>}</div>
}
export function ConversationView({reportId,lastRead,failed,showAll,drafts,b,me,filter,id,select,visible,rev,refresh}:{reportId?:number;lastRead:number;failed:boolean;showAll:()=>void;drafts:Drafts;b:Board;me:Member;filter:string;id:string;select:Open;visible:boolean;rev:number;refresh:()=>void}){
 const [q,setQ]=useState(''),[limit,more]=useState(100)
 const norm=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
 const needle=norm(q),digits=q.replace(/\D/g,'')
 const rows=b.conversations.filter(c=>(filter==='En main'?inHand(c):filter==='Toutes'||labelStatus(c)===(filter==='Ouvertes'?'Ouverte':filter==='Avec rendez-vous'?filter:'Transférée'))&&(!needle||norm(nom(c)).includes(needle)||!!digits&&contactNumber(c,true).replace(/\D/g,'').includes(digits)))
 const [bulk,setBulk]=useState(false)
 const [focusThread,setFocusThread]=useState(false)
 const list=useRef<HTMLElement>(null)
 useLayoutEffect(()=>{
   if(focusThread){
     document.getElementById('thread-title')?.focus()
     setFocusThread(false)
   }
 },[focusThread])
 function back(){
   const area=list.current
   const target=area?.querySelector<HTMLElement>('button.contact[aria-current=true]')??area?.querySelector('input')
   target?.focus()
 }
 const [checked,setChecked]=useState<Set<string>>(()=>new Set())
 const [removed,setRemoved]=useState<Set<string>>(()=>new Set())
 const [listOnly,setListOnly]=useState(false)
 const [confirmation,setConfirmation]=useState<string[]|null>(null)
 const [typed,setTyped]=useState(''),[sending,setSending]=useState(false),[failure,setFailure]=useState('')
 const dialog=useRef<HTMLDialogElement>(null),requestPending=useRef(false)
 const filtered=rows.filter(r=>!removed.has(r.id))
 if(filter==='Transférées')filtered.sort((a,b)=>Number(pending(b))-Number(pending(a)))
 const admin=me.role==='admin'&&me.actif
 const eligible=filtered.filter(r=>r.essai)
 const c=listOnly?undefined:activeThread(id,b.conversations,filtered)
 useLayoutEffect(()=>{if(!id&&c)select(c.id)},[id,c,select])
 const outside=!!c&&!filtered.some(r=>r.id===c.id)
 useEffect(()=>{if(confirmation)dialog.current?.showModal()},[confirmation])
 function toggle(row:Conversation){
   if(!admin||!row.essai||confirmation)return
   setFailure('')
   setChecked(previous=>{
     const next=new Set(previous)
     if(next.has(row.id))next.delete(row.id)
     else if(next.size<500)next.add(row.id)
     return next
   })
 }
 function cancel(){setBulk(false);setChecked(new Set());setFailure('')}
 function closeConfirm(){if(requestPending.current)return;setConfirmation(null);setTyped('')}
 async function erase(){
   if(!admin||!confirmation?.length||confirmation.length>500||requestPending.current||
      (confirmation.length>20&&typed!==String(confirmation.length)))return
   const ids=confirmation
   requestPending.current=true;setSending(true);setFailure('')
   try {
     const result=await db.rpc('supprimer_conversations_essai',{p_ids:ids})
     if(result.error){setFailure(deletionError(result.error.code));return}
     ids.forEach(id=>drafts.write(id,''))
     setRemoved(previous=>new Set([...previous,...ids]))
     if(c&&ids.includes(c.id)){setListOnly(true);select('')}
     setBulk(false);setChecked(new Set())
   } catch {setFailure('Suppression non confirmée. Vérifiez la liste avant de réessayer.')}
   finally {requestPending.current=false;setSending(false);setConfirmation(null);setTyped('');refresh()}
 }
 return <div className="inbox grid h-[max(580px,calc(100dvh-154px))] grid-cols-[minmax(190px,.85fr)_minmax(270px,1.65fr)_minmax(175px,.8fr)] overflow-hidden rounded-xl border border-line bg-surface max-[1100px]:grid-cols-[minmax(155px,.8fr)_minmax(220px,1.6fr)_minmax(145px,.75fr)] max-[800px]:h-auto max-[800px]:grid-cols-[minmax(140px,.7fr)_minmax(190px,1.3fr)] max-[520px]:block"><section ref={list} className="inbox-list overflow-auto border-r border-line p-4 max-[800px]:h-[70vh] max-[520px]:h-auto  [&_input[type=search]]:my-3 [&_time]:hidden"><h2>Conversations <small>{filter==='Transférées'?transferCount(filtered):filtered.length}</small></h2>
 <input type="search" value={q} aria-label="Rechercher par nom ou numéro" placeholder="Nom ou numéro…" onChange={e=>{setQ(e.target.value);more(100);cancel();if(list.current)list.current.scrollTop=0}}/>
 {admin&&eligible.length>0&&!bulk&&<button className="mb-2" onClick={()=>setBulk(true)}>Sélectionner</button>}
 {admin&&bulk&&<div className="mb-2 flex flex-wrap gap-1">
   {!checked.size&&<button onClick={cancel}>Annuler</button>}
   <button disabled={!eligible.length} onClick={()=>{setChecked(new Set(eligible.slice(0,500).map(row=>row.id)));setFailure('')}}>Tout sélectionner</button>
   <small>{eligible.length>500?'Les 500 premiers essais du filtre seront sélectionnés.':'500 conversations d’essai maximum par lot.'}</small>
 </div>}
 {admin&&checked.size>0&&<div className="my-2 flex flex-wrap items-center gap-2 rounded-lg border border-line p-2">
   <strong aria-live="polite">{checked.size} sélectionnée{checked.size>1?'s':''}</strong>
   <button onClick={()=>{setFailure('');setConfirmation([...checked])}}>Supprimer</button>
   <button onClick={cancel}>Annuler</button>
 </div>}
 {failure&&<p role="alert">{failure}</p>}
 {filtered.slice(0,limit).map(r=><div key={r.id} className="flex items-center gap-2">
   {admin&&bulk&&<input className="size-4 shrink-0 accent-accent" type="checkbox" value={r.id} checked={checked.has(r.id)} aria-label={'Sélectionner '+nom(r)} disabled={!r.essai||(!checked.has(r.id)&&checked.size>=500)} onChange={()=>toggle(r)}/>}
   <ContactRow team={b.team} c={r} active={r.id===c?.id} visible={visible} onClick={()=>{setListOnly(false);select(r.id);setFocusThread(true)}}/>
 </div>)}
 {filtered.length>limit&&<button onClick={()=>more(limit+100)}>Afficher plus</button>}
 {!filtered.length&&!failed&&<div className="grid gap-3 py-3">
 {needle?<><p>Aucun résultat pour cette recherche.</p><button onClick={()=>{setQ('');cancel()}}>Effacer la recherche</button></>:
 filter!=='Toutes'?<><p>Aucune conversation dans cette catégorie.</p><button onClick={showAll}>Voir toutes les conversations</button></>:
 <><p>Aucune conversation reçue dans le dashboard. Dernière lecture réussie à {heure(lastRead)}.</p>
 <button onClick={refresh}>Actualiser</button>
 <details><summary className="cursor-pointer">Consulter l’aide sur les conversations supprimées</summary>
 <p>Les futurs messages d’une conversation supprimée restent exclus tant qu’elle figure au registre des suppressions. Si vous attendiez un message, demandez à un administrateur de vérifier ce registre.</p></details></>}
 </div>}
 {confirmation&&<dialog ref={dialog} aria-labelledby="titre-suppression" className="m-auto w-[min(92vw,420px)] rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/40" onCancel={e=>{e.preventDefault();closeConfirm()}}>
   <h2 id="titre-suppression">Suppression définitive</h2>
   <p className="my-3">Supprimer définitivement {confirmation.length} conversation{confirmation.length>1?'s':''} d’essai, avec les messages et rendez-vous associés ?</p>
   <p className="mb-3">Les futurs messages de ces conversations ne s'afficheront plus dans le dashboard.</p>
   {confirmation.length>20&&<label>Pour confirmer, saisissez {confirmation.length}.<input inputMode="numeric" value={typed} onChange={e=>setTyped(e.target.value)}/></label>}
   <div className="mt-4 flex justify-end gap-2"><button autoFocus disabled={sending} onClick={closeConfirm}>Annuler</button><button className="primary" disabled={sending||(confirmation.length>20&&typed!==String(confirmation.length))} onClick={()=>void erase()}>Confirmer la suppression</button></div>
 </dialog>}</section>{c?<><Dialogue reportId={reportId} back={back} drafts={drafts} outside={outside} key={c.id} {...{c,b,me,visible,rev,refresh}}/><Details c={c} meetings={b.meetings} visible={visible}/></>:filtered.length?<Empty>Sélectionnez une conversation dans la liste.</Empty>:null}</div>
}
function reportName(type:string|null){
 return ({question_prix:'Question commerciale',incompris:'Réponse à vérifier',agenda:'Agenda',transfert:'Transfert à Jorge'} as Record<string,string>)[type||'']||'Signalement'
}
export function Reports({b,open,visible}:{b:Board;open:Open;visible:boolean}){
 return <section className="panel rounded-xl border border-line bg-surface p-5"><h2>Les plus récents</h2>
 {b.reports.map(m=>{
   const c=b.conversations.find(x=>x.id===m.conversation_id)
   return <button key={m.id} className="report-row" onClick={()=>open(m.conversation_id,m.id)}>
    <span><strong>{reportName(m.signalement)}</strong> · {c?nom(c):'Conversation'}<br/>{privateText(m.texte,visible)}</span>
    <small>{dateLabel(m.envoye_le)} · {heure(m.envoye_le)} ↗</small></button>
 })}
 {!b.reports.length&&<Empty>Aucun signalement.</Empty>}</section>
}
export function Agenda({b,view,open}:{b:Board;view:string;open:Open}){
 const [mode,setMode]=useState('Semaine'),[focus,setFocus]=useState(jour(Date.now()))
 const [advisor,pick]=useState('Tous')
 const month=mode==='Mois',base=month?focus.slice(0,7)+'-01':focus
 const weekday=(new Date(base+'T12:00:00Z').getUTCDay()+6)%7,first=shiftDay(base,-weekday)
 function move(n:number){if(!month){setFocus(shiftDay(focus,7*n));return}const d=new Date(base+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);setFocus(d.toISOString().slice(0,10))}
 if(view!=='Calendrier'){const rows=b.meetings.filter(r=>r.statut===(view==='Annulés'?'annule':'reserve'));return <section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>{view} <small>{rows.length}</small></h2>{rows.map(r=><RendezVous key={r.reference} {...{r,b,open}}/>)}{!rows.length&&<Empty>Aucun rendez-vous dans cette liste.</Empty>}</section>}
 const shortMonth=new Intl.DateTimeFormat('fr-CH',{month:'short',timeZone:'Europe/Zurich'})
 const weekdays=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']
 const linked=new Set(b.conversations.map(c=>c.id))
 function event(r:Meeting){
   const id=r.conversation_id
   const enabled=id&&linked.has(id)
   const unavailable=enabled?'':' · Conversation indisponible'
   return <button className={"cal-event mt-1 w-full p-1 text-left text-xs "+advisorColor(r.conseiller)}
     key={r.reference} disabled={!enabled} onClick={()=>enabled&&open(id)}
     aria-label={dateLabel(r.debut)+' · '+heure(r.debut)+' · '+r.conseiller+unavailable}>
     {heure(r.debut)} · {r.conseiller}{unavailable}
   </button>
 }
 const days=Array.from({length:month?Math.ceil((weekday+new Date(Date.UTC(+base.slice(0,4),+base.slice(5,7),0)).getUTCDate())/7)*7:7},(_,i)=>shiftDay(first,i))
 return <section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><div className="section-head flex items-center justify-between gap-2 pb-2.5 [&_button]:text-xs"><h2>{month?new Intl.DateTimeFormat('fr-CH',{month:'long',year:'numeric',timeZone:'Europe/Zurich'}).format(instant(base)):dateLabel(first)+' – '+dateLabel(days[6])}</h2><div className="controls flex flex-wrap items-center justify-end gap-2">{['Semaine','Mois'].map(v=><button key={v} aria-pressed={mode===v} onClick={()=>setMode(v)}>{v}</button>)}</div></div><div className="calendar-tools mb-4 flex items-center gap-2"><button aria-label="Période précédente" onClick={()=>move(-1)}>←</button><button onClick={()=>setFocus(jour(Date.now()))}>Aujourd’hui</button><button aria-label="Période suivante" onClick={()=>move(1)}>→</button></div><div className="legend flex flex-wrap gap-2 pb-4" aria-label="Filtrer par spécialiste">{['Tous','Jorge','Julien','Lamia'].map(k=><button key={k} className={k==='Tous'?'':advisorColor(k)} onClick={()=>pick(k)} aria-pressed={advisor===k}>{k}</button>)}</div><div className={"calendar grid grid-cols-7 border-l border-t border-line [&>div]:min-h-[80px] [&>div]:min-w-0 [&>*]:border-b [&>*]:border-r [&>*]:border-line [&>*]:p-1.5 [&>strong]:text-xs [&>strong]:text-muted "+(month?'month':'week')}>{weekdays.map(x=><strong key={x}>{x}</strong>)}
 {days.map((d,i)=>{
   const events=b.meetings.filter(r=>r.statut==='reserve'&&(advisor==='Tous'||r.conseiller===advisor)&&jour(r.debut)===d)
   return <div className={d===jour(Date.now())?'today [&>b]:rounded-full [&>b]:bg-hover [&>b]:px-1.5 dark:[&>b]:bg-accent dark:[&>b]:text-[#203021]':''} key={d}>
    <b>{!month&&<span className="day-name">{weekdays[i]} </span>}{Number(d.slice(-2))}
    {month&&d.slice(0,7)!==base.slice(0,7)&&' '+shortMonth.format(instant(d))}</b>
    {events.map(event)}
    {!month&&!events.length&&<span className="day-name"> · Aucun rendez-vous</span>}
   </div>
 })}</div></section>
}
export function Statistics({rev}:{rev:number}){
 const [attempt,retry]=useState(0)
 const [period,setPeriod]=useState(7),[s,setS]=useState<Stats>(),[error,setError]=useState(false)
 useEffect(()=>{let active=true;const day=jour(Date.now()),debut=period?instant(shiftDay(day,1-period)).toISOString():null
 db.rpc('statistiques',{p_debut:debut,p_fin:new Date().toISOString()}).then(({data,error})=>{if(active){setError(!!error);setS(error?undefined:data)}});return ()=>{active=false}},[rev,period,attempt])
 return <><div className="period mb-4 flex items-center gap-2">{[[7,'7 jours'],[30,'30 jours'],[0,'Depuis le début']].map(([n,v])=><button key={n} aria-pressed={period===n} onClick={()=>{setPeriod(Number(n));if(period!==n)setS(undefined)}}>{v}</button>)}</div>{error?<p role="alert">Statistiques indisponibles. <button onClick={()=>{setError(false);retry(n=>n+1)}}>Réessayer</button></p>:!s?<Empty>Chargement…</Empty>:<><Metrics values={[['Demandes reçues',s.demandes],['Avec réponse de Serge',s.avec_reponse],['Délai médian de première réponse',duration(s.delai_median_secondes)],['Rendez-vous réservés',s.rdv_reserves],['Rendez-vous annulés',s.rdv_annules],['Transferts à Jorge',s.transferts],['Prises en main',s.prises_en_main]]}/><div className="columns grid grid-cols-2 gap-4 max-[800px]:grid-cols-1"><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>Demandes par canal</h2><Bars period={period?period+' derniers jours':'Depuis le début'} values={s.par_canal}/></section><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>Demandes par destination</h2><Bars period={period?period+' derniers jours':'Depuis le début'} values={s.par_destination}/></section></div></>}</>
}
