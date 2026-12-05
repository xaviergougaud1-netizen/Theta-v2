/* v3.47.1 : recherche de mise à jour de l'appli (bouton des Réglages, erreur GitHub non comptée). Lancer : node dev/tests/maj-appli.test.js */
const {chromium}=require('playwright'); const {INDEX}=require('./faux-google');
let ko=0; const ok=(c,m)=>{ if(c) console.log('  ✓',m); else { ko++; console.log('  ✗ ÉCHEC :',m) } };
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const CAP=`(function(){var P=Promise.resolve.bind(Promise),L={addListener:function(){return P({remove:function(){}})}};
 window.Capacitor={isNativePlatform:function(){return true},convertFileSrc:function(u){return u},Plugins:{App:L,
 LocalNotifications:{addListener:L.addListener,createChannel:function(){return P()},checkPermissions:function(){return P({display:'granted'})},requestPermissions:function(){return P({display:'granted'})},
 checkExactNotificationSetting:function(){return P({exact_alarm:'granted'})},getPending:function(){return P({notifications:[]})},cancel:function(){return P()},schedule:function(){return P()},registerActionTypes:function(){return P()}}}}})();`;
async function ouvrirReglages(page){ await page.evaluate(()=>{sub='reglages';render()}); await page.locator('.sec',{hasText:'Mise à jour de l'+String.fromCharCode(39)+'appli'}).click(); }
async function ouvrir(browser,mode,avant){
  const ctx=await browser.newContext({viewport:{width:390,height:800}});
  await ctx.addInitScript(CAP); if(avant) await ctx.addInitScript(avant);
  await ctx.route(/^https?:/,r=>r.abort());
  await ctx.route('https://api.github.com/**',r=>mode==='403'?r.fulfill({status:403,contentType:'application/json',body:'{}'}):
    r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(mode==='a-jour'?[{tag_name:'android-v3.47.1',assets:[]}]:[{tag_name:'android-v9.0.0',html_url:'https://x',assets:[{name:'Theta-9.0.0.apk',browser_download_url:'https://x/Theta-9.0.0.apk'}]},{tag_name:'android-v3.47.1',assets:[]}])}));
  const page=await ctx.newPage(), err=[]; page.on('pageerror',e=>err.push(String(e)));
  await page.goto(INDEX); await page.waitForFunction(()=>typeof S!=='undefined'&&typeof A!=='undefined'&&A.natifMaj);
  return {page,err};
}
(async()=>{
  const browser=await chromium.launch();
  console.log('1. Limite de 3 h : pas de bandeau seul, mais le bouton force la recherche');
  let {page,err}=await ouvrir(browser,'nouvelle',"localStorage.setItem('theta_natif_maj',String(Date.now()));localStorage.setItem('theta_natif_vu','1')");
  await pause(3500); ok(!(await page.$('#natifMaj')),'aucun bandeau (recherche faite il y a moins de 3 h)');
  await ouvrirReglages(page);
  ok((await page.locator('#natifMajEtat').innerText()).includes('Version installée : '+await page.evaluate(()=>VERSION)),'Réglages : version installée affichée');
  await page.click('[data-a=natifMaj]'); await pause(800);
  ok(!!(await page.$('#natifMaj')),'le bouton fait apparaître le bandeau « Nouvelle version »');
  ok((await page.locator('#natifMaj').innerText()).includes('9.0.0'),'le bandeau annonce la bonne version');
  await page.screenshot({path:'/tmp/claude-0/s/921984450367/scratchpad/maj-bandeau.png'});
  ok(err.length===0,'aucune erreur JS '+err.join('|'));

  console.log('2. « Plus tard » ne bloque pas le bouton');
  await page.evaluate(()=>{ document.getElementById('natifMajNo').click() }); ok(!(await page.$('#natifMaj')),'bandeau fermé');
  await page.click('[data-a=natifMaj]'); await pause(800); ok(!!(await page.$('#natifMaj')),'le bouton le ré-affiche');

  console.log('3. Erreur GitHub : la recherche n\'est pas comptée comme faite');
  ({page,err}=await ouvrir(browser,'403',"localStorage.setItem('theta_natif_vu','1')"));
  await pause(3500);
  ok(await page.evaluate(()=>!localStorage.getItem('theta_natif_maj')),'aucune date enregistrée après une erreur 403');
  await ouvrirReglages(page); await page.click('[data-a=natifMaj]'); await pause(600);
  ok((await page.locator('#toast').innerText()).includes('Recherche impossible'),'le bouton dit que la recherche a échoué');

  console.log('4. À jour');
  ({page,err}=await ouvrir(browser,'a-jour',"localStorage.setItem('theta_natif_vu','1')"));
  await pause(3000); ok(!(await page.$('#natifMaj')),'pas de bandeau');
  await ouvrirReglages(page); await page.click('[data-a=natifMaj]'); await pause(600);
  ok((await page.locator('#toast').innerText()).includes('à jour'),'le bouton dit « à jour »');
  ok(await page.evaluate(()=>!!localStorage.getItem('theta_natif_maj')),'date de recherche enregistrée');

  console.log('5. Au lancement, sans limite : le bandeau apparaît seul');
  ({page,err}=await ouvrir(browser,'nouvelle',"localStorage.setItem('theta_natif_vu','1')"));
  await pause(3500); ok(!!(await page.$('#natifMaj')),'bandeau affiché seul');
  await browser.close(); console.log(ko?`\n${ko} ÉCHEC(S)`:'\nTOUT PASSE'); process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
