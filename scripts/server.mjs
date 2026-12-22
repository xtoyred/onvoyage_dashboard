import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
const supabase = html.match(/<meta name="supabase-origin" content="(https:\/\/[a-z0-9-]+\.supabase\.co)">/)?.[1]
if (!supabase) throw Error('Origine Supabase absente ou invalide.')
function hash(tag) {
  const start = html.indexOf('<'+tag+'>')
  const end = html.lastIndexOf('</'+tag+'>')
  const block = html.slice(start+tag.length+2,end)
  if (start < 0 || end <= start || !block) throw Error('Bloc de la page introuvable.')
  return "'sha256-"+createHash('sha256').update(block.replace(/\r\n?/g,'\n')).digest('base64')+"'"
}
const headers = {
  'Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer',
  'X-Onvoyage-Page':'dashboard-serveur',
  'Strict-Transport-Security':'max-age=31536000',
  'Content-Security-Policy':[
    "default-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'",
    "script-src "+hash('script'), "style-src "+hash('style'), 'img-src data:',
    'connect-src '+supabase+' '+supabase.replace('https:', 'wss:')
  ].join('; ')
}
const page = Buffer.from(html)
const port = Number(process.env.PORT || 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Port invalide.')
createServer((req,res)=>{
  // Comparer la cible brute pour refuser aussi les chemins avec segments relatifs.
  const read = req.method === 'GET' || req.method === 'HEAD'
  const root = read && req.url === '/'
  const health = read && req.url === '/sante'
  const body = root ? page : health ? 'ok' : ''
  res.writeHead(root || health ? 200 : 404, {
    ...headers,
    'Content-Type':(root ? 'text/html' : 'text/plain')+'; charset=utf-8',
    'Content-Length':Buffer.byteLength(body)
  })
  res.end(req.method === 'HEAD' ? undefined : body)
}).listen(port,'0.0.0.0')
