/* Étape 3 (v3.49.0) : synchro automatique (ouverture, retour, minuteur réglable, session Google renouvelée, indicateur).
   Lancer : node dev/tests/etape3.test.js   (horloge simulée : Playwright page.clock) */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const reel=ms=>new Promise(r=>setTimeout(r,ms));
// Faux Capacitor : App (écouteurs déclenchables à la main) + SocialLogin (compte les connexions, peut refuser)
const CAP=`(function(){var P=function(v){return Promise.resolve(v)},L={};window.__L=L;window.__login=0;window.__mode='ok';
 localStorage.setItem('theta_natif_vu','1');localStorage.setItem('theta_natif_g','1');
 window.Capacitor={isNativePlatform:function(){return true},convertFileSrc:function(u){return u},Plugins:{
  App:{addListener:function(n,f){(L[n]=L[n]||[]).push(f);return P({remove:function(){}})},exitApp:function(){}},
  SocialLogin:{initialize:function(){return P()},logout:function(){return P()},
   login:function(){window.__login++;if(window.__mode==='cancel')return Promise.reject(new Error('cancelled 16'));return P({result:{accessToken:{token:'tok'+window.__login},profile:{email:'moi@exemple.fr'}}})}}}};})();`;
const appli=(browser,g,native)=>appareil(browser,g,native?'tel':'web',{clock:true,capacitor:native?CAP:null,init:native?null:"localStorage.setItem('x','1')"});
const gets=g=>g.req.driveGet;
// avance le temps simulé par pas de 'pas' ms, en laissant le réseau (réel) répondre entre deux pas
async function avancer(X,ms,pas=30e3){ for(let t=0;t<ms;t+=pas){ await X.page.clock.runFor(Math.min(pas,ms-t)); await reel(60); } await reel(250); }
const etat=X=>X.page.evaluate(()=>{ view='jour'; sub=null; render(); const e=document.getElementById('syncSt'); return e?e.textContent:null });
const expirer=X=>X.ev(()=>{ gTok={t:'vieux',exp:Date.now()-1000,scope:SCOPES}; localStorage.setItem('theta_v2_gtok',JSON.stringify(gTok)); });
async function recharger(X){
  const avant=await X.ev(()=>localStorage.getItem('theta_v2_state'));
  for(let i=0;i<5;i++){
    await X.page.reload(); await X.page.waitForFunction(()=>typeof S!=='undefined'&&typeof autoSync==='function');
    if(await X.ev(()=>!!S.settings.clientId)) return;
    await X.ev(v=>{ localStorage.setItem('theta_v2_state',v); },avant); await reel(300);   // course du harnais : on remet l'état et on recommence
  }
}
const config=X=>X.ev(()=>{ S.settings.autoSync=true; S.settings.syncEvery=2; S.settings.lastSync=Date.now()-3600e3; save(); });

(async()=>{
  const browser=await chromium.launch();

  console.log('1. Appli : démarrage à froid avec session expirée, puis rechargement avec données');
  let g=fauxGoogle(), N=await appli(browser,g,true);
  await config(N); await expirer(N);
  await recharger(N);
  await reel(3500);
  ok(await N.ev(()=>window.__login)===1,'1 connexion (renouvellement) au démarrage : '+await N.ev(()=>window.__login));
  ok(gets(g)>=1,'puis 1 synchro (Drive lu) : '+gets(g));
  ok(await N.ev(()=>S.settings.clientId)==='faux-client'&&await N.ev(()=>S.settings.autoSync===true),'réglages conservés après rechargement');
  ok(/^✓ Synchronisé · \d\d:\d\d$/.test(await etat(N)),'indicateur « ✓ Synchronisé · hh:mm » : '+await etat(N));
  await N.page.screenshot({path:'/tmp/claude-0/s/921984450367/scratchpad/etape3-jour.png'});
  await N.page.clock.pauseAt(new Date(Date.now()+2000)); await reel(100);

  console.log('2. Appli ouverte 60 min : synchro régulière, session renouvelée à l\'expiration');
  const g0=gets(g), l0=await N.ev(()=>window.__login);
  await avancer(N,60*60e3,60e3);
  const n2=gets(g)-g0; ok(n2>=25&&n2<=31,'environ 30 synchros en 60 min (toutes les 2 min) : '+n2);
  ok(await N.ev(()=>window.__login)-l0===1,'1 seul renouvellement de session sur la période : '+(await N.ev(()=>window.__login)-l0));
  ok(/^✓ Synchronisé/.test(await etat(N)),'toujours « ✓ Synchronisé »');

  console.log('3. Arrière-plan : plus de synchro ; retour : une synchro');
  await N.ev(()=>window.__L.appStateChange.forEach(f=>f({isActive:false})));
  const g3=gets(g); await avancer(N,10*60e3,60e3);
  ok(gets(g)===g3,'aucune synchro pendant 10 min en arrière-plan');
  await N.ev(()=>window.__L.appStateChange.forEach(f=>f({isActive:true}))); await avancer(N,1500,500);
  ok(gets(g)===g3+1,'une synchro au retour dans l\'appli : +'+(gets(g)-g3));
  const g3b=gets(g); await avancer(N,130e3,30e3); ok(gets(g)>g3b,'le minuteur est reparti');

  console.log('4. Réglage « toutes les 5 min »');
  await N.ev(()=>C.setting({dataset:{f:'syncEvery'},type:'select-one',value:'5'}));
  ok(await N.ev(()=>S.settings.syncEvery)===5,'réglage enregistré (5)');
  const g4=gets(g); await avancer(N,4*60e3,30e3); ok(gets(g)===g4,'rien avant 5 min');
  await avancer(N,70e3,10e3); ok(gets(g)===g4+1,'une synchro après 5 min : +'+(gets(g)-g4));
  await N.ev(()=>C.setting({dataset:{f:'syncEvery'},type:'select-one',value:'1'}));
  const g4b=gets(g); await avancer(N,65e3,5e3); ok(gets(g)>g4b,'1 min : le nouveau rythme s\'applique tout de suite');
  await N.ev(()=>C.setting({dataset:{f:'syncEvery'},type:'select-one',value:'2'}));
  ok(!(await N.ev(()=>Object.keys(prefPick()).includes('syncEvery'))),'le réglage n\'est pas synchronisé entre appareils');

  console.log('5. Fiche ouverte : synchro reportée, relancée à la fermeture');
  await N.ev(()=>openSheet('Essai','<p>fiche</p>')); const g5=gets(g);
  await avancer(N,3*60e3,30e3); ok(gets(g)===g5,'aucune synchro fiche ouverte');
  await N.ev(()=>closeSheet()); await avancer(N,1500,300); ok(gets(g)===g5+1,'une synchro à la fermeture : +'+(gets(g)-g5));

  console.log('6. Hors ligne');
  await N.ctx.setOffline(true); await reel(200);
  ok(await etat(N)==='☁️ Hors ligne','indicateur « ☁️ Hors ligne » : '+await etat(N));
  const g6=gets(g); await avancer(N,5*60e3,60e3); ok(gets(g)===g6,'aucune requête hors ligne');
  await N.ctx.setOffline(false); await avancer(N,1500,300); await reel(500);
  ok(gets(g)>g6,'retour du réseau : synchro tout de suite');

  console.log('6 bis. Réseau coupé alors que le navigateur se croit en ligne (cas de la WebView Android)');
  g.down=true; await avancer(N,2*60e3+1000,30e3);
  ok(await N.page.evaluate(()=>navigator.onLine),'navigator.onLine reste vrai');
  ok(await etat(N)==='☁️ Hors ligne','l\'indicateur dit quand même « ☁️ Hors ligne » : '+await etat(N));
  ok(!(await N.page.locator('#toast').innerText()).includes('Failed'),'aucun message d\'erreur technique');
  g.down=false; await avancer(N,2*60e3+1000,30e3);
  ok(/^✓ Synchronisé/.test(await etat(N)),'réseau revenu : « ✓ Synchronisé » : '+await etat(N));

  console.log('7. Connexion annulée : pas de boucle');
  await N.ev(()=>{ window.__mode='cancel'; }); await expirer(N);
  const l7=await N.ev(()=>window.__login); await avancer(N,35*60e3,60e3);
  const t7=await N.ev(()=>window.__login)-l7; ok(t7===1,'une seule tentative, puis arrêt jusqu\'au retour : '+t7);
  ok(await etat(N)==='🟡 Session Google à rouvrir','indicateur « 🟡 Session Google à rouvrir » : '+await etat(N));
  await N.ev(()=>window.__L.appStateChange.forEach(f=>f({isActive:true}))); await avancer(N,2000,500);
  ok(await N.ev(()=>window.__login)-l7===2,'au retour dans l\'appli : nouvelle tentative');
  await N.ev(()=>{ window.__mode='ok'; }); await N.ev(()=>window.__L.appStateChange.forEach(f=>f({isActive:true}))); await avancer(N,3000,500);
  ok(/^✓ Synchronisé/.test(await etat(N)),'connexion acceptée : « ✓ Synchronisé » : '+await etat(N));
  ok(N.erreurs.length===0,'aucune erreur JS '+N.erreurs.join('|'));

  console.log('8. Version web : pas de renouvellement sans geste, le minuteur suit le réglage');
  g=fauxGoogle(); const W=await appli(browser,g,false);
  await config(W); await expirer(W); await recharger(W); await reel(2500);
  await W.page.clock.pauseAt(new Date(Date.now()+2000)); await reel(100);
  ok(gets(g)===0,'session expirée : aucune synchro au démarrage');
  await avancer(W,10*60e3,60e3); ok(gets(g)===0,'ni ensuite');
  ok(await etat(W)==='🟡 Session Google à rouvrir','indicateur « 🟡 Session Google à rouvrir »');
  ok(!(await W.page.locator('.banner',{hasText:'Synchro en pause'}).count()),'plus de bandeau « Synchro en pause »');
  await W.ev(()=>{ gTok={t:'x',exp:Date.now()+10*3600e3,scope:SCOPES}; localStorage.setItem('theta_v2_gtok',JSON.stringify(gTok)); });
  await avancer(W,130e3,30e3); ok(gets(g)>=1,'session rouverte : le minuteur synchronise');
  ok(W.erreurs.length===0,'aucune erreur JS web '+W.erreurs.join('|'));

  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
