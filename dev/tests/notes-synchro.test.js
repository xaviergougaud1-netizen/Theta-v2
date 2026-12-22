/* v3.62.0 : les notes passent d'un appareil à l'autre, et un blocage se voit.
   Lancer : node dev/tests/notes-synchro.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const note=(X,id)=>X.ev(id=>{S.items.push({id,folderId:null,text:'Note '+id,done:false,created:Date.now()});view='todo';sub=null;save();render()},id);
const a=(X,id)=>X.ev(id=>S.items.some(i=>i.id===id),id);
const ban=X=>X.ev(()=>{const b=document.querySelector('#main .banner');return b?b.innerText.replace(/\s+/g,' '):''});
const jeton=(X,o)=>X.ev(o=>{gTok=o&&{t:'x',exp:Date.now()+36e5,scope:SCOPES,...o};localStorage.setItem('theta_v2_gtok',JSON.stringify(gTok));render()},o);
(async()=>{
  const b=await chromium.launch(), g=fauxGoogle(), P=await appareil(b,g,'pc'), T=await appareil(b,g,'tel');
  await P.ev(()=>{S.settings.autoSync=true;save()});  // comme sur le vrai ordinateur
  await P.sync(); await T.sync();
  console.log('1. Cas normal'); await note(P,'n1'); ok(!(await ban(P)),'pas de bandeau quand tout va bien'); await P.sync(); await T.sync(); ok(await a(T,'n1'),'la note arrive sur le téléphone');
  console.log('2. Un agenda en erreur ne bloque plus les notes'); g.calKO=true; await note(P,'n2'); await P.sync(); g.calKO=false; await T.sync(); ok(await a(T,'n2'),'la note passe quand même');
  console.log('3. Session Google expirée sur l’ordinateur'); await jeton(P,null); await note(P,'n3');
  ok(/1 modification/.test(await ban(P)),'bandeau sur Notes : « '+await ban(P)+' »'); await P.ev(()=>{view='taches';render()}); ok(/1 modification/.test(await ban(P)),'aussi sur Tâches');
  await P.ev(()=>{view='jour';render()}); ok(await P.ev(()=>document.querySelectorAll('#main .banner[data-a=sync]').length)===1,'un seul sur Jour');
  await P.ev(()=>{window.natifGoogleToken=()=>Promise.resolve({t:'x',exp:Date.now()+36e5,scope:SCOPES});view='todo';render()}); // fenêtre Google acceptée
  await P.page.click('#main .banner'); await P.page.waitForFunction(()=>!syncing&&tokValid()); await T.sync(); ok(await a(T,'n3'),'un toucher : la note est partie'); ok(!(await ban(P)),'le bandeau disparaît');
  console.log('4. Accès Drive non coché'); await jeton(P,{scope:'https://www.googleapis.com/auth/calendar.events'}); await note(P,'n4'); await P.sync();
  ok(/Drive/.test(await ban(P)),'bandeau : « '+await ban(P)+' »'); ok(!/^✓/.test(await P.ev(()=>syncStText())),'n’affiche plus « ✓ Synchronisé »');
  await P.page.click('#main .banner'); await P.page.waitForFunction(()=>hasDrive()&&!syncing&&!S.items.some(i=>i.updatedAt>S.settings.lastDriveSync)); await T.sync(); ok(await a(T,'n4'),'Autoriser envoie aussi les notes');
  console.log('5. Drive refuse'); g.driveKO=true; await note(P,'n5'); await P.sync(); ok(/⚠️/.test(await P.ev(()=>syncStText())),'erreur visible : '+await P.ev(()=>syncStText())); ok(/1 modification/.test(await ban(P)),'bandeau');
  g.driveKO=false; await P.sync(); await T.sync(); ok(await a(T,'n5')&&!(await ban(P)),'tout repart ensuite');
  console.log('6. Changement d’identifiant Google'); await P.ev(()=>{sub='google';render()}); await P.page.fill('[data-f="clientId"]','autre-client'); await P.page.locator('[data-f="clientId"]').blur(); ok(await P.ev(()=>!S.settings.syncFileId&&!S.settings.driveFileId),'ancien fichier oublié'); ok(await a(P,'n5'),'notes gardées');
  ok(!P.erreurs.length&&!T.erreurs.length,'aucune erreur JS '+P.erreurs.concat(T.erreurs).join(' | '));
  await b.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
