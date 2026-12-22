/* v3.61.0 : « Faire le point » (retards un par un), zones sensibles, tutoiement.
   Lancer : node dev/tests/point-retards.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil,recharger}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
(async()=>{
  const b=await chromium.launch(), X=await appareil(b,fauxGoogle(),'tel'), p=X.page;
  const etat=()=>X.ev(()=>JSON.stringify([S.tasks,S.reminders].map(L=>L.map(({updatedAt,sync,doneAt,nextId,...o})=>o).sort((a,b)=>a.id<b.id?-1:1))));
  const tap=(k)=>p.click(`#sheet [data-a="pointGo"][data-id="${k}"]`), titre=()=>p.textContent('#sheet .pt-t'), tete=()=>p.textContent('#sheet h2');
  const j=await X.ev(()=>{const T=today(),d=n=>addDays(T,n);
    S.tasks=[{id:'a',title:'A faite',date:d(-9)},{id:'b',title:'B aujourd’hui <b>',date:d(-8),time:'00:00'},{id:'c',title:'C demain',date:d(-7),time:'10:00',cat:'travail'},
      {id:'d',title:'D semaine',date:d(-6)},{id:'e',title:'E sans date',date:d(-5),time:'09:00'},{id:'f',title:'F supprimée',date:d(-4),gid:'gx'},{id:'g',title:'G répétée',date:d(-3),recur:'week'},
      {id:'h',title:'H passée',date:d(-2)},{id:'m',title:'M mois',month:'2020-01'},{id:'z',title:'Z future',date:d(3)}].map(x=>({done:false,priority:'moyenne',recur:'none',cat:'perso',created:1,...x}));
    S.reminders=[{id:'r',title:'R rappel',date:d(-1),time:'08:00',recur:'none',done:false}]; view='jour';sub=null;save();render();
    return {t:T,d1:d(1),d4:d(4),n:lateTasks().length}});
  const avant=await etat();
  console.log('1. Parcours complet');
  ok((await p.textContent('[data-a="point"]')).includes('10 retards'),'bouton « 10 retards » (9 tâches + 1 rappel)');
  await p.click('[data-a="point"]'); ok(await titre()==='M mois'&&(await tete()).includes('1 sur 10'),'le plus ancien d’abord, 1 sur 10');
  await tap(j.t); await tap('fait'); ok(await titre()==='B aujourd’hui <b>','titre échappé');
  await tap(j.t); await tap(j.d1); await tap(j.d4); await tap('sans'); await tap('suppr');
  ok(await p.locator('#sheet [data-id="sans"]').count()===0,'tâche répétée : pas de « Sans date »');
  p.once('dialog',d=>d.dismiss()); await tap('suppr'); ok(await titre()==='G répétée','suppression répétée refusée : rien ne change');
  await tap('fait'); await p.click('[data-a="pointSkip"]');
  ok(await titre()==='R rappel'&&await p.locator('#sheet [data-id="sans"]').count()===0,'le rappel vient en dernier, sans « Sans date »'); await tap(j.d1);
  const s=await X.ev(()=>Object.fromEntries([...S.tasks,...S.reminders].map(x=>[x.id,x])));
  ok(s.m.date===j.t&&!s.m.month,'mois passé → aujourd’hui'); ok(s.a.done,'faite'); ok(s.b.date===j.t,'aujourd’hui');
  ok(s.c.date===j.d1&&s.c.time==='10:00','demain, heure gardée'); ok(s.d.date===j.d4,'dans la semaine'); ok(!s.e.date&&!s.e.time&&!s.e.done,'sans date ni heure');
  ok(!s.f&&await X.ev(()=>S.syncDeletes.some(d=>d.gid==='gx')),'supprimée, aussi dans Google'); ok(s.g.done&&s[s.g.nextId],'répétée faite : la suivante existe');
  ok(s.h.date<j.t,'passée : inchangée'); ok(s.r.date===j.d1&&s.r.time==='08:00','rappel demain, heure gardée'); ok(s.z.date>j.t,'tâche future intacte');
  const fin=await p.textContent('#sheet'); ok(/Point terminé/.test(fin)&&/2 faites · 5 replanifiées · 1 sans date · 1 supprimée/.test(fin)&&/1 retard encore/.test(fin),'bilan exact');
  console.log('2. Rechargement'); const apres=await etat(); await recharger(X); ok(await etat()===apres,'données conservées');
  console.log('3. Tout annuler');
  await X.ev(a=>{const [t,r]=JSON.parse(a);S.tasks=t;S.reminders=r;S.syncDeletes=[];sub=null;view='jour';save();render()},avant);
  await p.click('[data-a="point"]'); for(const k of [j.t,'fait',j.t,j.d1,j.d4,'sans','suppr','fait','fait',j.d1]) await tap(k);
  ok((await tete())==='Plus aucun retard','plus aucun retard'); for(let i=0;i<10;i++) await p.click('[data-a="pointBack"]');
  ok(await etat()===avant,'10 annulations : état de départ exact'); ok(await X.ev(()=>!S.syncDeletes.length),'suppression Google retirée'); ok(await titre()==='M mois','retour au premier');
  console.log('4. Retour du téléphone, filtre, ergonomie');
  await p.goBack(); await p.waitForTimeout(400); ok(!(await X.ev(()=>sheetOpen))&&await X.ev(()=>view==='jour'),'Retour ferme la fiche, reste sur Jour');
  await X.ev(()=>{view='taches';taskCat='travail';render()}); await p.click('[data-a="point"]'); ok((await tete()).includes('1 sur 1'),'écran Tâches : respecte le filtre Travail'); await X.ev(()=>closeSheet()); await p.waitForTimeout(400);
  for(const compact of [false,true]){ const z=await X.ev(c=>{taskCat='all';view='jour';render();document.body.classList.toggle('compact',c);
    const zone=(e)=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=(a,b)=>{const q=document.elementFromPoint(a,b);return q&&(q===e)};let l=0,R=0,u=0,d=0;while(h(x-l-1,y))l++;while(h(x+R+1,y))R++;while(h(x,y-u-1))u++;while(h(x,y+d+1))d++;return [l+R+1,u+d+1]};
    const out={};for(const q of ['.item.task .chk','.item [data-a="reportTask"]','.item.task .subadd','.secfold']){const e=document.querySelector(q);if(!e)continue;e.scrollIntoView({block:'center'});out[q]=zone(e)}return out},compact);
    console.log('  ',compact?'compact':'normal',JSON.stringify(z)); ok(z['.item.task .chk'].every(v=>v>=42),'case à cocher : zone ≥ 42 px'); }
  ok(await X.ev(()=>document.documentElement.scrollWidth<=innerWidth),'pas de défilement horizontal');
  ok(!X.erreurs.length,'aucune erreur JS '+X.erreurs.join(' | '));
  await b.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
