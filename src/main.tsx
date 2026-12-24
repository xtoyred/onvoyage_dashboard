import {heure,dateLabel} from './format'
import {inHand,Drafts,pending,transferCount} from './inbox'
import React,{useEffect,useState,useRef,useLayoutEffect} from 'react'
import {createRoot} from 'react-dom/client'
import type {Session} from '@supabase/supabase-js'
import {db,loadBoard,type Board} from './data'
import {Agenda,Reports,ConversationView,Overview,Statistics} from './screens'
import {hasRecovery,NewPassword,RequestLink} from './recovery'
import {animateIn,useAppearance} from './appearance'
import './style.css'
declare const __LOGO__:string
const title="Vue d'ensemble"
const names=[title,'Toutes','Ouvertes','Avec rendez-vous','Transférées','Signalements de Serge','Calendrier','Rendez-vous','Annulés','Statistiques']
function Logo(){return <img className="logo block w-[150px] invert dark:invert-0" src={__LOGO__} alt="Onvoyage"/>}
function Login(){
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const [request,setRequest]=useState(false)
  return <main className="login min-h-screen grid place-items-center p-8 dark:bg-[radial-gradient(ellipse_at_25%_12%,#233c30_0%,transparent_55%)] dark:bg-[#101915]"><section className="login-card w-full max-w-[400px] rounded-2xl border border-line bg-surface p-9 max-[520px]:p-6 dark:bg-[#1a2620] dark:shadow-2xl [&_form]:my-6 [&_form]:grid [&_form]:gap-4 [&_input]:mt-1 [&_h1]:my-2"><Logo/><div className="rule my-6 border-t border-line"/><p className="eyebrow text-[.68rem] tracking-[.13em] uppercase font-semibold text-muted dark:text-accent">Espace conseiller</p><>{hasRecovery?<NewPassword/>:request?<RequestLink back={()=>setRequest(false)}/>:<><h1>Connexion</h1><p className="muted text-muted">Accédez au tableau de bord de Serge.</p><form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');try{const r=await db.auth.signInWithPassword({email:String(f.get('email')).trim(),password:String(f.get('password'))});if(r.error)throw r.error}catch{setError('Connexion impossible. Vérifiez vos identifiants et votre connexion.')}finally{setBusy(false)}}}>
    <label>E-mail<input type="email" name="email" autoComplete="username" required/></label><label>Mot de passe<input type="password" name="password" autoComplete="current-password" required/></label>{error&&<p role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy?'Connexion en cours…':'Se connecter'}</button></form><button onClick={()=>setRequest(true)}>Mot de passe oublié</button></>}</></section></main>
}
function App(){
 const [session,setSession]=useState<Session|null|undefined>(undefined)
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((_event,s)=>setSession(s));return ()=>data.subscription.unsubscribe()},[])
 if(hasRecovery)return <Login/>
 if(session===undefined)return <p className="notice py-5 text-muted">Ouverture du dashboard…</p>
 return session?<Workspace key={session.user.id} uid={session.user.id}/>:<Login/>
}
function Workspace({uid}:{uid:string}){
 const [drafts]=useState(()=>new Drafts())
 useEffect(()=>()=>drafts.clear(),[drafts])
 const {dark,toggle}=useAppearance()
 const content=useRef<HTMLDivElement>(null),shell=useRef<HTMLDivElement>(null)
 const [reportId,setReportId]=useState<number>()
 const [page,setPage]=useState(title),[selected,setSelected]=useState(''),[visible,setVisible]=useState(false),[menu,setMenu]=useState(false)
 const [lastRead,setLastRead]=useState(0)
 const stamp=lastRead?dateLabel(lastRead)+' à '+heure(lastRead):''
 const [board,setBoard]=useState<Board>(),[error,setError]=useState(''),[live,setLive]=useState(false),[rev,refresh]=useState(0)
 useEffect(()=>{
   let alive=true,timer:ReturnType<typeof setTimeout>,rejoin:ReturnType<typeof setTimeout>,revision=0
   function update(){clearTimeout(timer);timer=setTimeout(()=>{if(alive)refresh(n=>n+1)},180)}
   let channel:ReturnType<typeof db.channel>
   function subscribe(){
     const generation=++revision
     channel=db.channel('dashboard-'+generation)
     for(const table of ['conversations','messages','rendez_vous'])channel.on('postgres_changes',{event:'*',schema:'tableau',table},update)
     channel.subscribe(status=>{
       if(!alive||generation!==revision)return
       setLive(status==='SUBSCRIBED')
       if(status==='SUBSCRIBED'){clearTimeout(rejoin);update()}
       else if(['TIMED_OUT','CHANNEL_ERROR','CLOSED'].includes(status)){
         clearTimeout(rejoin);rejoin=setTimeout(()=>{revision++;void db.removeChannel(channel).finally(()=>{if(alive)subscribe()})},5000)
       }
     })
   }
   subscribe();const poll=setInterval(update,30000)
   return ()=>{alive=false;clearInterval(poll);clearTimeout(timer);clearTimeout(rejoin);void db.removeChannel(channel)}
 },[])
 useEffect(()=>{let active=true;loadBoard().then(b=>{if(active){setBoard(b);setLastRead(Date.now());setError('')}}).catch(()=>{if(active)setError('Impossible d’actualiser les conversations.')});return ()=>{active=false}},[rev])
 useLayoutEffect(()=>animateIn(content.current),[page,!!board])
 useLayoutEffect(()=>animateIn(shell.current,0),[dark])
 function navigate(p:string){setReportId(undefined);setPage(p);setMenu(false);setSelected('')}
 function open(id:string,note?:number){setReportId(note);setSelected(id);setPage('Toutes');setMenu(false)}
 const me=board?.team.find(m=>m.user_id===uid&&m.actif)
 const waiting=board?.conversations.filter(pending).length??0
 const totals:Record<string,number>={}
 if(board){
   totals.Toutes=board.conversations.length
   totals['En main']=board.conversations.filter(inHand).length
   for(const [key,value] of Object.entries({'Ouvertes':'ouverte','Avec rendez-vous':'avec_rdv','Transférées':'transferee'}))
     totals[key]=board.conversations.filter(c=>c.statut===value).length
   totals[names[5]]=board.reports.length
 }
 function link(p:string){return <button key={p} className="nav flex-wrap border-0 bg-transparent px-4 py-1.5 text-left text-muted hover:bg-hover aria-[current=page]:bg-[#edf4ed] aria-[current=page]:text-accent dark:text-[#b8c7bc] dark:aria-[current=page]:bg-[#2e4032] dark:aria-[current=page]:text-[#e0efd6]" aria-current={page===p?'page':undefined} onClick={()=>navigate(p)}><span>{p}</span>{p in totals&&<>
   <b className={'desktop-count'+(waiting>0&&p==='Transférées'?' urgent':'')}>
     {p==='Transférées'&&waiting>0?waiting+' à reprendre':totals[p]}
   </b>
   <b className={'mobile-count'+(waiting>0&&p==='Transférées'?' urgent':'')}>
     {waiting>0&&p==='Transférées'&&<span aria-label="En attente">⚠ </span>}
     {p==='Transférées'&&board?transferCount(board.conversations):totals[p]}
   </b>
 </>}</button>}
 const conversations=page==='En main'||names.slice(1,5).includes(page),agenda=names.slice(6,9).includes(page)
 return <div className="shell min-h-screen grid grid-cols-[minmax(248px,max-content)_minmax(0,1fr)] max-[1100px]:grid-cols-[minmax(232px,max-content)_minmax(0,1fr)] max-[800px]:block" ref={shell}><aside className={"sidebar sticky top-0 flex h-screen flex-col overflow-y-auto border-r border-line bg-canvas px-[18px] pb-[18px] pt-[30px] dark:bg-[#101813] max-[1100px]:px-3 max-[800px]:fixed max-[800px]:left-2 max-[800px]:top-[95px] max-[800px]:z-10 max-[800px]:h-auto max-[800px]:max-h-[calc(100dvh-105px)] max-[800px]:w-[205px] max-[800px]:rounded-lg max-[800px]:border [&_nav]:flex [&_nav]:flex-col [&_nav]:gap-0.5 [&_nav_strong]:mx-2.5 [&_nav_strong]:mt-2 [&_nav_strong]:text-sm [&_nav_p]:mx-2.5 [&_nav_p]:mb-2 [&_nav_p]:mt-6 "+(menu?'flex':'max-[800px]:hidden')}><Logo/><p className="identity mx-2 mb-8 mt-2.5 text-[.81rem] text-muted">Serge · Assistant WhatsApp</p><nav>{link(title)}<p className="eyebrow text-[.68rem] tracking-[.13em] uppercase font-semibold text-muted dark:text-accent">Service client</p><strong>Conversations</strong>{names.slice(1,5).map(link)}{link('En main')}{link(names[5])}<strong>Agenda</strong>{names.slice(6,9).map(link)}<p className="eyebrow text-[.68rem] tracking-[.13em] uppercase font-semibold text-muted dark:text-accent">Business</p>{link('Statistiques')}</nav><div className="sidefoot mt-auto grid gap-3 pt-5"><button onClick={()=>void db.auth.signOut({scope:'local'})}>Déconnexion</button></div></aside>
 <main className="workspace min-w-0 p-[clamp(18px,2.6vw,44px)] max-[1100px]:p-[18px] max-[520px]:p-3"><header className="top mb-5 flex items-center justify-between gap-3 border-b border-line pb-[1.45rem] max-[520px]:items-start"><div><button className="menu mb-2 hidden max-[800px]:inline-block" onClick={()=>setMenu(!menu)}>Menu</button><p className="eyebrow text-[.68rem] tracking-[.13em] uppercase font-semibold text-muted dark:text-accent">{conversations||page===names[5]?'Service client / Conversations':agenda?'Service client / Agenda':page==='Statistiques'?'Business':'Onvoyage'}</p><h1>{page}</h1></div><div className="controls flex flex-wrap items-center justify-end gap-2"><button onClick={toggle}>{dark?'Mode clair':'Mode nuit'}</button><button aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?'Masquer les numéros':'Afficher les numéros'}</button>{!error&&board&&<div role="status" className="text-xs text-right">
 {live?<span className="text-accent dark:text-[#b5deac]">Base de données · En direct</span>:
 <><p>Actualisation toutes les 30 secondes.</p><p>Dernière lecture réussie le {stamp}.</p></>}
 </div>}</div></header>
 {error&&<p className="alert" role="alert">{error} {stamp&&<>Données affichées du {stamp}. </>}<button onClick={()=>refresh(n=>n+1)}>Réessayer</button></p>}
 <div ref={content}>{!board?error?null:<p className="notice py-5 text-muted">Chargement des données…</p>:!me?<p className="notice py-5 text-muted">Votre compte ne dispose pas d’un accès actif à l’équipe.</p>:
 page===title?<Overview b={board} open={open} navigate={navigate} visible={visible}/>:conversations?<ConversationView key={page} b={board} me={me} reportId={reportId} lastRead={lastRead} failed={!!error} showAll={()=>navigate('Toutes')} drafts={drafts} filter={page} id={selected} select={id=>{setSelected(id);setReportId(undefined)}} visible={visible} rev={rev} refresh={()=>refresh(n=>n+1)}/>:page===names[5]?<Reports b={board} open={open} visible={visible}/>:agenda?<Agenda b={board} view={page} open={open}/>:<Statistics rev={rev}/>}</div></main></div>
}
createRoot(document.getElementById('root')!).render(<App/>)
