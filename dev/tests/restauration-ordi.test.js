/* Restaurer une version remplacée sur le téléphone (3.47.x) : l'ordi encore en version web ancienne doit la recevoir.
   INDEX_ORDI=/chemin/vers/ancien-index.html node dev/tests/restauration-ordi.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
const pause=ms=>new Promise(r=>setTimeout(r,ms)); let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
(async()=>{
  const browser=await chromium.launch(), g=fauxGoogle();
  const O=await appareil(browser,g,'ordi',{index:process.env.INDEX_ORDI}), T=await appareil(browser,g,'tel');
  console.log('ordi :',await O.ev(()=>VERSION),'· tel :',await T.ev(()=>VERSION));
  for(const X of [O,T]) await X.ev(()=>{ S.settings.pushTasks=true; S.settings.calendars=[{id:'moi@exemple.fr',name:'Principal',color:'#4c6ef5',role:'owner',primary:true,import:true}]; S.settings.targetCal='moi@exemple.fr'; save(); });
  await O.ev(()=>{ S.tasks.push({id:'t1',title:'Base',date:'2099-01-01',time:'',priority:'moyenne',duration:30,cat:'travail',urg:'non',imp:false,done:false,steps:[]}); markPending(S.tasks[0],'task'); save(); });
  await O.sync(); await T.sync(); await O.sync(); await T.sync();
  await T.ev(()=>{ const x=S.tasks.find(x=>x.id==='t1'); x.title='Essai 1'; markPending(x,'task'); save(); }); await pause(50);
  await O.ev(()=>{ const x=S.tasks.find(x=>x.id==='t1'); x.title='Essai 2'; markPending(x,'task'); save(); });
  await O.sync(); await T.sync(); await pause(1800); await O.sync(); await T.sync();
  console.log('  après conflit : tel =',(await T.tache('t1')).title,'· ordi =',(await O.tache('t1')).title,'· copies tel :',JSON.stringify((await T.remp()).map(x=>x.titre)));
  const perdue=(await T.remp())[0]; ok(!!perdue,'le téléphone a gardé la version perdante');
  await T.ev(()=>A.rempRestore('0'));
  const apres=(await T.tache('t1')).title; console.log('  restaurée sur le tel :',apres);
  await T.sync(); await pause(1800); await O.sync(); await T.sync(); await O.sync();
  const o=(await O.tache('t1')).title, t=(await T.tache('t1')).title;
  console.log('  après synchro : tel =',t,'· ordi =',o,'· agenda =',g.events.map(e=>e.summary).join(','));
  ok(o===apres&&t===apres,'l\'ordi reçoit la version restaurée');
  ok(g.events.length===1&&g.events[0].summary.includes(apres),'l\'agenda aussi');
  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
