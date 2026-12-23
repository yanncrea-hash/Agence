import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const port=31439,origin=`http://localhost:${port}`;
let server;
before(async()=>{
  server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),HOST:'127.0.0.1',PUBLIC_ORIGIN:origin,CONTACT_WEBHOOK_URL:'',CONTACT_WEBHOOK_TOKEN:'fake-not-a-real-secret',NODE_ENV:'development'},stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Serveur non lancé')),4000);server.stdout.once('data',()=>{clearTimeout(timeout);resolve()});server.once('error',reject);server.once('exit',code=>{clearTimeout(timeout);reject(new Error('Sortie '+code))});});
});
after(()=>server?.kill());
const valid={firstName:'Test',lastName:'Local',email:'test@example.com',company:'',interest:'SEO',budget:'',message:'Un test de formulaire.',consent:'oui',website:''};
const post=(data,requestOrigin=origin)=>fetch(origin+'/contact',{method:'POST',headers:{Origin:requestOrigin,Accept:'application/json'},body:new URLSearchParams(data)});
test('Pages, assets, CSP, sitemap et robots',async()=>{
 for(const route of ['/','/styles.css','/main.js','/confidentialite.html','/mentions-legales.html','/assets/favicon.svg','/assets/roboto-400.woff','/expertises/seo.html','/expertises/publicite.html','/expertises/creation-web.html','/expertises/e-commerce.html','/expertises/crm-email.html','/expertises/analytics.html','/expertises/automatisation.html','/expertises/formation.html','/robots.txt','/sitemap.xml']){
  const r=await fetch(origin+route);assert.equal(r.status,200,route);assert.ok(r.headers.get('content-security-policy'));assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 }
 const sitemap=await(await fetch(origin+'/sitemap.xml')).text();assert.equal((sitemap.match(/<loc>/g)||[]).length,9);
});
test('Les sources privées et fichiers hors liste ne sont pas servis',async()=>{
 for(const route of ['/.env','/.env.example','/server.mjs','/package.json','/README.md','/build_pages.py','/assets/%2e%2e/.env','/api/contact'])assert.equal((await fetch(origin+route)).status,404,route);
 assert.ok(!(await(await fetch(origin+'/main.js')).text()).includes('fake-not-a-real-secret'));
});
test('Refus du GET contact',async()=>assert.equal((await fetch(origin+'/contact')).status,405));
test('Origine étrangère refusée',async()=>assert.equal((await post(valid,'https://other.example')).status,403));
test('Mode démonstration sans transmission',async()=>{const r=await post(valid);assert.equal(r.status,200);const body=await r.json();assert.equal(body.sent,false);assert.equal(body.demo,true);});
test('Email invalide refusé',async()=>assert.equal((await post({...valid,email:'not-an-email'})).status,400));
test('Consentement manquant refusé',async()=>assert.equal((await post({...valid,consent:''})).status,400));
test('Honeypot refusé',async()=>assert.equal((await post({...valid,website:'spam.example'})).status,400));
test('Champ inattendu refusé',async()=>assert.equal((await post({...valid,extra:'spam'})).status,400));
test('Limitation des requêtes',async()=>assert.equal((await post(valid)).status,429));
