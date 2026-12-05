/* Étape 1 (v3.47.0) : synchro sans écrasement + Versions remplacées. Lancer : node dev/tests/etape1.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await chromium.launch(), g=fauxGoogle();
  const A=await appareil(browser,g,'A'), B=await appareil(browser,g,'B');
  const mk=(id,title)=>`S.tasks.push({id:'${id}',title:'${title}',date:'2099-01-01',time:'',priority:'moyenne',duration:30,cat:'travail',urg:'non',imp:false,done:false,steps:[]});`;

  console.log('1. Base commune');
  await A.ev(()=>{ S.tasks.push({id:'t1',title:'Base',date:'2099-01-01',priority:'moyenne',duration:30,cat:'travail',urg:'non',imp:false,done:false,steps:[]}); S.tasks.push({id:'t2',title:'À supprimer',date:'2099-01-01',priority:'moyenne',duration:30,cat:'travail',urg:'non',imp:false,done:false,steps:[]}); save(); });
  await A.sync(); await B.sync(); await A.sync();
  ok((await B.tache('t1'))?.title==='Base','B a reçu la tâche de A');
  ok(A.erreurs.length+B.erreurs.length===0,'aucune erreur JS ('+[...A.erreurs,...B.erreurs].join(' | ')+')');

  console.log('2. Même tâche modifiée des deux côtés : la plus récente gagne, l\'autre est gardée');
  await A.ev(()=>{ S.tasks.find(x=>x.id==='t1').title='Essai A'; save(); }); await pause(30);
  await B.ev(()=>{ S.tasks.find(x=>x.id==='t1').title='Essai B'; save(); });
  await A.sync(); await B.sync(); await A.sync();
  ok((await A.tache('t1')).title==='Essai B','A : « Essai B »');
  ok((await B.tache('t1')).title==='Essai B','B : « Essai B »');
  let rb=await B.remp(); ok(rb.length===1&&rb[0].titre==='Essai A'&&rb[0].de==='un autre appareil','B (qui a fusionné) garde « Essai A » ('+JSON.stringify(rb.map(x=>x.titre))+')');
  ok((await A.remp()).length===0,'A (déjà à jour) n\'a rien à garder');

  console.log('3. Restaurer');
  await B.page.evaluate(()=>A.rempOpen());
  ok((await B.page.locator('#sheet').innerText()).includes('Essai A'),'la fiche liste « Essai A »');
  await B.page.evaluate(()=>A.rempRestore('0'));
  ok((await B.tache('t1')).title==='Essai A','B : « Essai A » restaurée');
  ok((await B.remp()).length===0,'la liste est vidée');
  await B.sync(); await A.sync();
  ok((await A.tache('t1')).title==='Essai A','A reçoit la version restaurée');

  console.log('4. Supprimé d\'un côté, modifié de l\'autre');
  await B.ev(()=>{ S.tasks.find(x=>x.id==='t2').title='Modifiée sur B'; save(); }); await pause(30);
  await A.ev(()=>{ A.removeTask&&0; S.tasks=S.tasks.filter(x=>x.id!=='t2'); save(); });
  await A.sync(); await B.sync();
  ok(!(await B.tache('t2')),'t2 supprimée aussi sur B (la suppression est plus récente)');
  rb=await B.remp(); ok(rb.some(x=>x.titre==='Modifiée sur B'),'la version modifiée est gardée dans B');

  console.log('5. Fiche ouverte : aucune synchro, saisie conservée');
  await B.ev(()=>{ S.tasks.find(x=>x.id==='t1').title='Venu de B'; save(); }); await B.sync(); await A.sync();
  await A.ev(()=>{ S.settings.autoSync=true; }); await pause(300);
  await A.page.evaluate(()=>A.editTask('t1'));
  const avant=g.req.driveGet;
  await A.ev(()=>queueSync()); await pause(2500);
  ok(g.req.driveGet===avant,'aucune synchro pendant que la fiche est ouverte');
  ok(await A.ev(()=>syncLater),'synchro reportée (syncLater)');
  await A.page.fill('#shForm input[name=title]','Saisie sur A'); 
  await A.page.click('#sheet .sh-save, #sheet [data-a=sheetSave], #sheet button[type=submit]').catch(()=>A.page.evaluate(()=>$('#shForm').requestSubmit()));
  await pause(3500);
  const ta=await A.tache('t1'); ok(ta.title==='Saisie sur A','la saisie sur A est conservée ('+ta.title+')');
  await B.sync(); ok((await B.tache('t1')).title==='Saisie sur A','B reçoit la saisie de A');

  console.log('6. Mise à jour sur place (l\'objet reste le même)');
  await A.ev(()=>{ window.__ref=S.tasks.find(x=>x.id==='t1'); S.settings.autoSync=false; });
  await B.ev(()=>{ S.tasks.find(x=>x.id==='t1').title='Reçu sur place'; save(); }); await B.sync();
  await A.sync();
  ok(await A.ev(()=>S.tasks.find(x=>x.id==='t1')===window.__ref&&window.__ref.title==='Reçu sur place'),'même objet, titre mis à jour');

  console.log('7. Premier lancement vide');
  const C=await appareil(browser,g,'C');
  const avantFichier=JSON.parse(g.drive).data.tasks.length;
  await C.sync();
  ok((await C.ev(()=>S.tasks.length))===avantFichier,'C récupère toutes les tâches ('+avantFichier+')');
  ok(JSON.parse(g.drive).data.tasks.length===avantFichier,'le fichier Drive n\'a rien perdu');
  ok((await C.remp()).length===0,'aucune fausse « version remplacée » au premier lancement');

  console.log('8. Rechargement avec données');
  await A.page.reload(); await A.page.waitForFunction(()=>typeof S!=='undefined');
  ok((await A.tache('t1')).title==='Reçu sur place','données conservées après rechargement');

  console.log('9. Écran Google : ligne « Versions remplacées »');
  await B.ev(()=>{ rempAjouter('tasks',{id:'zz',title:'Test',updatedAt:Date.now()},'cet appareil'); sub='google'; render(); });
  ok(/Versions remplacées \(\d+\)/.test(await B.page.locator('#main').innerText()),'la ligne apparaît');
  await B.page.screenshot({path:process.env.CAPTURE||'/tmp/claude-0/s/921984450367/scratchpad/etape1-google.png',fullPage:true});
  await B.ev(()=>A.rempOpen()); await pause(600); await B.page.screenshot({path:'/tmp/claude-0/s/921984450367/scratchpad/etape1-fiche.png'});
  const errs=[A,B,C].flatMap(x=>x.erreurs); ok(errs.length===0,'aucune erreur JS à la fin '+errs.join(' | '));
  await browser.close();
  console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
