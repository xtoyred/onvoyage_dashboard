const zone='Europe/Zurich'
const dayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
const timeFormat=new Intl.DateTimeFormat('fr-CH',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export function phone(value:string){return value?'••••'+value.replace(/\D/g,'').slice(-4):'—'}
export function email(value:string){const [user,domain]=value.split('@');return domain?user.slice(0,1)+'•••@'+domain:'—'}
export function privateText(value:string,reveal:boolean){
  if(reveal)return value
  return value.replace(/[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}/g,email)
    .replace(/(?<=WhatsApp[ \t]{0,8}:[ \t]{0,8})[+()\d][\d ()\t.-]{5,}\d/gi,phone)
    .replace(/(?<!\w)\d{9,15}(?!\w)/g,phone)
    .replace(/(?<!\w)(?:\+\d{1,3}[ .()-]*|00\d{1,3}[ .()-]*|0(?=\d{1,3}[ .()-]?))\d(?:[ .()-]*\d){7,12}(?!\d)/g,phone)
}
export function instant(value:string|number):Date{
  if(typeof value==='number'||/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value))return new Date(value)
  const m=value.match(/^(\d{4}-\d\d-\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?$/)
  if(!m)return new Date(NaN)
  const utc=Date.parse(m[1]+'T'+(m[2]||'00')+':'+(m[3]||'00')+':'+(m[4]||'00')+'Z')
  let stamp=utc
  for(let i=0;i<3;i++){
    const parts=new Intl.DateTimeFormat('en',{timeZone:zone,timeZoneName:'shortOffset'}).formatToParts(stamp)
    const offset=Number(parts.find(p=>p.type==='timeZoneName')?.value.replace('GMT','')||0)
    const next=utc-offset*3600000
    if(next===stamp)break
    stamp=next
  }
  return new Date(stamp)
}
export function heure(x:string|number){return timeFormat.format(instant(x))}
export function jour(x:string|number){return dayFormat.format(instant(x))}
export function dateLabel(x:string|number){return new Intl.DateTimeFormat('fr-CH',{timeZone:zone,day:'numeric',month:'short',year:'numeric'}).format(instant(x))}
export function shiftDay(day:string,n:number){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function median(values:number[]){if(!values.length)return null;const s=[...values].sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2}
export function duration(s:number|null){return s==null?'—':s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':(s/3600).toLocaleString('fr-CH',{maximumFractionDigits:1})+' h'}
