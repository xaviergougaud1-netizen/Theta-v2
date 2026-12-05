/* Étape 2 (v3.48.0) : pas de doublons dans Google Agenda. Lancer : node dev/tests/etape2.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
const pause=ms=>new Promise(r=>setTimeout(r,ms)); let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const calCfg=()=>{ S.settings.pushTasks=true; S.settings.pushReminders=true; S.settings.calendars=[{id:'moi@exemple.fr',name:'Principal',color:'#4c6ef5',role:'owner',primary:true,import:true}]; S.settings.targetCal='moi@exemple.fr'; save(); };
const bt=(id,t)=>({id,title:t,date:'2099-01-01',time:'09:00',priority:'moyenne',duration:30,cat:'travail',urg:'non',imp:false,done:false,steps:[]});
const pre=async X=>{ await X.page.evaluate(`window.bt=${bt.toString()}`); await X.ev(calCfg) };
const nb=(g,type,id)=>g.events.filter(e=>e.extendedProperties&&e.extendedProperties.private&&e.extendedProperties.private.moId===id).length;
(async()=>{
  const browser=await chromium.launch();
  console.log('1. Fonctionnement normal : création, modification, suppression');
  let g=fauxGoogle(); let A=await appareil(browser,g,'A'); await pre(A);
  await A.ev(()=>{ S.tasks.push(bt('t1','Tâche 1')); markPending(S.tasks[0],'task');
    S.reminders.push({id:'r1',title:'Rappel 1',date:'2099-01-01',time:'09:00',recur:'none',done:false}); markPending(S.reminders[0],'rem');
    S.events.push({id:'e1',source:'local',created:Date.now(),title:'Événement 1',date:'2099-01-01',start:'10:00',end:'11:00',place:'',notes:'',calId:'moi@exemple.fr'}); markPending(S.events[0],'event'); save(); });
  await A.sync();
  ok(g.events.length===3,'3 événements créés (tâche, rappel, événement) : '+g.events.length);
  ok(nb(g,0,'t1')===1&&nb(g,0,'r1')===1&&nb(g,0,'e1')===1,'chacun porte son identifiant Thêta');
  await A.ev(()=>{ S.tasks[0].title='Tâche 1 bis'; markPending(S.tasks[0],'task'); save(); }); await A.sync();
  ok(g.events.length===3&&g.events.some(e=>e.summary.includes('Tâche 1 bis')),'la modification met à jour le même événement');
  await A.sync(); ok(g.events.length===3,'une resynchro ne crée rien');
  ok(await A.ev(()=>S.events.length)===1,'l\'événement n\'est pas importé en double dans Thêta');

  console.log('2. Élément déjà présent dans l\'agenda mais sans gid dans Thêta (envoi précédent perdu)');
  g=fauxGoogle(); g.events=[
    {id:'gx1',summary:'✅ Tâche 1',extendedProperties:{private:{moType:'task',moId:'t1'}},start:{dateTime:'2099-01-01T09:00:00'},end:{dateTime:'2099-01-01T09:30:00'}},
    {id:'gx2',summary:'🔔 Rappel 1',extendedProperties:{private:{moType:'reminder',moId:'r1'}},start:{dateTime:'2099-01-01T09:00:00'},end:{dateTime:'2099-01-01T09:15:00'}},
    {id:'gx3',summary:'Événement 1',extendedProperties:{private:{moType:'event',moId:'e1'}},start:{dateTime:'2099-01-01T10:00:00'},end:{dateTime:'2099-01-01T11:00:00'}}];
  let B=await appareil(browser,g,'B'); await pre(B);
  await B.ev(()=>{ S.tasks.push(bt('t1','Tâche 1')); markPending(S.tasks[0],'task');
    S.reminders.push({id:'r1',title:'Rappel 1',date:'2099-01-01',time:'09:00',recur:'none',done:false}); markPending(S.reminders[0],'rem');
    S.events.push({id:'e1',source:'local',created:Date.now(),title:'Événement 1',date:'2099-01-01',start:'10:00',end:'11:00',place:'',notes:'',calId:'moi@exemple.fr'}); markPending(S.events[0],'event'); save(); });
  await B.sync();
  ok(g.events.length===3,'aucun nouvel événement (3 au total) : '+g.events.length);
  ok(await B.ev(()=>S.tasks[0].gid==='gx1'&&S.reminders[0].gid==='gx2'&&S.events.find(e=>e.id==='e1').gid==='gx3'),'chaque élément a repris le gid de l\'événement existant');
  ok(await B.ev(()=>S.events.length)===1,'pas d\'événement importé en double');

  console.log('3. Doublons existants : un seul reste');
  g=fauxGoogle(); g.events=['d1','d2','d3'].map(id=>({id,summary:'🔔 Rappel 1',extendedProperties:{private:{moType:'reminder',moId:'r1'}},start:{dateTime:'2099-01-01T09:00:00'},end:{dateTime:'2099-01-01T09:15:00'}}));
  B=await appareil(browser,g,'B'); await pre(B);
  await B.ev(()=>{ S.reminders.push({id:'r1',title:'Rappel 1',date:'2099-01-01',time:'09:00',recur:'none',done:false}); markPending(S.reminders[0],'rem'); save(); });
  await B.sync(); ok(g.events.length===1,'3 doublons → 1 événement : '+g.events.length);

  console.log('4. Deux appareils, même élément sans gid, synchros qui se suivent');
  g=fauxGoogle(); A=await appareil(browser,g,'A'); B=await appareil(browser,g,'B'); await pre(A); await pre(B);
  const mkR=()=>{ S.reminders.push({id:'r9',title:'Doublon ?',date:'2099-01-01',time:'09:00',recur:'none',done:false,updatedAt:1}); markPending(S.reminders[0],'rem'); S.reminders[0].updatedAt=1; };
  await A.ev(mkR); await B.ev(mkR);
  await A.sync(); await B.sync(); await A.sync(); await B.sync();
  ok(g.events.length===1,'un seul « 🔔 Doublon ? » dans l\'agenda : '+g.events.length);
  ok(await A.ev(()=>S.reminders.length)===1&&await B.ev(()=>S.reminders.length)===1,'un seul rappel sur chaque appareil');

  console.log('5. Suppression d\'une tâche : l\'événement part');
  g=fauxGoogle(); A=await appareil(browser,g,'A'); await pre(A);
  await A.ev(()=>{ S.tasks.push(bt('t5','À supprimer')); markPending(S.tasks[0],'task'); save(); }); await A.sync();
  ok(g.events.length===1,'créé'); 
  await A.ev(()=>{ const x=S.tasks[0]; S.syncDeletes.push({gid:x.gid,calId:x.calId||S.settings.targetCal}); S.tasks=[]; save(); }); await A.sync();
  ok(g.events.length===0,'supprimé de l\'agenda');
  const errs=[]; await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
