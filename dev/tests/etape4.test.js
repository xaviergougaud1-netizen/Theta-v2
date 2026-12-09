/* Étape 4 (v3.50.0) : widget « Thêta · Aujourd'hui » en lecture.
   widgetData() (contenu), envoi au plugin ThetaWidget seulement si changé, toucher une ligne (appUrlOpen) → Jour + ligne entourée.
   Lancer : node dev/tests/etape4.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const reel=ms=>new Promise(r=>setTimeout(r,ms));
// Faux Capacitor : App (écouteurs déclenchables), faux plugin ThetaWidget (garde les envois)
const CAP=`(function(){var P=function(v){return Promise.resolve(v)},L={};window.__L=L;window.__wg=[];
 localStorage.setItem('theta_natif_vu','1');
 window.Capacitor={isNativePlatform:function(){return true},convertFileSrc:function(u){return u},Plugins:{
  App:{addListener:function(n,f){(L[n]=L[n]||[]).push(f);return P({remove:function(){}})},exitApp:function(){}},
  ThetaWidget:{setData:function(o){window.__wg.push(JSON.parse(o.json));return P({widgets:1})},getWidgetIds:function(){return P({widgets:1})}}}};})();`;

(async()=>{
  const browser=await chromium.launch();
  const g=fauxGoogle(), N=await appareil(browser,g,'tel',{capacitor:CAP});
  await N.page.waitForFunction(()=>window.__natifWidget&&window.__wg.length>=1,null,{timeout:8000});

  console.log('1. Contenu de widgetData()');
  ok(await N.ev(()=>window.__wg.length)===1,'un envoi au démarrage');
  const r=await N.ev(()=>{
    const T=today(), d=n=>addDays(T,n), D=parseD(T).getDay();
    S.tasks=[], S.reminders=[], S.events=[];
    S.tasks.push({id:'t1',title:'Courses',date:T,done:false,priority:'moyenne',time:'17:00'});
    S.tasks.push({id:'t2',title:'Faite',date:T,done:true,priority:'moyenne'});
    S.tasks.push({id:'t3',title:'Vieille tâche',date:d(-3),done:false,priority:'moyenne'});
    S.tasks.push({id:'t4',title:'Demain',date:d(1),done:false,priority:'moyenne'});
    S.tasks.push({id:'t5',title:'x'.repeat(120),date:T,done:false,priority:'haute'});
    S.reminders.push({id:'r1',title:'Pilule',date:d(-10),time:'08:00',recur:'day',done:false});
    S.reminders.push({id:'r2',title:'Poubelles',date:d(-7),time:'',recur:'weekly',done:false});
    S.reminders.push({id:'r3',title:'Jours choisis',date:d(-20),time:'',recur:'week',days:[(D+2)%7],done:false});
    S.reminders.push({id:'r4',title:'Fait ce matin',date:d(-5),time:'07:00',recur:'day',lastDone:T,done:false});
    S.reminders.push({id:'r5',title:'Oublié',date:d(-2),time:'',recur:'none',done:false});
    S.events.push({id:'e1',title:'Réunion',date:T,start:'09:00',end:'10:00',source:'local'});
    S.events.push({id:'e2',title:'Masqué',date:T,start:'',source:'local'});
    S.events.push({id:'e3',title:'Colo',date:d(-1),endDate:d(2),start:'',source:'local'});
    S.settings.hidEv=['e2'];
    const w=__natifWidget.widgetData(), j=w.days[T], ids=a=>a.map(x=>x.id).join(',');
    return {n:Object.keys(w.days).length, first:Object.keys(w.days)[0]===T, v:w.v, hm:/^\d\d:\d\d$/.test(w.hm), day:w.day===T,
      retard:ids(j.retard), rappels:ids(j.rappels), evts:ids(j.evts), taches:ids(j.taches),
      t5len:j.taches.find(x=>x.id==='t5').t.length, e1:j.evts.find(x=>x.id==='e1'), e3:j.evts.find(x=>x.id==='e3'), r1:j.rappels.find(x=>x.id==='r1'),
      retTxt:j.retard.map(x=>x.t+'|'+x.h).join(';'),
      dem:ids(w.days[d(1)].taches), demRet:w.days[d(1)].retard.length, demRap:ids(w.days[d(1)].rappels),
      j2rap:ids(w.days[d(2)].rappels), j2evt:ids(w.days[d(2)].evts), j3evt:ids(w.days[d(3)].evts),
      j7rap:ids(w.days[d(6)].rappels), j7idx:d(6)};
  });
  ok(r.n===7&&r.first&&r.v===1&&r.hm&&r.day,'7 jours à partir d\'aujourd\'hui, v:1, heure de génération');
  ok(r.rappels==='r1,r2','rappels du jour : quotidien puis hebdomadaire (même jour de semaine) : '+r.rappels);
  ok(!r.rappels.includes('r4'),'rappel déjà fait aujourd\'hui exclu');
  ok(r.r1&&r.r1.h==='08:00'&&r.r1.k==='rappel','heure et type du rappel');
  ok(r.evts==='e3,e1'||r.evts==='e1,e3','événements : réunion + séjour sur plusieurs jours, masqué exclu : '+r.evts);
  ok(r.e1.h==='09:00'&&r.e1.fin==='10:00'&&r.e3.h==='','heures : début/fin, « Journée » pour un séjour');
  ok(r.taches==='t5,t1','tâches non faites, par priorité : '+r.taches);
  ok(r.t5len===80,'titre coupé à 80 caractères');
  ok(r.retard==='t3,r5','en retard : tâche et rappel ponctuel : '+r.retard);
  ok(/Vieille tâche\|\d\d\/\d\d/.test(r.retTxt)&&r.retTxt.includes('🔔 Oublié'),'retard : date jj/mm, rappel marqué 🔔 : '+r.retTxt);
  ok(r.dem==='t4'&&r.demRet===0,'demain : sa tâche, pas de partie « En retard »');
  ok(r.demRap==='r4,r1','demain : les rappels quotidiens, y compris celui fait aujourd\'hui : '+r.demRap);
  ok(r.j2rap.includes('r3')&&r.j2evt==='e3'&&r.j3evt==='','jours choisis (J+2) ; séjour jusqu\'à J+2 puis fini');
  ok(!r.j7rap.includes('r2')&&!r.demRap.includes('r2'),'hebdomadaire : pas les autres jours de la semaine');

  console.log('2. Cas limites');
  const v=await N.ev(()=>{
    const T=today(); const sv=[S.tasks,S.reminders,S.events];
    S.tasks=[];S.reminders=[];S.events=[];
    const vide=__natifWidget.widgetData().days[T];
    for(let i=0;i<55;i++) S.tasks.push({id:'m'+i,title:'T'+i,date:T,done:false,priority:'moyenne'});
    const plein=__natifWidget.widgetData().days[T].taches.length;
    [S.tasks,S.reminders,S.events]=sv;
    return {vide:Object.values(vide).every(a=>a.length===0), plein};
  });
  ok(v.vide,'aucun élément : 4 parties vides');
  ok(v.plein===40,'plus de 40 tâches : 40 envoyées ('+v.plein+')');

  console.log('3. Envoi au widget');
  const n0=await N.ev(()=>window.__wg.length);
  await N.ev(()=>save()); await reel(2600);
  ok(await N.ev(()=>window.__wg.length)===n0+1,'après save() (2 s) : un envoi avec les nouvelles données');
  ok(await N.ev(()=>window.__wg.at(-1).days[today()].taches.some(x=>x.id==='t1')),'le widget reçoit la tâche du jour');
  await N.ev(()=>{ save(); save(); }); await reel(2600);
  ok(await N.ev(()=>window.__wg.length)===n0+1,'save() sans changement : pas de nouvel envoi');
  await N.ev(()=>{ S.tasks.push({id:'t9',title:'Ajoutée',date:today(),done:false,priority:'moyenne'}); save(); save(); save(); }); await reel(2600);
  ok(await N.ev(()=>window.__wg.length)===n0+2,'3 save() rapprochés avec un ajout : un seul envoi');
  await N.ev(()=>window.__L.appStateChange.forEach(f=>f({isActive:false}))); await reel(300);
  ok(await N.ev(()=>window.__wg.length)===n0+2,'passage en arrière-plan sans changement récent : pas d\'envoi');
  await N.ev(()=>{ S.tasks.find(x=>x.id==='t9').done=true; save(); window.__L.appStateChange.forEach(f=>f({isActive:false})); }); await reel(300);
  ok(await N.ev(()=>window.__wg.length)===n0+3,'arrière-plan juste après une modification : envoi immédiat');
  await reel(2600); ok(await N.ev(()=>window.__wg.length)===n0+3,'pas de second envoi ensuite');

  console.log('4. Toucher une ligne du widget');
  const ouvrir=u=>N.ev(u=>window.__L.appUrlOpen.forEach(f=>f({url:u})),u);
  await N.ev(()=>{ view='taches'; sub=null; render(); openSheet('Fiche','<p>x</p>'); });
  await ouvrir('fr.xaviergougaud.theta://widget/open?k=tache&id=t1&day='+await N.ev(()=>today())); await reel(700);
  const s1=await N.ev(()=>({view,jourOff,sheet:typeof sheetOpen!=='undefined'?sheetOpen:null,o:(document.querySelector('[data-a="editTask"][data-id="t1"]').closest('.item,.tl-ev')||{}).style?.outline||''}));
  ok(s1.view==='jour'&&s1.jourOff===0,'écran Jour, aujourd\'hui');
  ok(!s1.sheet,'la fiche ouverte est fermée');
  ok(/3px solid/.test(s1.o),'la tâche est entourée');
  await N.page.screenshot({path:'/tmp/claude-0/s/921984450367/scratchpad/etape4-surligne.png'});
  await ouvrir('fr.xaviergougaud.theta://widget/open?k=evt&id=e1&day='+await N.ev(()=>today())); await reel(700);
  ok(/3px solid/.test(await N.ev(()=>{const b=document.querySelector('[data-a="editEvent"][data-id="e1"]');return (b.closest('.item,.tl-ev')||b).style.outline})),'un événement est entouré');
  await ouvrir('fr.xaviergougaud.theta://widget/open?k=rappel&id=r1&day='+await N.ev(()=>today())); await reel(700);
  ok(/3px solid/.test(await N.ev(()=>document.querySelector('[data-a="editRem"][data-id="r1"]').closest('.item').style.outline)),'un rappel est entouré');
  await ouvrir('fr.xaviergougaud.theta://widget/open?k=tache&id=t4&day='+await N.ev(()=>addDays(today(),1))); await reel(700);
  ok(await N.ev(()=>jourOff)===1,'ligne d\'un autre jour : Jour sur ce jour-là');
  await N.ev(()=>{ jourOff=0; view='taches'; render(); });
  await ouvrir('fr.xaviergougaud.theta://widget/open'); await reel(500);
  ok(await N.ev(()=>view==='jour'&&jourOff===0),'toucher le titre du widget : Jour, aujourd\'hui');
  await N.ev(()=>{ view='taches'; render(); });
  await ouvrir('fr.xaviergougaud.theta://widget/open?day='+await N.ev(()=>addDays(today(),2))); await reel(500);
  ok(await N.ev(()=>view==='jour'&&jourOff===2),'titre du widget sur un jour suivant (flèches) : Jour sur ce jour-là');
  await N.ev(()=>{ jourOff=0; });
  await N.ev(()=>{ view='taches'; render(); });
  await ouvrir('https://exemple.fr/autre'); await reel(400);
  ok(await N.ev(()=>view)==='taches','une autre adresse ne change rien');
  ok(N.erreurs.length===0,'aucune erreur JS '+N.erreurs.join('|'));

  console.log('5. Version web : rien');
  const W=await appareil(browser,fauxGoogle(),'web',{});
  await reel(2500);
  ok(await W.ev(()=>window.__natifWidget===undefined&&!window.THETA_NATIVE),'natif.js ne fait rien sur le web (widgetData jamais appelé)');
  ok(W.erreurs.length===0,'aucune erreur JS web');

  console.log('6. Appli sans le plugin (ancien APK) : pas d\'erreur');
  const CAP0=CAP.replace('ThetaWidget:{','PasDeWidget:{');
  const V=await appareil(browser,fauxGoogle(),'ancien',{capacitor:CAP0});
  await reel(2500);
  ok(await V.ev(()=>window.Capacitor.Plugins.ThetaWidget===undefined),'plugin absent');
  ok(await V.ev(()=>__natifWidget.envoyer(true))===false&&V.erreurs.length===0,'envoi ignoré, aucune erreur');

  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
