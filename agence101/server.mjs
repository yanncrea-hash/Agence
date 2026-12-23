import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.PORT||3000);
const host=process.env.HOST||'127.0.0.1';
const production=process.env.NODE_ENV==='production';
const origin=new URL(process.env.PUBLIC_ORIGIN||`http://localhost:${port}`);
if(origin.pathname!=='/'||origin.search||origin.hash||origin.username||origin.password||!['http:','https:'].includes(origin.protocol))throw new Error('PUBLIC_ORIGIN doit être une origine valide sans chemin.');
if(production&&(!process.env.PUBLIC_ORIGIN||origin.protocol!=='https:'))throw new Error('PUBLIC_ORIGIN HTTPS obligatoire en production.');
const publicOrigin=origin.origin;
const webhook=process.env.CONTACT_WEBHOOK_URL||'';
const token=process.env.CONTACT_WEBHOOK_TOKEN||'';
if(webhook){const target=new URL(webhook);if(target.protocol!=='https:'||target.username||target.password||target.hash)throw new Error('Webhook HTTPS requis, sans identifiant dans l’URL.');}
const slugs=['seo','publicite','creation-web','e-commerce','crm-email','analytics','automatisation','formation'];
const pages=['/',...slugs.map(s=>'/expertises/'+s+'.html')];
const types={'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','js':'text/javascript; charset=utf-8','svg':'image/svg+xml','woff':'font/woff','txt':'text/plain; charset=utf-8'};
const routes=new Map([['/','index.html'],['/index.html','index.html'],['/confidentialite.html','confidentialite.html'],['/mentions-legales.html','mentions-legales.html'],['/styles.css','styles.css'],['/main.js','main.js'],['/assets/favicon.svg','assets/favicon.svg'],['/assets/roboto-400.woff','assets/roboto-400.woff'],['/assets/roboto-700.woff','assets/roboto-700.woff'],['/assets/LICENSE-Roboto.txt','assets/LICENSE-Roboto.txt'],...slugs.map(s=>['/expertises/'+s+'.html','expertises/'+s+'.html'])]);
function securityHeaders(res){
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy','same-origin');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  if(production)res.setHeader('Strict-Transport-Security','max-age=31536000');
  else res.setHeader('X-Robots-Tag','noindex, nofollow');
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function send(req,res,status,type,data,cache='no-store'){
  const bytes=Buffer.isBuffer(data)?data:Buffer.from(data);
  res.writeHead(status,{'Content-Type':type,'Content-Length':bytes.length,'Cache-Control':cache});
  res.end(req.method==='HEAD'?undefined:bytes);
}
function contactAnswer(req,res,status,message,{sent=false,demo=false}={}){
  if(req.headers.accept?.includes('application/json'))return send(req,res,status,'application/json; charset=utf-8',JSON.stringify({message,sent,demo}));
  return send(req,res,status,'text/html; charset=utf-8',`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Contact — Agence 101</title><link rel="stylesheet" href="/styles.css"></head><body><main class="section"><div class="container legal"><h1>Votre demande</h1><p>${esc(message)}</p><a class="button button-primary" href="/#contact">Retour au site ↗</a></div></main></body></html>`);
}
const rates=new Map();
const cleaner=setInterval(()=>{const now=Date.now();for(const [ip,r]of rates)if(r.until<=now)rates.delete(ip);},60000);cleaner.unref();
function limited(ip){
  const now=Date.now();let r=rates.get(ip);
  if(!r||r.until<=now){if(!r&&rates.size>=10000)return true;r={count:0,until:now+60000};rates.set(ip,r);}
  return ++r.count>5;
}
const interests=new Set(['SEO','SEA & Social Ads','Création & refonte web','E-commerce & CRO','CRM & emailing','Data & analytics','IA & automatisation','Formation & consulting','Audit & stratégie','Projet web ou marketing','Accompagnement continu','Autre']);
const budgets=new Set(['','Moins de 1 000 €','1 000 à 3 000 €','3 000 à 10 000 €','Plus de 10 000 €']);
function valid(s,min,max){return typeof s==='string'&&s.trim().length>=min&&s.trim().length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s);}
async function handleContact(req,res){
  const reply=(status,message,extra)=>contactAnswer(req,res,status,message,extra);
  if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(405,'Méthode non autorisée.');}
  if(req.headers.origin!==publicOrigin&&!( !production && req.headers.origin===`http://127.0.0.1:${port}`))return reply(403,'Origine non autorisée.');
  if(req.headers['sec-fetch-site']==='cross-site')return reply(403,'Origine non autorisée.');
  if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')return reply(415,'Format non accepté.');
  if(limited(req.socket.remoteAddress||'unknown'))return reply(429,'Trop de tentatives. Réessayez dans une minute.');
  if(Number(req.headers['content-length']||0)>16000)return reply(413,'Demande trop volumineuse.');
  const chunks=[];let size=0;
  try{
    for await(const chunk of req){size+=chunk.length;if(size>16000){res.setHeader('Connection','close');return reply(413,'Demande trop volumineuse.');}chunks.push(chunk);}
    const fields=new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
    const keys=['firstName','lastName','email','company','interest','budget','message','website','consent'];
    if([...fields.keys()].some(k=>!keys.includes(k)||fields.getAll(k).length!==1))return reply(400,'Demande invalide.');
    const d=Object.fromEntries(fields);
    if((d.website||'').trim()!==''||!valid(d.firstName,1,80)||!valid(d.lastName,1,80)||!valid(d.email,3,180)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.email)||d.email.split('@').length!==2||!valid(d.company||'',0,150)||!interests.has(d.interest)||!budgets.has(d.budget||'')||!valid(d.message,10,2500)||d.consent!=='oui')return reply(400,'Vérifiez les champs obligatoires.');
    if(!webhook)return production?reply(503,'Le formulaire n’est pas encore configuré.'):reply(200,'Test réussi : mode démonstration. Aucune donnée transmise ni enregistrée.',{demo:true});
    const lead={firstName:d.firstName.trim(),lastName:d.lastName.trim(),email:d.email.trim(),company:(d.company||'').trim(),interest:d.interest,budget:d.budget||'',message:d.message.trim(),consent:true,submittedAt:new Date().toISOString()};
    try{
      const headers={'Content-Type':'application/json'};if(token)headers.Authorization=`Bearer ${token}`;
      const response=await fetch(webhook,{method:'POST',headers,body:JSON.stringify(lead),redirect:'error',signal:AbortSignal.timeout(8000)});
      await response.body?.cancel();
      if(!response.ok)return reply(502,'Le service de contact n’a pas confirmé la réception.');
      return reply(200,'Votre demande a bien été transmise. Merci !',{sent:true});
    }catch{return reply(502,'Le service de contact est temporairement indisponible.');}
  }catch{return reply(400,'Demande invalide.');}
}
async function htmlFile(req,res,status,file,canonical){
  try{
    let html=await readFile(path.join(root,'public',file),'utf8');
    if(canonical&&production)html=html.replace('<!--SEO_CANONICAL-->',`<link rel="canonical" href="${esc(publicOrigin+canonical)}"><meta property="og:url" content="${esc(publicOrigin+canonical)}">`);
    // Les liens de la page 404 restent valides quelle que soit la profondeur demandée.
    if(status===404)html=html.replace(/(href|src)="(?!\/|#)([^"]+)"/g,'$1="/$2"');
    return send(req,res,status,types.html,html,'no-cache');
  }catch{return send(req,res,500,types.txt,'Erreur de serveur.');}
}
const server=http.createServer(async(req,res)=>{
  securityHeaders(res);
  let u;try{u=new URL(req.url,'http://localhost');}catch{return send(req,res,400,types.txt,'Requête invalide.');}
  // N’utiliser que les chemins explicitement routés, jamais une concaténation de requêtes.
  const pathname=u.pathname;
  if(pathname==='/contact')return handleContact(req,res);
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return send(req,res,405,types.txt,'Méthode non autorisée.');}
  if(pathname==='/robots.txt')return send(req,res,200,types.txt,production?`User-agent: *\nAllow: /\nSitemap: ${publicOrigin}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n');
  if(pathname==='/sitemap.xml'){
    const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(p=>'<url><loc>'+esc(publicOrigin+p)+'</loc></url>').join('')+'</urlset>';
    return send(req,res,200,'application/xml; charset=utf-8',xml);
  }
  if(production&&pathname==='/index.html'){res.writeHead(308,{Location:'/'+u.search,'Cache-Control':'no-cache'});return res.end();}
  const file=routes.get(pathname);
  if(!file)return htmlFile(req,res,404,'404.html');
  if(file.endsWith('.html')) return htmlFile(req,res,200,file,file==='index.html'?'/':pathname);
  try{const bytes=await readFile(path.join(root,'public',file));return send(req,res,200,types[file.split('.').at(-1)],bytes,'public, max-age=3600');}
  catch{return send(req,res,500,types.txt,'Erreur de serveur.');}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=5000;server.maxHeadersCount=60;
server.listen(port,host,()=>console.log(`Agence 101 : http://${host}:${port}`));
