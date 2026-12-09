/* Étape 6 (v3.52.0) : ✓ cochés dans le widget, appliqués par Thêta au démarrage et au retour dans l'appli.
   Lancer : node dev/tests/etape6.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil,recharger}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const reel=ms=>new Promise(r=>setTimeout(r,ms));
// Faux Capacitor : App, LocalNotifications (programme), ThetaWidget avec file d'actions (window.__q, gardée dans localStorage 'q' pour le démarrage)
const CAP=`(function(){var P=function(v){return Promise.resolve(v)},L={};window.__L=L;window.__wg=[];window.__prises=0;
 localStorage.setItem('theta_natif_vu','1');
 window.__q=JSON.parse(localStorage.getItem('q')||'[]'); localStorage.removeItem('q');
 window.Capacitor={isNativePlatform:function(){return true},convertFileSrc:function(u){return u},Plugins:{
  App:{addListener:function(n,f){(L[n]=L[n]||[]).push(f);return P({remove:function(){}})},exitApp:function(){}},
  LocalNotifications:{schedule:function(){return P()},cancel:function(){return P()},getPending:function(){return P({notifications:[]})},checkPermissions:function(){return P({display:'granted'})},requestPermissions:function(){return P({display:'granted'})},checkExactNotificationSetting:function(){return P({exact_alarm:'granted'})},createChannel:function(){return P()},registerActionTypes:function(){return P()},addListener:function(){return P({remove:function(){}})}},
  ThetaWidget:{setData:function(o){window.__wg.push(JSON.parse(o.json));return P({widgets:1})},setConfigs:function(){return P({widgets:1})},
   getWidgetIds:function(){return P({widgets:1,ids:[11]})},
   takeActions:function(){window.__prises++;var a=window.__q;window.__q=[];return P({actions:a})}}}};})();`;

(async()=>{
  const browser=await chromium.launch();
  const N=await appareil(browser,fauxGoogle(),'tel',{capacitor:CAP});
  await N.page.waitForFunction(()=>window.__natifWidget&&window.__wg.length>=1,null,{timeout:8000});
  await reel(1500);
  const toastTxt=()=>N.ev(()=>{const t=document.getElementById('toast');return t?t.innerText:''});

  console.log('1. Données et file préparées, puis démarrage de Thêta');
  await N.ev(()=>{
    const T=today(), d=n=>addDays(T,n);
    S.tasks=[{id:'t1',title:'Courses',date:T,done:false,priority:'moyenne'},
      {id:'tr',title:'Arroser',date:T,recur:'day',done:false,priority:'moyenne'},
      {id:'t3',title:'Déjà faite',date:T,done:true,doneAt:Date.now(),priority:'moyenne'},
      {id:'t4',title:'Pas cochée',date:T,done:false,priority:'moyenne'}];
    S.reminders=[{id:'ru',title:'Unique',date:T,time:'',recur:'none',done:false},
      {id:'rq',title:'Pilule',date:d(-5),time:'23:58',recur:'day',done:false}];
    save();
    localStorage.setItem('q',JSON.stringify([
      {k:'tache',id:'t1',day:T,at:1},{k:'tache',id:'tr',day:T,at:2},{k:'rappel',id:'ru',day:T,at:3},{k:'rappel',id:'rq',day:T,at:4},
      {k:'tache',id:'t1',day:T,at:5},{k:'tache',id:'zz',day:T,at:6},{k:'tache',id:'t3',day:T,at:7}]));
  });
  await recharger(N,()=>typeof S!=='undefined'&&!!window.__natifWidget);
  await N.page.waitForFunction(()=>window.__prises>=1,null,{timeout:8000}); await reel(800);
  const r=await N.ev(()=>{ const T=today(), t=id=>S.tasks.find(x=>x.id===id), r=id=>S.reminders.find(x=>x.id===id);
    return {t1:t('t1').done, tr:t('tr').done, next:S.tasks.filter(x=>x.title==='Arroser'&&!x.done).map(x=>x.date), t3:t('t3').done, t4:t('t4').done,
      ru:r('ru').done, rq:r('rq').lastDone===T, rqDemain:remOccurs(r('rq'),addDays(T,1))&&!remDone(r('rq'),addDays(T,1)), q:window.__q.length, n:S.tasks.length, T}; });
  ok(r.t1,'tâche simple cochée');
  ok(r.tr&&r.next.length===1&&r.next[0]>r.T,'tâche répétée cochée, la suivante créée ('+r.next+')');
  ok(r.ru,'rappel unique fait');
  ok(r.rq&&r.rqDemain,'rappel quotidien fait aujourd\'hui, revient demain');
  ok(r.t3,'tâche déjà faite dans Thêta : reste faite (pas décochée)');
  ok(!r.t4,'tâche non cochée dans le widget : inchangée');
  ok(r.n===5,'action en double et élément supprimé ignorés (5 tâches : 4 + la suivante) : '+r.n);
  ok(r.q===0,'file vidée');
  const tt=await toastTxt();
  ok(tt.includes('✓ 4 éléments cochés depuis le widget'),'un seul message : '+JSON.stringify(tt));
  ok(!tt.includes('Annuler'),'pas de bouton « Annuler »');
  const w=await N.ev(()=>window.__wg.at(-1).days[today()]);
  ok(!w.taches.some(x=>['t1','tr'].includes(x.id))&&w.taches.some(x=>x.id==='t4')&&!w.rappels.some(x=>['ru','rq'].includes(x.id)),'widget réécrit avec l\'état exact');
  const h=new Date().getHours();
  if(h<23) ok(!(await N.ev(()=>__natifTest.calculer(Date.now()).some(n=>n.extra.rid==='rq'&&n.extra.day===today()))),'le rappel coché ne sonne plus aujourd\'hui');
  ok(await N.ev(()=>Date.now()-(S.tasks.find(x=>x.id==='t1').updatedAt||0)<30e3),'tâche datée de maintenant : la synchro Drive l\'enverra aux autres appareils');

  console.log('2. Retour dans l\'appli');
  await N.ev(()=>{ document.getElementById('toast').innerText=''; window.__q=[{k:'tache',id:'t4',day:today(),at:9}]; window.__L.appStateChange.forEach(f=>f({isActive:true})); });
  await reel(900);
  ok(await N.ev(()=>S.tasks.find(x=>x.id==='t4').done),'la tâche cochée entre-temps est faite');
  ok((await toastTxt()).includes('✓ 1 élément coché depuis le widget'),'message au singulier');
  const p0=await N.ev(()=>window.__prises), s0=await N.ev(()=>JSON.stringify(S.tasks));
  await N.ev(()=>{ document.getElementById('toast').innerText=''; window.__L.appStateChange.forEach(f=>f({isActive:true})); }); await reel(700);
  ok(await N.ev(()=>window.__prises)===p0+1&&await N.ev(()=>JSON.stringify(S.tasks))===s0,'file vide : rien ne change');
  ok(!(await toastTxt()).includes('widget'),'file vide : pas de message');

  console.log('3. Réglage ✓ et aide');
  await N.ev(()=>{ A.goSub('reglages'); });
  await reel(500);
  ok(await N.ev(()=>!!document.querySelector('#wg-11 [data-f="chk"]')),'case « ✓ Cocher depuis le widget » par widget');
  ok(await N.ev(()=>document.getElementById('main').textContent.includes('enregistré à la prochaine ouverture de Thêta')),'aide affichée');
  ok(await N.ev(()=>document.getElementById('main').textContent.includes('Deux touchers')&&document.getElementById('main').textContent.includes('masqué ✕')),'aide : deux touchers, ✕ masque seulement dans le widget');
  ok(N.erreurs.length===0,'aucune erreur JS '+N.erreurs.join('|'));

  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
