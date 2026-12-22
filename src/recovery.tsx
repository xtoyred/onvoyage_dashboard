import React,{useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
import {db} from './data'

export const dashboardUrl=import.meta.env.VITE_DASHBOARD_URL

function readRecovery(){
  const params=new URLSearchParams(location.hash.slice(1))
  if(!['access_token','refresh_token','type','error','error_code'].some(key=>params.has(key)))return null
  history.replaceState(null,'',location.pathname)
  const access_token=params.get('access_token'),refresh_token=params.get('refresh_token')
  return params.get('type')==='recovery' && access_token && refresh_token && !params.has('error')
    ? {access_token,refresh_token}:false
}
const incoming=readRecovery()
export const hasRecovery=incoming!==null
// La session du lien sert uniquement au changement de mot de passe dans cet onglet.
const client=incoming?createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_CLE_PUBLIQUE,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'onvoyage-recovery'}
}):null
const verified=client && incoming ? client.auth.setSession(incoming).then(r=>!r.error && !!r.data.user).catch(()=>false):Promise.resolve(false)

export function RequestLink({back}:{back:()=>void}){
  const [busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('')
  return <><h1>Mot de passe oublié</h1>{sent?<p role="status">Si cette adresse correspond à un compte, vous recevrez un e-mail. Utilisez le lien le plus récent dans votre boîte de réception.</p>:
    <form onSubmit={async e=>{
      e.preventDefault();const mail=String(new FormData(e.currentTarget).get('email')).trim()
      setBusy(true);setError('')
      try{const r=await db.auth.resetPasswordForEmail(mail,{redirectTo:dashboardUrl});if(r.error)throw r.error;setSent(true)}
      catch{setError('Demande non confirmée. Patientez un moment avant de réessayer.')}finally{setBusy(false)}
    }}><label>E-mail du compte Onvoyage<input type="email" name="email" autoComplete="email" required/></label>
    {error&&<p role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy?'Envoi en cours…':'Recevoir un lien'}</button></form>}
    <button onClick={back}>Retour à la connexion</button></>
}

export function NewPassword(){
  const [state,setState]=useState<'loading'|'ready'|'expired'|'done'>('loading')
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  useEffect(()=>{let active=true;verified.then(ok=>{if(active)setState(ok?'ready':'expired')});return ()=>{active=false}},[])
  const back=()=>location.replace(dashboardUrl)
  if(state==='loading')return <p role="status">Vérification du lien…</p>
  if(state==='expired')return <><h1>Lien inutilisable</h1><p>Demandez un nouveau lien depuis « Mot de passe oublié » sur la page de connexion.</p><button onClick={back}>Retour à la connexion</button></>
  if(state==='done')return <><h1>Mot de passe enregistré</h1><p>Connectez-vous avec votre nouveau mot de passe.</p><button className="primary" onClick={back}>Continuer</button></>
  return <><h1>Nouveau mot de passe</h1><form onSubmit={async e=>{
    e.preventDefault();const form=e.currentTarget,fields=new FormData(form),password=String(fields.get('nouveau'))
    if(password!==fields.get('confirmation')){setError('Les deux saisies doivent être identiques.');return}
    setBusy(true);setError('')
    try{
      if(!client)throw Error()
      const {error:failure}=await client.auth.updateUser({password})
      if(failure){
        if(failure.status===401||failure.status===403){setState('expired');return}
        setError(failure.code==='same_password'?'Choisissez un mot de passe différent du précédent.':'Modification refusée. Vérifiez votre connexion et choisissez un mot de passe suffisamment robuste.');return
      }
      form.reset();setState('done');await client.auth.signOut({scope:'local'})
    }catch{setError('Modification non confirmée. Vérifiez votre connexion.')}finally{setBusy(false)}
  }}><label>Nouveau mot de passe<input name="nouveau" type="password" minLength={6} autoComplete="new-password" required/></label>
  <label>Confirmer le mot de passe<input name="confirmation" type="password" minLength={6} autoComplete="new-password" required/></label>
  {error&&<p role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy?'Enregistrement…':'Enregistrer le mot de passe'}</button></form></>
}
