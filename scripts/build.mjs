import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import tailwindcss from 'tailwindcss'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const server = args.length === 2 && args[0] === '--cible' && args[1] === 'serveur'
if (args.length && !server) throw Error('Cible de compilation inconnue.')

const names = ['SUPABASE_URL','SUPABASE_CLE_PUBLIQUE','DASHBOARD_URL']
let localSettings = ''
if (names.some(name => process.env[name] === undefined)) {
  try { localSettings = await readFile(new URL('../../../mdp.env', import.meta.url), 'utf8') }
  catch (error) { if (error.code !== 'ENOENT') throw error }
}
function setting(name) {
  if (process.env[name] !== undefined) return process.env[name].trim()
  const line = localSettings.split(/\r?\n/).find(line => new RegExp('^\\s*(?:export\\s+)?'+name+'\\s*=').test(line))
  return line?.slice(line.indexOf('=')+1).trim().replace(/^(['"])(.*)\1$/, '$2') || ''
}
function address(value, name) {
  let url
  try { url = new URL(value) } catch { throw Error(name+' invalide.') }
  if (url.origin === 'null' || url.username || url.password || (name === 'DASHBOARD_URL' && value !== url.origin && value !== url.origin+'/'))
    throw Error(name+' doit contenir uniquement une origine.')
  return url.origin
}
const origin = address(setting('SUPABASE_URL'), 'SUPABASE_URL')
const publicKey = setting('SUPABASE_CLE_PUBLIQUE')
if (!/^https:\/\/[a-z\d-]+\.supabase\.co$/.test(origin) || !/^sb_publishable_[\w-]+$/.test(publicKey))
  throw Error('Configuration publique Supabase invalide.')
// Le lanceur local doit rester utilisable même si le domaine distant est déjà configuré.
const localOrigin = 'http://127.0.0.1:5180'
const dashboard = server ? address(setting('DASHBOARD_URL'), 'DASHBOARD_URL') : localOrigin
if (server && !dashboard.startsWith('https://') && dashboard !== 'http://localhost:3000')
  throw Error('DASHBOARD_URL exige HTTPS hors test Docker local.')
const redirect = dashboard + (server ? '/' : '/dashboard.html')
const logo = await readFile(new URL('../public/logo-onvoyage.avif', import.meta.url))
const bundle = await build({
  configFile:false, envFile:false, publicDir:false, root, logLevel:'silent',
  css:{postcss:{plugins:[tailwindcss({
    content:[root+'src/**/*.{ts,tsx}'],darkMode:'class',
    theme:{extend:{colors:Object.fromEntries(
      ['canvas','surface','line','muted','ink','accent','button','hover','field','raised','stream','incoming','outgoing']
        .map(name=>[name,'var(--'+name+')'])
    )}}
  })]}},
  define:{'import.meta.env.VITE_DASHBOARD_URL':JSON.stringify(redirect),'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(origin),'import.meta.env.VITE_SUPABASE_CLE_PUBLIQUE':JSON.stringify(publicKey),
    '__LOGO__':JSON.stringify('data:image/avif;base64,'+logo.toString('base64')), 'process.env.NODE_ENV':'"production"'},
  build:{write:false, lib:{entry:root+'src/main.tsx',name:'Onvoyage',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}
})
const pieces=(Array.isArray(bundle)?bundle:[bundle]).flatMap(item=>item.output)
const js=pieces.filter(p=>p.type==='chunk').map(p=>p.code).join('\n').replace(/<\/script/gi,'<\\/script')
const css=pieces.filter(p=>p.type==='asset'&&p.fileName.endsWith('.css')).map(p=>p.source).join('\n')
const html=`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="supabase-origin" content="${origin}"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Onvoyage · Dashboard de Serge</title><link rel="icon" href="data:,"><style>${css}</style></head><body><div id="root">${server?'Ouvrez le dashboard depuis son adresse officielle.':'Pour ouvrir le dashboard, double-cliquez sur « Ouvrir le dashboard » dans le dossier dashboard.'}</div><script>if(location.origin === new URL(${JSON.stringify(redirect)}).origin) { ${js}\n }</script></body></html>`
if (server) await mkdir(new URL('../dist/',import.meta.url),{recursive:true})
const target=new URL(server?'../dist/index.html':'../../dashboard.html',import.meta.url)
const tmp=new URL(target.href+'.'+process.pid+'.tmp')
await writeFile(tmp,html,{mode:0o600});await rename(tmp,target)
console.log(server?'dist/index.html fabriqué.':'dashboard.html fabriqué.')
