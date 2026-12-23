import {readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// Only these values are public. Never substitute arbitrary environment variables.
const fields={
 PUBLIC_FIREBASE_API_KEY:/^AIza[\w-]{35}$/,
 PUBLIC_FIREBASE_AUTH_DOMAIN:/^[a-z0-9-]+\.firebaseapp\.com$/,
 PUBLIC_FIREBASE_PROJECT_ID:/^[a-z0-9-]+$/,
 PUBLIC_FIREBASE_STORAGE_BUCKET:/^[a-z0-9.-]+$/,
 PUBLIC_FIREBASE_MESSAGING_SENDER_ID:/^\d+$/,
 PUBLIC_FIREBASE_APP_ID:/^\d+:\d+:web:[a-f0-9]+$/,
 PUBLIC_SCAN_ENDPOINT:/^https:\/\/[a-z0-9.-]+\.workers\.dev\/estimate$/,
 PUBLIC_CHAT_ENDPOINT:/^https:\/\/[a-z0-9.-]+\.workers\.dev\/chat$/,
 PUBLIC_PUSH_URL:/^https:\/\/[a-z0-9.-]+\.workers\.dev$/
};
export function render(html,source){
 const env=parseEnv(source);
 for(const [k,pattern] of Object.entries(fields)){
  if(!pattern.test(env[k]||''))throw Error('Missing or invalid '+k);
  if(!html.includes('__'+k+'__'))throw Error('Missing placeholder for '+k);
  html=html.replaceAll('__'+k+'__',()=>env[k]);
 }
 if(/__PUBLIC_\w+__/.test(html))throw Error('Unknown public setting');
 return html;
}
export function configuredHTML(){
 const data=process.env.SISWADIET_PUBLIC_ENV || readFileSync('.env','utf8');
 return render(readFileSync('index.html','utf8'),data);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const assets=['manifest.json','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png','active.js','active.css','leaflet.js','leaflet.css','leaflet-license.txt','notifications-sw.js'];
 let html=configuredHTML();
 if(process.env.GITHUB_RUN_NUMBER){
  const n=Number(process.env.GITHUB_RUN_NUMBER)+28;
  if(!Number.isSafeInteger(n)||n<29)throw Error('Bad build number');
  html=html.replace(/<meta\b[^>]*name=["']siswadiet-build["'][^>]*>/gi,'')
   .replace('</head>','<meta name="siswadiet-build" content="'+n+'">\n</head>');
 }
 if(existsSync('_site')&&readdirSync('_site').some(f=>f!=='index.html'&&!assets.includes(f)))throw Error('Unexpected files in _site');
 mkdirSync('_site',{recursive:true});
 for(const name of assets)copyFileSync(name,'_site/'+name);
 writeFileSync('_site/index.html',html);
}
