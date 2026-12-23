import {placeReports} from './reports'
import {createClient} from '@supabase/supabase-js'
import {instant,jour} from './format'
export const db=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_CLE_PUBLIQUE,{db:{schema:'tableau'},auth:{detectSessionInUrl:false}})
export interface Conversation {id:string;essai:boolean;prenom:string|null;nom:string|null;email:string|null;whatsapp:string|null;destination:string|null;canal:string|null;formulaire:Record<string,string>;statut:'ouverte'|'avec_rdv'|'transferee';serge_actif:boolean;main_a:string|null;main_depuis:string|null;transfert_raison:string|null;transfert_le:string|null;cree_le:string;dernier_message_le:string;dernier_message_de:string;dernier_message_extrait:string|null}
export interface Message {signalement:string|null;execution:string|null;conversation_id:string;id:number;de:string;texte:string;choix:{items?:{title:string}[]}|null;auteur:string|null;envoi:string|null;envoi_erreur:string|null;envoye_le:string;evenement:string|null}
export interface Meeting {reference:string;conversation_id:string|null;conseiller:string;debut:string;fin:string;statut:string;note:string|null;annule_le:string|null}
export interface Member {user_id:string;prenom:string;role:string;actif:boolean}
export interface Stats {demandes:number;avec_reponse:number;delai_median_secondes:number|null;rdv_reserves:number;rdv_annules:number;transferts:number;prises_en_main:number;par_canal:Record<string,number>;par_destination:Record<string,number>}
export function nom(c:Conversation){return Object.keys(c.formulaire||{}).length?[c.prenom,c.nom].filter(Boolean).join(' ')||'Voyageur':'Voyageur sans formulaire'}
type Page<T>={data:T[]|null;error:unknown}
async function pages<T>(load:(start:number,end:number)=>PromiseLike<Page<T>>):Promise<T[]>{
  const rows:T[]=[]
  for(let offset=0;;offset+=500){
    const {data,error}=await load(offset,offset+499)
    if(error||!data)throw Error('Lecture impossible.')
    rows.push(...data)
    if(data.length<500)return rows
  }
}
export async function loadBoard(){
  const [conversations,meetings,team,reports,today]=await Promise.all([
    pages<Conversation>((a,b)=>db.from('conversations').select('*').order('dernier_message_le',{ascending:false}).order('id').range(a,b)),
    pages<Meeting>((a,b)=>db.from('rendez_vous').select('reference,conversation_id,conseiller,debut,fin,statut,note,annule_le').order('debut').order('reference').range(a,b)),
    pages<Member>((a,b)=>db.from('equipe').select('user_id,prenom,role,actif').order('user_id').range(a,b)),
    pages<Pick<Message,'id'|'conversation_id'|'texte'|'signalement'|'envoye_le'|'execution'>>((a,b)=>db.from('messages').select('id,conversation_id,texte,signalement,envoye_le,execution').not('signalement','is',null).order('envoye_le',{ascending:false}).order('id',{ascending:false}).range(a,b)),
    db.from('messages').select('id',{head:true,count:'exact'}).eq('de','voyageur').gte('envoye_le',instant(jour(Date.now())).toISOString()).lte('envoye_le',new Date().toISOString())
  ])
  if(today.error)throw Error('Comptage indisponible.')
  return {conversations,meetings,team,reports,today:today.count??0}
}
export type Board=Awaited<ReturnType<typeof loadBoard>>
export function thread(id:string){return pages<Message>((a,b)=>db.from('messages').select('id,conversation_id,signalement,execution,de,texte,choix,auteur,envoi,envoi_erreur,envoye_le,evenement').eq('conversation_id',id).order('envoye_le').order('id').range(a,b)).then(placeReports)}
