import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {db,nom,thread,type Board,type Conversation,type Meeting,type Member,type Message,type Stats} from './data'
import {dateLabel,duration,email,heure,instant,jour,phone,privateText,shiftDay} from './format'
import {animateIn,liftCard} from './appearance'
function advisorColor(name:string){
 return name==='Lamia'?'lamia':name==='Julien'?'julien':'jorge'
}
type Open=(id:string)=>void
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
function Bars({values}:{values:Record<string,number>}){const sorted=Object.entries(values).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));return sorted.length?<div className="bars mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-x-4 gap-y-3 [&>div]:grid [&>div]:grid-cols-[1fr_auto] [&>div]:gap-1 [&>div]:text-[.86rem] dark:[&_strong]:text-accent">{sorted.map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong><progress value={v} max={Math.max(1,sorted[0][1])}/></div>)}</div>:<Empty>Aucune demande sur cette période.</Empty>}
function ContactRow({c,visible,onClick,active}:{c:Conversation;visible:boolean;onClick:()=>void;active?:boolean}){
 const name=nom(c),anon=!Object.keys(c.formulaire||{}).length
 return <button className={"contact group flex w-full items-start gap-2.5 rounded-none border-0 border-b border-line bg-transparent px-0.5 py-3 text-left last:border-b-0 "+(active?'rounded-md bg-hover dark:bg-[#2d4033]':'')} onClick={onClick}><span className="avatar grid size-[30px] shrink-0 place-items-center rounded-full bg-hover text-xs dark:bg-[#344a40] dark:text-[#cde4d5] max-[1100px]:hidden">{anon?'V':name.split(' ').slice(0,2).map(s=>s[0]).join('')}</span><span className="contact-text min-w-0 flex-1 [&_b]:block [&_small]:my-0.5 [&_small]:block [&_small]:truncate [&_em]:text-[.71rem] [&_em]:not-italic [&_em]:text-muted"><b>{name}</b><small>{privateText(c.dernier_message_extrait||'Aucun message',visible)}</small><span data-status={c.statut} className="badge rounded bg-hover px-1.5 py-0.5 text-[.7rem] dark:bg-[#293e30] dark:text-[#c1e4bc]">{labelStatus(c)}</span> <em>score —</em>{anon&&<small>Depuis le {dateLabel(c.cree_le)}</small>}</span><time className="text-[.71rem] text-muted">{jour(c.dernier_message_le)===jour(Date.now())?heure(c.dernier_message_le):dateLabel(c.dernier_message_le)}</time></button>
}
function RendezVous({r,b,open}:{r:Meeting;b:Board;open:Open}){
 const c=b.conversations.find(c=>c.id===r.conversation_id)
 return <button className={"appointment flex w-full items-center gap-2.5 rounded-none border-0 border-b border-line bg-transparent px-0.5 py-3 text-left last:border-b-0 [&_b]:block [&_small]:block "+advisorColor(r.conseiller)} disabled={!c} onClick={()=>c&&open(c.id)}><span className="timebox min-w-[95px] border-l-[3px] border-[var(--advisor)] pl-2.5">{heure(r.debut)}<small>{dateLabel(r.debut)}</small></span><span><b>{c?nom(c):'Conversation indisponible'}</b><small>{r.conseiller} · {r.statut==='annule'?'Annulé':'Google Meet'}</small></span></button>
}
export function Overview({b,open,navigate,visible}:{b:Board;open:Open;navigate:(p:string)=>void;visible:boolean}){
 const future=b.meetings.filter(r=>r.statut==='reserve'&&instant(r.debut).getTime()>=Date.now())
 const groups:Record<string,number>=Object.create(null)
 b.conversations.forEach(c=>{const k=c.canal||'Non renseigné';groups[k]=(groups[k]||0)+1})
 return <><Metrics values={[["Messages reçus aujourd’hui",b.today],['Conversations ouvertes',b.conversations.filter(c=>c.statut==='ouverte').length],['Conversations transférées',b.conversations.filter(c=>c.statut==='transferee').length],['Rendez-vous à venir',future.length]]}/>
 <section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>Demandes par canal d’acquisition</h2><Bars values={groups}/></section><div className="columns grid grid-cols-2 gap-4 max-[800px]:grid-cols-1"><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><div className="section-head flex items-center justify-between gap-2 pb-2.5 [&_button]:text-xs"><h2>Dernières conversations</h2><button onClick={()=>navigate('Toutes')}>Voir toutes</button></div>{b.conversations.slice(0,5).map(c=><ContactRow key={c.id} c={c} visible={visible} onClick={()=>open(c.id)}/>)}{!b.conversations.length&&<Empty>Aucune conversation.</Empty>}</section><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><div className="section-head flex items-center justify-between gap-2 pb-2.5 [&_button]:text-xs"><h2>Prochains rendez-vous</h2><button onClick={()=>navigate('Calendrier')}>Calendrier</button></div>{future.slice(0,5).map(r=><RendezVous key={r.reference} r={r} b={b} open={open}/>)}{!future.length&&<Empty>Aucun rendez-vous à venir.</Empty>}</section></div></>
}
function contactNumber(c:Conversation,visible:boolean){
 if(/^wa-\d{8,15}$/.test(c.id))return c.id.slice(3)
 return visible ? c.whatsapp||'—' : phone(c.whatsapp||'')
}
function Details({c,meetings,visible}:{c:Conversation;meetings:Meeting[];visible:boolean}){
 const form=c.formulaire||{},reserved=meetings.filter(r=>r.conversation_id===c.id)
 const fields=[['Destination',c.destination],['Voyageurs',form.Voyageurs],['Durée',form.Durée],['Budget',form.Budget],['Départ',form.Départ],['Message',form.Message],['Canal',c.canal]].filter(([,v])=>v)
 return <aside className="details overflow-auto border-l border-line p-4 text-[.84rem] max-[800px]:col-span-full max-[800px]:border-l-0 max-[800px]:border-t [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:border-t [&_h3]:border-line [&_h3]:pt-3 [&_p]:whitespace-pre-wrap [&_p]:break-words [&_p]:text-muted [&_dt]:mt-2 [&_dt]:text-xs [&_dt]:text-muted [&_dd]:break-words"><h2>Demande</h2>{Object.keys(form).length?<dl>{fields.map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd>{privateText(String(v),visible)}</dd></React.Fragment>)}</dl>:<p>Pas de formulaire : la conversation a commencé directement par un message.</p>}
 <h3>Contact</h3><p>WhatsApp · {contactNumber(c,visible)}<br/>{visible?c.email||'—':email(c.email||'')}</p><h3>Pour le conseiller</h3>{reserved.some(r=>r.note)?reserved.filter(r=>r.note).map(r=><p key={r.reference}>{privateText(typeof r.note==='string'?r.note:JSON.stringify(r.note),visible)}</p>):<p>Aucune note.</p>}
 <h3>Rendez-vous</h3>{reserved.length?reserved.map(r=><p key={r.reference}>{dateLabel(r.debut)} · {heure(r.debut)}<br/>{r.conseiller} · {r.statut==='reserve'?'Réservé':'Annulé'}</p>):<p>Aucun rendez-vous.</p>}
 <h3>Transfert</h3><p>{c.transfert_le?dateLabel(c.transfert_le)+' · '+heure(c.transfert_le):'Aucun transfert.'}{c.transfert_raison&&<><br/>{privateText(c.transfert_raison,visible)}</>}</p><h3>Priorité</h3><p>score —</p></aside>
}
interface ThreadProps{c:Conversation;b:Board;me:Member;visible:boolean;rev:number;refresh:()=>void}
function Dialogue({c,b,me,visible,rev,refresh}:ThreadProps){
 const [messages,setMessages]=useState<Message[]>([]),[draft,write]=useState(''),[busy,setBusy]=useState(false),[problem,setProblem]=useState(''),[loadError,setLoadError]=useState(false)
 const stream=useRef<HTMLDivElement>(null),stick=useRef(true),lock=useRef(false)
 useEffect(()=>{let active=true;thread(c.id).then(rows=>{if(active){setMessages(rows);setLoadError(false)}}).catch(()=>{if(active)setLoadError(true)});return ()=>{active=false}},[c.id,rev])
 useEffect(()=>{if(stick.current&&stream.current)stream.current.scrollTop=stream.current.scrollHeight},[messages])
 const hasControl=!c.serge_actif && c.main_a===me.user_id
 async function action(fn:'prendre_la_main'|'rendre_la_main'|'envoyer_reponse'){
  if(lock.current||(fn==='envoyer_reponse'&&!hasControl))return;lock.current=true;setBusy(true);setProblem('')
  try{const input=fn==='envoyer_reponse'?{p_conversation:c.id,p_texte:draft.trim()}:{p_conversation:c.id}
    const r=await db.rpc(fn,input);if(r.error)throw r.error
    if(fn==='envoyer_reponse'){write('');stick.current=true}refresh()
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
 const holder=b.team.find(m=>m.user_id===c.main_a)?.prenom||'Conseiller'
 return <div ref={dialogue} className="dialogue flex min-h-0 min-w-0 flex-col max-[800px]:h-[70vh] max-[520px]:h-[68vh]"><div data-status={c.statut} className="thread-head flex items-start justify-between gap-2 border-b border-line bg-raised p-4 [&_h2]:text-xl"><div className="min-w-0"><h2>{nom(c)}</h2>{c.statut==='transferee'&&<p className="transfer-reason"><b>Transfert à Jorge</b><br/>{privateText(c.transfert_raison||'Demande à reprendre',visible)}</p>}<small>{contactNumber(c,visible)} · {c.serge_actif?(c.statut==='transferee'?'En attente de prise en main':'Serge répond'):holder+' a la main'}</small></div><div className="ml-auto flex shrink-0 flex-col items-end gap-1">{c.main_a!==me.user_id&&<button disabled={busy} onClick={()=>action('prendre_la_main')}>Prendre la main</button>} {!c.serge_actif&&(me.role==='admin'||c.main_a===me.user_id)&&<button disabled={busy} onClick={()=>action('rendre_la_main')}>Rendre la main à Serge</button>}</div></div>
 <div className="stream min-h-0 flex-1 overflow-auto bg-stream p-4" ref={stream} onScroll={()=>{const el=stream.current;stick.current=!!el&&el.scrollHeight-el.scrollTop-el.clientHeight<90}}>{loadError&&<p role="alert">Lecture du fil impossible. <button onClick={refresh}>Réessayer</button></p>}
 {messages.map((m,i)=><React.Fragment key={m.id}>{(!i||jour(messages[i-1].envoye_le)!==jour(m.envoye_le))&&<p className="daybreak my-2 text-center text-[.71rem] text-muted">{dateLabel(m.envoye_le)}</p>}{m.signalement?<aside className="report" data-report={m.id}><strong>{reportName(m.signalement)} · {heure(m.envoye_le)}</strong><p>{privateText(m.texte,visible)}</p></aside>:m.de==='note'?<p className="event my-2 text-center text-[.71rem] text-muted">{privateText(m.texte,visible)} · {heure(m.envoye_le)}</p>:<article data-bubble={m.id} className={"bubble my-2.5 w-fit max-w-[85%] rounded-[10px] px-3.5 py-2.5 [&_p]:whitespace-pre-wrap [&_p]:break-words [&_p]:text-[.91rem] [&_b]:text-[.7rem] [&_small]:mt-0.5 [&_small]:block [&_small]:text-right [&_small]:text-[.7rem] dark:[&_b]:text-[#bdd0c0] dark:[&_small]:text-[#bdd0c0] "+(m.de==='voyageur'?'incoming bg-incoming':'outgoing ml-auto bg-outgoing')}><b>{m.de==='voyageur'?nom(c):m.de==='serge'?'Serge':b.team.find(t=>t.user_id===m.auteur)?.prenom||'Conseiller'}</b><p>{privateText(m.texte,visible)}</p>{m.choix?.items?.map(item=><span className="slot mr-1 mt-1 inline-block rounded border border-line bg-hover px-1.5 py-0.5 text-[.7rem] dark:border-[#72936c] dark:bg-[#293e30] dark:text-[#c1e4bc]" key={item.title}>{item.title}</span>)}<small>{heure(m.envoye_le)} {m.de==='conseiller'&&(' · '+(m.envoi==='envoye'?'Envoyé':m.envoi==='echec'?'Échec : '+privateText(m.envoi_erreur||'envoi impossible',visible):'En attente d’envoi'))}</small></article>}</React.Fragment>)}</div>
 {problem&&<p className="alert" role="alert">{problem}</p>}{c.essai&&<form className="composer grid grid-cols-[1fr_auto] gap-1.5 border-t border-line bg-raised p-4 [&_label]:col-span-full [&_small]:col-span-full [&_small]:text-[.69rem] [&_button]:self-end" onSubmit={e=>{e.preventDefault();if(hasControl&&draft.trim())void action('envoyer_reponse')}}><label htmlFor="reply">Réponse du conseiller</label><textarea disabled={!hasControl||busy} className="disabled:cursor-not-allowed disabled:opacity-50" id="reply" rows={2} maxLength={4000} value={draft} onChange={e=>write(e.target.value)} placeholder="Écrire une réponse…"/><button className="primary" disabled={!hasControl||busy||!draft.trim()}>Envoyer</button><small>{c.id.startsWith('wa-')?'Envoi WhatsApp depuis le numéro de Serge dans les 24 h suivant le dernier message reçu.':'Essai : le message part dans le simulateur, pas sur WhatsApp.'} {hasControl?'Serge ne répond pas tant que vous avez la main. Pensez à la lui rendre après votre réponse.':'Prenez la main pour répondre.'}</small></form>}</div>
}
export function ConversationView({b,me,filter,id,select,visible,rev,refresh}:{b:Board;me:Member;filter:string;id:string;select:Open;visible:boolean;rev:number;refresh:()=>void}){
 const [q,setQ]=useState(''),[limit,more]=useState(100)
 const norm=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
 const needle=norm(q),digits=q.replace(/\D/g,'')
 const rows=b.conversations.filter(c=>(filter==='Toutes'||labelStatus(c)===(filter==='Ouvertes'?'Ouverte':filter==='Avec rendez-vous'?filter:'Transférée'))&&(!needle||norm(nom(c)).includes(needle)||!!digits&&!!c.whatsapp?.replace(/\D/g,'').includes(digits)))
 const [checked,setChecked]=useState<Set<string>>(()=>new Set())
 const [removed,setRemoved]=useState<Set<string>>(()=>new Set())
 const [listOnly,setListOnly]=useState(false)
 const [confirmation,setConfirmation]=useState<string[]|null>(null)
 const [typed,setTyped]=useState(''),[sending,setSending]=useState(false),[failure,setFailure]=useState('')
 const dialog=useRef<HTMLDialogElement>(null),requestPending=useRef(false)
 const filtered=rows.filter(r=>!removed.has(r.id))
 const admin=me.role==='admin'&&me.actif
 const eligible=filtered.filter(r=>r.essai)
 const c=listOnly?undefined:filtered.find(r=>r.id===id)||filtered[0]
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
 function cancel(){setChecked(new Set());setFailure('')}
 function closeConfirm(){if(requestPending.current)return;setConfirmation(null);setTyped('')}
 async function erase(){
   if(!admin||!confirmation?.length||confirmation.length>500||requestPending.current||
      (confirmation.length>20&&typed!==String(confirmation.length)))return
   const ids=confirmation
   requestPending.current=true;setSending(true);setFailure('')
   try {
     const result=await db.rpc('supprimer_conversations_essai',{p_ids:ids})
     if(result.error){setFailure(result.error.message);return}
     setRemoved(previous=>new Set([...previous,...ids]))
     if(c&&ids.includes(c.id)){setListOnly(true);select('')}
     setChecked(new Set())
   } catch {setFailure('Suppression non confirmée. Vérifiez la liste avant de réessayer.')}
   finally {requestPending.current=false;setSending(false);setConfirmation(null);setTyped('');refresh()}
 }
 return <div className="inbox grid h-[max(580px,calc(100dvh-154px))] grid-cols-[minmax(190px,.85fr)_minmax(270px,1.65fr)_minmax(175px,.8fr)] overflow-hidden rounded-xl border border-line bg-surface max-[1100px]:grid-cols-[minmax(155px,.8fr)_minmax(220px,1.6fr)_minmax(145px,.75fr)] max-[800px]:h-auto max-[800px]:grid-cols-[minmax(140px,.7fr)_minmax(190px,1.3fr)] max-[520px]:block"><section className="inbox-list overflow-auto border-r border-line p-4 max-[800px]:h-[70vh] max-[520px]:h-[200px] [&_input[type=search]]:my-3 [&_time]:hidden"><h2>Conversations <small>{filtered.length}</small></h2>
 <input type="search" value={q} aria-label="Rechercher par nom ou numéro" placeholder="Nom ou numéro…" onChange={e=>{setQ(e.target.value);more(100);cancel()}}/>
 {admin&&<div className="mb-2 grid gap-1">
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
   {admin&&<input className="size-4 shrink-0 accent-accent" type="checkbox" value={r.id} checked={checked.has(r.id)} aria-label={'Sélectionner '+nom(r)} disabled={!r.essai||(!checked.has(r.id)&&checked.size>=500)} onChange={()=>toggle(r)}/>}
   <ContactRow c={r} active={r.id===c?.id} visible={visible} onClick={()=>{setListOnly(false);select(r.id)}}/>
 </div>)}
 {filtered.length>limit&&<button onClick={()=>more(limit+100)}>Afficher plus</button>}
 {!filtered.length&&<Empty>Aucun résultat.</Empty>}
 {confirmation&&<dialog ref={dialog} aria-labelledby="titre-suppression" className="m-auto w-[min(92vw,420px)] rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/40" onCancel={e=>{e.preventDefault();closeConfirm()}}>
   <h2 id="titre-suppression">Suppression définitive</h2>
   <p className="my-3">Supprimer définitivement {confirmation.length} conversation{confirmation.length>1?'s':''} d’essai, avec les messages et rendez-vous associés ?</p>
   {confirmation.length>20&&<label>Pour confirmer, saisissez {confirmation.length}.<input inputMode="numeric" value={typed} onChange={e=>setTyped(e.target.value)}/></label>}
   <div className="mt-4 flex justify-end gap-2"><button autoFocus disabled={sending} onClick={closeConfirm}>Annuler</button><button className="primary" disabled={sending||(confirmation.length>20&&typed!==String(confirmation.length))} onClick={()=>void erase()}>Confirmer la suppression</button></div>
 </dialog>}</section>{c?<><Dialogue key={c.id} {...{c,b,me,visible,rev,refresh}}/><Details c={c} meetings={b.meetings} visible={visible}/></>:<Empty>{filtered.length?'Sélectionnez une conversation dans la liste.':'Aucune conversation à afficher.'}</Empty>}</div>
}
function reportName(type:string|null){
 return ({question_prix:'Question commerciale',incompris:'Réponse à vérifier',agenda:'Agenda',transfert:'Transfert à Jorge'} as Record<string,string>)[type||'']||'Signalement'
}
export function Reports({b,open,visible}:{b:Board;open:Open;visible:boolean}){
 return <section className="panel rounded-xl border border-line bg-surface p-5"><h2>Les plus récents</h2>
 {b.reports.map(m=>{
   const c=b.conversations.find(x=>x.id===m.conversation_id)
   return <button key={m.id} className="report-row" onClick={()=>open(m.conversation_id)}>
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
 const days=Array.from({length:month?Math.ceil((weekday+new Date(Date.UTC(+base.slice(0,4),+base.slice(5,7),0)).getUTCDate())/7)*7:7},(_,i)=>shiftDay(first,i))
 return <section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><div className="section-head flex items-center justify-between gap-2 pb-2.5 [&_button]:text-xs"><h2>{month?new Intl.DateTimeFormat('fr-CH',{month:'long',year:'numeric',timeZone:'Europe/Zurich'}).format(instant(base)):dateLabel(first)+' – '+dateLabel(days[6])}</h2><div className="controls flex flex-wrap items-center justify-end gap-2">{['Semaine','Mois'].map(v=><button key={v} aria-pressed={mode===v} onClick={()=>setMode(v)}>{v}</button>)}</div></div><div className="calendar-tools mb-4 flex items-center gap-2"><button aria-label="Période précédente" onClick={()=>move(-1)}>←</button><button onClick={()=>setFocus(jour(Date.now()))}>Aujourd’hui</button><button aria-label="Période suivante" onClick={()=>move(1)}>→</button></div><div className="legend flex flex-wrap gap-2 pb-4" aria-label="Filtrer par spécialiste">{['Tous','Jorge','Julien','Lamia'].map(k=><button key={k} className={k==='Tous'?'':advisorColor(k)} onClick={()=>pick(k)} aria-pressed={advisor===k}>{k}</button>)}</div><div className={"calendar grid grid-cols-7 border-l border-t border-line [&>div]:min-h-[80px] [&>div]:min-w-0 [&>*]:border-b [&>*]:border-r [&>*]:border-line [&>*]:p-1.5 [&>strong]:text-xs [&>strong]:text-muted "+(month?'month':'week')}>{['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(x=><strong key={x}>{x}</strong>)}{days.map(d=><div className={d===jour(Date.now())?'today [&>b]:rounded-full [&>b]:bg-hover [&>b]:px-1.5 dark:[&>b]:bg-accent dark:[&>b]:text-[#203021]':''} key={d}><b>{Number(d.slice(-2))}</b>{b.meetings.filter(r=>r.statut==='reserve'&&(advisor==='Tous'||r.conseiller===advisor)&&jour(r.debut)===d).map(r=><button className={"cal-event mt-1 w-full border-l-[3px] border-l-[var(--advisor)] p-1 text-left text-xs "+advisorColor(r.conseiller)} key={r.reference} disabled={!r.conversation_id} onClick={()=>r.conversation_id&&open(r.conversation_id)}>{heure(r.debut)} · {r.conseiller}</button>)}</div>)}</div></section>
}
export function Statistics({rev}:{rev:number}){
 const [period,setPeriod]=useState(7),[s,setS]=useState<Stats>(),[error,setError]=useState(false)
 useEffect(()=>{let active=true;const day=jour(Date.now()),debut=period?instant(shiftDay(day,1-period)).toISOString():null
 db.rpc('statistiques',{p_debut:debut,p_fin:new Date().toISOString()}).then(({data,error})=>{if(active){setError(!!error);setS(error?undefined:data)}});return ()=>{active=false}},[rev,period])
 return <><div className="period mb-4 flex items-center gap-2">{[[7,'7 jours'],[30,'30 jours'],[0,'Depuis le début']].map(([n,v])=><button key={n} aria-pressed={period===n} onClick={()=>{setPeriod(Number(n));if(period!==n)setS(undefined)}}>{v}</button>)}</div>{error?<p role="alert">Statistiques indisponibles.</p>:!s?<Empty>Chargement…</Empty>:<><Metrics values={[['Demandes reçues',s.demandes],['Avec réponse de Serge',s.avec_reponse],['Délai médian de première réponse',duration(s.delai_median_secondes)],['Rendez-vous réservés',s.rdv_reserves],['Rendez-vous annulés',s.rdv_annules],['Transferts à Jorge',s.transferts],['Prises en main',s.prises_en_main]]}/><div className="columns grid grid-cols-2 gap-4 max-[800px]:grid-cols-1"><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>Demandes par canal</h2><Bars values={s.par_canal}/></section><section className="panel mb-4 min-w-0 rounded-xl border border-line bg-surface p-5 max-[520px]:p-3"><h2>Demandes par destination</h2><Bars values={s.par_destination}/></section></div></>}</>
}
