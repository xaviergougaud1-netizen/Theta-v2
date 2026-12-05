/* Étape 1, cas réel : les tâches datées passent AUSSI par Google Agenda (pushTasks). Lancer : node dev/tests/etape1-agenda.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
const pause=ms=>new Promise(r=>setTimeout(r,ms)); let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
(async()=>{
  const browser=await chromium.launch(), g=fauxGoogle();
  const A=await appareil(browser,g,'ordi'), B=await appareil(browser,g,'tel');
  for(const X of [A,B]) await X.ev(()=>{ S.settings.pushTasks=true; S.settings.calendars=[{id:'moi@exemple.fr',name:'Principal',color:'#4c6ef5',role:'owner',primary:true,import:true}]; S.settings.targetCal='moi@exemple.fr'; save(); });
  await A.ev(()=>{ S.tasks.push({id:'t1',title:'Base',date:'2099-01-01',time:'',priority:'moyenne',duration:30,cat:'travail',urg:'non',imp:false,done:false,steps:[]}); markPending(S.tasks[0],'task'); save(); });
  await A.sync(); await B.sync(); await A.sync(); await B.sync();
  console.log('Tâche partagée, présente aussi dans Google Agenda :',g.events.length,'événement(s)');
  // le téléphone modifie « hors ligne » (aucune synchro), puis l'ordi modifie et synchronise
  const modB=()=>B.ev(()=>{ S.tasks.find(x=>x.id==='t1').title='Essai B'; markPending(S.tasks.find(x=>x.id==='t1'),'task'); save(); });
  const modA=()=>A.ev(()=>{ S.tasks.find(x=>x.id==='t1').title='Essai A'; markPending(S.tasks.find(x=>x.id==='t1'),'task'); save(); });
  console.log('Ordre :',process.env.INVERSE?'ordi d\'abord, téléphone ensuite (téléphone plus récent)':'téléphone d\'abord, ordi ensuite (ordi plus récent)');
  if(process.env.INVERSE){ await modA(); await pause(50); await modB(); } else { await modB(); await pause(50); await modA(); }
  await A.sync();
  await B.sync(); await pause(1800);   // la gagnante repart vers l'agenda
  const tb=(await B.tache('t1')).title, ta=await (async()=>{await A.sync();return (await A.tache('t1')).title})();
  console.log('  titres après synchro : téléphone =',tb,', ordi =',ta,', copies gardées :',JSON.stringify((await B.remp()).map(x=>x.titre+' ('+x.de+')')));
  ok(tb===ta,'les deux appareils sont d\'accord');
  ok((await B.remp()).length+(await A.remp()).length>=1,'une version remplacée a été gardée quelque part');
  await B.sync(); await A.sync(); await B.sync();
  ok((await B.tache('t1')).title===(await A.tache('t1')).title,'toujours d\'accord après d\'autres synchros (pas de retour en arrière)');
  ok(g.events.length===1&&g.events[0].summary.includes((await A.tache('t1')).title),'l\'agenda contient la version gagnante, en un seul exemplaire');
  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
