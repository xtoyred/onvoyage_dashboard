import {expect,it} from 'vitest'
import {handDuration,inHand,activeThread,contactNumber,Drafts,transferCount,deletionError} from './inbox'

it('F1 masque les deux sources, y compris après affichage',()=>{
  for(const c of [{id:'wa-41790000000',whatsapp:null},{id:'simulation',whatsapp:'41790000000'}]){
    expect([false,true,false].map(v=>contactNumber(c,v))).toEqual(['••••0000','41790000000','••••0000'])
  }
})
it('F2 conserve A après une arrivée sur B puis une sortie du filtre',()=>{
  const a={id:'A'},b={id:'B'}
  const id=activeThread('',[a,b],[a,b])!.id
  expect(activeThread(id,[b,a],[b,a])).toBe(a)
  expect(activeThread(id,[b,a],[b])).toBe(a)
  expect(activeThread(id,[b],[b])).toBeUndefined()
})
it('F3 sépare les brouillons et les oublie à la déconnexion',()=>{
  const drafts=new Drafts()
  drafts.write('A','Bonjour')
  expect(drafts.read('B')).toBe('')
  drafts.write('B','Bonsoir')
  expect(drafts.read('A')).toBe('Bonjour')
  drafts.sent('B','ancien texte')
  expect(drafts.read('B')).toBe('Bonsoir')
  drafts.sent('B','Bonsoir')
  expect(drafts.read('B')).toBe('')
  drafts.clear()
  expect(drafts.read('A')).toBe('')
})

it('F5 distingue les transferts en attente des dossiers déjà pris',()=>{
  const transfers=Array.from({length:8},(_,i)=>({statut:'transferee' as const,main_a:i<2?null:'u'}))
  expect(transferCount([...transfers,{statut:'ouverte',main_a:null}])).toBe('2 à reprendre sur 8')
})

it('F14 explique le verrou et ne relaie aucune erreur inconnue',()=>{
  expect(deletionError('55P03')).toBe('Mise à jour en cours, réessayez dans quelques secondes.')
  expect(deletionError('42501')).toContain('Accès refusé')
  expect(deletionError('22023')).toContain('Sélection invalide')
  expect(deletionError('message interne')).toBe('Suppression non confirmée. Vérifiez la liste avant de réessayer.')
})

it.each([
  [59,'59 min',false],[60,'1 h',true],[135,'2 h 15',true],
  [65,'1 h 05',true],[0,'0 min',false]
])('main depuis %i minutes', (minutes,label,overdue)=>{
  const start='2026-12-23T14:59:00+01:00'
  expect(handDuration(start,Date.parse(start)+minutes*60000)).toEqual({label,overdue})
})

it('distingue une prise en main d’un transfert sans titulaire',()=>{
  expect(inHand({serge_actif:false,main_a:'a'})).toBe(true)
  expect(inHand({serge_actif:false,main_a:null})).toBe(false)
  expect(inHand({serge_actif:true,main_a:'a'})).toBe(false)
  expect(handDuration(null,Date.now())).toBeNull()
})
