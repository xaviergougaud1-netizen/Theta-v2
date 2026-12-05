/* Étape 5 (v3.51.0) : widget paramétrable (parties, ordre, titre, fond, ＋ 🎙️), réglages par widget, adresses widget/…
   Lancer : node dev/tests/etape5.test.js */
const {chromium}=require('playwright'); const {fauxGoogle,appareil,recharger}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const reel=ms=>new Promise(r=>setTimeout(r,ms));
// Faux Capacitor : App (écouteurs déclenchables), faux ThetaWidget avec deux widgets posés (11 et 12)
const CAP=`(function(){var P=function(v){return Promise.resolve(v)},L={};window.__L=L;window.__wg=[];window.__cfg=[];
 localStorage.setItem('theta_natif_vu','1');
 window.Capacitor={isNativePlatform:function(){return true},convertFileSrc:function(u){return u},Plugins:{
  App:{addListener:function(n,f){(L[n]=L[n]||[]).push(f);return P({remove:function(){}})},exitApp:function(){}},
  ThetaWidget:{setData:function(o){window.__wg.push(JSON.parse(o.json));return P({widgets:2})},
   setConfigs:function(o){window.__cfg.push(JSON.parse(o.json));return P({widgets:2})},
   getWidgetIds:function(){return P({widgets:2,ids:[11,12]})}}}};})();`;
const dernier=X=>X.ev(()=>window.__cfg.at(-1));

(async()=>{
  const browser=await chromium.launch();
  const N=await appareil(browser,fauxGoogle(),'tel',{capacitor:CAP});
  await N.page.waitForFunction(()=>window.__natifWidget&&window.__cfg.length>=1,null,{timeout:8000});

  console.log('1. Réglage par défaut');
  let c=await dernier(N);
  ok(JSON.stringify(c.defaut.parts)==='["retard","rappels","evts","taches"]'&&c.defaut.fond==='sombre'&&c.defaut.plus&&c.defaut.micro&&c.defaut.chk,'défaut : 4 parties, fond sombre, ＋ 🎙️ ✓');
  ok(Object.keys(c).join()==='defaut','aucun réglage propre au départ');
  ok(await N.ev(()=>JSON.stringify(__natifWidget.cfg('99'))===JSON.stringify(__natifWidget.cfg('defaut'))),'widget inconnu → réglage par défaut');

  console.log('2. Réglages › 🧩 Widgets');
  await N.ev(()=>{ S.tasks.push({id:'t1',title:'Courses',date:today(),done:false,priority:'moyenne'}); S.events.push({id:'e1',title:'Réunion',date:today(),start:'09:00',end:'10:00',source:'local'}); save(); });
  // réglages natifs : natifRegHtml n'existe que si LocalNotifications est là ; on affiche la section seule
  await N.ev(()=>{ A.goSub('reglages'); const m=document.getElementById('main'); m.insertAdjacentHTML('beforeend',__natifWidget.regHtml()); __natifWidget.after(); });
  await reel(400);
  ok(await N.ev(()=>!!document.getElementById('wg-11')&&!!document.getElementById('wg-12')&&!!document.getElementById('wg-defaut')),'un bloc par widget posé (11, 12) + « Par défaut »');
  ok(await N.ev(()=>document.querySelector('#wg-11 .wg-apercu').textContent.includes('Réunion')),'aperçu en direct avec les données du jour');
  await N.page.screenshot({path:'/tmp/claude-0/s/921984450367/scratchpad/etape5-reglages.png',fullPage:true});

  console.log('3. Widget 12 : « Événements » seul, titre « Agenda », fond transparent');
  const cocher=(id,k,v)=>N.ev(([id,k,v])=>{ const el=document.querySelector(`#wg-${id} [data-c="wgPart"][data-v="${k}"]`); el.checked=v; el.dispatchEvent(new Event('change',{bubbles:true})); },[id,k,v]);
  const regler=(id,f,v)=>N.ev(([id,f,v])=>{ const el=document.querySelector(`#wg-${id} [data-c="wgSet"][data-f="${f}"]`); if(el.type==='checkbox') el.checked=v; else el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); },[id,f,v]);
  for(const k of ['retard','rappels','taches']) await cocher(12,k,false);
  await regler(12,'titre','Agenda'); await regler(12,'fond','transparent');
  c=await dernier(N);
  ok(JSON.stringify(c['12'].parts)==='["evts"]'&&c['12'].titre==='Agenda'&&c['12'].fond==='transparent','envoyé au widget : parts [evts], titre, fond');
  ok(!c['11'],'le widget 11 n\'est pas touché');
  await cocher(12,'evts',false);
  ok(await N.ev(()=>document.querySelector('#wg-12 [data-v="evts"][data-c="wgPart"]').checked)&&(await dernier(N))['12'].parts.length===1,'impossible de tout décocher');
  ok(await N.ev(()=>document.querySelector('#wg-12 .wg-apercu').textContent.includes('Agenda')&&!document.querySelector('#wg-12 .wg-apercu').textContent.includes('Courses')),'aperçu : titre Agenda, sans les tâches');

  console.log('4. Widget 11 : retard + tâches, ordre inversé, sans 🎙️');
  await cocher(11,'rappels',false); await cocher(11,'evts',false);
  await N.ev(()=>document.querySelector('#wg-11 [data-a="wgMove"][data-v="taches|-1"]').click());
  await N.ev(()=>document.querySelector('#wg-11 [data-a="wgMove"][data-v="taches|-1"]').click());
  await N.ev(()=>document.querySelector('#wg-11 [data-a="wgMove"][data-v="taches|-1"]').click());
  await regler(11,'micro',false);
  c=await dernier(N);
  ok(JSON.stringify(c['11'].ordre)==='["taches","retard","rappels","evts"]','ordre : tâches remontées en tête : '+JSON.stringify(c['11'].ordre));
  ok(JSON.stringify(c['11'].parts)==='["taches","retard"]','parties choisies dans l\'ordre : '+JSON.stringify(c['11'].parts));
  ok(c['11'].micro===false&&c['11'].plus===true,'🎙️ retiré, ＋ gardé');
  ok(JSON.stringify(c['12'].parts)==='["evts"]','widget 12 inchangé');
  const n0=await N.ev(()=>window.__cfg.length); await N.ev(()=>{ save(); }); await reel(300);
  ok(await N.ev(()=>__natifWidget.configs())===false&&await N.ev(()=>window.__cfg.length)===n0,'rien de changé : pas de renvoi');

  console.log('5. Réglages propres à l\'appareil');
  ok(await N.ev(()=>!SYNC_PREFS.includes('widgets')&&!SYNC_PREFS.includes('widgetDefaut')&&!('widgets' in prefPick())),'hors SYNC_PREFS : ne part pas sur Drive');
  await N.ev(()=>document.querySelector('#wg-11 [data-a="wgReset"]').click());
  ok(!(await dernier(N))['11'],'« Revenir au réglage par défaut » : widget 11 sans réglage propre');
  await cocher('defaut','rappels',false);
  ok(JSON.stringify((await dernier(N)).defaut.parts)==='["retard","evts","taches"]','réglage par défaut modifié');
  await recharger(N); await N.page.waitForFunction(()=>window.__natifWidget&&window.__cfg.length>=1,null,{timeout:8000});
  c=await dernier(N);
  ok(c['12']&&c['12'].titre==='Agenda'&&JSON.stringify(c.defaut.parts)==='["retard","evts","taches"]','rechargement : réglages conservés et renvoyés au widget');

  console.log('6. Adresses du widget');
  const ouvrir=u=>N.ev(u=>window.__L.appUrlOpen.forEach(f=>f({url:u})),u);
  await N.ev(()=>{ view='taches'; sub=null; render(); });
  await ouvrir('fr.xaviergougaud.theta://widget/reglages?id=12'); await reel(900);
  ok(await N.ev(()=>sub)==='reglages','widget/reglages : Réglages ouverts');
  await N.ev(()=>{ window.__quick=0; window.__mic=0; const q=A.quickAdd, m=A.mic; A.quickAdd=function(){window.__quick++}; A.mic=function(){window.__mic++}; });
  await ouvrir('fr.xaviergougaud.theta://widget/ajouter'); await reel(600);
  ok(await N.ev(()=>window.__quick===1&&view==='jour'&&!sub),'widget/ajouter : Jour + menu Ajouter');
  await ouvrir('fr.xaviergougaud.theta://widget/dicter'); await reel(600);
  ok(await N.ev(()=>window.__mic===1),'widget/dicter : la dictée démarre');
  await ouvrir('fr.xaviergougaud.theta://widget/autre'); await reel(300);
  ok(await N.ev(()=>window.__quick===1&&window.__mic===1),'adresse inconnue : rien');
  ok(N.erreurs.length===0,'aucune erreur JS '+N.erreurs.join('|'));

  console.log('7. Réglages complets (avec LocalNotifications) : la section 🧩 est dans Réglages');
  const CAPLN=CAP.replace("ThetaWidget:{","LocalNotifications:{schedule:function(){return P()},cancel:function(){return P()},getPending:function(){return P({notifications:[]})},checkPermissions:function(){return P({display:'granted'})},requestPermissions:function(){return P({display:'granted'})},checkExactNotificationSetting:function(){return P({exact_alarm:'granted'})},createChannel:function(){return P()},registerActionTypes:function(){return P()},addListener:function(){return P({remove:function(){}})}},\n  ThetaWidget:{");
  const M=await appareil(browser,fauxGoogle(),'complet',{capacitor:CAPLN});
  await M.page.waitForFunction(()=>window.__natifWidget&&window.__cfg.length>=1,null,{timeout:8000}); await reel(800);
  await M.ev(()=>{ view='taches'; sub=null; render(); }); await M.ev(u=>window.__L.appUrlOpen.forEach(f=>f({url:u})),'fr.xaviergougaud.theta://widget/reglages?id=11'); await reel(1000);
  ok(await M.ev(()=>{const b=document.getElementById('wg-11');return !!b&&!b.closest('.accbody').hidden}),'section 🧩 Widgets ouverte sur le bloc du widget 11');
  ok(await M.ev(()=>/3px solid/.test(document.getElementById('wg-11').style.outline)),'le bloc du widget 11 est mis en évidence');
  await M.ev(u=>window.__L.appUrlOpen.forEach(f=>f({url:u})),'fr.xaviergougaud.theta://widget/reglages?id=77'); await reel(1000);
  ok(await M.ev(()=>/3px solid/.test(document.getElementById('wg-defaut').style.outline)),'widget inconnu : bloc « Par défaut »');
  await M.page.screenshot({path:'/tmp/claude-0/s/921984450367/scratchpad/etape5-reglages-complet.png'});
  ok(M.erreurs.length===0,'aucune erreur JS '+M.erreurs.join('|'));

  console.log('8. Version web : pas de section Widgets');
  const W=await appareil(browser,fauxGoogle(),'web',{}); await reel(1500);
  await W.ev(()=>{ A.goSub('reglages'); });
  ok(await W.ev(()=>!document.body.textContent.includes('🧩 Widgets')),'rien sur le web');

  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
