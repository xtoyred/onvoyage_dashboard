import {expect,it} from 'vitest'
import {placeReports} from './reports'
import type {Message} from './data'
function row(id:number,de:string,execution:string|null,signalement:string|null=null){
  return {id,de,execution,signalement} as Message
}
it('rattache les signalements au message concerné, une seule fois',()=>{
 const rows=[row(1,'voyageur','a'),row(2,'serge','a'),row(3,'voyageur','b'),row(4,'note','a','question_prix'),row(5,'note','a','agenda')]
 expect(placeReports(rows).map(m=>m.id)).toEqual([1,4,5,2,3])
})
it('conserve les notes de rendez-vous et les signalements sans message lié',()=>{
 const rows=[row(1,'voyageur','a'),row(2,'serge','a'),row(3,'note','a'),row(4,'note','x','incompris')]
 expect(placeReports(rows)).toEqual(rows)
})
