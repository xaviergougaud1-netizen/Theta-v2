/* v3.63.0 : réglage « Masquer les boutons du téléphone » (appli Android). Lancer : node dev/tests/boutons-telephone.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const cap=ec=>`(function(){var P=function(v){return Promise.resolve(v)};window.__b=[];localStorage.setItem('theta_natif_vu','1');
 window.Capacitor={isNativePlatform:function(){return true},Plugins:{App:{addListener:function(){return P({})},exitApp:function(){}},
 LocalNotifications:{schedule:function(){return P()},cancel:function(){return P()},getPending:function(){return P({notifications:[]})},checkPermissions:function(){return P({display:'granted'})},requestPermissions:function(){return P({display:'granted'})},checkExactNotificationSetting:function(){return P({exact_alarm:'granted'})},createChannel:function(){return P()},registerActionTypes:function(){return P()},addListener:function(){return P({})}}
 ${ec?",ThetaEcran:{setBoutons:function(o){window.__b.push(o.masquer);return P()}}":''}}}})();`;
(async()=>{
  const b=await chromium.launch(), g=fauxGoogle();
  const X=await appareil(b,g,'tel',{capacitor:cap(1)}); await X.page.waitForTimeout(1800);
  ok(await X.ev(()=>window.__b.join())==='true','masqués par défaut, un seul appel');
  await X.ev(()=>{sub='reglages';render()}); const sw=X.page.locator('[data-f="cacheBoutons"]'); ok(await sw.isChecked(),'case cochée dans Réglages');
  await X.page.locator('.acc-h',{hasText:'Écran du téléphone'}).click(); await sw.scrollIntoViewIfNeeded(); if(process.env.CAPTURE) await X.page.screenshot({path:process.env.CAPTURE});
  await sw.click(); ok(await X.ev(()=>window.__b.join())==='true,false','décocher les réaffiche tout de suite');
  await X.ev(()=>save()); ok(await X.ev(()=>window.__b.length)===2,'pas d’appel inutile'); ok(await X.ev(()=>!('cacheBoutons' in prefPick())),'propre à ce téléphone');
  const Y=await appareil(b,g,'vieux',{capacitor:cap(0)}); await Y.page.waitForTimeout(1800); await Y.ev(()=>{sub='reglages';render()}); ok(!await Y.page.locator('[data-f="cacheBoutons"]').count(),'sans le plugin : pas de réglage');
  const W=await appareil(b,g,'web'); await W.ev(()=>{sub='reglages';render()}); ok(!await W.page.locator('[data-f="cacheBoutons"]').count(),'web : rien');
  ok(![X,Y,W].some(a=>a.erreurs.length),'aucune erreur JS'); await b.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
